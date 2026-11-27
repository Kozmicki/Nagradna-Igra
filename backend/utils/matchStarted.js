function hasMatchStarted(startsAt, now = new Date()) {
  return new Date(startsAt) <= now;
}

module.exports = hasMatchStarted;
