// SMTP reminder e-mail sender using nodemailer (R9, TN §2.8). Owner: Phúc.
import nodemailer from 'nodemailer'
import { config } from '../config.js'

function createTransport() {
  const options = {
    host: config.smtp.host,
    port: config.smtp.port,
    secure: false,
  }
  if (config.smtp.user) {
    options.auth = { user: config.smtp.user, pass: config.smtp.pass }
  }
  return nodemailer.createTransport(options)
}

export async function sendReminderEmail({ to, subject, text }) {
  const transport = createTransport()
  try {
    await transport.sendMail({
      from: config.smtp.from,
      to,
      subject,
      text,
    })
  } finally {
    transport.close()
  }
}
