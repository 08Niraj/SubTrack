import test from "node:test";
import assert from "node:assert/strict";
import {
  addBillingCycle,
  calculateNextBillingDate,
  formatUTCDateOnly,
  isValidISODateOnly,
} from "../src/utils/billingDates.js";

test("isValidISODateOnly validates real calendar dates and rejects invalid ones", () => {
  assert.equal(isValidISODateOnly("2025-01-31"), true);
  assert.equal(isValidISODateOnly("2024-02-29"), true); // leap year
  assert.equal(isValidISODateOnly("2025-02-29"), false); // non-leap year
  assert.equal(isValidISODateOnly("2025-02-30"), false);
  assert.equal(isValidISODateOnly("2025-13-01"), false);
  assert.equal(isValidISODateOnly("31-01-2025"), false);
});

test("addBillingCycle handles weekly, monthly, quarterly, and yearly cycles", () => {
  assert.equal(formatUTCDateOnly(addBillingCycle("2025-01-10", "weekly")), "2025-01-17");
  assert.equal(formatUTCDateOnly(addBillingCycle("2025-01-10", "monthly")), "2025-02-10");
  assert.equal(formatUTCDateOnly(addBillingCycle("2025-01-10", "quarterly")), "2025-04-10");
  assert.equal(formatUTCDateOnly(addBillingCycle("2025-01-10", "yearly")), "2026-01-10");
});

test("monthly billing handles month-end dates and leap years without drift", () => {
  // Non-leap year: Jan 31 -> Feb 28 -> Mar 31 (with anchor day 31)
  const feb2025 = addBillingCycle("2025-01-31", "monthly", 31);
  assert.equal(formatUTCDateOnly(feb2025), "2025-02-28");
  const mar2025 = addBillingCycle(feb2025, "monthly", 31);
  assert.equal(formatUTCDateOnly(mar2025), "2025-03-31");

  // Leap year: Jan 31 -> Feb 29 -> Mar 31
  const feb2024 = addBillingCycle("2024-01-31", "monthly", 31);
  assert.equal(formatUTCDateOnly(feb2024), "2024-02-29");
  const mar2024 = addBillingCycle(feb2024, "monthly", 31);
  assert.equal(formatUTCDateOnly(mar2024), "2024-03-31");

  // 30-day month clamping: Mar 31 -> Apr 30
  assert.equal(formatUTCDateOnly(addBillingCycle("2025-03-31", "monthly", 31)), "2025-04-30");
});

test("quarterly and yearly billing handle leap day and month-end dates", () => {
  assert.equal(formatUTCDateOnly(addBillingCycle("2025-11-30", "quarterly", 30)), "2026-02-28");
  assert.equal(formatUTCDateOnly(addBillingCycle("2023-11-30", "quarterly", 30)), "2024-02-29");
  assert.equal(formatUTCDateOnly(addBillingCycle("2024-02-29", "yearly", 29)), "2025-02-28");
  assert.equal(formatUTCDateOnly(addBillingCycle("2024-02-29", "yearly", 29)), "2025-02-28");
});

test("calculateNextBillingDate preserves anchor day and avoids timezone errors", () => {
  // Future startDate stays as startDate
  const future = calculateNextBillingDate("2027-05-15", "monthly", "2026-12-20");
  assert.equal(formatUTCDateOnly(future), "2027-05-15");

  // Past startDate Jan 31 evaluated on Feb 28 (non-leap) advances to Mar 31
  const nextMonthEnd = calculateNextBillingDate("2025-01-31", "monthly", "2025-02-28");
  assert.equal(formatUTCDateOnly(nextMonthEnd), "2025-03-31");

  // Leap-year startDate 2024-02-29 evaluated on 2028-02-28 lands on 2028-02-29
  const leapNext = calculateNextBillingDate("2024-02-29", "yearly", "2028-02-28");
  assert.equal(formatUTCDateOnly(leapNext), "2028-02-29");

  // Weekly advance past reference date
  const weeklyNext = calculateNextBillingDate("2026-12-01", "weekly", "2026-12-20");
  assert.equal(formatUTCDateOnly(weeklyNext), "2026-12-22");
});
