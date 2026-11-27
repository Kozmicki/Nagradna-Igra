const getMatchResult = require('./getMatchResult');

function scorePredictions(participant, matches) {
  const matchesById = new Map(matches.map(match => [String(match._id), match]));
  const comparisons = participant.predictions.map(prediction => {
    const match = matchesById.get(String(prediction.matchId));
    if (!match) {
      throw new Error(`Predikcija referencira nepostojeću utakmicu: ${prediction.matchId}`);
    }

    const result = getMatchResult(match);
    const correct = result
      ? prediction.home === result.home && prediction.away === result.away
      : null;

    return {
      matchId: String(match._id),
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      prediction: { home: prediction.home, away: prediction.away },
      result,
      correct
    };
  });
  const correctCount = comparisons.filter(comparison => comparison.correct === true).length;
  const resultsComplete = comparisons.length > 0 &&
    comparisons.every(comparison => comparison.result !== null);

  return {
    participantId: String(participant._id),
    email: participant.email,
    submittedAt: participant.createdAt,
    correctCount,
    totalMatches: comparisons.length,
    resultsComplete,
    perfect: resultsComplete && correctCount === comparisons.length,
    allMissed: resultsComplete && correctCount === 0,
    comparisons
  };
}

module.exports = scorePredictions;
