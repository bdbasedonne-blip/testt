const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');
const { validate, schemas } = require('../middleware/validation');
const { authenticateUser } = require('../middleware/auth');

// Routes publiques
router.post('/register', validate(schemas.userRegistration), AuthController.register);
router.post('/login', validate(schemas.userLogin), AuthController.login);
router.post('/admin/login', validate(schemas.userLogin), AuthController.adminLogin);

// Routes protégées
router.get('/profile', authenticateUser, AuthController.getProfile);
router.put('/profile', authenticateUser, AuthController.updateProfile);
router.post('/change-password', authenticateUser, AuthController.changePassword);

module.exports = router;