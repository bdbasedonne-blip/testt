const express = require('express');
const router = express.Router();
const OrdersController = require('../controllers/ordersController');
const { validate, validateUUID, validatePagination, schemas } = require('../middleware/validation');
const { authenticateUser, authenticateAdmin, optionalAuth } = require('../middleware/auth');

// Routes utilisateur
router.post('/', validate(schemas.orderCreation), optionalAuth, OrdersController.createOrder);
router.get('/my-orders', validatePagination, authenticateUser, OrdersController.getUserOrders);
router.get('/:id', validateUUID('id'), optionalAuth, OrdersController.getOrderById);

// Routes admin
router.get('/admin/all', validatePagination, authenticateAdmin, OrdersController.getAllOrdersAdmin);
router.put('/:id/status', validateUUID('id'), authenticateAdmin, OrdersController.updateOrderStatus);

module.exports = router;