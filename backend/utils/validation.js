const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidMatchDay(value) {
  if (typeof value !== 'string' || !DAY_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValidEmail(value) {
  return typeof value === 'string' &&
    value.length <= 254 &&
    EMAIL_PATTERN.test(value.trim());
}

function isValidScore(value) {
  return Number.isInteger(value) && value >= 0 && value <= 99;
}

function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

module.exports = { isValidEmail, isValidMatchDay, isValidScore, normalizeEmail };
