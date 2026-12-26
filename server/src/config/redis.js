const Redis = require('ioredis');
const env = require('./env');

let redisClient = null;
let redisConnected = false;
let hasLoggedOffline = false;

/**
 * Creates a lazy Redis connection so missing local Redis does not crash the
 * entire server during early development, while still reporting clear status.
 */
function getRedisClient() {
  if (redisClient) return redisClient;

  redisClient = new Redis(env.redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy(times) {
      // Back off smoothly up to 15 seconds to avoid log flooding
      if (env.isTest) return null;
      return Math.min(times * 1000, 15000);
    },
  });

  redisClient.on('ready', () => {
    redisConnected = true;
    hasLoggedOffline = false;
    if (!env.isTest) {
      console.log(`[Redis] Connected to ${env.redisUrl}`);
    }
  });

  redisClient.on('end', () => {
    redisConnected = false;
  });

  redisClient.on('error', (err) => {
    redisConnected = false;
    if (!env.isTest && !hasLoggedOffline) {
      hasLoggedOffline = true;
      console.warn(
        `[Redis] Unavailable at ${env.redisUrl} (${err.code || err.message}). ` +
          'Dashboard caching and background reminders will pause until local Redis is started.'
      );
    }
  });

  return redisClient;
}

async function connectRedis() {
  const client = getRedisClient();
  if (client.status === 'ready' || client.status === 'connecting') {
    return redisConnected;
  }
  try {
    await client.connect();
    await client.ping();
    redisConnected = true;
    return true;
  } catch {
    redisConnected = false;
    return false;
  }
}

async function disconnectRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    }
    redisClient = null;
    redisConnected = false;
  }
}

function getRedisStatus() {
  return {
    connected: redisConnected,
    status: redisClient ? redisClient.status : 'not_initialized',
  };
}

module.exports = {
  getRedisClient,
  connectRedis,
  disconnectRedis,
  getRedisStatus,
};
