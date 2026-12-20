import * as dashboardService from "../services/dashboard.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ok } from "../utils/response.js";

export const getStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getDashboardStats(req.user.id, req.query);

  return ok(res, { stats }, "Dashboard statistics retrieved successfully");
});
