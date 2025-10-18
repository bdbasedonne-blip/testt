const express = require('express');
const router = express.Router();
const CategoriesController = require('../controllers/categoriesController');
const { validate, validateUUID, validatePagination, schemas } = require('../middleware/validation');
const { authenticateAdmin } = require('../middleware/auth');

// Routes publiques
router.get('/', CategoriesController.getAllCategories);
router.get('/:id', validateUUID('id'), CategoriesController.getCategoryById);
router.get('/:id/products', validateUUID('id'), validatePagination, CategoriesController.getCategoryProducts);

// Routes admin
router.post('/', validate(schemas.categoryCreation), authenticateAdmin, CategoriesController.createCategory);
router.put('/:id', validateUUID('id'), authenticateAdmin, CategoriesController.updateCategory);
router.delete('/:id', validateUUID('id'), authenticateAdmin, CategoriesController.deleteCategory);

module.exports = router;