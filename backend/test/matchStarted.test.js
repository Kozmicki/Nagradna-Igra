const test = require('node:test');
const assert = require('node:assert/strict');
const hasMatchStarted = require('../utils/matchStarted');

test('allows actual results starting at kickoff, but not earlier', () => {
  const now = new Date('2026-11-27T18:00:00Z');

  assert.equal(hasMatchStarted('2026-11-27T18:00:01Z', now), false);
  assert.equal(hasMatchStarted('2026-11-27T18:00:00Z', now), true);
  assert.equal(hasMatchStarted('2026-11-27T17:59:59Z', now), true);
});
