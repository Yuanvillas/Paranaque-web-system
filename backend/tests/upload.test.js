const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeStoragePath } = require('../utils/upload');

test('sanitizes book titles for valid Supabase storage object keys', () => {
  const path = sanitizeStoragePath(
    'book/1797011894418-From macapagal to macapagal-arroyo: my 42 years inside malacañang-updated.jpg'
  );

  assert.equal(
    path,
    'book/1797011894418-From-macapagal-to-macapagal-arroyo-my-42-years-inside-malacanang-updated.jpg'
  );
});

test('preserves storage folders while sanitizing profile identifiers', () => {
  assert.equal(sanitizeStoragePath('profile/name+tag@example.com-profile.jpg'), 'profile/name-tag-example.com-profile.jpg');
});

test('rejects empty storage object paths', () => {
  assert.throws(() => sanitizeStoragePath('///'), /Invalid storage object path/);
});
