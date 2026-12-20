import AppError from "../utils/AppError.js";
import { SUPPORTED_CURRENCIES } from "../models/User.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

// Register validation
export const validateRegister = (req, res, next) => {
  const { name, email, password, defaultCurrency } = req.body || {};

  if (!name || !email || !password) {
    return next(new AppError("Name, email, and password are required", 400));
  }

  if (typeof name !== "string" || name.trim().length < 2) {
    return next(new AppError("Name must be at least 2 characters", 400));
  }

  if (name.trim().length > 80) {
    return next(new AppError("Name cannot exceed 80 characters", 400));
  }

  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    return next(new AppError("Please provide a valid email address", 400));
  }

  if (typeof password !== "string" || password.length < 8) {
    return next(new AppError("Password must be at least 8 characters", 400));
  }

  if (password.length > 128 || !PASSWORD_REGEX.test(password)) {
    return next(
      new AppError("Password must include uppercase, lowercase, and a number", 400)
    );
  }

  const currency = defaultCurrency ? String(defaultCurrency).trim().toUpperCase() : "INR";
  if (!SUPPORTED_CURRENCIES.includes(currency)) {
    return next(new AppError("Please select a supported currency", 400));
  }

  // Keep only allowed fields (prevents mass assignment)
  req.body = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    defaultCurrency: currency,
  };

  next();
};

// Login validation
export const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return next(new AppError("Email and password are required", 400));
  }

  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    return next(new AppError("Please provide a valid email address", 400));
  }

  if (typeof password !== "string") {
    return next(new AppError("Invalid password format", 400));
  }

  req.body = {
    email: email.trim().toLowerCase(),
    password,
  };

  next();
};
