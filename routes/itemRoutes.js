const express = require('express');
const router = express.Router();

const itemController = require('../controllers/itemController');

const { verifyToken } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');
const upload = require('../middleware/upload');

// =========================
// PUBLIC ROUTES (tanpa login)
// =========================
// Flow: controller ambil data item dari database

// Get All Items
router.get(
  '/',
  itemController.getAllItems
);


// Get Item By ID
router.get(
  '/:id',
  itemController.getItemById
);

// =========================
// ADMIN ROUTES (wajib login + role admin)
// Flow: verifyToken -> adminOnly -> controller
// =========================

// Create Item
router.post(
  '/',
  verifyToken,
  adminOnly,
  upload.single('image'),
  itemController.createItem
);

// Update Item
router.put(
  '/:id',
  verifyToken,
  adminOnly,
  upload.single('image'),
  itemController.updateItem
);

// Delete Item
router.delete(
  '/:id',
  verifyToken,
  adminOnly,
  itemController.deleteItem
);

module.exports = router;