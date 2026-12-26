const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const sessionRoutes = require('./session.routes');
const goalRoutes = require('./goal.routes');
const taskRoutes = require('./task.routes');
const habitRoutes = require('./habit.routes');
const eventRoutes = require('./event.routes');
const reflectionRoutes = require('./reflection.routes');
const requirementRoutes = require('./requirement.routes');
const analyticsRoutes = require('./analytics.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/sessions', sessionRoutes);
router.use('/goals', goalRoutes);
router.use('/tasks', taskRoutes);
router.use('/habits', habitRoutes);
router.use('/events', eventRoutes);
router.use('/reflections', reflectionRoutes);
router.use('/requirements', requirementRoutes);
router.use('/', analyticsRoutes);

module.exports = router;
