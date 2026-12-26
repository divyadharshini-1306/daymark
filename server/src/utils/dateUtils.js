/**
 * Date & calendar utilities shared across backend controllers, analytics, and tests.
 */

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getDaysInMonth(year, month) {
  if (month < 1 || month > 12) {
    throw new RangeError(`Month must be between 1 and 12, received ${month}`);
  }
  return new Date(year, month, 0).getDate();
}

function toDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateKey(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function isValidDateKey(dateKey) {
  if (typeof dateKey !== 'string' || !DATE_KEY_REGEX.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  if (m < 1 || m > 12) return false;
  return d >= 1 && d <= getDaysInMonth(y, m);
}

function isFutureDateKey(dateKey, referenceDate = new Date()) {
  return dateKey > toDateKey(referenceDate);
}

function addDaysToDateKey(dateKey, days) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toDateKey(dt);
}

/**
 * Computes consecutive streak ending today (or yesterday if today isn't logged yet).
 */
function calculateStreak(completedDateKeys, todayKey = toDateKey()) {
  const set = new Set(completedDateKeys);
  let cursor = set.has(todayKey) ? todayKey : addDaysToDateKey(todayKey, -1);
  let streak = 0;

  while (set.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }
  return streak;
}

module.exports = {
  DATE_KEY_REGEX,
  isLeapYear,
  getDaysInMonth,
  toDateKey,
  formatDateKey,
  isValidDateKey,
  isFutureDateKey,
  addDaysToDateKey,
  calculateStreak,
};
