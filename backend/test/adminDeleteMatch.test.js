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

test('removing a played match also removes its participants predictions', async () => {
  const originalMethods = {
    findById: Match.findById,
    countDocuments: Match.countDocuments,
    find: Participant.find,
    updateMany: Participant.updateMany,
    deleteMany: Participant.deleteMany,
    deleteWinnerDraw: WinnerDraw.deleteOne
  };
  let matchDeleted = false;
  let updateQuery;
  let updateOperation;
  let emptyParticipantsQuery;
  let winnerDrawDeleteQuery;

  Match.findById = async () => ({
    _id: 'match-id',
    matchDay: '2026-11-27',
    startsAt: new Date(Date.now() - 60_000),
    result: { home: 2, away: 1 },
    deleteOne: async () => { matchDeleted = true; }
  });
  Match.countDocuments = async query => {
    assert.deepEqual(query, { matchDay: '2026-11-27' });
    return 0;
  };
  Participant.find = () => ({
    select() { return this; },
    lean: async () => [{ _id: 'participant-1' }, { _id: 'participant-2' }]
  });
  Participant.updateMany = async (query, operation) => {
    updateQuery = query;
    updateOperation = operation;
  };
  Participant.deleteMany = async query => { emptyParticipantsQuery = query; };
  WinnerDraw.deleteOne = async query => { winnerDrawDeleteQuery = query; };

  try {
    const response = createResponse();
    await adminController.deleteMatch({ params: { id: 'match-id' } }, response);

    assert.deepEqual(updateQuery, { _id: { $in: ['participant-1', 'participant-2'] } });
    assert.deepEqual(updateOperation, { $pull: { predictions: { matchId: 'match-id' } } });
    assert.deepEqual(emptyParticipantsQuery, {
      _id: { $in: ['participant-1', 'participant-2'] },
      predictions: { $size: 0 }
    });
    assert.equal(matchDeleted, true);
    assert.equal(response.body.removedPredictions, 2);
    assert.deepEqual(winnerDrawDeleteQuery, { matchDay: '2026-11-27' });
  } finally {
    Match.findById = originalMethods.findById;
    Match.countDocuments = originalMethods.countDocuments;
    Participant.find = originalMethods.find;
    Participant.updateMany = originalMethods.updateMany;
    Participant.deleteMany = originalMethods.deleteMany;
    WinnerDraw.deleteOne = originalMethods.deleteWinnerDraw;
  }
});

test('keeps the winner draw while matches remain for the day', async () => {
  const originalMethods = {
    findById: Match.findById,
    countDocuments: Match.countDocuments,
    find: Participant.find,
    deleteWinnerDraw: WinnerDraw.deleteOne
  };
  let winnerDrawDeleted = false;

  Match.findById = async () => ({
    _id: 'match-id',
    matchDay: '2026-11-27',
    startsAt: new Date(Date.now() + 60_000),
    deleteOne: async () => {}
  });
  Match.countDocuments = async () => 1;
  Participant.find = () => ({
    select() { return this; },
    lean: async () => []
  });
  WinnerDraw.deleteOne = async () => { winnerDrawDeleted = true; };

  try {
    await adminController.deleteMatch({ params: { id: 'match-id' } }, createResponse());
    assert.equal(winnerDrawDeleted, false);
  } finally {
    Match.findById = originalMethods.findById;
    Match.countDocuments = originalMethods.countDocuments;
    Participant.find = originalMethods.find;
    WinnerDraw.deleteOne = originalMethods.deleteWinnerDraw;
  }
});
