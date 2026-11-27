const Match = require('../models/Match');
const Participant = require('../models/Participant');
const Setting = require('../models/Setting');
const httpError = require('../utils/httpError');
const { getPredictionCutoff } = require('../utils/predictionWindow');
const {
  isValidEmail,
  isValidMatchDay,
  isValidScore,
  normalizeEmail
} = require('../utils/validation');

async function submitPredictions(req, res) {
  const { day, email, predictions } = req.body;
  if (!isValidMatchDay(day)) {
    throw httpError(400, 'Odabrani datum nije ispravan.');
  }
  if (!isValidEmail(email)) {
    throw httpError(400, 'Unesite ispravnu email adresu.');
  }
  if (!Array.isArray(predictions) || predictions.length < 1 || predictions.length > 10) {
    throw httpError(400, 'Prognozirajte sve ponuđene utakmice.');
  }
  if (predictions.some(prediction =>
    !prediction ||
    typeof prediction.matchId !== 'string' ||
    !/^[a-f\d]{24}$/i.test(prediction.matchId) ||
    !isValidScore(prediction.home) ||
    !isValidScore(prediction.away)
  )) {
    throw httpError(400, 'Rezultati moraju biti cijeli brojevi od 0 do 99.');
  }

  const uniqueIds = new Set(predictions.map(prediction => prediction.matchId));
  if (uniqueIds.size !== predictions.length) {
    throw httpError(400, 'Svaka utakmica može imati samo jednu prognozu.');
  }

  const normalizedEmail = normalizeEmail(email);
  if (await Participant.exists({ matchDay: day, email: normalizedEmail })) {
    throw httpError(409, 'Ova email adresa već je sudjelovala u današnjoj igri.');
  }

  const setting = await Setting.findById('contest').lean();
  const now = new Date();
  const openMatches = await Match.find({
    matchDay: day,
    startsAt: { $gt: getPredictionCutoff(setting?.predictionsCloseMinutes ?? 60, now) }
  }).select('_id').lean();

  const openIds = new Set(openMatches.map(match => String(match._id)));
  if (
    openIds.size !== predictions.length ||
    predictions.some(prediction => !openIds.has(prediction.matchId))
  ) {
    throw httpError(409, 'Ponuda se promijenila ili je zatvorena. Osvježite stranicu.');
  }

  try {
    const participant = await Participant.create({
      matchDay: day,
      email: normalizedEmail,
      predictions: predictions.map(prediction => ({
        matchId: prediction.matchId,
        home: prediction.home,
        away: prediction.away
      }))
    });
    res.status(201).json({ message: 'Prognoze su uspješno spremljene.', id: participant.id });
  } catch (error) {
    if (error.code === 11000) {
      throw httpError(409, 'Ova email adresa već je sudjelovala u današnjoj igri.');
    }
    throw error;
  }
}

module.exports = { submitPredictions };
