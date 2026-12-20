import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateExpenseSummary,
  toMonthlyEquivalent,
  toYearlyEquivalent,
} from "../src/utils/expenseCalc.js";

test("converts all billing cycles to monthly and yearly equivalents", () => {
  assert.equal(toMonthlyEquivalent(120, "monthly"), 120);
  assert.equal(toYearlyEquivalent(120, "monthly"), 1440);

  assert.equal(toMonthlyEquivalent(1200, "yearly"), 100);
  assert.equal(toYearlyEquivalent(1200, "yearly"), 1200);

  assert.equal(toMonthlyEquivalent(300, "quarterly"), 100);
  assert.equal(toYearlyEquivalent(300, "quarterly"), 1200);

  assert.equal(toMonthlyEquivalent(100, "weekly"), 433.33);
  assert.equal(toYearlyEquivalent(100, "weekly"), 5200);
});

test("excludes paused, cancelled, and expired subscriptions from spending totals", () => {
  const subs = [
    { name: "Netflix", amount: 500, currency: "INR", category: "Entertainment", billingCycle: "monthly", status: "active" },
    { name: "Cloud", amount: 1200, currency: "INR", category: "Cloud & Hosting", billingCycle: "yearly", status: "active" },
    { name: "Gym", amount: 1000, currency: "INR", category: "Health & Fitness", billingCycle: "monthly", status: "paused" },
    { name: "Old App", amount: 300, currency: "INR", category: "Software", billingCycle: "monthly", status: "cancelled" },
    { name: "Trial", amount: 200, currency: "INR", category: "Education", billingCycle: "monthly", status: "expired" },
  ];

  const summary = calculateExpenseSummary(subs, "INR");

  assert.equal(summary.totalActiveSubscriptions, 2);
  assert.equal(summary.estimatedMonthlySpending, 600);
  assert.equal(summary.estimatedYearlySpending, 7200);
  assert.deepEqual(summary.statusSummary, {
    active: 2,
    paused: 1,
    cancelled: 1,
    expired: 1,
    total: 5,
  });
  assert.equal(summary.categoryBreakdown.length, 2);
});

test("mixed currencies without preferred currency fall back cleanly without mixing", () => {
  const subs = [
    { name: "SaaS A", amount: 50, currency: "USD", category: "Software", billingCycle: "monthly", status: "active" },
    { name: "SaaS B", amount: 20, currency: "EUR", category: "Cloud & Hosting", billingCycle: "monthly", status: "active" },
  ];

  // Preferred is INR, none exist -> falls back to top active currency (USD: 50/mo)
  const summary = calculateExpenseSummary(subs, "INR");

  assert.equal(summary.hasMixedCurrencies, true);
  assert.equal(summary.currency, "USD");
  assert.equal(summary.estimatedMonthlySpending, 50);
  assert.equal(summary.estimatedYearlySpending, 600);
  assert.equal(summary.categoryBreakdown.length, 1);
  assert.equal(summary.categoryBreakdown[0].category, "Software");
  assert.equal(summary.currencyBreakdown.length, 2);
});

test("combined conversion mode converts all active currencies into targetCurrency", () => {
  const subs = [
    { name: "Spotify", amount: 200, currency: "INR", category: "Entertainment", billingCycle: "monthly", status: "active" },
    { name: "Notion", amount: 10, currency: "USD", category: "Productivity", billingCycle: "monthly", status: "active" },
    { name: "Paused", amount: 50, currency: "USD", category: "Software", billingCycle: "monthly", status: "paused" },
  ];

  // With USD -> INR rate = 85: 200 + (10 * 85) = 1050 INR/mo, 12600 INR/yr (paused excluded)
  const summary = calculateExpenseSummary(subs, "INR", {
    convert: true,
    targetCurrency: "INR",
    rates: { USD: 1, INR: 85 },
  });

  assert.equal(summary.currency, "INR");
  assert.equal(summary.estimatedMonthlySpending, 1050);
  assert.equal(summary.estimatedYearlySpending, 12600);
  assert.equal(summary.categoryBreakdown.length, 2);
  assert.equal(summary.unconvertedCurrencies.length, 0);
  const usdEntry = summary.currencyBreakdown.find((c) => c.currency === "USD");
  assert.equal(usdEntry.monthlyTotal, 10);
  assert.equal(usdEntry.convertedMonthlyTotal, 850);
});
