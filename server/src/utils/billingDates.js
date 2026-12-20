export const BILLING_CYCLES = Object.freeze(['weekly', 'monthly', 'quarterly', 'yearly']);

const ISO_DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Determine whether a Gregorian year is a leap year.
 */
export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Return the number of days in a given month (1-indexed: 1 = Jan, 12 = Dec).
 */
export function daysInMonth(year, month) {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

/**
 * Extract pure UTC calendar parts from a Date or ISO date string.
 * Throws if the input does not represent a valid calendar date.
 */
export function toUTCDateParts(input) {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    const dateOnlyMatch = ISO_DATE_ONLY_REGEX.exec(trimmed);
    if (dateOnlyMatch) {
      const year = Number.parseInt(dateOnlyMatch[1], 10);
      const month = Number.parseInt(dateOnlyMatch[2], 10);
      const day = Number.parseInt(dateOnlyMatch[3], 10);
      if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
        throw new RangeError(`Invalid calendar date: ${trimmed}`);
      }
      return { year, month, day };
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      throw new RangeError(`Invalid date string: ${trimmed}`);
    }
    return {
      year: parsed.getUTCFullYear(),
      month: parsed.getUTCMonth() + 1,
      day: parsed.getUTCDate(),
    };
  }

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new RangeError('Invalid Date instance');
    }
    return {
      year: input.getUTCFullYear(),
      month: input.getUTCMonth() + 1,
      day: input.getUTCDate(),
    };
  }

  throw new TypeError('Date input must be a Date instance or ISO date string');
}

/**
 * Build a Date normalized to UTC midnight from 1-indexed year/month/day.
 */
export function fromUTCDateParts({ year, month, day }) {
  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
}

/**
 * Normalize a Date or ISO string to UTC midnight (YYYY-MM-DDT00:00:00.000Z).
 */
export function normalizeToUTCDate(input) {
  return fromUTCDateParts(toUTCDateParts(input));
}

/**
 * Format a Date or date-like input as a YYYY-MM-DD string in UTC.
 */
export function formatUTCDateOnly(input) {
  const { year, month, day } = toUTCDateParts(input);
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${String(year).padStart(4, '0')}-${mm}-${dd}`;
}

/**
 * Return today's UTC midnight Date (or the UTC midnight of a provided reference).
 */
export function getUTCToday(referenceDate = new Date()) {
  return normalizeToUTCDate(referenceDate);
}

/**
 * Add whole months to UTC calendar parts, clamping day to the target month length.
 * Preserving anchorDay prevents month-end drift (e.g. Jan 31 -> Feb 28 -> Mar 31).
 */
export function addMonthsUTC(parts, monthsToAdd, anchorDay = parts.day) {
  const zeroIndexedMonth = parts.month - 1 + monthsToAdd;
  const targetYear = parts.year + Math.floor(zeroIndexedMonth / 12);
  const targetMonth = ((zeroIndexedMonth % 12) + 12) % 12 + 1;
  const maxDay = daysInMonth(targetYear, targetMonth);
  const targetDay = Math.min(anchorDay, maxDay);
  return {
    year: targetYear,
    month: targetMonth,
    day: targetDay,
  };
}

/**
 * Add one billing cycle to a date in pure UTC arithmetic.
 * Optional anchorDay preserves original month-end / Feb-29 intent across repeated steps.
 */
export function addBillingCycle(dateInput, billingCycle, anchorDay = undefined) {
  const parts = toUTCDateParts(dateInput);
  const effectiveAnchor = anchorDay ?? parts.day;

  switch (billingCycle) {
    case 'weekly': {
      const utcMs = Date.UTC(parts.year, parts.month - 1, parts.day + 7, 0, 0, 0, 0);
      return new Date(utcMs);
    }
    case 'monthly': {
      return fromUTCDateParts(addMonthsUTC(parts, 1, effectiveAnchor));
    }
    case 'quarterly': {
      return fromUTCDateParts(addMonthsUTC(parts, 3, effectiveAnchor));
    }
    case 'yearly': {
      return fromUTCDateParts(addMonthsUTC(parts, 12, effectiveAnchor));
    }
    default:
      throw new RangeError(`Unsupported billing cycle: ${billingCycle}`);
  }
}

/**
 * Calculate the next billing date strictly from startDate and billingCycle
 * relative to referenceDate (defaults to today UTC).
 *
 * Rules:
 * - If startDate is in the future (startDate > referenceDate), return startDate.
 * - If startDate is on or before referenceDate, step forward from startDate
 *   preserving the original start day (anchorDay) until candidate > referenceDate.
 *
 * Note: This helper is invoked explicitly on create/recalculate — never on dashboard reads.
 */
export function calculateNextBillingDate(startDateInput, billingCycle, referenceDateInput = new Date()) {
  if (!BILLING_CYCLES.includes(billingCycle)) {
    throw new RangeError(`Unsupported billing cycle: ${billingCycle}`);
  }

  const startParts = toUTCDateParts(startDateInput);
  const startUTC = fromUTCDateParts(startParts);
  const referenceUTC = normalizeToUTCDate(referenceDateInput);

  if (startUTC.getTime() > referenceUTC.getTime()) {
    return startUTC;
  }

  const anchorDay = startParts.day;
  const startMs = startUTC.getTime();
  const refMs = referenceUTC.getTime();

  if (billingCycle === 'weekly') {
    const msPerWeek = 7 * 24 * 60 * 60 * 1000;
    const weeksElapsed = Math.floor((refMs - startMs) / msPerWeek) + 1;
    return new Date(startMs + weeksElapsed * msPerWeek);
  }

  const monthsPerCycle = billingCycle === 'monthly' ? 1 : billingCycle === 'quarterly' ? 3 : 12;
  const refParts = toUTCDateParts(referenceUTC);
  const approxMonthsDiff = (refParts.year - startParts.year) * 12 + (refParts.month - startParts.month);
  let cycles = Math.max(1, Math.floor(approxMonthsDiff / monthsPerCycle));

  let candidate = fromUTCDateParts(addMonthsUTC(startParts, cycles * monthsPerCycle, anchorDay));
  while (candidate.getTime() <= refMs) {
    cycles += 1;
    candidate = fromUTCDateParts(addMonthsUTC(startParts, cycles * monthsPerCycle, anchorDay));
  }

  return candidate;
}

/**
 * Compute whole UTC calendar days between two dates (target - base).
 */
export function diffUTCDays(targetInput, baseInput = new Date()) {
  const targetMs = normalizeToUTCDate(targetInput).getTime();
  const baseMs = normalizeToUTCDate(baseInput).getTime();
  return Math.round((targetMs - baseMs) / (24 * 60 * 60 * 1000));
}

/**
 * Add whole calendar days in UTC to a date.
 */
export function addUTCDays(dateInput, days) {
  const parts = toUTCDateParts(dateInput);
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days, 0, 0, 0, 0));
}

/**
 * Return true if the input string is a valid YYYY-MM-DD calendar date.
 */
export function isValidISODateOnly(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_ONLY_REGEX.exec(value.trim());
  if (!match) return false;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > daysInMonth(year, month)) return false;
  return true;
}
