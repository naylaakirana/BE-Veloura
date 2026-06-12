const express = require('express');
const router = express.Router();

const winnerController = require('../controllers/winnerController');
const { verifyToken } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');

// =========================
// LEADERBOARD (public)
// =========================
// Flow: langsung ambil ranking dari winners di database
router.get(
  '/leaderboard',
  winnerController.getLeaderboard
);

// =========================
// WINNER SYSTEM (admin)
// Flow: verifyToken -> adminOnly -> controller
// =========================

// Tentukan winner untuk auction tertentu (manual dari admin)
router.post(
  '/winners/:auctionId',
  verifyToken,
  adminOnly,
  winnerController.determineWinner
);

// Semua winner (admin)
router.get(
  '/winners',
  verifyToken,
  adminOnly,
  winnerController.getAllWinners
);

// Winner detail per auction (admin)
router.get(
  '/winners/:auctionId',
  verifyToken,
  adminOnly,
  winnerController.getWinnerByAuction
);


module.exports = router;

