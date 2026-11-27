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

function query(rows) {
  return {
    sort() { return this; },
    lean: async () => rows
  };
}

test('draws and stores one eligible winner per day', async () => {
  const originalMethods = {
    matchFind: Match.find,
    participantFind: Participant.find,
    winnerFindOne: WinnerDraw.findOne,
    winnerCreate: WinnerDraw.create
  };
  const matchId = 'a'.repeat(24);
  const matches = [{
    _id: matchId,
    homeTeam: 'Home',
    awayTeam: 'Away',
    result: { home: 2, away: 1 }
  }];
  const participants = [
    { _id: 'b'.repeat(24), email: 'one@example.com', createdAt: new Date(), predictions: [{ matchId, home: 2, away: 1 }] },
    { _id: 'c'.repeat(24), email: 'two@example.com', createdAt: new Date(), predictions: [{ matchId, home: 2, away: 1 }] },
    { _id: 'd'.repeat(24), email: 'wrong@example.com', createdAt: new Date(), predictions: [{ matchId, home: 0, away: 0 }] }
  ];
  let savedDraw = null;
  let createCount = 0;
  let matchReadCount = 0;

  Match.find = () => {
    matchReadCount += 1;
    return query(matches);
  };
  Participant.find = () => query(participants);
  WinnerDraw.findOne = () => ({ lean: async () => savedDraw });
  WinnerDraw.create = async data => {
    createCount += 1;
    savedDraw = { ...data, drawnAt: new Date() };
    return savedDraw;
  };

  try {
    const firstResponse = createResponse();
    await adminController.drawWinner({ body: { day: '2026-11-27' } }, firstResponse);
    assert.ok(['one@example.com', 'two@example.com'].includes(firstResponse.body.winner.email));
    assert.equal(firstResponse.body.winner.eligibleCount, 2);

    const secondResponse = createResponse();
    await adminController.drawWinner({ body: { day: '2026-11-27' } }, secondResponse);
    assert.equal(secondResponse.body.winner.email, firstResponse.body.winner.email);
    assert.equal(createCount, 1);
    assert.equal(matchReadCount, 1);
  } finally {
    Match.find = originalMethods.matchFind;
    Participant.find = originalMethods.participantFind;
    WinnerDraw.findOne = originalMethods.winnerFindOne;
    WinnerDraw.create = originalMethods.winnerCreate;
  }
});

test('does not draw a winner until all actual results are entered', async () => {
  const originalMethods = {
    matchFind: Match.find,
    participantFind: Participant.find,
    winnerFindOne: WinnerDraw.findOne,
    winnerCreate: WinnerDraw.create
  };
  Match.find = () => query([{
    _id: 'a'.repeat(24),
    homeTeam: 'Home',
    awayTeam: 'Away',
    result: null
  }]);
  Participant.find = () => query([]);
  WinnerDraw.findOne = () => ({ lean: async () => null });

  try {
    await assert.rejects(
      adminController.drawWinner({ body: { day: '2026-11-27' } }, createResponse()),
      error => error.status === 409
    );
  } finally {
    Match.find = originalMethods.matchFind;
    Participant.find = originalMethods.participantFind;
    WinnerDraw.findOne = originalMethods.winnerFindOne;
    WinnerDraw.create = originalMethods.winnerCreate;
  }
});
