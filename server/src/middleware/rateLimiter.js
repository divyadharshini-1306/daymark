const rateLimit = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const { getRedisClient, getRedisStatus } = require('../config/redis');
const env = require('../config/env');

function createRateLimiter({ windowMs, max, prefix, message }) {
  const options = {
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.isTest,
    message: {
      success: false,
      message: message || 'Too many requests. Please slow down and try again shortly.',
    },
  };

  // Use Redis-backed store when Redis is connected; fallback safely in-memory otherwise
  if (getRedisStatus().connected) {
    const client = getRedisClient();
    options.store = new RedisStore({
      prefix: `rl:${prefix}:`,
      sendCommand: (...args) => client.call(...args),
    });
  }

  return rateLimit(options);
}

const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  prefix: 'api',
});

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  prefix: 'auth',
  message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
});

module.exports = { createRateLimiter, apiLimiter, authLimiter };
