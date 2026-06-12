const pool = require('../config/db');
const { success, error } = require('../utils/response');


// =========================
// WINNER CONTROLLER
// =========================
// Flow sistem winner:
// - Ditentukan dari bid tertinggi
// - Jika winners untuk auction tsb sudah ada -> tolak (mencegah duplikasi)
// - Simpan ke tabel winners lalu set auctions.status = 'ended'

// Tentukan pemenang lelang (manual dari admin)
exports.determineWinner = async (req, res) => {
  try {
    const { auctionId } = req.params;

    // Ambil bid tertinggi untuk auction
    const [highestBid] = await pool.execute(
      `
      SELECT
        user_id,
        bid_amount
      FROM bids
      WHERE auction_id = ?
      ORDER BY bid_amount DESC
      LIMIT 1
      `,
      [auctionId]
    );

    if (highestBid.length === 0) {
      // Tidak ada bid -> tidak bisa menentukan winner
      return error(res, 'Belum ada bid pada auction ini', 'NOT_FOUND', 404);
    }

    const winner = highestBid[0];

    // Cek apakah winner sudah pernah ditentukan untuk auction ini
    const [existing] = await pool.execute(
      `
      SELECT *
      FROM winners
      WHERE auction_id = ?
      `,
      [auctionId]
    );

    if (existing.length > 0) {
      return error(res, 'Pemenang sudah ditentukan', 'VALIDATION_ERROR', 400);
    }

    // Simpan pemenang ke tabel winners
    await pool.execute(
      `
      INSERT INTO winners
      (
        auction_id,
        user_id,
        winning_bid
      )
      VALUES (?, ?, ?)
      `,
      [
        auctionId,
        winner.user_id,
        winner.bid_amount
      ]
    );

    // Update status auction menjadi ended
    await pool.execute(
      `
      UPDATE auctions
      SET status = 'ended'
      WHERE id = ?
      `,
      [auctionId]
    );

    return success(res, 'Pemenang berhasil ditentukan', { auctionId, winnerId: winner.user_id, winningBid: winner.bid_amount }, undefined, 200);

  } catch (error) {
    // Error saat query/eksekusi
    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);

  }
};

// Semua pemenang
exports.getAllWinners = async (req, res) => {
  try {

    const [winners] = await pool.execute(
      `
      SELECT
        w.id,
        w.auction_id,
        u.name,
        w.winning_bid,
        w.created_at
      FROM winners w
      JOIN users u
      ON w.user_id = u.id
      ORDER BY w.created_at DESC
      `
    );

    return success(res, 'Winners fetched successfully', winners, undefined, 200);

  } catch (error) {

    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);

  }
};

// Detail pemenang
exports.getWinnerByAuction = async (req, res) => {
  try {

    const { auctionId } = req.params;

    const [winner] = await pool.execute(
      `
      SELECT
        w.id,
        w.auction_id,
        u.name,
        w.winning_bid,
        w.created_at
      FROM winners w
      JOIN users u
      ON w.user_id = u.id
      WHERE w.auction_id = ?
      `,
      [auctionId]
    );

    if (winner.length === 0) {
      return error(res, 'Pemenang belum ada', 'NOT_FOUND', 404);
    }

    return success(res, 'Winner fetched successfully', winner[0], undefined, 200);

  } catch (error) {

    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);

  }
};

exports.getLeaderboard = async (req, res) => {
  try {

    const [rows] = await pool.execute(`
      SELECT
        u.id,
        u.name,

        COUNT(w.id) AS totalWins,

        COALESCE(
          SUM(w.winning_bid),
          0
        ) AS totalSpent

      FROM users u

      LEFT JOIN winners w
      ON u.id = w.user_id

      GROUP BY
        u.id,
        u.name

      HAVING totalWins > 0

      ORDER BY
        totalWins DESC,
        totalSpent DESC
    `);

    return success(res, 'Leaderboard fetched successfully', rows, undefined, 200);

  } catch (error) {

    console.error(error);

    return error(res, 'Gagal mengambil leaderboard', 'SERVER_ERROR', 500);

  }
};