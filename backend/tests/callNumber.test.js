const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getDDCCode,
  getAuthorCutter,
  getTitleMark,
  getCollectionTypePrefix,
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

test('preserves detailed DDC subdivisions such as Philippine history', () => {
  const author = 'Zulueta, Francisco';
  const title = 'The Philippines';
  const callNumber = generateLibraryCallNumber(
    'Filipiniana',
    '959.9 History of Philippines',
    author,
    title,
    2026
  );

  assert.equal(getDDCCode('959.9 History of Philippines'), '959.9');
  assert.equal(callNumber.startsWith('F.959.9 '), true);
  assert.equal(callNumber.endsWith(' 2026'), true);
});

test('extracts 3-digit and decimal DDC codes for searchable subjects', () => {
  assert.equal(getDDCCode('994 History of Australia'), '994');
  assert.equal(getDDCCode('959.9 History of Philippines'), '959.9');
  assert.equal(getDDCCode('709.2 History, geographic treatment, and biography of artists'), '709.2');
  assert.equal(getDDCCode('040 Unassigned'), '040');
});

test('uses prefixes for the library collection sections', () => {
  assert.equal(getCollectionTypePrefix('Filipiniana'), 'F');
  assert.equal(getCollectionTypePrefix("Children's"), 'CH');
  assert.equal(getCollectionTypePrefix('Reference & General'), 'RG');
  assert.equal(getCollectionTypePrefix('Information Technology'), 'IT');
});
