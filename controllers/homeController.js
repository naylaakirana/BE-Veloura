// controllers/homeController.js

const pool = require('../config/db');
const { success, error } = require('../utils/response');



// =========================
// HOME CONTROLLER (public landing)
// =========================
// Flow:
// - Ambil beberapa daftar lelang untuk ditampilkan di halaman home:
//   1) featuredAuctions: auction active dengan current_price tertinggi
//   2) endingSoon: auction active dengan end_time paling dekat
//   3) newAuctions: auction terbaru berdasarkan start_time
// - Ambil leaderboard berdasarkan totalWins (dari winners)
// - Return semuanya dalam 1 response JSON

exports.getHome = async (req, res) => {
  try {
    // 1) Featured: active auctions, urut by current_price desc
    const [featuredAuctions] = await pool.execute(`
      SELECT
        a.id,
        i.name AS itemName,
        i.image_url,
        a.current_price,
        a.end_time
      FROM auctions a
      JOIN items i
        ON a.item_id = i.id
      WHERE a.status = 'active'
      ORDER BY a.current_price DESC
      LIMIT 5
    `);

    // 2) Ending soon: active auctions, urut by end_time asc
    const [endingSoon] = await pool.execute(`
      SELECT
        a.id,
        i.name AS itemName,
        i.image_url,
        a.current_price,
        a.end_time
      FROM auctions a
      JOIN items i
        ON a.item_id = i.id
      WHERE a.status = 'active'
      ORDER BY a.end_time ASC
      LIMIT 5
    `);

    // 3) New auctions: urut start_time desc (terbaru)
    const [newAuctions] = await pool.execute(`
      SELECT
        a.id,
        i.name AS itemName,
        i.image_url,
        a.current_price,
        a.start_time
      FROM auctions a
      JOIN items i
        ON a.item_id = i.id
      ORDER BY a.start_time DESC
      LIMIT 5
    `);

    // 4) Leaderboard: winner dengan totalWins tertinggi
    const [leaderboard] = await pool.execute(`
      SELECT
        u.name,
        COUNT(w.id) AS totalWins,
        COALESCE(SUM(w.winning_bid),0) AS totalSpent
      FROM winners w
      JOIN users u
        ON w.user_id = u.id
      GROUP BY u.id
      ORDER BY totalWins DESC
      LIMIT 5
    `);

    // Gabungkan semua data untuk homepage
    return success(res, 'Home data fetched successfully', {
      featuredAuctions,
      endingSoon,
      newAuctions,
      leaderboard
    }, undefined, 200);

  } catch (error) {
    // Error query / server
    console.error(error);

    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);

  }
};
