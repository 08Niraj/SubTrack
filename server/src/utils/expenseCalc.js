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

  let estimatedMonthlySpendingRaw = 0;
  let estimatedYearlySpendingRaw = 0;

  const categoryTotalsMap = new Map();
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

    if (currency === preferredCurrency.toUpperCase()) {
      estimatedMonthlySpendingRaw += monthlyRaw;
      estimatedYearlySpendingRaw += yearlyRaw;
    }

    const existingCategory = categoryTotalsMap.get(sub.category) || {
      category: sub.category,
      monthlyTotal: 0,
      yearlyTotal: 0,
      count: 0,
    };
    existingCategory.monthlyTotal += monthlyRaw;
    existingCategory.yearlyTotal += yearlyRaw;
    existingCategory.count += 1;
    categoryTotalsMap.set(sub.category, existingCategory);
  }

  const currencyBreakdown = Array.from(currencyTotalsMap.values())
    .map((entry) => ({
      currency: entry.currency,
      monthlyTotal: roundCurrency(entry.monthlyTotal),
      yearlyTotal: roundCurrency(entry.yearlyTotal),
      activeCount: entry.activeCount,
    }))
    .sort((a, b) => b.monthlyTotal - a.monthlyTotal);

  const hasMixedCurrencies = currencyBreakdown.length > 1;
  // If user has active subscriptions only in a single non-preferred currency, display that currency
  // so KPI cards remain accurate instead of showing 0.
  let effectiveCurrency = preferredCurrency.toUpperCase();
  let estimatedMonthlySpending = roundCurrency(estimatedMonthlySpendingRaw);
  let estimatedYearlySpending = roundCurrency(estimatedYearlySpendingRaw);

  if (currencyBreakdown.length === 1 && currencyBreakdown[0].currency !== effectiveCurrency) {
    effectiveCurrency = currencyBreakdown[0].currency;
    estimatedMonthlySpending = currencyBreakdown[0].monthlyTotal;
    estimatedYearlySpending = currencyBreakdown[0].yearlyTotal;
  }

  // Category breakdown reflects active subscriptions in the effective primary currency when mixed,
  // or all active subscriptions when single-currency.
  let categoryBreakdown;
  if (hasMixedCurrencies) {
    const filteredCatMap = new Map();
    for (const sub of subscriptions) {
      if (sub.status !== 'active') continue;
      if ((sub.currency || 'INR').toUpperCase() !== effectiveCurrency) continue;
      const monthlyRaw = Number(sub.amount) * (MONTHLY_MULTIPLIERS[sub.billingCycle] ?? 0);
      const yearlyRaw = Number(sub.amount) * (YEARLY_MULTIPLIERS[sub.billingCycle] ?? 0);
      const existing = filteredCatMap.get(sub.category) || {
        category: sub.category,
        monthlyTotal: 0,
        yearlyTotal: 0,
        count: 0,
      };
      existing.monthlyTotal += monthlyRaw;
      existing.yearlyTotal += yearlyRaw;
      existing.count += 1;
      filteredCatMap.set(sub.category, existing);
    }
    categoryBreakdown = Array.from(filteredCatMap.values());
  } else {
    categoryBreakdown = Array.from(categoryTotalsMap.values());
  }

  categoryBreakdown = categoryBreakdown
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
