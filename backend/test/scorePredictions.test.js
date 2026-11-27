const test = require('node:test');
const assert = require('node:assert/strict');
const scorePredictions = require('../services/scorePredictions');

test('compares exact predicted scores and leaves unreported results pending', () => {
  const participant = {
    _id: 'participant-1',
    email: 'fan@example.com',
    createdAt: new Date('2026-11-27T12:00:00Z'),
    predictions: [
      { matchId: 'match-1', home: 2, away: 1 },
      { matchId: 'match-2', home: 1, away: 0 }
    ]
  };
  const matches = [
    { _id: 'match-1', homeTeam: 'Home A', awayTeam: 'Away A', result: { home: 2, away: 1 } },
    { _id: 'match-2', homeTeam: 'Home B', awayTeam: 'Away B', result: null }
  ];

  const score = scorePredictions(participant, matches);

  assert.equal(score.correctCount, 1);
  assert.equal(score.totalMatches, 2);
  assert.equal(score.resultsComplete, false);
  assert.equal(score.comparisons[0].correct, true);
  assert.equal(score.comparisons[1].correct, null);
});

test('reads persisted score values as numbers before comparing predictions', () => {
  const score = scorePredictions({
    _id: 'participant-legacy',
    email: 'fan@example.com',
    createdAt: new Date(),
    predictions: [{ matchId: 'match-1', home: 2, away: 1 }]
  }, [
    { _id: 'match-1', homeTeam: 'Home', awayTeam: 'Away', result: { home: '2', away: '1' } }
  ]);

  assert.equal(score.comparisons[0].correct, true);
  assert.deepEqual(score.comparisons[0].result, { home: 2, away: 1 });
});

test('does not count a correct winner as a correct exact score', () => {
  const score = scorePredictions({
    email: 'fan@example.com',
    createdAt: new Date(),
    predictions: [{ matchId: 'match-1', home: 2, away: 1 }]
  }, [
    { _id: 'match-1', homeTeam: 'Home', awayTeam: 'Away', result: { home: 3, away: 1 } }
  ]);

  assert.equal(score.correctCount, 0);
  assert.equal(score.comparisons[0].correct, false);
  assert.equal(score.perfect, false);
  assert.equal(score.allMissed, true);
});

test('recalculates the participant score when an admin-edited prediction changes', () => {
  const participant = {
    _id: 'participant-2',
    email: 'fan@example.com',
    createdAt: new Date(),
    predictions: [{ matchId: 'match-1', home: 2, away: 1 }]
  };
  const matches = [
    { _id: 'match-1', homeTeam: 'Home', awayTeam: 'Away', result: { home: 3, away: 1 } }
  ];

  assert.equal(scorePredictions(participant, matches).correctCount, 0);
  participant.predictions[0].home = 3;

  const updatedScore = scorePredictions(participant, matches);
  assert.equal(updatedScore.correctCount, 1);
  assert.equal(updatedScore.perfect, true);
});
