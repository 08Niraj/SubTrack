import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import AppError from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const getTokenFromRequest = (req) => {
  const cookieName = process.env.COOKIE_NAME || "subtrack_token";
  if (req.cookies && req.cookies[cookieName]) {
    return req.cookies[cookieName];
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.split(" ")[1];
  }

  return null;
};

export const authenticate = asyncHandler(async (req, res, next) => {
  const token = getTokenFromRequest(req);

  if (!token) {
    throw new AppError("Authentication required. Please sign in.", 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new AppError("Your session has expired. Please sign in again.", 401);
    }
    throw new AppError("Invalid authentication token.", 401);
  }

  const user = await User.findById(decoded.sub).select("name email defaultCurrency").lean();
  if (!user) {
    throw new AppError("User account no longer exists.", 401);
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    defaultCurrency: user.defaultCurrency,
  };

  next();
});
