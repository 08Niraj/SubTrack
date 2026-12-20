import * as subscriptionService from "../services/subscription.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { created, ok } from "../utils/response.js";

export const createSubscription = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.createSubscription(req.user.id, req.body);

  return created(res, { subscription }, "Subscription added successfully");
});

export const listSubscriptions = asyncHandler(async (req, res) => {
  const result = await subscriptionService.listSubscriptions(req.user.id, req.query);

  return ok(
    res,
    { subscriptions: result.items },
    "Subscriptions retrieved successfully",
    { pagination: result.pagination }
  );
});

export const getSubscription = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.getSubscriptionById(req.user.id, req.params.id);

  return ok(res, { subscription }, "Subscription retrieved successfully");
});

export const updateSubscription = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.updateSubscription(
    req.user.id,
    req.params.id,
    req.body
  );

  return ok(res, { subscription }, "Subscription updated successfully");
});

export const pauseSubscription = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.pauseSubscription(req.user.id, req.params.id);

  return ok(
    res,
    { subscription },
    "Subscription tracking paused. Active expense totals have been updated."
  );
});

export const resumeSubscription = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.resumeSubscription(req.user.id, req.params.id);

  return ok(res, { subscription }, "Subscription tracking resumed.");
});

export const cancelSubscription = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.cancelSubscription(
    req.user.id,
    req.params.id,
    req.body
  );

  return ok(
    res,
    { subscription },
    "Subscription marked as cancelled in SubTrack. Remember to confirm cancellation directly with your service provider if you have not already done so."
  );
});

export const deleteSubscription = asyncHandler(async (req, res) => {
  const result = await subscriptionService.deleteSubscription(req.user.id, req.params.id);

  return ok(
    res,
    result,
    "Subscription record deleted from SubTrack. This does not cancel your subscription with the provider."
  );
});
