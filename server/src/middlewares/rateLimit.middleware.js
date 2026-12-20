import rateLimit from 'express-rate-limit';

function createAuthLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max: process.env.NODE_ENV === 'test' ? 1000 : max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      success: false,
      message,
      code: 'RATE_LIMIT_EXCEEDED',
    },
  });
}

export const loginRateLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many login attempts. Please wait 15 minutes and try again.',
});

export const registerRateLimiter = createAuthLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Too many registration attempts from this IP. Please try again later.',
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 5000 : 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please slow down and try again shortly.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});
