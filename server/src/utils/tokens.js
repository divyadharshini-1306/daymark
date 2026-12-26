const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const ACCESS_COOKIE = 'dm_access';
const REFRESH_COOKIE = 'dm_refresh';

function hashOpaqueToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function signAccessToken({ userId, sessionId }) {
  return jwt.sign({ sub: String(userId), sid: String(sessionId), type: 'access' }, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpiresIn,
  });
}

function signRefreshToken({ userId, sessionId, rememberMe = false }) {
  return jwt.sign(
    { sub: String(userId), sid: String(sessionId), type: 'refresh' },
    env.jwt.refreshSecret,
    { expiresIn: rememberMe ? '30d' : env.jwt.refreshExpiresIn }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.accessSecret);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwt.refreshSecret);
}

function setAuthCookies(res, { accessToken, refreshToken, rememberMe = false }) {
  const base = {
    httpOnly: true,
    secure: env.cookie.secure,
    sameSite: env.cookie.sameSite,
    path: '/',
  };

  res.cookie(ACCESS_COOKIE, accessToken, {
    ...base,
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  if (refreshToken) {
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...base,
      maxAge: (rememberMe ? 30 : 7) * 24 * 60 * 60 * 1000,
    });
  }
}

function clearAuthCookies(res) {
  const base = {
    httpOnly: true,
    secure: env.cookie.secure,
    sameSite: env.cookie.sameSite,
    path: '/',
  };
  res.clearCookie(ACCESS_COOKIE, base);
  res.clearCookie(REFRESH_COOKIE, base);
}

module.exports = {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  hashOpaqueToken,
  generateOpaqueToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
};
