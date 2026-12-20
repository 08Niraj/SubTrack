const MONTHLY_MULTIPLIERS = Object.freeze({
  weekly: 52 / 12,
  monthly: 1,
  quarterly: 1 / 3,
  yearly: 1 / 12,
});

const YEARLY_MULTIPLIERS = Object.freeze({
  weekly: 52,
  monthly: 12,
  quarterly: 4,
  yearly: 1,
});

export function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Convert a subscription amount into its monthly equivalent.
 */
export function toMonthlyEquivalent(amount, billingCycle) {
  const multiplier = MONTHLY_MULTIPLIERS[billingCycle];
  if (multiplier === undefined) {
    throw new RangeError(`Unsupported billing cycle: ${billingCycle}`);
  }
  return roundCurrency(Number(amount) * multiplier);
}

/**
 * Convert a subscription amount into its annual equivalent.
 */
export function toYearlyEquivalent(amount, billingCycle) {
  const multiplier = YEARLY_MULTIPLIERS[billingCycle];
  if (multiplier === undefined) {
    throw new RangeError(`Unsupported billing cycle: ${billingCycle}`);
  }
  return roundCurrency(Number(amount) * multiplier);
}

/**
 * Aggregate dashboard expense metrics from a user's subscriptions.
 * Only subscriptions with status === 'active' count toward recurring spending totals
 * and category-wise expense breakdowns.
 */
export function calculateExpenseSummary(subscriptions, preferredCurrency = 'INR') {
  const statusSummary = {
    active: 0,
    paused: 0,
    cancelled: 0,
    expired: 0,
    total: subscriptions.length,
  };

  const currencyTotalsMap = new Map();

  for (const sub of subscriptions) {
    if (Object.prototype.hasOwnProperty.call(statusSummary, sub.status)) {
      statusSummary[sub.status] += 1;
    }

    // Strictly exclude paused, cancelled, and expired subscriptions from active totals.
    if (sub.status !== 'active') {
      continue;
    }

    const monthlyRaw = Number(sub.amount) * (MONTHLY_MULTIPLIERS[sub.billingCycle] ?? 0);
    const yearlyRaw = Number(sub.amount) * (YEARLY_MULTIPLIERS[sub.billingCycle] ?? 0);
    const currency = (sub.currency || preferredCurrency || 'INR').toUpperCase();

    // Track per-currency totals so mixed currencies remain transparent without fake FX rates.
    const existingCurrency = currencyTotalsMap.get(currency) || {
      currency,
      monthlyTotal: 0,
      yearlyTotal: 0,
      activeCount: 0,
    };
    existingCurrency.monthlyTotal += monthlyRaw;
    existingCurrency.yearlyTotal += yearlyRaw;
    existingCurrency.activeCount += 1;
    currencyTotalsMap.set(currency, existingCurrency);
  }

  const currencyBreakdown = Array.from(currencyTotalsMap.values())
    .map((entry) => ({
      currency: entry.currency,
      monthlyTotal: roundCurrency(entry.monthlyTotal),
      yearlyTotal: roundCurrency(entry.yearlyTotal),
      activeCount: entry.activeCount,
    }))
    .sort((a, b) => b.monthlyTotal - a.monthlyTotal || a.currency.localeCompare(b.currency));

  const hasMixedCurrencies = currencyBreakdown.length > 1;
  const preferredUpper = preferredCurrency.toUpperCase();
  const hasPreferredCurrency = currencyBreakdown.some((entry) => entry.currency === preferredUpper);

  // Use preferred currency if any active subscription uses it.
  // Otherwise fall back to the top active currency so totals are never silently zero.
  const effectiveCurrency =
    hasPreferredCurrency || currencyBreakdown.length === 0
      ? preferredUpper
      : currencyBreakdown[0].currency;

  const effectiveCurrencyTotals = currencyTotalsMap.get(effectiveCurrency);
  const estimatedMonthlySpending = effectiveCurrencyTotals
    ? roundCurrency(effectiveCurrencyTotals.monthlyTotal)
    : 0;
  const estimatedYearlySpending = effectiveCurrencyTotals
    ? roundCurrency(effectiveCurrencyTotals.yearlyTotal)
    : 0;

  // Category breakdown only sums active subscriptions in effectiveCurrency (never mixes currencies).
  const effectiveCategoryMap = new Map();
  for (const sub of subscriptions) {
    if (sub.status !== 'active') continue;
    const subCurrency = (sub.currency || preferredUpper || 'INR').toUpperCase();
    if (subCurrency !== effectiveCurrency) continue;

    const monthlyRaw = Number(sub.amount) * (MONTHLY_MULTIPLIERS[sub.billingCycle] ?? 0);
    const yearlyRaw = Number(sub.amount) * (YEARLY_MULTIPLIERS[sub.billingCycle] ?? 0);
    const existing = effectiveCategoryMap.get(sub.category) || {
      category: sub.category,
      monthlyTotal: 0,
      yearlyTotal: 0,
      count: 0,
    };
    existing.monthlyTotal += monthlyRaw;
    existing.yearlyTotal += yearlyRaw;
    existing.count += 1;
    effectiveCategoryMap.set(sub.category, existing);
  }

  const categoryBreakdown = Array.from(effectiveCategoryMap.values())
    .map((entry) => ({
      category: entry.category,
      monthlyTotal: roundCurrency(entry.monthlyTotal),
      yearlyTotal: roundCurrency(entry.yearlyTotal),
      count: entry.count,
      percentage:
        estimatedMonthlySpending > 0
          ? roundCurrency((entry.monthlyTotal / estimatedMonthlySpending) * 100)
          : 0,
    }))
    .sort((a, b) => b.monthlyTotal - a.monthlyTotal);

  return {
    currency: effectiveCurrency,
    hasMixedCurrencies,
    currencyBreakdown,
    totalActiveSubscriptions: statusSummary.active,
    estimatedMonthlySpending,
    estimatedYearlySpending,
    categoryBreakdown,
    statusSummary,
  };
}
