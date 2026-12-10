// utils/ddc.js
// Dewey Decimal Classification (DDC) utility for generating call numbers

/**
 * DDC Classification Mapping
 * Maps common book categories to their corresponding Dewey Decimal ranges
 */
const DDC_MAPPING = {
  'Science': '500',          // Natural Sciences & Mathematics (500-599)
  'Math': '510',             // Mathematics (510-519)
  'Filipino': '820',         // Literature - Tagalog/Filipino (820-899)
  'English': '820',          // Literature - English (820-899)
  'Fiction': '800',          // Literature - General (800-899)
  'History': '900',          // History & Geography (900-999)
  'Biography': '920',        // Biography (920-929)
  'Technology': '600',       // Technology (600-699)
  'Medicine': '610',         // Medicine & Health (610-619)
  'Philosophy': '100',       // Philosophy & Psychology (100-199)
  'Psychology': '150',       // Psychology (150-159)
  'Social Sciences': '300',  // Social Sciences (300-399)
  'Religion': '200',         // Religion (200-299)
  'Art': '700',              // Arts & Recreation (700-799)
  'Music': '780',            // Music (780-789)
  'Sports': '790',           // Sports & Recreation (790-799)
  'Default': '000'           // General Knowledge (000-099)
};

/**
 * Get DDC code for a category
 * @param {string} category - The book category
 * @returns {string} - The DDC code (e.g., '500', '510', etc.)
 */
const getDDCCode = (category) => {
  if (!category) return DDC_MAPPING.Default;
  
  const trimmedCategory = category.trim();
  
  // Check for exact match first
  if (DDC_MAPPING[trimmedCategory]) {
    return DDC_MAPPING[trimmedCategory];
  }
  
  // Check for partial match (case-insensitive)
  const lowerCategory = trimmedCategory.toLowerCase();
  for (const [key, code] of Object.entries(DDC_MAPPING)) {
    if (key.toLowerCase().includes(lowerCategory) || lowerCategory.includes(key.toLowerCase())) {
      return code;
    }
  }
  
  return DDC_MAPPING.Default;
};

/**
 * Get author initials from author name
 * @param {string} author - The author name
 * @returns {string} - Initials (e.g., 'JK' for 'John King')
 */
const getAuthorInitials = (author) => {
  if (!author) return 'XX';
  
  const names = author.trim().split(/\s+/);
  if (names.length === 0) return 'XX';
  
  // Get first initial of first name and first initial of last name
  const firstInitial = names[0].charAt(0).toUpperCase();
  const lastInitial = names[names.length - 1].charAt(0).toUpperCase();
  
  return `${firstInitial}${lastInitial}`;
};

/**
 * Generate a DDC-formatted call number
 * Format: DDD-AAA-NNNN
 * - DDD: Dewey Decimal Classification code (e.g., 500 for Science)
 * - AAA: Author initials (e.g., JKR for J.K. Rowling)
 * - NNNN: Unique sequence number to avoid duplicates
 * 
 * @param {string} category - The book category
 * @param {string} author - The author name
 * @param {number} sequenceNumber - A unique sequence number (optional)
 * @returns {string} - The generated call number (e.g., '500-JKR-0001')
 */
const generateCallNumber = (category, author, sequenceNumber = 1) => {
  const ddcCode = getDDCCode(category);
  const authorInitials = getAuthorInitials(author);
  const sequence = String(sequenceNumber).padStart(4, '0');
  
  return `${ddcCode}-${authorInitials}-${sequence}`;
};

const cutterSanbornTable = require('../../src/data/cutterSanbornTable.json');
const normalizedCutterTable = new Map(
  Object.entries(cutterSanbornTable).map(([key, value]) => [
    key.toLowerCase().replace(/[^a-z]/gi, ''),
    value
  ])
);

const CUTTER_TABLE = {
  'a': '1', 'b': '2', 'c': '3', 'd': '4', 'e': '5',
  'f': '6', 'g': '7', 'h': '8', 'i': '9', 'j': '1',
  'k': '2', 'l': '3', 'm': '4', 'n': '5', 'o': '6',
  'p': '7', 'q': '8', 'r': '9', 's': '1', 't': '2',
  'u': '3', 'v': '4', 'w': '5', 'x': '6', 'y': '7',
  'z': '8'
};

/**
 * Get author's last name as Cutter number
 * Format: First letter + numeric codes for remaining letters
 * Example: Reyes → R33 (R + e[5] + y[7], simplified)
 * 
 * @param {string} author - The author name
 * @returns {string} - Cutter number (e.g., 'R33' for Reyes)
 */
const getAuthorCutter = (author) => {
  if (!author) return 'UNK';

  const trimmedAuthor = author.trim();
  if (!trimmedAuthor) return 'UNK';

  const authorWords = trimmedAuthor.replace(/[,.]/g, '').trim().split(/\s+/);
  let surnamePart = trimmedAuthor.includes(',')
    ? trimmedAuthor.split(',')[0]
    : authorWords.pop() || '';
  if (!trimmedAuthor.includes(',')) {
    const compoundStarts = ['dela', 'de la', 'del', 'san', 'santa', 'mac', 'mc'];
    const normalizedWords = authorWords.map(word => word.toLowerCase());
    for (const start of compoundStarts) {
      const startWords = start.split(' ');
      const startIndex = normalizedWords.length - startWords.length;
      if (startIndex >= 0 && normalizedWords.slice(startIndex).join(' ') === start) {
        surnamePart = [...authorWords.slice(startIndex), surnamePart].join('');
        break;
      }
    }
  }
  const lastName = surnamePart.toLowerCase().replace(/[^a-z]/gi, '');
  if (lastName.length === 0) return 'UNK';

  const firstLetter = lastName.charAt(0).toUpperCase();
  const isVowel = 'AEIOU'.includes(firstLetter);
  const prefixLength = isVowel ? 2 : 1;
  const cutterPrefix = lastName.substring(0, prefixLength);

  for (let i = Math.min(lastName.length, 20); i >= prefixLength; i--) {
    const searchPrefix = lastName.substring(0, i);
    const cutterNumber = normalizedCutterTable.get(searchPrefix);
    if (cutterNumber !== undefined) {
      return `${cutterPrefix.toUpperCase()}${cutterNumber}`;
    }
  }

  return `${cutterPrefix.toUpperCase()}000`;
};

/**
 * Get a book title Cutter number.
 * Initial articles are ignored, and the first significant word is used.
 */
const getTitleCutter = (title) => {
  if (!title) return 'UNT';

  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'UNT';

  let titleWord = words[0].toLowerCase();
  if (['a', 'an', 'the'].includes(titleWord.replace(/[^a-z]/gi, '')) && words.length > 1) {
    titleWord = words[1].toLowerCase();
  }

  titleWord = titleWord.replace(/[^a-z]/gi, '');
  if (!titleWord) return 'UNT';

  const firstLetter = titleWord.charAt(0).toUpperCase();
  let cutterNumbers = '';

  if (titleWord.length > 1) {
    cutterNumbers += CUTTER_TABLE[titleWord.charAt(1)] || '0';
  }
  if (titleWord.length > 2) {
    cutterNumbers += CUTTER_TABLE[titleWord.charAt(2)] || '0';
  }

  if (cutterNumbers === '') cutterNumbers = '1';
  return `${firstLetter}${cutterNumbers}`;
};

/**
 * Get collection type prefix
 * @param {string} collectionType - The collection type
 * @returns {string} - The prefix (F, R, C)
 */
const getCollectionTypePrefix = (collectionType) => {
  const prefixMap = {
    'Filipiniana': 'F',
    'Reference': 'R',
    'Circulation': 'C'
  };
  
  return prefixMap[collectionType] || 'C';
};

/**
 * Generate a library call number in the format: PREFIX.DDC-AUTHOR-CUTTER-TITLE-CUTTER-YEAR
 * Format: Prefix.DDD-CCC-TTT-YYYY
 * - Prefix: Collection type (F=Filipiniana, R=Reference, C=Circulation)
 * - DDD: Dewey Decimal Classification code (e.g., 500 for Science)
 * - CCC: Cutter number (e.g., R33 for Reyes - first letter + numeric codes)
 * - YYYY: Publication year
 * 
 * @param {string} collectionType - The collection type (Filipiniana, Reference, Circulation)
 * @param {string} subject - The book subject/category
 * @param {string} author - The author name
 * @param {string} title - The book title
 * @param {number} year - The publication year
 * @returns {string} - The generated call number (e.g., 'F.500-R33-H32-2020')
 */
const generateLibraryCallNumber = (collectionType, subject, author, title, year) => {
  const prefix = getCollectionTypePrefix(collectionType);
  const ddcCode = getDDCCode(subject);
  const authorCutter = getAuthorCutter(author);
  const titleCutter = getTitleCutter(title);
  const publishYear = year || new Date().getFullYear();
  
  return `${prefix}.${ddcCode}-${authorCutter}-${titleCutter}-${publishYear}`;
};

module.exports = {
  DDC_MAPPING,
  getDDCCode,
  getAuthorInitials,
  getAuthorCutter,
  getTitleCutter,
  getCollectionTypePrefix,
  generateCallNumber,
  generateLibraryCallNumber
};
