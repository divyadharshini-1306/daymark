const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { connectRedis, disconnectRedis } = require('./config/redis');

async function startServer() {
  await connectDB();
  await connectRedis();

  const server = app.listen(env.port, () => {
    console.log(`[Daymark API] Listening on http://localhost:${env.port}`);
    console.log(`[Daymark API] Allowing CORS origin: ${env.clientOrigin}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[Daymark API] Received ${signal}. Shutting down cleanly...`);
    server.close(async () => {
      await disconnectRedis();
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[Daymark API] Failed to start:', err);
  process.exit(1);
});
