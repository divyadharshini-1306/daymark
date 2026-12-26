const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { connectRedis, disconnectRedis } = require('./config/redis');
const { closeReminderQueue } = require('./jobs/queue');
const {
  startReminderWorker,
  stopReminderWorker,
  recoverPendingReminders,
} = require('./jobs/reminderWorker');

/**
 * Separate background worker process for BullMQ reminder scheduling & delivery.
 */
async function startWorker() {
  console.log('[Daymark Worker] Starting background reminder worker...');
  await connectDB();
  const redisReady = await connectRedis();

  if (!redisReady) {
    console.warn(
      `[Daymark Worker] Redis is not reachable at ${env.redisUrl}. ` +
        'Start your local Redis service (Memurai or WSL2 redis-server) and restart the worker to process reminder jobs.'
    );
  } else {
    startReminderWorker();
    const recovered = await recoverPendingReminders();
    console.log(
      `[Daymark Worker] Listening on BullMQ queue "daymark-reminders". Recovered ${recovered} pending reminder(s) from MongoDB.`
    );
  }

  const shutdown = async (signal) => {
    console.log(`\n[Daymark Worker] Received ${signal}. Shutting down cleanly...`);
    await stopReminderWorker();
    await closeReminderQueue();
    await disconnectRedis();
    await disconnectDB();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startWorker().catch((err) => {
  console.error('[Daymark Worker] Failed to start:', err);
  process.exit(1);
});
