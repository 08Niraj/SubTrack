const DURATION_UNITS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export function parseDurationToMs(duration) {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    return duration;
  }
  const match = /^(\d+)([smhd])$/.exec(String(duration).trim());
  if (!match) {
    return 7 * DURATION_UNITS.d;
  }
  const value = Number.parseInt(match[1], 10);
  const unit = match[2];
  return value * DURATION_UNITS[unit];
}

export function getAuthCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: parseDurationToMs(process.env.JWT_EXPIRES_IN || '7d'),
    path: '/',
  };
}

export function getClearCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  };
}
