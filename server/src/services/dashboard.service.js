import { Subscription } from "../models/Subscription.js";
import { User } from "../models/User.js";
import { addUTCDays, getUTCToday } from "../utils/billingDates.js";
import { calculateExpenseSummary } from "../utils/expenseCalc.js";
import { formatSubscription } from "./subscription.service.js";

// Read-only dashboard summary. Never updates or advances nextBillingDate.
export const getDashboardStats = async (userId, { upcomingDays = 30 } = {}) => {
  const [user, subscriptions] = await Promise.all([
    User.findById(userId).select("defaultCurrency").lean(),
    Subscription.find({ userId }).lean(),
  ]);

  const preferredCurrency = user?.defaultCurrency || "INR";
  const summary = calculateExpenseSummary(subscriptions, preferredCurrency);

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
    upcomingDays,
    upcomingRenewals,
    overdueRenewalsCount,
    recentlyAdded,
  };
};
