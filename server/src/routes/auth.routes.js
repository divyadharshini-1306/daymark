const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/auth.controller');
const requireAuth = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

const passwordRules = body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters long.')
  .matches(/[A-Z]/)
  .withMessage('Password must contain at least one uppercase letter.')
  .matches(/[a-z]/)
  .withMessage('Password must contain at least one lowercase letter.')
  .matches(/\d/)
  .withMessage('Password must contain at least one number.');

router.post(
  '/register',
  authLimiter,
  [
    body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be 2–100 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
    passwordRules,
    body('acceptTerms').equals('true').optional(),
    validateRequest,
  ],
  authController.register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
    validateRequest,
  ],
  authController.login
);

router.post('/logout', authController.logout);
router.post('/refresh', authController.refresh);
router.get('/me', requireAuth, authController.me);

router.post(
  '/verify-email',
  [body('token').notEmpty().withMessage('Verification token is required.'), validateRequest],
  authController.verifyEmail
);

router.post(
  '/forgot-password',
  authLimiter,
  [body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'), validateRequest],
  authController.forgotPassword
);

router.post(
  '/reset-password',
  authLimiter,
  [body('token').notEmpty().withMessage('Reset token is required.'), passwordRules, validateRequest],
  authController.resetPassword
);

router.patch('/onboarding', requireAuth, authController.completeOnboarding);

module.exports = router;
