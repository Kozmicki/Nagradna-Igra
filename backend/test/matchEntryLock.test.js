const test = require('node:test');
const assert = require('node:assert/strict');
const isMatchEntryLocked = require('../utils/matchEntryLock');

test('locks match entry at the latest match start, but not before it', () => {
  const now = new Date('2026-11-27T18:00:00Z');

  assert.equal(isMatchEntryLocked(null, now), false);
  assert.equal(isMatchEntryLocked(new Date('2026-11-27T18:01:00Z'), now), false);
  assert.equal(isMatchEntryLocked(new Date('2026-11-27T18:00:00Z'), now), true);
  assert.equal(isMatchEntryLocked(new Date('2026-11-27T17:59:00Z'), now), true);
});
