const express = require('express');
const { body } = require('express-validator');
const taskController = require('../controllers/task.controller');
const requireAuth = require('../middleware/auth');
const validateRequest = require('../middleware/validate');

const router = express.Router();
router.use(requireAuth);

router.get('/', taskController.listTasks);
router.post(
  '/',
  [body('title').trim().notEmpty().withMessage('Task title is required.'), validateRequest],
  taskController.createTask
);
router.patch('/:id', taskController.updateTask);
router.delete('/:id', taskController.deleteTask);

module.exports = router;
