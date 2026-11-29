// Run: node --experimental-strip-types --test tests/social-links.test.ts   (Node 22+, nothing to install)
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { safeHttpsUrl, SOCIAL_LINKS } from '../src/lib/social-links.ts'

test('empty or missing values are hidden', () => {
  assert.equal(safeHttpsUrl(undefined), null)
  assert.equal(safeHttpsUrl(''), null)
  assert.equal(safeHttpsUrl('   '), null)
})

test('plain https links are kept, trimmed and normalised', () => {
  assert.equal(safeHttpsUrl('https://www.facebook.com/SodoGebeya'), 'https://www.facebook.com/SodoGebeya')
  assert.equal(safeHttpsUrl('  https://t.me/sodogebeya  '), 'https://t.me/sodogebeya')
  assert.equal(safeHttpsUrl('https://wa.me/251900000000'), 'https://wa.me/251900000000')
})

test('unsafe or wrong links are refused', () => {
  assert.equal(safeHttpsUrl('javascript:alert(1)'), null)
  assert.equal(safeHttpsUrl('http://www.facebook.com/SodoGebeya'), null)
  assert.equal(safeHttpsUrl('data:text/html;base64,PHNjcmlwdD4='), null)
  assert.equal(safeHttpsUrl('https://user:secret@example.com/x'), null)
  assert.equal(safeHttpsUrl('www.facebook.com/SodoGebeya'), null)
  assert.equal(safeHttpsUrl('https://'), null)
})

test('the five keys match the backend settings', () => {
  assert.deepEqual(SOCIAL_LINKS.map((s) => s.key), [
    'social_facebook', 'social_telegram', 'social_instagram', 'social_tiktok', 'social_whatsapp',
  ])
})
