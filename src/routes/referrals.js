const express = require('express');
const router = express.Router();
const ReferralController = require('../controllers/referralController');
const { validatePagination } = require('../middleware/validation');
const { authenticateUser, authenticateAdmin } = require('../middleware/auth');

// Routes publiques
router.get('/validate/:code', ReferralController.validateReferralCode);

// Routes utilisateur
router.get('/my-code', authenticateUser, ReferralController.getReferralCode);
router.get('/stats', authenticateUser, ReferralController.getReferralStats);
router.get('/referred-users', validatePagination, authenticateUser, ReferralController.getReferredUsers);
router.get('/dashboard', authenticateUser, ReferralController.getReferralDashboard);

// Routes admin
router.get('/admin/stats', authenticateAdmin, ReferralController.getGlobalReferralStats);
router.post('/admin/:referral_id/complete', authenticateAdmin, ReferralController.forceCompleteReferral);

module.exports = router;