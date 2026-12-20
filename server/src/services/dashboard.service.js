import { Subscription } from "../models/Subscription.js";
import { User } from "../models/User.js";
import { addUTCDays, getUTCToday } from "../utils/billingDates.js";
import { convertAmount, getExchangeRates } from "../utils/currencyRates.js";
import { calculateExpenseSummary, roundCurrency } from "../utils/expenseCalc.js";
import { formatSubscription } from "./subscription.service.js";

// Read-only dashboard summary. Never updates or advances nextBillingDate.
export const getDashboardStats = async (
  userId,
  { upcomingDays = 30, convert = false, displayCurrency } = {}
) => {
  const [user, subscriptions] = await Promise.all([
    User.findById(userId).select("defaultCurrency").lean(),
    Subscription.find({ userId }).lean(),
  ]);

  const preferredCurrency = (user?.defaultCurrency || "INR").toUpperCase();

  // Pick smart default targetCurrency when user didn't explicitly pick one from the dropdown:
  // if all active subscriptions share a single currency, show that currency (no unnecessary FX).
  let targetCurrency = displayCurrency ? displayCurrency.toUpperCase() : preferredCurrency;
  if (!displayCurrency) {
    const activeCurrencies = new Set(
      subscriptions
        .filter((sub) => sub.status === "active")
        .map((sub) => (sub.currency || preferredCurrency).toUpperCase())
    );
    if (activeCurrencies.size === 1) {
      targetCurrency = [...activeCurrencies][0];
    }
  }

  let rateInfo = null;
  let conversion = {
    enabled: false,
    targetCurrency,
    source: null,
    updatedAt: null,
    ratesToTarget: {},
    isConverted: false,
  };

  if (convert) {
    rateInfo = await getExchangeRates();
  }

  const summary = calculateExpenseSummary(
    subscriptions,
    preferredCurrency,
    convert && rateInfo
      ? {
          convert: true,
          targetCurrency,
          rates: rateInfo.rates,
        }
      : {}
  );

  if (convert && rateInfo) {
    const ratesToTarget = {};
    for (const entry of summary.currencyBreakdown) {
      if (entry.currency === targetCurrency) continue;
      const convertedOne = convertAmount(1, entry.currency, targetCurrency, rateInfo.rates);
      if (convertedOne !== null) {
        ratesToTarget[entry.currency] = roundCurrency(convertedOne);
      }
    }

    conversion = {
      enabled: true,
      targetCurrency,
      source: rateInfo.source,
      updatedAt: rateInfo.updatedAt,
      ratesToTarget,
      isConverted: Object.keys(ratesToTarget).length > 0,
    };
  }

  const todayUTC = getUTCToday();
  const windowEndUTC = addUTCDays(todayUTC, upcomingDays);

  const upcomingRenewals = subscriptions
    .filter((sub) => {
      if (sub.status !== "active") return false;
      const billingMs = sub.nextBillingDate.getTime();
      return billingMs >= todayUTC.getTime() && billingMs <= windowEndUTC.getTime();
    })
    .sort((a, b) => a.nextBillingDate.getTime() - b.nextBillingDate.getTime())
    .slice(0, 8)
    .map(formatSubscription);

  const overdueRenewalsCount = subscriptions.filter(
    (sub) => sub.status === "active" && sub.nextBillingDate.getTime() < todayUTC.getTime()
  ).length;

  const recentlyAdded = [...subscriptions]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)
    .map(formatSubscription);

  return {
    ...summary,
    conversion,
    upcomingDays,
    upcomingRenewals,
    overdueRenewalsCount,
    recentlyAdded,
  };
};
