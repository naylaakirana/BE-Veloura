const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { verifyToken } = require('../middleware/auth');

// Semua route notifikasi harus login
router.use(verifyToken);

// Ambil daftar notifikasi (berdasarkan winners)
router.get('/', notificationController.getUserNotifications);

// Cek user ini menang di auction tertentu atau nggak
router.get('/check/:auctionId', notificationController.checkWinner);

// Tandai notifikasi sebagai sudah dibaca
router.put('/:id/read', notificationController.markAsRead);


module.exports = router;