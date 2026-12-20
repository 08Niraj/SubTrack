import { Router } from "express";
import { ok } from "../utils/response.js";
import authRoutes from "./auth.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import subscriptionRoutes from "./subscription.routes.js";

const router = Router();

router.get("/health", (req, res) => {
  return ok(
    res,
    { status: "ok", timestamp: new Date().toISOString() },
    "SubTrack API is running"
  );
});

router.use("/auth", authRoutes);
router.use("/subscriptions", subscriptionRoutes);
router.use("/dashboard", dashboardRoutes);

export default router;
