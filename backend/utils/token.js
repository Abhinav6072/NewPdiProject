const jwt = require('jsonwebtoken');
const crypto = require('crypto');

/**
 * Resolve string role name from populated Role document or string.
 */
function resolveRoleName(role) {
  if (!role) return 'Customer';
  if (typeof role === 'string') return role;
  if (role.name) return role.name;
  return role.toString();
}

/**
 * Hash a refresh token before storing it on the User record.
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generate a short-lived JWT access token (15 minutes).
 */
function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      name: user.name,
      role: resolveRoleName(user.role),
    },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );
}

/**
 * Generate a cryptographically random refresh token (7 days).
 */
function generateRefreshToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  const crossSite = isProd && process.env.CROSS_SITE_COOKIES === 'true';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: crossSite ? 'none' : 'lax',
    path: '/',
  };
}

/**
 * Set HttpOnly auth cookies on the response.
 */
function setAuthCookies(res, accessToken, refreshToken) {
  const baseOpts = getCookieOptions();

  res.cookie('accessToken', accessToken, {
    ...baseOpts,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie('refreshToken', refreshToken, {
    ...baseOpts,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

/**
 * Clear auth cookies.
 */
function clearAuthCookies(res) {
  const baseOpts = getCookieOptions();
  res.clearCookie('accessToken', baseOpts);
  res.clearCookie('refreshToken', baseOpts);
}

module.exports = {
  resolveRoleName,
  hashToken,
  generateAccessToken,
  generateRefreshToken,
  setAuthCookies,
  clearAuthCookies,
};
