import { Router } from "express";
import * as dashboardController from "../controllers/dashboard.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validateDashboardQuery } from "../validators/subscription.validator.js";

const router = Router();

router.use(authenticate);

router.get("/stats", validateDashboardQuery, dashboardController.getStats);

export default router;
