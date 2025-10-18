const express = require('express');
const router = express.Router();
const ProductsController = require('../controllers/productsController');
const { validate, validateUUID, validatePagination, schemas } = require('../middleware/validation');
const { authenticateAdmin, optionalAuth } = require('../middleware/auth');

// Routes publiques
router.get('/', validatePagination, optionalAuth, ProductsController.getAllProducts);
router.get('/:id', validateUUID('id'), ProductsController.getProductById);

// Routes admin
router.get('/admin/all', validatePagination, authenticateAdmin, ProductsController.getAllProductsAdmin);
router.post('/', validate(schemas.productCreation), authenticateAdmin, ProductsController.createProduct);
router.put('/:id', validateUUID('id'), authenticateAdmin, ProductsController.updateProduct);
router.delete('/:id', validateUUID('id'), authenticateAdmin, ProductsController.deleteProduct);

module.exports = router;