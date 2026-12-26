const mongoose = require('mongoose');
const env = require('./env');

mongoose.set('strictQuery', true);

async function connectDB(uri = env.mongoUri) {
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    if (!env.isTest) {
      console.log(`[MongoDB] Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);
    }
    return true;
  } catch (err) {
    console.error(
      `[MongoDB] Connection failed (${uri}): ${err.message}. Ensure local MongoDB service is running.`
    );
    return false;
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function getDBStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const state = states[mongoose.connection.readyState] || 'unknown';
  return {
    connected: mongoose.connection.readyState === 1,
    state,
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
}

module.exports = { connectDB, disconnectDB, getDBStatus };
