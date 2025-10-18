const express = require('express');
const router = express.Router();
const PacksController = require('../controllers/packsController');
const { validate, validateUUID, validatePagination, schemas } = require('../middleware/validation');
const { authenticateAdmin } = require('../middleware/auth');

// Routes publiques
router.get('/', validatePagination, PacksController.getAllPacks);
router.get('/:id', validateUUID('id'), PacksController.getPackById);

// Routes admin
router.get('/admin/all', validatePagination, authenticateAdmin, PacksController.getAllPacksAdmin);
router.post('/', validate(schemas.packCreation), authenticateAdmin, PacksController.createPack);
router.put('/:id', validateUUID('id'), authenticateAdmin, PacksController.updatePack);
router.delete('/:id', validateUUID('id'), authenticateAdmin, PacksController.deletePack);

module.exports = router;