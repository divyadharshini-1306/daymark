const express = require('express');
const reflectionController = require('../controllers/reflection.controller');
const requireAuth = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/monthly', reflectionController.getMonthlyReflection);
router.put('/monthly', reflectionController.saveMonthlyReflection);

router.get('/', reflectionController.listReflections);
router.post('/', reflectionController.createReflection);
router.get('/:dateKey', reflectionController.getReflectionByDate);
router.put('/:dateKey', reflectionController.upsertReflection);
router.delete('/:dateKey', reflectionController.deleteReflection);

module.exports = router;
