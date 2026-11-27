const Match = require('../models/Match');
const Setting = require('../models/Setting');
const httpError = require('../utils/httpError');
const { isPredictionOpen } = require('../utils/predictionWindow');
const { isValidMatchDay } = require('../utils/validation');

async function getContest(req, res) {
  const { day } = req.query;
  if (!isValidMatchDay(day)) {
    throw httpError(400, 'Datum mora biti u formatu GGGG-MM-DD.');
  }

  const setting = await Setting.findById('contest').lean();
  const predictionsCloseMinutes = setting?.predictionsCloseMinutes ?? 60;
  const now = new Date();
  const matches = await Match.find({
    matchDay: day,
    startsAt: { $gt: now }
  }).sort({ startsAt: 1 }).lean();

  res.json({
    day,
    predictionsCloseMinutes,
    matches: matches.map(match => ({
      ...match,
      predictionOpen: isPredictionOpen(match.startsAt, predictionsCloseMinutes, now)
    }))
  });
}

module.exports = { getContest };
