import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import {
  loginRateLimiter,
  registerRateLimiter,
} from "../middlewares/rateLimit.middleware.js";
import {
  validateLogin,
  validateRegister,
} from "../validators/auth.validator.js";

const router = Router();

router.post("/register", registerRateLimiter, validateRegister, authController.register);
router.post("/login", loginRateLimiter, validateLogin, authController.login);
router.post("/logout", authController.logout);

router.get("/me", authenticate, authController.getMe);

export default router;
