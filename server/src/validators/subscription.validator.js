import mongoose from "mongoose";
import AppError from "../utils/AppError.js";
import { BILLING_CYCLES, isValidISODateOnly } from "../utils/billingDates.js";
import { SUBSCRIPTION_CATEGORIES, SUBSCRIPTION_STATUSES } from "../models/Subscription.js";
import { SUPPORTED_CURRENCIES } from "../models/User.js";

const CURRENCY_REGEX = /^[A-Z]{3}$/;
const ALLOWED_SORT_FIELDS = ["amount", "nextBillingDate", "createdAt", "name"];

// Check MongoDB ObjectId in :id param
export const validateSubscriptionId = (req, res, next) => {
  const { id } = req.params;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("Invalid subscription ID", 400));
  }

  next();
};

// Create subscription validation
export const validateCreateSubscription = (req, res, next) => {
  const {
    name,
    amount,
    currency,
    category,
    billingCycle,
    startDate,
    nextBillingDate,
    reminderDaysBefore,
    paymentMethod,
  } = req.body || {};

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return next(new AppError("Subscription name is required", 400));
  }
  if (name.trim().length > 120) {
    return next(new AppError("Subscription name cannot exceed 120 characters", 400));
  }

  const parsedAmount = Number(amount);
  if (amount === undefined || amount === "" || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return next(new AppError("Amount must be a number greater than 0", 400));
  }
  if (parsedAmount > 10000000) {
    return next(new AppError("Amount is unusually large", 400));
  }

  const cleanCurrency = currency ? String(currency).trim().toUpperCase() : "INR";
  if (!CURRENCY_REGEX.test(cleanCurrency)) {
    return next(new AppError("Currency must be a valid 3-letter ISO code", 400));
  }

  if (!category || !SUBSCRIPTION_CATEGORIES.includes(category)) {
    return next(new AppError("Please select a valid category", 400));
  }

  if (!billingCycle || !BILLING_CYCLES.includes(billingCycle)) {
    return next(
      new AppError("Billing cycle must be weekly, monthly, quarterly, or yearly", 400)
    );
  }

  if (!startDate || !isValidISODateOnly(String(startDate).trim())) {
    return next(new AppError("Start date must be a valid date in YYYY-MM-DD format", 400));
  }

  let cleanNextBillingDate;
  if (nextBillingDate !== undefined && nextBillingDate !== "") {
    if (!isValidISODateOnly(String(nextBillingDate).trim())) {
      return next(
        new AppError("Next billing date must be a valid date in YYYY-MM-DD format", 400)
      );
    }
    cleanNextBillingDate = String(nextBillingDate).trim();
  }

  let cleanReminder = 3;
  if (reminderDaysBefore !== undefined && reminderDaysBefore !== "") {
    cleanReminder = Number(reminderDaysBefore);
    if (!Number.isInteger(cleanReminder) || cleanReminder < 0 || cleanReminder > 90) {
      return next(new AppError("Reminder days must be a whole number between 0 and 90", 400));
    }
  }

  const cleanPaymentMethod = paymentMethod ? String(paymentMethod).trim() : "";
  if (cleanPaymentMethod.length > 80) {
    return next(new AppError("Payment method cannot exceed 80 characters", 400));
  }

  // Only allow expected fields — ignores any userId or status sent by client
  req.body = {
    name: name.trim(),
    amount: parsedAmount,
    currency: cleanCurrency,
    category,
    billingCycle,
    startDate: String(startDate).trim(),
    reminderDaysBefore: cleanReminder,
    paymentMethod: cleanPaymentMethod,
  };

  if (cleanNextBillingDate) {
    req.body.nextBillingDate = cleanNextBillingDate;
  }

  next();
};

// Update subscription validation
export const validateUpdateSubscription = (req, res, next) => {
  const {
    name,
    amount,
    currency,
    category,
    billingCycle,
    startDate,
    nextBillingDate,
    recalculateNextBillingDate,
    reminderDaysBefore,
    paymentMethod,
  } = req.body || {};

  const updates = {};

  if (name !== undefined) {
    if (typeof name !== "string" || name.trim().length === 0) {
      return next(new AppError("Subscription name cannot be empty", 400));
    }
    if (name.trim().length > 120) {
      return next(new AppError("Subscription name cannot exceed 120 characters", 400));
    }
    updates.name = name.trim();
  }

  if (amount !== undefined) {
    const parsedAmount = Number(amount);
    if (amount === "" || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return next(new AppError("Amount must be a number greater than 0", 400));
    }
    if (parsedAmount > 10000000) {
      return next(new AppError("Amount is unusually large", 400));
    }
    updates.amount = parsedAmount;
  }

  if (currency !== undefined) {
    const cleanCurrency = String(currency).trim().toUpperCase();
    if (!CURRENCY_REGEX.test(cleanCurrency)) {
      return next(new AppError("Currency must be a valid 3-letter ISO code", 400));
    }
    updates.currency = cleanCurrency;
  }

  if (category !== undefined) {
    if (!SUBSCRIPTION_CATEGORIES.includes(category)) {
      return next(new AppError("Please select a valid category", 400));
    }
    updates.category = category;
  }

  if (billingCycle !== undefined) {
    if (!BILLING_CYCLES.includes(billingCycle)) {
      return next(
        new AppError("Billing cycle must be weekly, monthly, quarterly, or yearly", 400)
      );
    }
    updates.billingCycle = billingCycle;
  }

  if (startDate !== undefined) {
    if (!isValidISODateOnly(String(startDate).trim())) {
      return next(new AppError("Start date must be a valid date in YYYY-MM-DD format", 400));
    }
    updates.startDate = String(startDate).trim();
  }

  if (nextBillingDate !== undefined) {
    if (nextBillingDate === null || nextBillingDate === "") {
      // Allow clearing nextBillingDate so the service recalculates it from startDate + billingCycle.
      updates.nextBillingDate = null;
    } else if (!isValidISODateOnly(String(nextBillingDate).trim())) {
      return next(
        new AppError("Next billing date must be a valid date in YYYY-MM-DD format", 400)
      );
    } else {
      updates.nextBillingDate = String(nextBillingDate).trim();
    }
  }

  if (recalculateNextBillingDate !== undefined) {
    if (recalculateNextBillingDate === true || recalculateNextBillingDate === "true") {
      updates.recalculateNextBillingDate = true;
    } else if (recalculateNextBillingDate === false || recalculateNextBillingDate === "false") {
      updates.recalculateNextBillingDate = false;
    } else {
      return next(new AppError("recalculateNextBillingDate must be true or false", 400));
    }
  }

  if (reminderDaysBefore !== undefined) {
    const parsedReminder = Number(reminderDaysBefore);
    if (!Number.isInteger(parsedReminder) || parsedReminder < 0 || parsedReminder > 90) {
      return next(new AppError("Reminder days must be a whole number between 0 and 90", 400));
    }
    updates.reminderDaysBefore = parsedReminder;
  }

  if (paymentMethod !== undefined) {
    const cleanMethod = String(paymentMethod).trim();
    if (cleanMethod.length > 80) {
      return next(new AppError("Payment method cannot exceed 80 characters", 400));
    }
    updates.paymentMethod = cleanMethod;
  }

  if (Object.keys(updates).length === 0) {
    return next(new AppError("At least one valid field must be provided for update", 400));
  }

  req.body = updates;
  next();
};

// Cancel subscription validation
export const validateCancelSubscription = (req, res, next) => {
  const { cancellationNote, confirmedExternalCancellation } = req.body || {};

  if (confirmedExternalCancellation === false) {
    return next(
      new AppError(
        "Please confirm that you have cancelled or intend to record external cancellation.",
        400
      )
    );
  }

  const note = cancellationNote ? String(cancellationNote).trim() : "";
  if (note.length > 300) {
    return next(new AppError("Cancellation note cannot exceed 300 characters", 400));
  }

  req.body = {
    cancellationNote: note,
  };

  next();
};

// List subscriptions query validation
export const validateListQuery = (req, res, next) => {
  const { search, category, status, sortBy, sortOrder, page, limit } = req.query || {};

  const cleanCategory = category ? String(category).trim() : "";
  if (cleanCategory && !SUBSCRIPTION_CATEGORIES.includes(cleanCategory)) {
    return next(new AppError("Invalid category filter", 400));
  }

  const cleanStatus = status ? String(status).trim() : "";
  if (cleanStatus && !SUBSCRIPTION_STATUSES.includes(cleanStatus)) {
    return next(new AppError("Invalid status filter", 400));
  }

  const cleanSortBy = sortBy ? String(sortBy).trim() : "nextBillingDate";
  if (!ALLOWED_SORT_FIELDS.includes(cleanSortBy)) {
    return next(new AppError("Invalid sortBy field", 400));
  }

  const cleanSortOrder = sortOrder === "desc" ? "desc" : "asc";

  let cleanPage = 1;
  if (page !== undefined) {
    cleanPage = Number(page);
    if (!Number.isInteger(cleanPage) || cleanPage < 1) {
      return next(new AppError("Page must be a positive integer", 400));
    }
  }

  let cleanLimit = 10;
  if (limit !== undefined) {
    cleanLimit = Number(limit);
    if (!Number.isInteger(cleanLimit) || cleanLimit < 1 || cleanLimit > 100) {
      return next(new AppError("Limit must be between 1 and 100", 400));
    }
  }

  req.query = {
    search: search ? String(search).trim().slice(0, 120) : "",
    category: cleanCategory,
    status: cleanStatus,
    sortBy: cleanSortBy,
    sortOrder: cleanSortOrder,
    page: cleanPage,
    limit: cleanLimit,
  };

  next();
};

// Dashboard query validation
export const validateDashboardQuery = (req, res, next) => {
  const { upcomingDays, convert, displayCurrency } = req.query || {};
  let days = 30;

  if (upcomingDays !== undefined) {
    days = Number(upcomingDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return next(new AppError("upcomingDays must be a whole number between 1 and 365", 400));
    }
  }

  let shouldConvert = false;
  if (convert !== undefined) {
    if (convert === true || convert === "true") {
      shouldConvert = true;
    } else if (convert === false || convert === "false") {
      shouldConvert = false;
    } else {
      return next(new AppError("convert must be true or false", 400));
    }
  }

  let cleanDisplayCurrency = "";
  if (displayCurrency !== undefined && displayCurrency !== "") {
    cleanDisplayCurrency = String(displayCurrency).trim().toUpperCase();
    if (!SUPPORTED_CURRENCIES.includes(cleanDisplayCurrency)) {
      return next(new AppError("Unsupported displayCurrency", 400));
    }
  }

  req.query = {
    upcomingDays: days,
    convert: shouldConvert,
    ...(cleanDisplayCurrency ? { displayCurrency: cleanDisplayCurrency } : {}),
  };
  next();
};
