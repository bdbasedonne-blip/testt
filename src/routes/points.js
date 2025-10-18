const express = require('express');
const router = express.Router();
const PointsController = require('../controllers/pointsController');
const { validatePagination } = require('../middleware/validation');
const { authenticateUser, authenticateAdmin } = require('../middleware/auth');

// Routes utilisateur
router.get('/balance', authenticateUser, PointsController.getPointsBalance);
router.get('/history', validatePagination, authenticateUser, PointsController.getPointsHistory);
router.get('/calculate', PointsController.calculatePoints);
router.get('/convert', PointsController.convertPointsToFcfa);

// Routes admin
router.get('/admin/stats', authenticateAdmin, PointsController.getGlobalPointsStats);
router.post('/admin/add', authenticateAdmin, PointsController.addPointsManually);

module.exports = router;