const { randomInt } = require('node:crypto');
const Match = require('../models/Match');
const Participant = require('../models/Participant');
const Setting = require('../models/Setting');
const WinnerDraw = require('../models/WinnerDraw');
const getMatchResult = require('../services/getMatchResult');
const scorePredictions = require('../services/scorePredictions');
const httpError = require('../utils/httpError');
const isMatchEntryLocked = require('../utils/matchEntryLock');
const hasMatchStarted = require('../utils/matchStarted');
const { isValidMatchDay, isValidScore } = require('../utils/validation');

const MAX_MATCHES_PER_DAY = 10;

function validateMatchDetails(body) {
  const { homeTeam, awayTeam, startsAt } = body;
  const parsedStart = typeof startsAt === 'string' ? new Date(startsAt) : new Date(NaN);
  if (
    typeof homeTeam !== 'string' ||
    typeof awayTeam !== 'string' ||
    !homeTeam.trim() ||
    !awayTeam.trim() ||
    homeTeam.trim().length > 80 ||
    awayTeam.trim().length > 80 ||
    Number.isNaN(parsedStart.getTime())
  ) {
    throw httpError(400, 'Unesite nazive obje ekipe i ispravno vrijeme početka.');
  }
  return { homeTeam: homeTeam.trim(), awayTeam: awayTeam.trim(), startsAt: parsedStart };
}

async function getSettings(req, res) {
  const setting = await Setting.findById('contest').lean();
  res.json({ predictionsCloseMinutes: setting?.predictionsCloseMinutes ?? 60 });
}

async function updateSettings(req, res) {
  const { predictionsCloseMinutes } = req.body;
  if (!Number.isInteger(predictionsCloseMinutes) || predictionsCloseMinutes < 0 || predictionsCloseMinutes > 1440) {
    throw httpError(400, 'Vrijeme zatvaranja mora biti cijeli broj od 0 do 1440 minuta.');
  }
  const setting = await Setting.findByIdAndUpdate(
    'contest',
    { $set: { predictionsCloseMinutes } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).lean();
  res.json({ predictionsCloseMinutes: setting.predictionsCloseMinutes });
}

async function getMatches(req, res) {
  const { day } = req.query;
  if (!isValidMatchDay(day)) {
    throw httpError(400, 'Datum mora biti u formatu GGGG-MM-DD.');
  }
  const matches = await Match.find({ matchDay: day }).sort({ startsAt: 1 }).lean();
  res.json({
    matches,
    entryLocked: matches.length > 0 && isMatchEntryLocked(matches[matches.length - 1].startsAt)
  });
}

async function createMatch(req, res) {
  const { day } = req.body;
  if (!isValidMatchDay(day)) {
    throw httpError(400, 'Datum utakmice nije ispravan.');
  }
  const details = validateMatchDetails(req.body);
  const matchCount = await Match.countDocuments({ matchDay: day });
  if (matchCount >= MAX_MATCHES_PER_DAY) {
    throw httpError(409, 'Za jedan dan moguće je unijeti najviše 10 utakmica.');
  }
  if (details.startsAt <= new Date()) {
    throw httpError(400, 'Početak nove utakmice mora biti u budućnosti.');
  }
  const latestMatch = await Match.findOne({ matchDay: day })
    .sort({ startsAt: -1 })
    .select('startsAt')
    .lean();
  if (latestMatch && isMatchEntryLocked(latestMatch.startsAt)) {
    throw httpError(409, 'Unos utakmica je zaključan jer je počela najkasnija utakmica.');
  }

  const match = await Match.create({ matchDay: day, ...details });
  res.status(201).json(match);
}

async function updateMatch(req, res) {
  const match = await Match.findById(req.params.id);
  if (!match) throw httpError(404, 'Utakmica nije pronađena.');
  if (hasMatchStarted(match.startsAt)) {
    throw httpError(409, 'Podatke utakmice nije moguće mijenjati nakon početka.');
  }
  if (req.body.startsAt && await Participant.exists({ matchDay: match.matchDay })) {
    throw httpError(409, 'Vrijeme utakmice nije moguće mijenjati nakon što su prognoze započele.');
  }
  const details = validateMatchDetails({ ...match.toObject(), ...req.body });
  if (details.startsAt <= new Date()) {
    throw httpError(400, 'Početak utakmice mora biti u budućnosti.');
  }
  match.homeTeam = details.homeTeam;
  match.awayTeam = details.awayTeam;
  match.startsAt = details.startsAt;
  await match.save();
  res.json(match);
}

async function deleteMatch(req, res) {
  const match = await Match.findById(req.params.id);
  if (!match) throw httpError(404, 'Utakmica nije pronađena.');
  const hasStarted = hasMatchStarted(match.startsAt);
  const participantsWithPrediction = await Participant.find({
    matchDay: match.matchDay,
    'predictions.matchId': match._id
  }).select('_id').lean();

  if (!hasStarted && participantsWithPrediction.length > 0) {
    throw httpError(409, 'Utakmicu nije moguće obrisati nakon zaprimljenih prognoza.');
  }
  if (hasStarted && !match.result) {
    throw httpError(409, 'Odigranu utakmicu moguće je ukloniti nakon unosa stvarnog rezultata.');
  }
  if (hasStarted && participantsWithPrediction.length > 0) {
    const participantIds = participantsWithPrediction.map(participant => participant._id);
    await Participant.updateMany(
      { _id: { $in: participantIds } },
      { $pull: { predictions: { matchId: match._id } } }
    );
    await Participant.deleteMany({
      _id: { $in: participantIds },
      predictions: { $size: 0 }
    });
  }
  await match.deleteOne();
  const remainingMatches = await Match.countDocuments({ matchDay: match.matchDay });
  if (remainingMatches === 0) {
    await WinnerDraw.deleteOne({ matchDay: match.matchDay });
  }
  res.json({
    message: hasStarted
      ? 'Odigrana utakmica i pripadajuće prognoze su uklonjene.'
      : 'Utakmica je obrisana.',
    removedPredictions: hasStarted ? participantsWithPrediction.length : 0
  });
}

async function updateResult(req, res) {
  const { home, away } = req.body;
  if (!isValidScore(home) || !isValidScore(away)) {
    throw httpError(400, 'Stvarni rezultat mora biti cijeli broj od 0 do 99.');
  }
  const match = await Match.findById(req.params.id);
  if (!match) throw httpError(404, 'Utakmica nije pronađena.');
  if (!hasMatchStarted(match.startsAt)) {
    throw httpError(409, 'Stvarni rezultat možete unijeti nakon početka utakmice.');
  }
  const updatedMatch = await Match.findOneAndUpdate(
    { _id: match._id, startsAt: { $lte: new Date() } },
    { $set: { result: { home, away } } },
    { new: true, runValidators: true }
  ).lean();
  if (!updatedMatch) {
    throw httpError(409, 'Stvarni rezultat možete unijeti nakon početka utakmice.');
  }
  res.json(updatedMatch);
}

async function updatePrediction(req, res) {
  const { participantId, matchId } = req.params;
  const { home, away } = req.body;
  if (!/^[a-f\d]{24}$/i.test(participantId) || !/^[a-f\d]{24}$/i.test(matchId)) {
    throw httpError(400, 'Identifikator sudionika ili utakmice nije ispravan.');
  }
  if (!isValidScore(home) || !isValidScore(away)) {
    throw httpError(400, 'Prognoza mora biti cijeli broj od 0 do 99.');
  }

  const participant = await Participant.findById(participantId);
  if (!participant) throw httpError(404, 'Sudionik nije pronađen.');
  const match = await Match.findOne({ _id: matchId, matchDay: participant.matchDay }).select('_id');
  if (!match) throw httpError(404, 'Utakmica nije pronađena za odabrani dan.');
  const prediction = participant.predictions.find(item => String(item.matchId) === matchId);
  if (!prediction) throw httpError(404, 'Prognoza za ovu utakmicu nije pronađena.');

  prediction.home = home;
  prediction.away = away;
  await participant.save();
  res.json({ message: 'Prognoza je ažurirana.' });
}

async function deletePrediction(req, res) {
  const { participantId, matchId } = req.params;
  if (!/^[a-f\d]{24}$/i.test(participantId) || !/^[a-f\d]{24}$/i.test(matchId)) {
    throw httpError(400, 'Identifikator sudionika ili utakmice nije ispravan.');
  }

  const participant = await Participant.findById(participantId);
  if (!participant) throw httpError(404, 'Sudionik nije pronađen.');
  const match = await Match.findOne({ _id: matchId, matchDay: participant.matchDay }).select('_id');
  if (!match) throw httpError(404, 'Utakmica nije pronađena za odabrani dan.');
  const predictionIndex = participant.predictions.findIndex(item => String(item.matchId) === matchId);
  if (predictionIndex === -1) throw httpError(404, 'Prognoza za ovu utakmicu nije pronađena.');

  participant.predictions.splice(predictionIndex, 1);
  if (participant.predictions.length === 0) {
    await participant.deleteOne();
    return res.json({ message: 'Prognoza i prijava sudionika su uklonjene.' });
  }

  await participant.save();
  return res.json({ message: 'Prognoza je uklonjena.' });
}

async function getLeaderboard(req, res) {
  const { day } = req.query;
  if (!isValidMatchDay(day)) {
    throw httpError(400, 'Datum mora biti u formatu GGGG-MM-DD.');
  }
  const [matches, participants, winnerDraw] = await Promise.all([
    Match.find({ matchDay: day }).sort({ startsAt: 1 }).lean(),
    Participant.find({ matchDay: day }).sort({ createdAt: 1 }).lean(),
    WinnerDraw.findOne({ matchDay: day }).lean()
  ]);
  const resultsComplete = matches.length > 0 && matches.every(match => getMatchResult(match) !== null);
  const scoredParticipants = participants
    .map(participant => scorePredictions(participant, matches))
    .sort((a, b) => b.correctCount - a.correctCount || new Date(a.submittedAt) - new Date(b.submittedAt));

  res.json({
    matchCount: matches.length,
    participantCount: scoredParticipants.length,
    resultsComplete,
    perfect: resultsComplete ? scoredParticipants.filter(user => user.perfect) : [],
    allMissed: resultsComplete ? scoredParticipants.filter(user => user.allMissed) : [],
    leaderboard: scoredParticipants,
    winner: winnerDraw
      ? {
          participantId: String(winnerDraw.participantId),
          email: winnerDraw.email,
          eligibleCount: winnerDraw.eligibleCount,
          drawnAt: winnerDraw.drawnAt
        }
      : null
  });
}

async function drawWinner(req, res) {
  const { day } = req.body;
  if (!isValidMatchDay(day)) {
    throw httpError(400, 'Datum mora biti u formatu GGGG-MM-DD.');
  }

  const existingDraw = await WinnerDraw.findOne({ matchDay: day }).lean();
  if (existingDraw) {
    return res.json({
      winner: {
        participantId: String(existingDraw.participantId),
        email: existingDraw.email,
        eligibleCount: existingDraw.eligibleCount,
        drawnAt: existingDraw.drawnAt
      }
    });
  }

  const [matches, participants] = await Promise.all([
    Match.find({ matchDay: day }).sort({ startsAt: 1 }).lean(),
    Participant.find({ matchDay: day }).sort({ createdAt: 1 }).lean()
  ]);
  const resultsComplete = matches.length > 0 && matches.every(match => getMatchResult(match) !== null);
  if (!resultsComplete) {
    throw httpError(409, 'Pobjednika je moguće izvući tek nakon unosa svih stvarnih rezultata.');
  }

  const eligibleParticipants = participants
    .map(participant => scorePredictions(participant, matches))
    .filter(participant => participant.perfect);
  if (eligibleParticipants.length === 0) {
    throw httpError(409, 'Nema sudionika koji su sve pogodili.');
  }

  const selected = eligibleParticipants[randomInt(eligibleParticipants.length)];
  const drawData = {
    matchDay: day,
    participantId: selected.participantId,
    email: selected.email,
    eligibleCount: eligibleParticipants.length
  };
  let winnerDraw;
  try {
    winnerDraw = await WinnerDraw.create(drawData);
  } catch (error) {
    if (error.code !== 11000) throw error;
    winnerDraw = await WinnerDraw.findOne({ matchDay: day }).lean();
    if (!winnerDraw) throw error;
  }

  return res.json({
    winner: {
      participantId: String(winnerDraw.participantId),
      email: winnerDraw.email,
      eligibleCount: winnerDraw.eligibleCount,
      drawnAt: winnerDraw.drawnAt
    }
  });
}

module.exports = {
  createMatch,
  drawWinner,
  deletePrediction,
  deleteMatch,
  getLeaderboard,
  getMatches,
  getSettings,
  updateMatch,
  updatePrediction,
  updateResult,
  updateSettings
};
