const express = require('express');
const router = express.Router();

// Import des routes
const authRoutes = require('./auth');
const productsRoutes = require('./products');
const categoriesRoutes = require('./categories');
const packsRoutes = require('./packs');
const ordersRoutes = require('./orders');
const pointsRoutes = require('./points');
const referralsRoutes = require('./referrals');

// Route de santé de l'API
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API School Supplies E-commerce fonctionne correctement',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Montage des routes
router.use('/auth', authRoutes);
router.use('/products', productsRoutes);
router.use('/categories', categoriesRoutes);
router.use('/packs', packsRoutes);
router.use('/orders', ordersRoutes);
router.use('/points', pointsRoutes);
router.use('/referrals', referralsRoutes);

module.exports = router;