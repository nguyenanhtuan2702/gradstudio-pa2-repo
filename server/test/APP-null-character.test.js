// APP — PostgreSQL cannot store U+0000, so text that contains it is refused with 400 and a
// message for the field (docs/api/README.md, "Values and identifiers"), never answered with 500.
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { client, login, resetDb, startApp } from './helpers.js'

const NUL = 'a\u0000b'
const SLOT = {
  date: '2026-10-24',
  makeup: '13:00–14:00',
  shoot: '14:00–16:00',
  room: 'Phòng B',
  makeupArtist: 'Mai',
  photographer: 'Tuấn',
  packageId: 'pkg-premium',
}

let app
const as = {}
before(async () => {
  app = await startApp()
  await resetDb()
  for (const name of ['linh', 'thao', 'tuan', 'superadmin'])
    as[name] = client(app, await login(app, name))
})
after(async () => {
  await app?.close()
})

function assertRefused(response, field, label) {
  assert.equal(response.status, 400, `${label}: ${JSON.stringify(response.body)}`)
  assert.equal(response.body.error.code, 'VALIDATION_ERROR', label)
  assert.equal(typeof response.body.error.fields?.[field], 'string', label)
}

test('APP a null character in a text field answers 400 with a message for that field, not 500', async () => {
  const messages = '/api/conversations/conv-linh/messages'
  assertRefused(await as.linh.post(messages, { text: NUL }), 'text', 'message text')

  for (const url of ['/api/clash-check', '/api/conversations/conv-linh/proposal'])
    for (const field of ['room', 'makeupArtist', 'photographer'])
      assertRefused(await as.thao.post(url, { ...SLOT, [field]: NUL }), field, `${url} ${field}`)

  const staff = { date: SLOT.date, time: '13:00', room: SLOT.room, staff: ['Mai', NUL] }
  assertRefused(await as.thao.post('/api/clash-check', staff), 'staff.1', 'inside a list')

  const account = { name: NUL, email: 'nul@gradstudio.test', password: 'matkhau-dai' }
  assertRefused(await as.superadmin.post('/api/admin/accounts', account), 'name', 'account name')

  // The same requests without the null character are accepted.
  assert.equal((await as.linh.post(messages, { text: 'Chào studio' })).status, 200)
  assert.equal((await as.thao.post('/api/clash-check', SLOT)).status, 200)
  assert.equal((await as.thao.post('/api/conversations/conv-linh/proposal', SLOT)).status, 200)
})

test('APP a null character in an upload title answers 400 for the title, not 500', async () => {
  const file = {
    data: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100, 0x11)]),
    filename: 'anh.jpg',
    type: 'image/jpeg',
  }
  const url = '/api/bookings/GS-1001/photos/preview'
  assertRefused(await as.tuan.postForm(url, { title: NUL, file }), 'title', 'upload title')
  assert.equal((await as.tuan.postForm(url, { title: 'Ảnh thử', file })).status, 201)
})
