function getMatchResult(match) {
  if (!match?.result || match.result.home == null || match.result.away == null) {
    return null;
  }

  const home = Number(match.result.home);
  const away = Number(match.result.away);
  if (
    !Number.isInteger(home) ||
    !Number.isInteger(away) ||
    home < 0 ||
    away < 0 ||
    home > 99 ||
    away > 99
  ) {
    return null;
  }

  return { home, away };
}

module.exports = getMatchResult;
