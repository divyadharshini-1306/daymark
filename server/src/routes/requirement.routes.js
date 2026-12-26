const express = require('express');
const { body } = require('express-validator');
const requirementController = require('../controllers/requirement.controller');
const requireAuth = require('../middleware/auth');
const validateRequest = require('../middleware/validate');

const router = express.Router();
router.use(requireAuth);

router.get('/', requirementController.listRequirements);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Requirement name is required.'),
    body('targetValue').isFloat({ gt: 0 }).withMessage('Target must be greater than 0.'),
    validateRequest,
  ],
  requirementController.createRequirement
);
router.put('/logs', requirementController.upsertLog);
router.get('/:id/history', requirementController.getRequirementHistory);
router.patch('/:id', requirementController.updateRequirement);
router.delete('/:id', requirementController.deleteRequirement);

module.exports = router;
