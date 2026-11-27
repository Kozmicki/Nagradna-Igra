function getPredictionCutoff(closeMinutes, now = new Date()) {
  return new Date(now.getTime() + closeMinutes * 60 * 1000);
}

function isPredictionOpen(startsAt, closeMinutes, now = new Date()) {
  return new Date(startsAt) > getPredictionCutoff(closeMinutes, now);
}

module.exports = { getPredictionCutoff, isPredictionOpen };
