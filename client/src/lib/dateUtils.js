/**
 * Date & calendar utilities shared across Dashboard, MiniCalendar, Habit Tracker, and Reflections.
 */

/**
 * Returns true if the given 4-digit year is a leap year.
 */
export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns the exact number of days in a month (month is 1-indexed: 1 = Jan, 12 = Dec).
 */
export function getDaysInMonth(year, month) {
  if (month < 1 || month > 12) {
    throw new RangeError(`Month must be between 1 and 12, received ${month}`);
  }
  return new Date(year, month, 0).getDate();
}

/**
 * Returns an array [1, 2, ..., daysInMonth] for building monthly habit tables.
 */
export function getMonthDayNumbers(year, month) {
  const count = getDaysInMonth(year, month);
  return Array.from({ length: count }, (_, idx) => idx + 1);
}

/**
 * Formats a Date (or year/month/day) as YYYY-MM-DD in local time (avoiding UTC drift).
 */
export function toDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats a (year, month, day) tuple (month 1-indexed) into YYYY-MM-DD.
 */
export function formatDateKey(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Checks if a YYYY-MM-DD date key is strictly in the future compared to today (local).
 */
export function isFutureDateKey(dateKey, today = new Date()) {
  return dateKey > toDateKey(today);
}

/**
 * Returns month name (e.g., "December").
 */
export function getMonthName(month, locale = 'en-US') {
  return new Date(2026, month - 1, 1).toLocaleString(locale, { month: 'long' });
}

/**
 * Formats a Date into a readable header date, e.g., "Mon, Dec 21, 2026".
 */
export function formatDisplayDate(date = new Date(), locale = 'en-US') {
  return date.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
