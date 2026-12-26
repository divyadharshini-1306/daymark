const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const requireAuth = require('../middleware/auth');

const router = express.Router();

// Attach requireAuth per route so unmatched /api/* paths fall through to 404 handler
router.get('/dashboard', requireAuth, analyticsController.getDashboard);
router.get('/analytics', requireAuth, analyticsController.getAnalytics);
router.get('/notifications', requireAuth, analyticsController.listNotifications);
router.post('/notifications/read-all', requireAuth, analyticsController.markAllNotificationsRead);
router.patch('/notifications/:id/read', requireAuth, analyticsController.markNotificationRead);
router.delete('/notifications/:id', requireAuth, analyticsController.deleteNotification);

module.exports = router;
