const express = require('express');
const router = express.Router();

const exportController = require('../controllers/exportController');
const { verifyToken } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');

// EXPORT PDF
router.get(
  '/pdf',
  verifyToken,
  adminOnly,
  exportController.exportAuctionPDF
);

// EXPORT EXCEL
router.get(
  '/excel',
  verifyToken,
  adminOnly,
  exportController.exportAuctionExcel
);

module.exports = router;

