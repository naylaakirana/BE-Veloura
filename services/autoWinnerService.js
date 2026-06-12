const cron = require('node-cron');
const pool = require('../config/db');

// =========================
// AUTO WINNER SERVICE (cron)
// =========================
// Flow per eksekusi cron:
// 1) Ambil koneksi DB
// 2) Cari auction yang statusnya active dan sudah lewat end_time
// 3) Untuk tiap auction:
//    - beginTransaction
//    - cek winner sudah ada?
//    - kalau belum: ambil bid tertinggi
//    - jika tidak ada bid: set auction ended
//    - jika ada bid: insert ke winners lalu set auction ended
//    - commit / rollback sesuai hasil

const startAutoWinner = () => {

  // Jalankan setiap menit (* * * * *)
  cron.schedule('* * * * *', async () => {

    let connection;

    try {

      // Ambil dedicated connection agar bisa beginTransaction
      connection = await pool.getConnection();

      // Cari auction yang sudah expired
      const [expiredAuctions] = await connection.execute(`
        SELECT *
        FROM auctions
        WHERE status = 'active'
        AND end_time <= NOW()
      `);

      // Tidak ada yang expired -> stop
      if (!expiredAuctions.length) return;

      // Proses satu per satu supaya aman secara transaksi per auction
      for (const auction of expiredAuctions) {

        await connection.beginTransaction();

        try {

          // Cek apakah winner sudah pernah dibuat (mencegah duplikasi)
          const [existingWinner] = await connection.execute(`
            SELECT id
            FROM winners
            WHERE auction_id = ?
          `, [auction.id]);

          if (existingWinner.length) {
            await connection.commit();
            continue;
          }

          // Ambil bid tertinggi untuk auction ini
          const [highestBid] = await connection.execute(`
            SELECT *
            FROM bids
            WHERE auction_id = ?
            ORDER BY bid_amount DESC
            LIMIT 1
          `, [auction.id]);

          // Kalau tidak ada bid: langsung set auction ended
          if (!highestBid.length) {

            await connection.execute(`
              UPDATE auctions
              SET status='ended'
              WHERE id=?
            `, [auction.id]);

            await connection.commit();
            continue;
          }

          const winner = highestBid[0];

          // Simpan pemenang ke tabel winners
          await connection.execute(`
            INSERT INTO winners
            (
              auction_id,
              user_id,
              winning_bid
            )
            VALUES (?, ?, ?)
          `, [
            auction.id,
            winner.user_id,
            winner.bid_amount
          ]);

          // Set status auction menjadi ended
          await connection.execute(`
            UPDATE auctions
            SET status='ended'
            WHERE id=?
          `, [auction.id]);

          // Commit transaksi
          await connection.commit();

          console.log(
            `🏆 Winner otomatis dibuat untuk auction ${auction.id}`
          );

        } catch (error) {

          // Jika terjadi error di tengah proses: rollback
          await connection.rollback();
          console.error(error);

        }

      }

    } catch (err) {

      // Error level servis/cronnya
      console.error('Auto Winner Error:', err);

    } finally {

      // Lepaskan koneksi
      if (connection) connection.release();

    }

  });

};

module.exports = startAutoWinner;

