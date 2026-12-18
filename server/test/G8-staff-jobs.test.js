// G8 & S4: staff jobs list, 3-state transitions, lock rules, and cross-staff ownership (docs/api/05-staff.md, TN §2.7).
// Owner: Phúc.
import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { client, login, resetDb, sql, startApp } from './helpers.js'

let app
before(async () => {
  app = await startApp()
})
beforeEach(async () => {
  await resetDb()
})
after(async () => {
  await app?.close()
})

test('G8 GET /api/staff/jobs returns only caller jobs with bookingStatus, locked and lockReason', async () => {
  const mai = client(app, await login(app, 'mai'))
  const maiRes = await mai.get('/api/staff/jobs')
  assert.equal(maiRes.status, 200)
  assert.deepEqual(maiRes.body.items, [
    {
      id: 'job-1001-makeup',
      bookingId: 'GS-1001',
      staffName: 'Mai',
      work: 'Make-up',
      date: '2026-10-23',
      time: '09:00–10:00',
      room: 'Phòng A',
      status: 'Hoàn thành',
      bookingStatus: 'Đã đặt lịch',
      locked: false,
      lockReason: '',
    },
  ])

  const tuan = client(app, await login(app, 'tuan'))
  const tuanRes = await tuan.get('/api/staff/jobs')
  assert.equal(tuanRes.status, 200)
  assert.equal(tuanRes.body.items.length, 2)
  const tuanPhoto = tuanRes.body.items.find((item) => item.id === 'job-1001-photo')
  const tuanEdit = tuanRes.body.items.find((item) => item.id === 'job-1001-edit')
  assert.equal(tuanPhoto.locked, false)
  assert.equal(tuanPhoto.lockReason, '')
  assert.equal(tuanEdit.time, '')
  assert.equal(tuanEdit.room, '')
  assert.equal(tuanEdit.status, 'Chưa bắt đầu')
  assert.equal(tuanEdit.locked, true)
  assert.ok(tuanEdit.lockReason.length > 0)

  const staff3 = client(app, await login(app, 'staff3'))
  const staff3Res = await staff3.get('/api/staff/jobs')
  assert.equal(staff3Res.status, 200)
  const s3Photo = staff3Res.body.items.find((item) => item.id === 'job-1002-photo')
  const s3Edit = staff3Res.body.items.find((item) => item.id === 'job-1002-edit')
  assert.equal(s3Photo.locked, true)
  assert.ok(s3Photo.lockReason.length > 0)
  assert.equal(s3Edit.locked, false)
  assert.equal(s3Edit.lockReason, '')
})

test('G8 PATCH /api/staff/jobs/:id transitions in any order among 3 closed statuses and rejects bad status', async () => {
  const mai = client(app, await login(app, 'mai'))

  for (const status of ['Đang làm', 'Chưa bắt đầu', 'Hoàn thành']) {
    const res = await mai.patch('/api/staff/jobs/job-1001-makeup', { status })
    assert.equal(res.status, 200)
    assert.deepEqual(res.body, { id: 'job-1001-makeup', status })
  }

  const legacy = await mai.patch('/api/staff/jobs/job-1001-makeup', { status: 'Đã phân công' })
  assert.equal(legacy.status, 400)
  assert.equal(legacy.body.error.code, 'VALIDATION_ERROR')
  assert.ok(legacy.body.error.fields.status)

  const extra = await mai.patch('/api/staff/jobs/job-1001-makeup', {
    status: 'Đang làm',
    note: 'extra',
  })
  assert.equal(extra.status, 400)
  assert.equal(extra.body.error.code, 'VALIDATION_ERROR')
  assert.ok(extra.body.error.fields.note)

  const missing = await mai.patch('/api/staff/jobs/job-9999-photo', { status: 'Đang làm' })
  assert.equal(missing.status, 404)
  assert.equal(missing.body.error.code, 'NOT_FOUND')
})

test('G8 job locks enforce cancelled, completed, paid 70%, pending 70%, edit before 70% and finalFileLink', async () => {
  const mai = client(app, await login(app, 'mai'))
  const tuan = client(app, await login(app, 'tuan'))
  const staff3 = client(app, await login(app, 'staff3'))

  // Chỉnh ảnh cannot leave Chưa bắt đầu before 70% payment.
  const editBefore70 = await tuan.patch('/api/staff/jobs/job-1001-edit', { status: 'Đang làm' })
  assert.equal(editBefore70.status, 409)
  assert.equal(editBefore70.body.error.code, 'CONFLICT')

  // Make-up / Chụp ảnh locked once 70% is paid.
  const photoAfter70 = await staff3.patch('/api/staff/jobs/job-1002-photo', { status: 'Đang làm' })
  assert.equal(photoAfter70.status, 409)
  assert.equal(photoAfter70.body.error.code, 'CONFLICT')

  // Unexpired pending 70% payment locks Make-up / Chụp ảnh from leaving Hoàn thành (B9.1).
  await sql(
    app,
    `INSERT INTO payments (id, booking_id, kind, amount, status, expires_at)
     VALUES ('pay700100000001', 'GS-1001', 'remaining', 1260000, 'Chờ thanh toán', now() + interval '15 minutes')`,
  )
  const makeupPending = await mai.patch('/api/staff/jobs/job-1001-makeup', { status: 'Đang làm' })
  assert.equal(makeupPending.status, 409)
  assert.match(makeupPending.body.error.message, /\d{2}:\d{2}/)

  const photoPending = await tuan.patch('/api/staff/jobs/job-1001-photo', {
    status: 'Chưa bắt đầu',
  })
  assert.equal(photoPending.status, 409)
  assert.match(photoPending.body.error.message, /\d{2}:\d{2}/)

  // Once expired, lazy expiry unlocks the job.
  await sql(
    app,
    "UPDATE payments SET expires_at = now() - interval '1 minute' WHERE id = 'pay700100000001'",
  )
  const makeupUnlocked = await mai.patch('/api/staff/jobs/job-1001-makeup', { status: 'Đang làm' })
  assert.equal(makeupUnlocked.status, 200)

  // Setting finalFileLink locks Chỉnh ảnh.
  await sql(
    app,
    "UPDATE bookings SET final_file_link = 'https://example.test/GS-1002' WHERE id = 'GS-1002'",
  )
  const s3AfterLink = await staff3.get('/api/staff/jobs')
  const editAfterLinkView = s3AfterLink.body.items.find((item) => item.id === 'job-1002-edit')
  assert.equal(editAfterLinkView.locked, true)

  const editAfterLink = await staff3.patch('/api/staff/jobs/job-1002-edit', { status: 'Đang làm' })
  assert.equal(editAfterLink.status, 409)

  // Cancelled booking jobs stay visible, marked locked with "Booking đã hủy".
  await sql(app, "UPDATE bookings SET status = 'Đã hủy' WHERE id = 'GS-1001'")
  const maiCancelledList = await mai.get('/api/staff/jobs')
  assert.equal(maiCancelledList.status, 200)
  assert.equal(maiCancelledList.body.items[0].bookingStatus, 'Đã hủy')
  assert.equal(maiCancelledList.body.items[0].locked, true)
  assert.equal(maiCancelledList.body.items[0].lockReason, 'Booking đã hủy')

  const patchCancelled = await mai.patch('/api/staff/jobs/job-1001-makeup', {
    status: 'Hoàn thành',
  })
  assert.equal(patchCancelled.status, 409)

  // Completed booking locks all jobs.
  await sql(app, "UPDATE bookings SET status = 'Hoàn thành' WHERE id = 'GS-1002'")
  const patchCompleted = await staff3.patch('/api/staff/jobs/job-1002-edit', { status: 'Đang làm' })
  assert.equal(patchCompleted.status, 409)
})

test("S4 staff cannot update another staff member's job and non-staff roles get 403", async () => {
  const mai = client(app, await login(app, 'mai'))
  const staff3 = client(app, await login(app, 'staff3'))
  const linh = client(app, await login(app, 'linh'))
  const thao = client(app, await login(app, 'thao'))

  // Genuine 200 request so this test cannot pass on 404.
  const ok = await mai.patch('/api/staff/jobs/job-1001-makeup', { status: 'Đang làm' })
  assert.equal(ok.status, 200)

  const crossStaff = await staff3.patch('/api/staff/jobs/job-1001-photo', { status: 'Đang làm' })
  assert.equal(crossStaff.status, 403)
  assert.equal(crossStaff.body.error.code, 'FORBIDDEN')
  assert.equal(crossStaff.body.error.message, 'Nhân viên không được phân công công việc này.')

  for (const caller of [linh, thao]) {
    assert.equal((await caller.get('/api/staff/jobs')).status, 403)
    assert.equal(
      (await caller.patch('/api/staff/jobs/job-1001-makeup', { status: 'Đang làm' })).status,
      403,
    )
  }
})
