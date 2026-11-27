const test = require('node:test');
const assert = require('node:assert/strict');
const { isValidEmail, isValidMatchDay, isValidScore, normalizeEmail } = require('../utils/validation');

test('validates calendar dates rather than only their string shape', () => {
  assert.equal(isValidMatchDay('2026-02-28'), true);
  assert.equal(isValidMatchDay('2026-02-30'), false);
  assert.equal(isValidMatchDay('26-02-28'), false);
});

test('validates and normalizes participant email addresses', () => {
  assert.equal(isValidEmail('  Igra@example.com '), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(normalizeEmail('  Igra@example.com '), 'igra@example.com');
});

test('accepts only whole-number scores from 0 to 99', () => {
  assert.equal(isValidScore(0), true);
  assert.equal(isValidScore(99), true);
  assert.equal(isValidScore(-1), false);
  assert.equal(isValidScore(1.5), false);
  assert.equal(isValidScore('2'), false);
});
