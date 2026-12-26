const express = require('express');
const { body } = require('express-validator');
const habitController = require('../controllers/habit.controller');
const requireAuth = require('../middleware/auth');
const validateRequest = require('../middleware/validate');

const router = express.Router();
router.use(requireAuth);

router.get('/', habitController.listHabits);
router.get('/month', habitController.getMonthlyBoard);
router.post(
  '/',
  [body('name').trim().notEmpty().withMessage('Habit name is required.'), validateRequest],
  habitController.createHabit
);
router.post(
  '/logs',
  [
    body('habitId').notEmpty().withMessage('habitId is required.'),
    body('dateKey').notEmpty().withMessage('dateKey is required.'),
    validateRequest,
  ],
  habitController.createHabitLog
);
router.post(
  '/toggle',
  [
    body('habitId').notEmpty().withMessage('habitId is required.'),
    body('dateKey').notEmpty().withMessage('dateKey is required.'),
    validateRequest,
  ],
  habitController.toggleHabitLog
);
router.patch('/:id', habitController.updateHabit);
router.delete('/:id', habitController.deleteHabit);

module.exports = router;
