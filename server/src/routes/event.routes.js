const express = require('express');
const { body } = require('express-validator');
const eventController = require('../controllers/event.controller');
const requireAuth = require('../middleware/auth');
const validateRequest = require('../middleware/validate');

const router = express.Router();
router.use(requireAuth);

router.get('/', eventController.listEvents);
router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Event title is required.'),
    body('startDate').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Valid startDate (YYYY-MM-DD) is required.'),
    validateRequest,
  ],
  eventController.createEvent
);
router.patch('/:id', eventController.updateEvent);
router.delete('/:id', eventController.deleteEvent);

module.exports = router;
