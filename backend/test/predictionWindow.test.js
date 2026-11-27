const test = require('node:test');
const assert = require('node:assert/strict');
const { isPredictionOpen } = require('../utils/predictionWindow');

test('marks every not-yet-started fixture separately from its prediction cutoff', () => {
  const now = new Date('2026-11-27T15:00:00Z');

  assert.equal(isPredictionOpen('2026-11-27T15:59:59Z', 60, now), false);
  assert.equal(isPredictionOpen('2026-11-27T16:00:00Z', 60, now), false);
  assert.equal(isPredictionOpen('2026-11-27T16:00:01Z', 60, now), true);
});
