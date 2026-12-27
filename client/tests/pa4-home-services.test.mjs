import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { client, resetDb, sql, startApp } from '../../server/test/helpers.js'
import { openPage, until } from './helpers/pa4-dom.mjs'

let app, page
before(async () => { app = await startApp() })
beforeEach(async () => { await page?.close(); page = null; await resetDb() })
after(async () => { await page?.close(); await app?.close() })

test('CAT the service cards show the name, text and picture the API sends, not a list in the page', async () => {
  // A service the page has never heard of: only the API can tell it what to show.
  await sql(app, `INSERT INTO services (id, name, from_price, description, image_url, image_alt, position)
    VALUES ('svc-couple', 'Ảnh đôi', 1200000, 'Hai người, một buổi chụp ngoài trời.', '/assets/images/ChanDung.jpg', 'Ảnh minh họa chụp đôi', 9)`)
  await sql(app, "UPDATE services SET description = 'Mô tả vừa đổi trong database.' WHERE id = 'svc-graduation'")
  const { status, body } = await client(app).get('/api/catalogue')
  assert.equal(status, 200)
  assert.equal(body.services.length, 4)

  page = await openPage(app, null)
  await until(() => page.document.querySelector('#services-title'), 'catalogue loaded')
  const cards = [...page.document.querySelectorAll('section[aria-labelledby="services-title"] article')]
  assert.equal(cards.length, 4)
  for (const [index, service] of body.services.entries()) {
    assert.ok(cards[index].textContent.includes(service.name))
    assert.ok(cards[index].textContent.includes(service.description), cards[index].textContent)
    const image = cards[index].querySelector('img')
    assert.equal(image?.getAttribute('src'), service.imageUrl)
    assert.equal(image?.getAttribute('alt'), service.imageAlt)
  }
  assert.deepEqual(page.errors, [])
})
