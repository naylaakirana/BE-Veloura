const pool = require('../config/db');
const { success, error } = require('../utils/response');


// =========================

// BID CONTROLLER
// =========================
// Flow placeBid (butuh verifyToken):
// 1) Ambil auction_id + bid_amount
// 2) ambil user_id dari req.user
// 3) validasi: bid > 0, auction ada, status active, belum lewat end_time, bid > current_price
// 4) insert ke bids, lalu update auctions.current_price

exports.placeBid = async (req, res) => {
  try {

    const { auction_id, bid_amount } = req.body;
    const user_id = req.user.id;

    // Validasi input
    if (!auction_id || !bid_amount) {
      return error(res, 'auction_id dan bid_amount wajib diisi', 'VALIDATION_ERROR', 400);
    }

    if (Number(bid_amount) <= 0) {
      return error(res, 'Bid harus lebih besar dari 0', 'VALIDATION_ERROR', 400);
    }

    // Cari auction
    const [auction] = await pool.execute(
      `
      SELECT *
      FROM auctions
      WHERE id = ?
      `,
      [auction_id]
    );

    if (auction.length === 0) {
      return error(res, 'Auction tidak ditemukan', 'NOT_FOUND', 404);
    }

    const currentAuction = auction[0];

    // Status harus active
    if (currentAuction.status !== 'active') {
      return error(res, 'Auction belum aktif atau sudah berakhir', 'INVALID_AUCTION_STATE', 400);
    }

    // Cek waktu lelang
    const now = new Date();

    if (now > new Date(currentAuction.end_time)) {
      return error(res, 'Lelang sudah berakhir', 'AUCTION_ENDED', 400);
    }

    // Bid harus lebih tinggi
    if (Number(bid_amount) <= Number(currentAuction.current_price)) {
      return error(
        res,
        `Bid harus lebih besar dari ${currentAuction.current_price}`,
        'VALIDATION_ERROR',
        400
      );
    }

    // Simpan bid
    const [bidResult] = await pool.execute(

      `
      INSERT INTO bids
      (
        auction_id,
        user_id,
        bid_amount
      )
      VALUES (?, ?, ?)
      `,
      [
        auction_id,
        user_id,
        bid_amount
      ]
    );

    // Update harga auction (current_price mengikuti bid terakhir)
    await pool.execute(
      `
      UPDATE auctions
      SET current_price = ?
      WHERE id = ?
      `,
      [
        bid_amount,
        auction_id
      ]
    );

    return success(
      res,
      'Bid berhasil',
      {
        auctionId: Number(auction_id),
        currentHighestBid: Number(bid_amount),
        bidder: {
          id: Number(user_id),
          name: req.user?.name || undefined
        }
      },
      undefined,
      201
    );

  } catch (error) {

    console.error(error);

    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);

  }
};

exports.getHighestBid = async (req, res) => {
  try {
    // Flow:
    // - Ambil auctionId dari params
    // - Query bid tertinggi (ORDER BY bid_amount DESC LIMIT 1)
    // - Jika tidak ada bid -> return pesan
    const { auctionId } = req.params;

    const [bid] = await pool.execute(
      `
      SELECT
        bid_amount,
        user_id,
        created_at
      FROM bids
      WHERE auction_id = ?
      ORDER BY bid_amount DESC
      LIMIT 1
      `,
      [auctionId]
    );

    if (bid.length === 0) {
      return success(res, 'Belum ada bid', {
        auctionId: Number(auctionId),
        currentHighestBid: null,
        bidder: null
      }, undefined, 200);

    }

    // Shape yang dibutuhkan frontend: auctionId, currentHighestBid, bidder
    return success(
      res,
      'Highest bid fetched',
      {
        auctionId: Number(auctionId),
        currentHighestBid: Number(bid[0].bid_amount),
        bidder: {
          id: Number(bid[0].user_id),
          name: bid[0].name
        }
      },
      undefined,
      200
    );

  } catch (error) {
    // Error query / server
    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);

  }
};

exports.getBidHistory = async (req, res) => {
  try {

    const { auctionId } = req.params;

    const [bids] = await pool.execute(
      `
      SELECT
        bids.id,
        bids.bid_amount,
        bids.created_at,
        users.id AS user_id,
        users.name
      FROM bids
      JOIN users
      ON bids.user_id = users.id
      WHERE bids.auction_id = ?
      ORDER BY bids.bid_amount DESC
      `,
      [auctionId]
    );

    return success(res, 'Bid history fetched', bids);

  } catch (error) {

    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);

  }
};