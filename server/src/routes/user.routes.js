const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { body } = require('express-validator');
const userController = require('../controllers/user.controller');
const requireAuth = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const AppError = require('../utils/AppError');

const router = express.Router();
router.use(requireAuth);

const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext) ? ext : '.png';
    cb(null, `avatar-${req.user._id}-${Date.now()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    return cb(new AppError('Only PNG, JPG, and WebP images are allowed.', 400));
  },
});

router.get('/profile', userController.getProfile);
router.patch('/profile', userController.updateProfile);
router.post('/avatar', upload.single('avatar'), userController.uploadAvatar);
router.patch('/preferences', userController.updatePreferences);

router.post(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters long.')
      .matches(/[A-Z]/)
      .withMessage('Include at least one uppercase letter.')
      .matches(/[a-z]/)
      .withMessage('Include at least one lowercase letter.')
      .matches(/\d/)
      .withMessage('Include at least one number.'),
    validateRequest,
  ],
  userController.changePassword
);

router.post(
  '/request-email-change',
  [
    body('newEmail').isEmail().normalizeEmail().withMessage('Valid new email is required.'),
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    validateRequest,
  ],
  userController.requestEmailChange
);

router.post(
  '/confirm-email-change',
  [body('token').notEmpty().withMessage('Token is required.'), validateRequest],
  userController.confirmEmailChange
);

router.post('/2fa/setup', userController.setupTwoFactor);
router.post(
  '/2fa/verify',
  [body('code').isLength({ min: 6, max: 6 }).withMessage('Enter a 6-digit code.'), validateRequest],
  userController.verifyAndEnableTwoFactor
);
router.post(
  '/2fa/disable',
  [body('currentPassword').notEmpty().withMessage('Current password is required.'), validateRequest],
  userController.disableTwoFactor
);

router.get('/export', userController.exportPersonalData);
router.delete(
  '/account',
  [
    body('currentPassword').notEmpty().withMessage('Password confirmation is required.'),
    body('confirmation').equals('DELETE').withMessage('Type DELETE to confirm.'),
    validateRequest,
  ],
  userController.deleteAccount
);

module.exports = router;
