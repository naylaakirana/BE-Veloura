const express = require('express');
const router = express.Router();

const bidController = require('../controllers/bidController');

const { verifyToken } = require('../middleware/auth');

// =========================
// BID ROUTES
// =========================
// Flow umum:
// - POST / (place bid): perlu token (ambil req.user)
// - GET untuk baca data bid: gak perlu token

// Place bid ke auction tertentu
router.post(
  '/',
  verifyToken,
  bidController.placeBid
);


// History bid untuk satu auction (urut bid desc)
router.get(
  '/auction/:auctionId',
  bidController.getBidHistory
);

// Ambil bid tertinggi untuk satu auction
router.get(
  '/highest/:auctionId',
  bidController.getHighestBid
);

module.exports = router;

