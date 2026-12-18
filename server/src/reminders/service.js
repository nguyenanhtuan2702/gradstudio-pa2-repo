// reminders.service (TN §2.8, §5.2). Owner: Phúc.
import { getSettings } from '../admin/repo.js'
import { appNow, realNow, studioInstant } from '../clock.js'
import { config } from '../config.js'
import { withTx } from '../db/tx.js'
import { formatRange, toHHMM } from '../http/timeRange.js'
import { sendReminderEmail } from './mailer.js'
import {
  claimDueReminders,
  countAllForBooking,
  insertReminder,
  listActiveForBooking,
  markReminderFailed,
  markReminderSent,
  supersedePendingForBooking,
} from './repo.js'

function bookingSuffix(bookingId) {
  return bookingId.startsWith('GS-') ? bookingId.slice(3) : bookingId
}

async function loadPeopleForReminder(db, booking) {
  const ids = [booking.customer_id, booking.photographer_id, booking.makeup_artist_id].filter(
    Boolean,
  )
  const { rows } = await db.query('SELECT id, name, email FROM users WHERE id = ANY($1)', [ids])
  const byId = new Map(rows.map((row) => [row.id, row]))
  return {
    recipient: byId.get(booking.customer_id)?.email || '',
    makeupArtist: booking.makeup_artist_id ? byId.get(booking.makeup_artist_id)?.name || '' : '',
    photographer: byId.get(booking.photographer_id)?.name || '',
  }
}

export async function createFor(db, booking) {
  const settings = await getSettings(db)
  const { recipient, makeupArtist, photographer } = await loadPeopleForReminder(db, booking)

  const hasMakeup = Boolean(
    booking.makeup_artist_id && booking.makeup_start !== null && booking.makeup_end !== null,
  )
  const earliestMin = hasMakeup ? booking.makeup_start : booking.shoot_start
  const eventInstant = studioInstant(booking.day, toHHMM(earliestMin))
  const scheduledAt = new Date(eventInstant.getTime() - settings.reminderHoursBefore * 3600_000)

  const [year, month, day] = booking.day.split('-')
  const makeupText = hasMakeup
    ? `makeup ${formatRange(booking.makeup_start, booking.makeup_end)} với ${makeupArtist}, `
    : ''
  const shootText = `chụp ${formatRange(booking.shoot_start, booking.shoot_end)} với ${photographer}`

  const title = hasMakeup
    ? `Nhắc lịch make-up và chụp trước ${settings.reminderHoursBefore} giờ`
    : `Nhắc lịch chụp trước ${settings.reminderHoursBefore} giờ`
  const body = `Nhắc lịch ${booking.id} ngày ${day}/${month}/${year}: ${makeupText}${shootText} tại ${booking.room} (${config.studio.name}).`

  const existingCount = await countAllForBooking(db, booking.id)
  const baseId = `rem-${bookingSuffix(booking.id)}-${settings.reminderHoursBefore}h`
  const id = existingCount === 0 ? baseId : `${baseId}-${existingCount + 1}`

  return insertReminder(db, {
    id,
    bookingId: booking.id,
    title,
    body,
    scheduledAt,
    recipient,
  })
}

export async function rebuildFor(db, booking) {
  await supersedePendingForBooking(db, booking.id)
  return createFor(db, booking)
}

export async function cancelFor(db, bookingId) {
  await supersedePendingForBooking(db, bookingId)
}

export async function listForBooking(db, bookingId) {
  return listActiveForBooking(db, bookingId)
}

// Sends every due reminder once (scheduledAt ≤ appNow()); used by `npm run reminders`.
export async function runDueReminders() {
  return withTx(async (db) => {
    const due = await claimDueReminders(db, appNow())
    let sent = 0
    let failed = 0

    for (const reminder of due) {
      const subject = `[${config.studio.name}] ${reminder.title} — ${reminder.booking_id}`
      const locationLine = config.studio.address ? `\nĐịa điểm: ${config.studio.address}` : ''
      const text = `${reminder.body}${locationLine}`

      try {
        await sendReminderEmail({ to: reminder.recipient, subject, text })
        await markReminderSent(db, reminder.id, realNow())
        sent++
      } catch {
        await markReminderFailed(db, reminder.id)
        failed++
      }
    }

    return { sent, failed }
  })
}
