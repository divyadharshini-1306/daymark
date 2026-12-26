const { getRedisClient, getRedisStatus } = require('../config/redis');

const DASHBOARD_CACHE_TTL_SECONDS = 120;

async function getJson(key) {
  if (!getRedisStatus().connected) return null;
  try {
    const raw = await getRedisClient().get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function setJson(key, value, ttlSeconds = DASHBOARD_CACHE_TTL_SECONDS) {
  if (!getRedisStatus().connected) return false;
  try {
    await getRedisClient().set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch {
    return false;
  }
}

async function invalidateUserDashboard(userId) {
  if (!getRedisStatus().connected) return false;
  try {
    const client = getRedisClient();
    const pattern = `dashboard:${String(userId)}:*`;
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(...keys);
    }
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  DASHBOARD_CACHE_TTL_SECONDS,
  getJson,
  setJson,
  invalidateUserDashboard,
};
