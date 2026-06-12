const express = require('express');
const router = express.Router();

const adminController = require('../controllers/adminController');
const { verifyToken } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');

// =========================
// ADMIN ROUTES (butuh admin)
// Flow: verifyToken -> adminOnly -> controller
// =========================

// Dashboard statistik utama
router.get('/dashboard', verifyToken, adminOnly, adminController.getDashboard);

// Analytics (top auction/user + revenue ringkas)
router.get('/analytics', verifyToken, adminOnly, adminController.getAnalytics);

// Stats agregat (highest/lowest/average/totals)
router.get('/stats', verifyToken, adminOnly, adminController.getStats);

// =========================
// USER MANAGEMENT (Admin)
// =========================
router.get('/users', verifyToken, adminOnly, adminController.getAllUsersWithWins);
router.get('/users/:id', verifyToken, adminOnly, adminController.getUserById);
router.put('/users/:id/role', verifyToken, adminOnly, adminController.updateUserRole);
router.delete('/users/:id', verifyToken, adminOnly, adminController.deleteUser);

// =========================
// WINNERS MANAGEMENT
// =========================
router.get('/winners', verifyToken, adminOnly, adminController.getWinners);
router.get('/winners/auction/:auctionId', verifyToken, adminOnly, adminController.getWinnerByAuction);

// =========================
// BIDS MANAGEMENT (Recent activity)
// =========================
router.get('/recent-bids', verifyToken, adminOnly, adminController.getRecentBids);


module.exports = router;