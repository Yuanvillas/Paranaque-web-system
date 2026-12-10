const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getAuthorCutter,
  getTitleMark,
  generateLibraryCallNumber
} = require('../utils/ddc');

test('generates the call number from collection, DDC subject, and Cutter table', () => {
  const author = 'Kintanar, Thelma B., Ventura, Sylvia Mendez';
  const title = 'Self-Portraits: Twelve Filipina Artists Speak';

  assert.equal(getAuthorCutter(author), 'K51');
  assert.equal(getTitleMark(title), 's');
  assert.equal(
    generateLibraryCallNumber('Filipiniana', '740 Drawing & decorative arts', author, title, 1999),
    'F.740 K51s 1999'
  );
});

test('uses the first significant title letter as a lowercase mark', () => {
  assert.equal(getTitleMark('The Hobbit'), 'h');
});
