import { env } from "../config/env.js";
import * as authService from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getAuthCookieOptions, getClearCookieOptions } from "../utils/cookies.js";
import { created, ok } from "../utils/response.js";

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.registerUser(req.body);
  res.cookie(env.cookieName, token, getAuthCookieOptions());

  return created(res, { user }, "Account created successfully");
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.loginUser(req.body);
  res.cookie(env.cookieName, token, getAuthCookieOptions());

  return ok(res, { user }, "Signed in successfully");
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(env.cookieName, getClearCookieOptions());

  return ok(res, null, "Signed out successfully");
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getUserProfile(req.user.id);

  return ok(res, { user }, "Profile retrieved successfully");
});
