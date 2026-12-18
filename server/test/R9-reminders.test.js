// R9: due reminder e-mail delivery, idempotency, cancellation, rebuildFor, error handling, and CLI.
// Owner: Phúc (TN §2.8, §8.1).
import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resetDb, sql, startApp } from './helpers.js'

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function decodeQuotedPrintable(input) {
  const unfolded = input.replace(/=\r?\n/g, '')
  const bytes = []
  for (let i = 0; i < unfolded.length; i++) {
    if (unfolded[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(unfolded.slice(i + 1, i + 3))) {
      bytes.push(Number.parseInt(unfolded.slice(i + 1, i + 3), 16))
      i += 2
    } else {
      bytes.push(...Buffer.from(unfolded[i], 'utf8'))
    }
  }
  return Buffer.from(bytes).toString('utf8')
}

function parseRawEmail(raw) {
  const splitIndex = raw.indexOf('\r\n\r\n')
  const headerText = splitIndex >= 0 ? raw.slice(0, splitIndex) : raw
  const bodyRaw = splitIndex >= 0 ? raw.slice(splitIndex + 4) : ''
  const encodingMatch = /^Content-Transfer-Encoding:\s*(\S+)/im.exec(headerText)
  const encoding = encodingMatch ? encodingMatch[1].toLowerCase() : '7bit'

  let text = bodyRaw
  if (encoding === 'base64') {
    text = Buffer.from(bodyRaw.replace(/\s+/g, ''), 'base64').toString('utf8')
  } else if (encoding === 'quoted-printable') {
    text = decodeQuotedPrintable(bodyRaw)
  }
  return { headers: headerText, text }
}

function startFakeSmtp() {
  const messages = []
  const sockets = new Set()
  let failNext = false

  const server = net.createServer((socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))

    let buffer = ''
    let inData = false
    let dataBuffer = ''
    let current = { from: '', to: [], raw: '' }

    socket.write('220 fake-smtp.local ESMTP\r\n')

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8')
      while (true) {
        if (inData) {
          const endIdx = buffer.indexOf('\r\n.\r\n')
          if (endIdx < 0) {
            // Keep trailing bytes in case "\r\n.\r\n" spans chunks.
            const safe = Math.max(0, buffer.length - 5)
            dataBuffer += buffer.slice(0, safe)
            buffer = buffer.slice(safe)
            break
          }
          dataBuffer += buffer.slice(0, endIdx)
          buffer = buffer.slice(endIdx + 5)
          inData = false
          current.raw = dataBuffer.replace(/^\.\./gm, '.')
          dataBuffer = ''
          if (failNext) {
            failNext = false
            socket.write('550 Simulated SMTP rejection\r\n')
          } else {
            const parsed = parseRawEmail(current.raw)
            messages.push({ ...current, ...parsed })
            socket.write('250 2.0.0 OK\r\n')
          }
          current = { from: '', to: [], raw: '' }
          continue
        }

        const lineEnd = buffer.indexOf('\r\n')
        if (lineEnd < 0) break
        const line = buffer.slice(0, lineEnd)
        buffer = buffer.slice(lineEnd + 2)
        const upper = line.toUpperCase()

        if (upper.startsWith('EHLO')) {
          socket.write('250-fake-smtp.local\r\n250 OK\r\n')
        } else if (upper.startsWith('HELO')) {
          socket.write('250 OK\r\n')
        } else if (upper.startsWith('MAIL FROM:')) {
          current = { from: line.slice(10).trim(), to: [], raw: '' }
          socket.write('250 OK\r\n')
        } else if (upper.startsWith('RCPT TO:')) {
          if (failNext) {
            failNext = false
            socket.write('550 Mailbox unavailable\r\n')
          } else {
            current.to.push(line.slice(8).trim())
            socket.write('250 OK\r\n')
          }
        } else if (upper === 'DATA') {
          inData = true
          dataBuffer = ''
          socket.write('354 End data with <CR><LF>.<CR><LF>\r\n')
        } else if (upper === 'RSET' || upper === 'NOOP') {
          socket.write('250 OK\r\n')
        } else if (upper === 'QUIT') {
          socket.write('221 Bye\r\n')
          socket.end()
        } else {
          socket.write('250 OK\r\n')
        }
      }
    })
  })

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({
        port: server.address().port,
        messages,
        clear() {
          messages.length = 0
          failNext = false
        },
        setFailNext(value = true) {
          failNext = value
        },
        close() {
          for (const socket of sockets) socket.destroy()
          return new Promise((done) => server.close(() => done()))
        },
      })
    })
  })
}

let smtp
let app
let remindersService

before(async () => {
  smtp = await startFakeSmtp()
  app = await startApp({ env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.port) } })
  remindersService = await import('../src/reminders/service.js')
})

beforeEach(async () => {
  smtp.clear()
  await resetDb()
})

after(async () => {
  await app?.close()
  await smtp?.close()
})

test('R9 runDueReminders sends due email with booking code, date, time and room and does not resend on repeat', async () => {
  const first = await remindersService.runDueReminders()
  assert.deepEqual(first, { sent: 1, failed: 0 })
  assert.equal(smtp.messages.length, 1)

  const mail = smtp.messages[0]
  assert.ok(mail.to.some((addr) => addr.includes('customer2@gradstudio.test')))
  assert.match(mail.text, /GS-1001/)
  assert.match(mail.text, /23\/10\/2026/)
  assert.match(mail.text, /09:00/)
  assert.match(mail.text, /Phòng A/)

  const [row] = await sql(
    app,
    "SELECT email_status, sent_at FROM reminders WHERE id = 'rem-1001-24h'",
  )
  assert.equal(row.email_status, 'Đã gửi')
  assert.ok(row.sent_at)

  const listed = await remindersService.listForBooking(app.pool, 'GS-1001')
  assert.equal(listed.length, 1)
  assert.equal(listed[0].emailStatus, 'Đã gửi')

  const second = await remindersService.runDueReminders()
  assert.deepEqual(second, { sent: 0, failed: 0 })
  assert.equal(smtp.messages.length, 1)
})

test('R9 future reminder scheduled after APP_NOW is not sent yet', async () => {
  await sql(
    app,
    `INSERT INTO reminders (id, booking_id, title, body, scheduled_at, recipient, email_status, superseded)
     VALUES ('rem-1003-24h', 'GS-1003', 'Nhắc lịch chụp trước 24 giờ',
             'Nhắc lịch GS-1003 ngày 26/10/2026: chụp 09:00–10:00 với Tuấn tại Phòng C (GradStudio).',
             '2026-10-25T09:00:00+07:00', 'customer2@gradstudio.test', 'Chờ gửi', false)`,
  )

  const result = await remindersService.runDueReminders()
  assert.deepEqual(result, { sent: 1, failed: 0 })
  assert.equal(smtp.messages.length, 1)
  assert.match(smtp.messages[0].text, /GS-1001/)

  const [future] = await sql(app, "SELECT email_status FROM reminders WHERE id = 'rem-1003-24h'")
  assert.equal(future.email_status, 'Chờ gửi')
})

test('R9 cancelled booking reminder is never sent', async () => {
  await sql(app, "UPDATE bookings SET status = 'Đã hủy' WHERE id = 'GS-1001'")
  await remindersService.cancelFor(app.pool, 'GS-1001')

  const result = await remindersService.runDueReminders()
  assert.deepEqual(result, { sent: 0, failed: 0 })
  assert.equal(smtp.messages.length, 0)
})

test('R9 rebuildFor supersedes unsent reminder and sends an additional email when an earlier reminder was already sent', async () => {
  const [gs1001] = await sql(app, "SELECT * FROM bookings WHERE id = 'GS-1001'")
  await remindersService.rebuildFor(app.pool, {
    ...gs1001,
    makeup_start: 600,
    makeup_end: 660,
    shoot_start: 660,
    shoot_end: 780,
  })

  const gs1001Rows = await sql(
    app,
    "SELECT id, superseded FROM reminders WHERE booking_id = 'GS-1001' ORDER BY id",
  )
  assert.equal(gs1001Rows.find((r) => r.id === 'rem-1001-24h').superseded, true)
  assert.equal(gs1001Rows.filter((r) => !r.superseded).length, 1)

  const [gs1002] = await sql(app, "SELECT * FROM bookings WHERE id = 'GS-1002'")
  await remindersService.rebuildFor(app.pool, { ...gs1002, shoot_start: 780, shoot_end: 960 })

  const result = await remindersService.runDueReminders()
  assert.deepEqual(result, { sent: 2, failed: 0 })
  assert.equal(smtp.messages.length, 2)
  assert.ok(smtp.messages.some((m) => /GS-1001/.test(m.text) && /10:00/.test(m.text)))
  assert.ok(smtp.messages.some((m) => /GS-1002/.test(m.text) && /13:00/.test(m.text)))

  const listed1002 = await remindersService.listForBooking(app.pool, 'GS-1002')
  assert.equal(listed1002.length, 2)
  assert.ok(listed1002.every((item) => item.emailStatus === 'Đã gửi'))
})

test('R9 SMTP failure marks reminder as Gửi lỗi without retrying and keeps it visible in account', async () => {
  smtp.setFailNext(true)
  const failedPass = await remindersService.runDueReminders()
  assert.deepEqual(failedPass, { sent: 0, failed: 1 })
  assert.equal(smtp.messages.length, 0)

  const [row] = await sql(app, "SELECT email_status FROM reminders WHERE id = 'rem-1001-24h'")
  assert.equal(row.email_status, 'Gửi lỗi')

  const listed = await remindersService.listForBooking(app.pool, 'GS-1001')
  assert.equal(listed.length, 1)
  assert.equal(listed[0].emailStatus, 'Gửi lỗi')

  const secondPass = await remindersService.runDueReminders()
  assert.deepEqual(secondPass, { sent: 0, failed: 0 })
  assert.equal(smtp.messages.length, 0)
})

test('R9 CLI npm run reminders executes one pass against SMTP and exits 0', async () => {
  const cliResult = await new Promise((resolve) => {
    const child = spawn(process.execPath, ['src/reminders/cli.js'], {
      cwd: serverDir,
      env: {
        ...process.env,
        SMTP_HOST: '127.0.0.1',
        SMTP_PORT: String(smtp.port),
        APP_NOW: '2026-10-23T14:00:00+07:00',
        REMINDER_INTERVAL_SECONDS: '0',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => {
      stdout += chunk
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk
    })
    child.on('exit', (code) => resolve({ code, stdout, stderr }))
  })

  assert.equal(cliResult.code, 0, cliResult.stderr)
  assert.match(cliResult.stdout, /Reminders: 1 sent, 0 failed\./)
  assert.equal(smtp.messages.length, 1)
  assert.match(smtp.messages[0].text, /GS-1001/)
})
