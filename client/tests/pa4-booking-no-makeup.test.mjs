import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { client, resetDb, startApp } from '../../server/test/helpers.js'
import { openPage, sessionFor, until } from './helpers/pa4-dom.mjs'

let app, page
before(async () => { app = await startApp(); await resetDb() })
after(async () => { await page?.close(); await app?.close() })

test('G10 the Admin booking card says "Không có" for a booking without make-up', async () => {
  const session = await sessionFor(app, 'thao')
  const { status, body } = await client(app, session.token).get('/api/bookings')
  assert.equal(status, 200)
  const items = Object.fromEntries(body.items.map(item => [item.id, item]))
  assert.equal(items['GS-1003'].makeup, '', 'the seed has a booking without make-up')
  assert.ok(items['GS-1001'].makeup, 'and one with make-up')

  page = await openPage(app, session, '/studio')
  const makeupOf = id => {
    const card = [...page.document.querySelectorAll('li.gs-card')].find(node => node.querySelector('h3')?.textContent.startsWith(`${id} ·`))
    const label = [...(card?.querySelectorAll('dt') ?? [])].find(node => node.textContent === 'Make-up')
    return label?.nextElementSibling.textContent
  }
  await until(() => makeupOf('GS-1003') !== undefined, 'bookings loaded')
  assert.equal(makeupOf('GS-1003'), 'Không có')
  assert.equal(makeupOf('GS-1001'), items['GS-1001'].makeup)
  assert.deepEqual(page.errors, [])
})
