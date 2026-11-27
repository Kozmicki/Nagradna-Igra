const test = require('node:test');
const assert = require('node:assert/strict');
const adminController = require('../controllers/adminController');
const Match = require('../models/Match');
const Participant = require('../models/Participant');
const WinnerDraw = require('../models/WinnerDraw');

function createResponse() {
  return {
    body: null,
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('a saved actual result is immediately available to the participant ranking', async () => {
  const originalMethods = {
    findById: Match.findById,
    findOneAndUpdate: Match.findOneAndUpdate,
    find: Match.find,
    findParticipants: Participant.find,
    findWinnerDraw: WinnerDraw.findOne
  };
  const matchId = 'd'.repeat(24);
  const match = {
    _id: matchId,
    matchDay: '2026-11-27',
    homeTeam: 'Home',
    awayTeam: 'Away',
    startsAt: new Date(Date.now() - 60_000),
    result: null
  };
  const participant = {
    _id: 'e'.repeat(24),
    email: 'fan@example.com',
    createdAt: new Date(),
    predictions: [{ matchId, home: 2, away: 1 }]
  };

  Match.findById = async () => match;
  Match.findOneAndUpdate = (filter, update, options) => {
    assert.equal(filter._id, matchId);
    assert.ok(filter.startsAt.$lte instanceof Date);
    assert.deepEqual(update.$set.result, { home: 2, away: 1 });
    assert.equal(options.new, true);
    return {
      lean: async () => {
        match.result = update.$set.result;
        return match;
      }
    };
  };
  Match.find = () => ({
    sort() { return this; },
    lean: async () => [match]
  });
  Participant.find = () => ({
    sort() { return this; },
    lean: async () => [participant]
  });
  WinnerDraw.findOne = () => ({ lean: async () => null });

  try {
    const resultResponse = createResponse();
    await adminController.updateResult({
      params: { id: matchId },
      body: { home: 2, away: 1 }
    }, resultResponse);

    const leaderboardResponse = createResponse();
    await adminController.getLeaderboard({
      query: { day: '2026-11-27' }
    }, leaderboardResponse);

    assert.deepEqual(resultResponse.body.result, { home: 2, away: 1 });
    assert.equal(leaderboardResponse.body.leaderboard[0].correctCount, 1);
    assert.equal(leaderboardResponse.body.leaderboard[0].comparisons[0].correct, true);
    assert.deepEqual(leaderboardResponse.body.leaderboard[0].comparisons[0].result, { home: 2, away: 1 });
  } finally {
    Match.findById = originalMethods.findById;
    Match.findOneAndUpdate = originalMethods.findOneAndUpdate;
    Match.find = originalMethods.find;
    Participant.find = originalMethods.findParticipants;
    WinnerDraw.findOne = originalMethods.findWinnerDraw;
  }
});
