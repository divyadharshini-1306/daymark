const express = require('express');
const sessionController = require('../controllers/session.controller');
const requireAuth = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', sessionController.listSessions);
router.post('/revoke-others', sessionController.revokeOtherSessions);
router.delete('/:id', sessionController.revokeSession);

module.exports = router;
