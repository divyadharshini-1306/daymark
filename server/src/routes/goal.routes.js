const express = require('express');
const { body } = require('express-validator');
const goalController = require('../controllers/goal.controller');
const requireAuth = require('../middleware/auth');
const validateRequest = require('../middleware/validate');

const router = express.Router();
router.use(requireAuth);

router.get('/', goalController.listGoals);
router.post('/categories', [body('name').trim().notEmpty(), validateRequest], goalController.addCustomCategory);
router.get('/:id', goalController.getGoal);
router.post(
  '/',
  [body('title').trim().notEmpty().withMessage('Goal title is required.'), validateRequest],
  goalController.createGoal
);
router.patch('/:id', goalController.updateGoal);
router.delete('/:id', goalController.deleteGoal);

module.exports = router;
