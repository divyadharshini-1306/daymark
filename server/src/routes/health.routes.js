const express = require('express');
const { getDBStatus } = require('../config/db');
const { getRedisStatus } = require('../config/redis');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();

router.get('/', (req, res) => {
  const mongodb = getDBStatus();
  const redis = getRedisStatus();

  return sendSuccess(res, {
    message: 'Daymark API is running',
    data: {
      app: 'daymark-api',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      services: {
        mongodb,
        redis,
      },
    },
  });
});

module.exports = router;
