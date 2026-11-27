const test = require('node:test');
const assert = require('node:assert/strict');
const adminController = require('../controllers/adminController');
const Match = require('../models/Match');
const Participant = require('../models/Participant');

const participantId = 'a'.repeat(24);
const matchId = 'b'.repeat(24);

function createResponse() {
  return {
    body: null,
    json(body) {
      this.body = body;
      return this;
    }
  };
}

function mockMatchLookup() {
  return {
    select: async () => ({ _id: matchId })
  };
}

test('removing one prediction keeps the participant and their other predictions', async () => {
  const originalFindById = Participant.findById;
  const originalFindOne = Match.findOne;
  let saved = false;
  let deleted = false;
  const participant = {
    matchDay: '2026-11-27',
    predictions: [
      { matchId, home: 2, away: 1 },
      { matchId: 'c'.repeat(24), home: 1, away: 0 }
    ],
    save: async () => { saved = true; },
    deleteOne: async () => { deleted = true; }
  };
  Participant.findById = async () => participant;
  Match.findOne = mockMatchLookup;

  try {
    const response = createResponse();
    await adminController.deletePrediction({ params: { participantId, matchId } }, response);

    assert.equal(saved, true);
    assert.equal(deleted, false);
    assert.equal(participant.predictions.length, 1);
    assert.equal(String(participant.predictions[0].matchId), 'c'.repeat(24));
    assert.equal(response.body.message, 'Prognoza je uklonjena.');
  } finally {
    Participant.findById = originalFindById;
    Match.findOne = originalFindOne;
  }
});

test('removing the final prediction also removes the participant entry', async () => {
  const originalFindById = Participant.findById;
  const originalFindOne = Match.findOne;
  let deleted = false;
  const participant = {
    matchDay: '2026-11-27',
    predictions: [{ matchId, home: 2, away: 1 }],
    save: async () => assert.fail('An empty participant must not be saved'),
    deleteOne: async () => { deleted = true; }
  };
  Participant.findById = async () => participant;
  Match.findOne = mockMatchLookup;

  try {
    const response = createResponse();
    await adminController.deletePrediction({ params: { participantId, matchId } }, response);

    assert.equal(deleted, true);
    assert.equal(response.body.message, 'Prognoza i prijava sudionika su uklonjene.');
  } finally {
    Participant.findById = originalFindById;
    Match.findOne = originalFindOne;
  }
});
