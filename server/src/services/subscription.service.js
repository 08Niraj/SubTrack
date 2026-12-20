import { Subscription } from "../models/Subscription.js";
import AppError from "../utils/AppError.js";
import {
  calculateNextBillingDate,
  diffUTCDays,
  formatUTCDateOnly,
  normalizeToUTCDate,
} from "../utils/billingDates.js";
import { toMonthlyEquivalent, toYearlyEquivalent } from "../utils/expenseCalc.js";

const escapeRegex = (text) => {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

export const formatSubscription = (doc) => {
  const sub = typeof doc.toObject === "function" ? doc.toObject() : doc;

  return {
    id: sub._id.toString(),
    name: sub.name,
    amount: sub.amount,
    currency: sub.currency,
    category: sub.category,
    billingCycle: sub.billingCycle,
    startDate: formatUTCDateOnly(sub.startDate),
    nextBillingDate: formatUTCDateOnly(sub.nextBillingDate),
    reminderDaysBefore: sub.reminderDaysBefore,
    paymentMethod: sub.paymentMethod || "",
    status: sub.status,
    cancelledAt: sub.cancelledAt ? sub.cancelledAt.toISOString() : null,
    cancellationNote: sub.cancellationNote || "",
    monthlyEquivalent: toMonthlyEquivalent(sub.amount, sub.billingCycle),
    yearlyEquivalent: toYearlyEquivalent(sub.amount, sub.billingCycle),
    daysUntilNextBilling: diffUTCDays(sub.nextBillingDate),
    createdAt: sub.createdAt,
    updatedAt: sub.updatedAt,
  };
};

export const createSubscription = async (userId, payload) => {
  const startDate = normalizeToUTCDate(payload.startDate);
  const nextBillingDate = payload.nextBillingDate
    ? normalizeToUTCDate(payload.nextBillingDate)
    : calculateNextBillingDate(startDate, payload.billingCycle);

  // Always take userId from auth middleware, never from req.body
  const subscription = await Subscription.create({
    name: payload.name,
    amount: payload.amount,
    currency: payload.currency || "INR",
    category: payload.category,
    billingCycle: payload.billingCycle,
    startDate,
    nextBillingDate,
    reminderDaysBefore: payload.reminderDaysBefore ?? 3,
    paymentMethod: payload.paymentMethod || "",
    status: "active",
    userId,
  });

  return formatSubscription(subscription);
};

export const listSubscriptions = async (userId, query) => {
  const filter = { userId };

  if (query.search) {
    filter.name = { $regex: escapeRegex(query.search), $options: "i" };
  }
  if (query.category) {
    filter.category = query.category;
  }
  if (query.status) {
    filter.status = query.status;
  }

  const sortOrder = query.sortOrder === "desc" ? -1 : 1;
  const sortField = query.sortBy || "nextBillingDate";
  const sort = { [sortField]: sortOrder, _id: 1 };

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Subscription.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Subscription.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: items.map(formatSubscription),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};

export const getSubscriptionById = async (userId, subscriptionId) => {
  // Filtering by both _id and userId stops users from viewing other users' subscriptions
  const subscription = await Subscription.findOne({ _id: subscriptionId, userId }).lean();
  if (!subscription) {
    throw new AppError("Subscription not found", 404);
  }

  return formatSubscription(subscription);
};

export const updateSubscription = async (userId, subscriptionId, payload) => {
  const subscription = await Subscription.findOne({ _id: subscriptionId, userId });
  if (!subscription) {
    throw new AppError("Subscription not found", 404);
  }

  if (payload.name !== undefined) subscription.name = payload.name;
  if (payload.amount !== undefined) subscription.amount = payload.amount;
  if (payload.currency !== undefined) subscription.currency = payload.currency;
  if (payload.category !== undefined) subscription.category = payload.category;
  if (payload.billingCycle !== undefined) subscription.billingCycle = payload.billingCycle;
  if (payload.startDate !== undefined) subscription.startDate = normalizeToUTCDate(payload.startDate);
  if (payload.reminderDaysBefore !== undefined) {
    subscription.reminderDaysBefore = payload.reminderDaysBefore;
  }
  if (payload.paymentMethod !== undefined) subscription.paymentMethod = payload.paymentMethod;

  if (payload.nextBillingDate === null || payload.recalculateNextBillingDate === true) {
    subscription.nextBillingDate = calculateNextBillingDate(
      subscription.startDate,
      subscription.billingCycle
    );
  } else if (payload.nextBillingDate !== undefined) {
    subscription.nextBillingDate = normalizeToUTCDate(payload.nextBillingDate);
  }

  await subscription.save();
  return formatSubscription(subscription);
};

export const pauseSubscription = async (userId, subscriptionId) => {
  const subscription = await Subscription.findOne({ _id: subscriptionId, userId });
  if (!subscription) {
    throw new AppError("Subscription not found", 404);
  }

  if (subscription.status !== "active") {
    throw new AppError(
      `Only active subscriptions can be paused (current status: ${subscription.status})`,
      409
    );
  }

  subscription.status = "paused";
  await subscription.save();
  return formatSubscription(subscription);
};

export const resumeSubscription = async (userId, subscriptionId) => {
  const subscription = await Subscription.findOne({ _id: subscriptionId, userId });
  if (!subscription) {
    throw new AppError("Subscription not found", 404);
  }

  if (subscription.status !== "paused") {
    throw new AppError(
      `Only paused subscriptions can be resumed (current status: ${subscription.status})`,
      409
    );
  }

  subscription.status = "active";
  await subscription.save();
  return formatSubscription(subscription);
};

export const cancelSubscription = async (userId, subscriptionId, payload = {}) => {
  const subscription = await Subscription.findOne({ _id: subscriptionId, userId });
  if (!subscription) {
    throw new AppError("Subscription not found", 404);
  }

  if (subscription.status === "cancelled") {
    throw new AppError("This subscription is already marked as cancelled", 409);
  }

  if (subscription.status === "expired") {
    throw new AppError("Expired subscriptions cannot be marked as cancelled", 409);
  }

  subscription.status = "cancelled";
  subscription.cancelledAt = new Date();
  subscription.cancellationNote = payload.cancellationNote || "";
  await subscription.save();

  return formatSubscription(subscription);
};

export const deleteSubscription = async (userId, subscriptionId) => {
  const deleted = await Subscription.findOneAndDelete({ _id: subscriptionId, userId }).lean();
  if (!deleted) {
    throw new AppError("Subscription not found", 404);
  }

  return { id: deleted._id.toString() };
};
