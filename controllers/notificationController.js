const pool = require('../config/db');
const { success, error } = require('../utils/response');

// Check if user won a specific auction
exports.checkWinner = async (req, res) => {
  try {
    const { auctionId } = req.params;
    const userId = req.user.id;

    const [winner] = await pool.execute(`
      SELECT 
        w.*,
        i.name as item_name,
        a.end_time
      FROM winners w
      JOIN auctions a ON w.auction_id = a.id
      JOIN items i ON a.item_id = i.id
      WHERE w.auction_id = ? AND w.user_id = ?
    `, [auctionId, userId]);

    if (winner.length === 0) {
      return success(res, 'Not a winner', { isWinner: false });
    }

    return success(res, 'Winner found', { 
      isWinner: true, 
      winningBid: winner[0].winning_bid,
      itemName: winner[0].item_name,
      wonAt: winner[0].created_at
    });
  } catch (err) {
    console.error(err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};

// Get user notifications (wins)
exports.getUserNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    const [notifications] = await pool.execute(`
      SELECT 
        w.id,
        w.auction_id,
        w.winning_bid,
        w.created_at as won_at,
        w.is_read,
        i.name as item_name,
        i.image_url
      FROM winners w
      JOIN auctions a ON w.auction_id = a.id
      JOIN items i ON a.item_id = i.id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC
    `, [userId]);

    return success(res, 'Notifications fetched', notifications);
  } catch (err) {
    console.error(err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};

// Mark notification as read
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const [result] = await pool.execute(
      'UPDATE winners SET is_read = TRUE WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (result.affectedRows === 0) {
      return error(res, 'Notification tidak ditemukan', 'NOT_FOUND', 404);
    }

    return success(res, 'Notification marked as read', { updated: true });
  } catch (err) {
    console.error(err);
    return error(res, 'Database error: ' + err.message, 'SERVER_ERROR', 500);
  }
};  