const pool = require('../config/db');
const { success, error } = require('../utils/response');


// Flow singkat:
// - ambil input dari body
// - cek item-nya ada di DB
// - parse harga & tanggal
// - tentuin status (upcoming/active/ended) berdasarkan waktu sekarang
// - insert auction ke tabel auctions
exports.createAuction = async (req, res) => {
  try {
    const {
      item_id,
      start_time,
      end_time,
      start_price,
      target_price
    } = req.body;

    // Debug biar kelihatan request masuk apa aja
    console.log('📦 Create auction request:', { item_id, start_time, end_time, start_price, target_price });

    // Validasi input wajib
    if (!item_id) {
      return error(res, 'item_id wajib diisi', 'VALIDATION_ERROR', 400);
    }
    if (!start_time) {
      return error(res, 'start_time wajib diisi', 'VALIDATION_ERROR', 400);
    }
    if (!end_time) {
      return error(res, 'end_time wajib diisi', 'VALIDATION_ERROR', 400);
    }
    if (!start_price) {
      return error(res, 'start_price wajib diisi', 'VALIDATION_ERROR', 400);
    }

    // Pastikan item yang dipakai bener-bener ada
    // poo
    const [item] = await pool.execute('SELECT * FROM items WHERE id = ?', [item_id]);
    if (item.length === 0) {
      return error(res, 'Item tidak ditemukan', 'NOT_FOUND', 404);
    }

    // Konversi angka biar aman pas insert ke DB
    const parsedStartPrice = Number(start_price);
    let parsedTargetPrice = Number(target_price);

    // start_price harus valid number
    if (isNaN(parsedStartPrice)) {
      return error(res, 'start_price harus berupa angka', 'VALIDATION_ERROR', 400);
    }

    // Kalau target_price gak dikasih / 0, ambil dari target_price item (fallback)
    if (!parsedTargetPrice || parsedTargetPrice === 0) {
      parsedTargetPrice = Number(item[0].target_price) || 1000000;
    }

    // Parse tanggal biar bisa compare ke waktu sekarang
    const startDate = new Date(start_time);
    const endDate = new Date(end_time);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return error(res, 'Format tanggal tidak valid', 'VALIDATION_ERROR', 400);
    }

    // Tentukan status lelang berdasarkan posisi waktu terhadap start/end
    const now = new Date();
    let status = 'upcoming';
    if (now >= startDate && now <= endDate) {
      status = 'active';
    } else if (now > endDate) {
      status = 'ended';
    }

    // Debug biar kelihatan data yang mau di-insert
    console.log('📝 Inserting auction:', {
      item_id,
      start_time,
      end_time,
      start_price: parsedStartPrice,
      current_price: parsedStartPrice,
      target_price: parsedTargetPrice,
      status
    });

    // Insert auction ke tabel DB
    const [result] = await pool.execute(
      `INSERT INTO auctions 
      (item_id, start_time, end_time, start_price, current_price, target_price, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        item_id,
        start_time,
        end_time,
        parsedStartPrice,
        parsedStartPrice,
        parsedTargetPrice,
        status
      ]
    );

    console.log('✅ Auction created, ID:', result.insertId);

    // Kembalikan info auction yang baru dibuat
    return success(res, 'Auction berhasil dibuat', {
      created: true,
      auctionId: result.insertId,
      item_id: item_id,
      status: status
    }, undefined, 201);

  } catch (err) {
    console.error('❌ Create auction error:', err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};

// =========================
// GET ALL AUCTIONS
// =========================
exports.getAllAuctions = async (req, res) => {
  try {
    const [auctions] = await pool.execute(`
      SELECT 
        a.*,
        i.id AS item_id,
        i.name AS item_name,
        i.description,
        i.category,
        i.image_url,
        i.initial_price,
        i.target_price,
        (SELECT COUNT(*) FROM bids WHERE auction_id = a.id) AS bid_count
      FROM auctions a
      JOIN items i ON a.item_id = i.id
      ORDER BY a.end_time ASC
    `);
    
    return success(res, 'Auctions fetched successfully', auctions);
  } catch (err) {
    console.error('Get all auctions error:', err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};

// =========================
// GET AUCTION BY ID
// =========================
exports.getAuctionById = async (req, res) => {
  try {
    const { id } = req.params;
    console.log('Get auction by ID:', id);
    
    const [auctions] = await pool.execute(`
      SELECT 
        a.*,
        i.id AS item_id,
        i.name AS item_name,
        i.description,
        i.category,
        i.image_url,
        i.initial_price,
        i.target_price
      FROM auctions a
      JOIN items i ON a.item_id = i.id
      WHERE a.id = ?
    `, [id]);

    console.log('Query result length:', auctions.length);

    if (auctions.length === 0) {
      return error(res, 'Auction tidak ditemukan', 'NOT_FOUND', 404);
    }

    return success(res, 'Auction fetched successfully', auctions[0]);
  } catch (err) {
    console.error('Get auction by id error:', err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};

// =========================
// UPDATE AUCTION
// =========================
exports.updateAuction = async (req, res) => {
  try {
    const { id } = req.params;
    const { start_time, end_time, status } = req.body;

    await pool.execute(
      `UPDATE auctions SET start_time=?, end_time=?, status=? WHERE id=?`,
      [start_time, end_time, status, id]
    );

    return success(res, 'Auction berhasil diupdate', { updated: true });
  } catch (err) {
    console.error('Update auction error:', err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};

// =========================
// DELETE AUCTION
// =========================
exports.deleteAuction = async (req, res) => {
  try {
    const { id } = req.params;

    await pool.execute('DELETE FROM auctions WHERE id = ?', [id]);

    return success(res, 'Auction berhasil dihapus', { deleted: true });
  } catch (err) {
    console.error('Delete auction error:', err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};

// =========================
// GET AUCTION PROGRESS
// =========================
exports.getAuctionProgress = async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT
        a.id AS auctionId,
        i.name AS itemName,
        COALESCE(MAX(b.bid_amount), 0) AS highestBid,
        a.target_price AS targetPrice,
        ROUND(COALESCE(MAX(b.bid_amount), 0) / a.target_price * 100, 2) AS progress
      FROM auctions a
      JOIN items i ON a.item_id = i.id
      LEFT JOIN bids b ON a.id = b.auction_id
      GROUP BY a.id
      ORDER BY progress DESC
    `);

    return success(res, 'Auction progress fetched successfully', rows);
  } catch (err) {
    console.error('Get auction progress error:', err);
    return error(res, 'Gagal mengambil progress lelang: ' + err.message, 'SERVER_ERROR', 500);
  }
};

// =========================
// GET AUCTION HISTORY (WINNERS)
// =========================
exports.getAuctionHistory = async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT
        a.id AS auctionId,
        i.name AS itemName,
        u.name AS winner,
        w.winning_bid AS winningBid,
        a.end_time AS endedAt,
        COUNT(b.id) AS totalBids
      FROM winners w
      JOIN auctions a ON w.auction_id = a.id
      JOIN users u ON w.user_id = u.id
      JOIN items i ON a.item_id = i.id
      LEFT JOIN bids b ON a.id = b.auction_id
      GROUP BY a.id, i.name, u.name, w.winning_bid, a.end_time
      ORDER BY a.end_time DESC
    `);

    return success(res, 'Auction history fetched successfully', rows);
  } catch (err) {
    console.error('Get auction history error:', err);
    return error(res, 'Gagal mengambil riwayat lelang: ' + err.message, 'SERVER_ERROR', 500);
  }
};

// =========================
// GET AUCTION DETAIL (LENGKAP)
// =========================
exports.getAuctionDetail = async (req, res) => {
  try {
    const auctionId = req.params.id;

    const [auctionRows] = await pool.execute(`
      SELECT
        a.*,
        i.id AS itemId,
        i.name AS itemName,
        i.description,
        i.category,
        i.image_url,
        i.initial_price,
        i.target_price
      FROM auctions a
      JOIN items i ON a.item_id = i.id
      WHERE a.id = ?
    `, [auctionId]);

    if (auctionRows.length === 0) {
      return error(res, 'Auction tidak ditemukan', 'NOT_FOUND', 404);
    }

    const auction = auctionRows[0];

    const [highestBidRows] = await pool.execute(`
      SELECT
        b.id,
        b.bid_amount,
        b.created_at,
        u.id AS userId,
        u.name
      FROM bids b
      JOIN users u ON b.user_id = u.id
      WHERE b.auction_id = ?
      ORDER BY b.bid_amount DESC
      LIMIT 1
    `, [auctionId]);

    const [bidHistory] = await pool.execute(`
      SELECT
        b.id,
        b.bid_amount,
        b.created_at,
        u.id AS userId,
        u.name
      FROM bids b
      JOIN users u ON b.user_id = u.id
      WHERE b.auction_id = ?
      ORDER BY b.bid_amount DESC
    `, [auctionId]);

    const now = new Date();
    const endTime = new Date(auction.end_time);

    let remainingTime;
    if (auction.status === 'ended' || endTime <= now) {
      remainingTime = { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    } else {
      const diff = endTime - now;
      remainingTime = {
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        expired: false
      };
    }

    return success(res, 'Auction detail fetched successfully', {
      auction: {
        id: auction.id,
        start_time: auction.start_time,
        end_time: auction.end_time,
        status: auction.status,
        start_price: auction.start_price,
        current_price: auction.current_price
      },
      item: {
        id: auction.itemId,
        name: auction.itemName,
        description: auction.description,
        category: auction.category,
        image_url: auction.image_url,
        initial_price: auction.initial_price,
        target_price: auction.target_price
      },
      highestBid: highestBidRows[0] || null,
      bidHistory: bidHistory,
      remainingTime: remainingTime
    });

  } catch (err) {
    console.error('Get auction detail error:', err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }

};

// =========================
// DELETE COMPLETE AUCTION (Auction + Item + Relasi)
// =========================
exports.deleteCompleteAuction = async (req, res) => {
  try {
    const { id } = req.params; // ini adalah auction_id
    console.log('🗑️ Delete complete auction by auction_id:', id);
    
    // Cek apakah auction dengan id ini ada
    const [auctions] = await pool.execute(
      'SELECT * FROM auctions WHERE id = ?',
      [id]
    );
    
    if (auctions.length === 0) {
      return error(res, 'Auction tidak ditemukan', 'NOT_FOUND', 404);
    }
    
    const itemId = auctions[0].item_id;
    const auctionId = auctions[0].id;
    
    console.log('Found auction:', { auctionId, itemId });
    
    // 1. Hapus bids terlebih dahulu (foreign key ke auctions)
    const [bidsDeleted] = await pool.execute(
      'DELETE FROM bids WHERE auction_id = ?',
      [auctionId]
    );
    console.log(`✅ Deleted ${bidsDeleted.affectedRows} bids`);
    
    // 2. Hapus winners (foreign key ke auctions)
    const [winnersDeleted] = await pool.execute(
      'DELETE FROM winners WHERE auction_id = ?',
      [auctionId]
    );
    console.log(`✅ Deleted ${winnersDeleted.affectedRows} winners`);
    
    // 3. Hapus auction
    const [auctionDeleted] = await pool.execute(
      'DELETE FROM auctions WHERE id = ?',
      [auctionId]
    );
    console.log(`✅ Deleted auction: ${auctionDeleted.affectedRows}`);
    
    // 4. Hapus item
    const [itemDeleted] = await pool.execute(
      'DELETE FROM items WHERE id = ?',
      [itemId]
    );
    console.log(`✅ Deleted item: ${itemDeleted.affectedRows}`);
    
    return success(res, 'Auction dan item berhasil dihapus', { 
      deleted: true,
      auctionId: auctionId,
      itemId: itemId,
      bidsDeleted: bidsDeleted.affectedRows,
      winnersDeleted: winnersDeleted.affectedRows
    });
    
  } catch (err) {
    console.error('❌ Delete complete auction error:', err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};

// alternatif
exports.deleteAuctionByItemId = async (req, res) => {
  try {
    const { itemId } = req.params;
    console.log('🗑️ Delete auction by item_id:', itemId);
    
    // Cek apakah auction dengan item_id ini ada
    const [auctions] = await pool.execute(
      'SELECT * FROM auctions WHERE item_id = ?',
      [itemId]
    );
    
    if (auctions.length === 0) {
      return success(res, 'No auction found for this item', { auctionDeleted: false });
    }
    
    const auctionId = auctions[0].id;
    
    // Hapus bids
    await pool.execute('DELETE FROM bids WHERE auction_id = ?', [auctionId]);
    
    // Hapus winners
    await pool.execute('DELETE FROM winners WHERE auction_id = ?', [auctionId]);
    
    // Hapus auction
    await pool.execute('DELETE FROM auctions WHERE item_id = ?', [itemId]);
    
    console.log(' Auction deleted for item_id:', itemId);
    
    return success(res, 'Auction deleted successfully', { auctionDeleted: true });
  } catch (err) {
    console.error(' Delete auction by item_id error:', err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};