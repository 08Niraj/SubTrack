import { Router } from "express";
import * as subscriptionController from "../controllers/subscription.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import {
  validateCancelSubscription,
  validateCreateSubscription,
  validateListQuery,
  validateSubscriptionId,
  validateUpdateSubscription,
} from "../validators/subscription.validator.js";

const router = Router();

router.use(authenticate);

router.get("/", validateListQuery, subscriptionController.listSubscriptions);
router.post("/", validateCreateSubscription, subscriptionController.createSubscription);

router.get("/:id", validateSubscriptionId, subscriptionController.getSubscription);
router.put(
  "/:id",
  validateSubscriptionId,
  validateUpdateSubscription,
  subscriptionController.updateSubscription
);

router.patch("/:id/pause", validateSubscriptionId, subscriptionController.pauseSubscription);
router.patch("/:id/resume", validateSubscriptionId, subscriptionController.resumeSubscription);
router.patch(
  "/:id/cancel",
  validateSubscriptionId,
  validateCancelSubscription,
  subscriptionController.cancelSubscription
);

router.delete("/:id", validateSubscriptionId, subscriptionController.deleteSubscription);

export default router;
