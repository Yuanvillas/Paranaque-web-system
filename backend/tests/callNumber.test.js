const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getAuthorCutter,
  getTitleMark,
  generateLibraryCallNumber
} = require('../utils/ddc');

test('generates the provided call number format with the verified Kintanar override', () => {
  const author = 'Kintanar, Thelma B., Ventura, Sylvia Mendez';
  const title = 'Self-Portraits: Twelve Filipina Artists Speak';

  assert.equal(getAuthorCutter(author), 'K626');
  assert.equal(getTitleMark(title), 's');
  assert.equal(
    generateLibraryCallNumber('PL 704.9424', author, title, 1999),
    'PL 704.9424 K626s 1999'
  );
});

test('uses the first significant title letter as a lowercase mark', () => {
  assert.equal(getTitleMark('The Hobbit'), 'h');
});
