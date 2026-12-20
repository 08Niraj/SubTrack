import dotenv from "dotenv";

dotenv.config();

const isTest = process.env.NODE_ENV === "test";
const isProduction = process.env.NODE_ENV === "production";

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProduction,
  isTest,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || (isTest ? "mongodb://127.0.0.1:27017/subtrack_test" : ""),
  jwtSecret: process.env.JWT_SECRET || (isTest ? "test-secret-key-for-subtrack-only-32chars" : ""),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrl: (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean),
  cookieName: process.env.COOKIE_NAME || "subtrack_token",
};

if (!isTest && !env.mongoUri) {
  throw new Error("MONGO_URI is missing in environment variables");
}

if (!isTest && !env.jwtSecret) {
  throw new Error("JWT_SECRET is missing in environment variables");
}
