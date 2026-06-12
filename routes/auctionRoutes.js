const express = require('express');
const router = express.Router();

const auctionController = require('../controllers/auctionController');

const { verifyToken } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');

// =========================
// PUBLIC ROUTES (tanpa login)
// =========================
// Yang bisa diakses tanpa token:
// - progress lelang
// - list semua auction
// - history (pakai winners)
// - detail auction lengkap
router.get('/progress', auctionController.getAuctionProgress);
router.get('/', auctionController.getAllAuctions);
router.get('/history', auctionController.getAuctionHistory);
router.get('/:id/detail', auctionController.getAuctionDetail);

// adm routes
// Yang butuh login + role admin:
// - bikin auction
// - update auction
// - hapus auction
router.post('/', verifyToken, adminOnly, auctionController.createAuction);
router.put('/:id', verifyToken, adminOnly, auctionController.updateAuction);
// Delete auction saja (tanpa item) - OPSIONAL
router.delete('/auction-only/:id', verifyToken, adminOnly, auctionController.deleteAuction);

// Delete complete (auction + item)
router.delete('/:id', verifyToken, adminOnly, auctionController.deleteCompleteAuction);

// Delete by item ID
router.delete('/item/:itemId', verifyToken, adminOnly, auctionController.deleteAuctionByItemId);


// Karena route '/:id' itu catch-all, jadi taruh paling bawah biar gak ngerusak route lain.
router.get('/:id', auctionController.getAuctionById);


module.exports = router;