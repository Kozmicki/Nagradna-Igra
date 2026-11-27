function isMatchEntryLocked(latestMatchStart, now = new Date()) {
  return latestMatchStart !== null &&
    latestMatchStart !== undefined &&
    new Date(latestMatchStart) <= now;
}

module.exports = isMatchEntryLocked;
