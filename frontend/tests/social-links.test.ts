// Run: node --experimental-strip-types --test tests/social-links.test.ts   (Node 22+, nothing to install)
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { isUsername, phoneHref, socialLinks, whatsappHref } from '../src/lib/social-links.ts'

test('one username builds every page link', () => {
  const links = socialLinks({
    social_username: 'sodogebeya', social_facebook: 'true', social_telegram: 'true',
    social_instagram: 'true', social_tiktok: 'true',
  })
  assert.deepEqual(links.map((l) => l.href), [
    'https://www.facebook.com/sodogebeya',
    'https://t.me/sodogebeya',
    'https://www.instagram.com/sodogebeya/',
    'https://www.tiktok.com/@sodogebeya',
  ])
})

test('Instagram uses its own account name, and falls back to the shared one when empty', () => {
  const own = socialLinks({
    social_username: 'sodogebeya', social_instagram: 'true', social_instagram_username: 'sodogebeya7',
  })
  assert.equal(own[0].href, 'https://www.instagram.com/sodogebeya7/')
  const shared = socialLinks({ social_username: 'sodogebeya', social_instagram: 'true', social_instagram_username: '' })
  assert.equal(shared[0].href, 'https://www.instagram.com/sodogebeya/')
  // other platforms keep the shared name
  const fb = socialLinks({ social_username: 'sodogebeya', social_facebook: 'true', social_instagram_username: 'sodogebeya7' })
  assert.equal(fb[0].href, 'https://www.facebook.com/sodogebeya')
})

test('a platform is shown only when its switch is on', () => {
  assert.deepEqual(socialLinks({ social_username: 'sodogebeya' }), [])
  assert.deepEqual(socialLinks({ social_username: 'sodogebeya', social_facebook: 'false' }), [])
})

test('an invalid username shows no username links', () => {
  assert.deepEqual(socialLinks({ social_username: 'sodo gebeya', social_facebook: 'true' }), [])
  assert.deepEqual(socialLinks({ social_username: '', social_tiktok: 'true' }), [])
  assert.deepEqual(socialLinks({ social_facebook: 'true' }), [])
})

test('WhatsApp uses the Sodo phone, with the country code', () => {
  assert.equal(whatsappHref('0912000777'), 'https://wa.me/251912000777')
  assert.equal(whatsappHref('+251 912 000 777'), 'https://wa.me/251912000777')
  assert.equal(whatsappHref('123'), null)
  const links = socialLinks({ social_whatsapp: 'true', support_phone: '0912000777' })
  assert.equal(links[0].href, 'https://wa.me/251912000777')
  assert.deepEqual(socialLinks({ social_whatsapp: 'true', support_phone: '' }), [])
})

test('username rule', () => {
  assert.equal(isUsername('sodogebeya'), true)
  assert.equal(isUsername('Sodo_Gebeya.2026'), true)
  assert.equal(isUsername('@sodogebeya'), false)
  assert.equal(isUsername('a'.repeat(31)), false)
  assert.equal(isUsername(undefined), false)
})

test('tel links keep the plus sign and refuse junk', () => {
  assert.equal(phoneHref('+251 912 000 777'), 'tel:+251912000777')
  assert.equal(phoneHref('0912000777'), 'tel:0912000777')
  assert.equal(phoneHref(''), null)
  assert.equal(phoneHref('call me'), null)
})
