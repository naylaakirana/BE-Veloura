const pool = require('../config/db');
const { success, error } = require('../utils/response');


exports.getDashboard = async (req, res) => {
  try {
    const [users] = await pool.execute('SELECT COUNT(*) AS totalUsers FROM users');
    const [items] = await pool.execute('SELECT COUNT(*) AS totalItems FROM items');
    const [auctions] = await pool.execute('SELECT COUNT(*) AS totalAuctions FROM auctions');
    const [bids] = await pool.execute('SELECT COUNT(*) AS totalBids FROM bids');

    const [revenue] = await pool.execute(`
      SELECT COALESCE(SUM(winning_bid), 0) AS totalRevenue FROM winners
    `);

    const [activeAuctions] = await pool.execute(`
      SELECT COUNT(*) AS activeAuctions FROM auctions WHERE status = 'active'
    `);
    const [endedAuctions] = await pool.execute(`
      SELECT COUNT(*) AS endedAuctions FROM auctions WHERE status = 'ended'
    `);
    const [upcomingAuctions] = await pool.execute(`
      SELECT COUNT(*) AS upcomingAuctions FROM auctions WHERE status = 'upcoming'
    `);

    const [highestBid] = await pool.execute(`
      SELECT COALESCE(MAX(bid_amount), 0) AS highestBid FROM bids
    `);

    const [latestWinner] = await pool.execute(`
      SELECT u.name, w.winning_bid
      FROM winners w
      JOIN users u ON w.user_id = u.id
      ORDER BY w.id DESC LIMIT 1
    `);

    return success(res, 'Dashboard fetched successfully', {
      totalUsers: users[0].totalUsers,
      totalItems: items[0].totalItems,
      totalAuctions: auctions[0].totalAuctions,
      totalBids: bids[0].totalBids,
      totalRevenue: revenue[0].totalRevenue,
      activeAuctions: activeAuctions[0].activeAuctions,
      endedAuctions: endedAuctions[0].endedAuctions,
      upcomingAuctions: upcomingAuctions[0].upcomingAuctions,
      highestBid: highestBid[0].highestBid,
      latestWinner: latestWinner.length > 0 ? latestWinner[0].name : null,
      latestWinningBid: latestWinner.length > 0 ? latestWinner[0].winning_bid : null
    });
  } catch (err) {
    console.error(err);
    return error(res, 'Database error', 'SERVER_ERROR', 500, err.message);
  }
};

// analisis
exports.getAnalytics = async (req, res) => {
  try {
    const [topAuction] = await pool.execute(`
      SELECT a.id AS auctionId, i.name AS itemName, MAX(w.winning_bid) AS highestBid
      FROM winners w
      JOIN auctions a ON w.auction_id = a.id
      JOIN items i ON a.item_id = i.id
      GROUP BY a.id, i.name
      ORDER BY highestBid DESC LIMIT 1
    `);

    const [topUser] = await pool.execute(`
      SELECT u.name, COUNT(w.id) AS wins
      FROM users u
      JOIN winners w ON u.id = w.user_id
      GROUP BY u.id, u.name
      ORDER BY wins DESC LIMIT 1
    `);

    const [revenue] = await pool.execute(`
      SELECT COALESCE(SUM(winning_bid), 0) AS totalRevenue FROM winners
    `);

    const [average] = await pool.execute(`
      SELECT COALESCE(AVG(winning_bid), 0) AS averageWinningBid FROM winners
    `);

    const [finished] = await pool.execute(`
      SELECT COUNT(*) AS totalFinishedAuctions FROM winners
    `);

    return success(res, 'Analytics fetched successfully', {
      topAuction: topAuction.length > 0 ? topAuction[0] : null,
      mostSuccessfulUser: topUser.length > 0 ? topUser[0] : null,
      totalRevenue: revenue[0].totalRevenue,
      averageWinningBid: average[0].averageWinningBid,
      totalFinishedAuctions: finished[0].totalFinishedAuctions
    });
  } catch (err) {
    console.error(err);
    return error(res, 'Database error', 'SERVER_ERROR', 500, err.message);
  }
};

// statistik
exports.getStats = async (req, res) => {
  try {
    const [stats] = await pool.execute(`
      SELECT
        MAX(winning_bid) AS highestWinningBid,
        MIN(winning_bid) AS lowestWinningBid,
        ROUND(AVG(winning_bid), 2) AS averageWinningBid,
        COUNT(*) AS totalFinishedAuctions,
        COALESCE(SUM(winning_bid), 0) AS totalRevenue
      FROM winners
    `);
    return success(res, 'Stats fetched successfully', stats[0]);
  } catch (err) {
    console.error(err);
    return error(res, 'Database error', 'SERVER_ERROR', 500, err.message);
  }
};


exports.getAllUsersWithWins = async (req, res) => {
  try {
    // Ambil semua user dengan statistik
    const [users] = await pool.execute(`
      SELECT 
        u.id,
        u.name,
        u.email,
        u.role,
        u.created_at,
        (SELECT COUNT(*) FROM bids WHERE user_id = u.id) AS total_bids,
        (SELECT COUNT(*) FROM winners WHERE user_id = u.id) AS total_wins,
        (SELECT COALESCE(SUM(winning_bid), 0) FROM winners WHERE user_id = u.id) AS total_spent
      FROM users u
      ORDER BY u.created_at DESC
    `);

    // Untuk setiap user, ambil detail kemenangan mereka
    for (let user of users) {
      const [wins] = await pool.execute(`
        SELECT 
          w.id,
          w.auction_id,
          w.winning_bid,
          w.created_at AS won_at,
          i.name AS item_name,
          i.image_url
        FROM winners w
        JOIN auctions a ON w.auction_id = a.id
        JOIN items i ON a.item_id = i.id
        WHERE w.user_id = ?
        ORDER BY w.created_at DESC
      `, [user.id]);
      
      user.wins = wins;
    }

    // Kirim response
    return success(res, 'Users fetched successfully', users);
  } catch (err) {
    console.error('GetAllUsersWithWins error:', err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};


exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [users] = await pool.execute(`
      SELECT 
        u.id,
        u.name,
        u.email,
        u.role,
        u.created_at,
        (SELECT COUNT(*) FROM bids WHERE user_id = u.id) AS total_bids,
        (SELECT COUNT(*) FROM winners WHERE user_id = u.id) AS total_wins,
        (SELECT COALESCE(SUM(winning_bid), 0) FROM winners WHERE user_id = u.id) AS total_spent
      FROM users u
      WHERE u.id = ?
    `, [id]);

    if (users.length === 0) {
      return error(res, 'User tidak ditemukan', 'NOT_FOUND', 404);
    }

    const user = users[0];
    
    const [wins] = await pool.execute(`
      SELECT 
        w.id,
        w.auction_id,
        w.winning_bid,
        w.created_at AS won_at,
        i.name AS item_name,
        i.image_url
      FROM winners w
      JOIN auctions a ON w.auction_id = a.id
      JOIN items i ON a.item_id = i.id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC
    `, [id]);
    
    user.wins = wins;

    return success(res, 'User fetched successfully', user);
  } catch (err) {
    console.error(err);
    return error(res, 'Database error', 'SERVER_ERROR', 500, err.message);
  }
};


exports.updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    //includes
    if (!['user', 'admin'].includes(role)) {
      return error(res, 'Role harus berupa "user" atau "admin"', 'VALIDATION_ERROR', 400);
    }

    await pool.execute('UPDATE users SET role = ? WHERE id = ?', [role, id]);
    return success(res, 'User role updated successfully', { updated: true });
  } catch (err) {
    console.error(err);
    return error(res, 'Database error', 'SERVER_ERROR', 500, err.message);
  }
};


exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if user exists
    const [users] = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
    if (users.length === 0) {
      return error(res, 'User tidak ditemukan', 'NOT_FOUND', 404);
    }
    
    // Delete user's bids first (foreign key)
    await pool.execute('DELETE FROM bids WHERE user_id = ?', [id]);
    // Delete user's winners
    await pool.execute('DELETE FROM winners WHERE user_id = ?', [id]);
    // Delete user
    await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    
    return success(res, 'User deleted successfully', { deleted: true });
  } catch (err) {
    console.error(err);
    return error(res, 'Database error', 'SERVER_ERROR', 500, err.message);
  }
};


exports.getWinners = async (req, res) => {
  try {
    const [winners] = await pool.execute(`
      SELECT 
        w.id,
        w.auction_id,
        w.user_id,
        w.winning_bid,
        w.created_at AS won_at,
        u.name AS winner_name,
        u.email AS winner_email,
        i.name AS item_name,
        i.image_url,
        a.end_time
      FROM winners w
      JOIN users u ON w.user_id = u.id
      JOIN auctions a ON w.auction_id = a.id
      JOIN items i ON a.item_id = i.id
      ORDER BY w.created_at DESC
    `);

    return success(res, 'Winners fetched successfully', winners);
  } catch (err) {
    console.error(err);
    return error(res, 'Database error', 'SERVER_ERROR', 500, err.message);
  }
};

exports.getWinnerByAuction = async (req, res) => {
  try {
    const { auctionId } = req.params;
    
    const [winners] = await pool.execute(`
      SELECT 
        w.id,
        w.auction_id,
        w.user_id,
        w.winning_bid,
        w.created_at AS won_at,
        u.name AS winner_name,
        u.email AS winner_email,
        i.name AS item_name,
        i.image_url
      FROM winners w
      JOIN users u ON w.user_id = u.id
      JOIN auctions a ON w.auction_id = a.id
      JOIN items i ON a.item_id = i.id
      WHERE w.auction_id = ?
    `, [auctionId]);

    if (winners.length === 0) {
      return success(res, 'No winner found for this auction', { winner: null });
    }

    return success(res, 'Winner fetched successfully', winners[0]);
  } catch (err) {
    console.error(err);
    return error(res, 'Database error', 'SERVER_ERROR', 500, err.message);
  }
};


exports.getRecentBids = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    
    const [recentBids] = await pool.execute(`
      SELECT 
        b.id,
        b.bid_amount,
        b.created_at AS bid_time,
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email,
        i.name AS item_name,
        a.id AS auction_id,
        a.status AS auction_status
      FROM bids b
      JOIN users u ON b.user_id = u.id
      JOIN auctions a ON b.auction_id = a.id
      JOIN items i ON a.item_id = i.id
      ORDER BY b.created_at DESC
      LIMIT ?
    `, [limit]);

    return success(res, 'Recent bids fetched successfully', recentBids);
  } catch (err) {
    console.error(err);
    return error(res, 'Database error', 'SERVER_ERROR', 500, err.message);
  }
};