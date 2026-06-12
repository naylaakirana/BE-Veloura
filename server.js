// server.js
// Entry point backend: menginisialisasi Express, memasang middleware, menghubungkan route, lalu menjalankan cron auto-winner.

require('dotenv').config(); // Ambil environment variable dari .env
const express = require('express');
const cors = require('cors');
const path = require('path');

// Import Routes (endpoint HTTP)
const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const auctionRoutes = require('./routes/auctionRoutes');
const bidRoutes = require('./routes/bidRoutes');
const adminRoutes = require('./routes/adminRoutes');
const winnerRoutes = require('./routes/winnerRoutes');
const homeRoutes = require('./routes/homeRoutes');
const exportRoutes = require('./routes/exportRoutes');
const notificationRoutes = require('./routes/notificationRoutes'); // TAMBAHKAN INI

// Import Service (jadwal otomatis)
const startAutoWinner = require('./services/autoWinnerService');

const app = express();
const PORT = process.env.PORT || 8000;

// MIDDLEWARE
// Intinya: siapin request body parsing, CORS, dan static file buat gambar/asset di folder uploads.

app.use(cors()); // Boleh request dari origin lain
app.use(express.json()); // Parse body JSON (POST/PUT)
app.use(express.urlencoded({ extended: true })); // Parse form/urlencoded

// Serve file gambar/video yang diupload (biar frontend tinggal akses /uploads/...)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// (Catatan) Path uploads dipakai juga oleh multer/upload middleware.



app.use('/api/auth', authRoutes); // /api/auth/register, /api/auth/login
app.use('/api/items', itemRoutes); // CRUD item (admin)
app.use('/api/auctions', auctionRoutes); // CRUD + detail/history/progress
app.use('/api/bids', bidRoutes); // place bid + history
app.use('/api/admin', adminRoutes); // dashboard/analytics/stats/user management (admin)
app.use('/api/admin', winnerRoutes); // sistem winner (admin)
app.use('/api/home', homeRoutes); // endpoint halaman utama (public)
app.use('/api/export', exportRoutes); // export data
app.use('/api/notifications', notificationRoutes); // notifikasi untuk user

// health check
app.get('/', (req, res) => {
  return res.json({
    message: 'Veloura Auction API Running!',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      items: '/api/items',
      auctions: '/api/auctions',
      bids: '/api/bids',
      admin: '/api/admin',
      notifications: '/api/notifications'
    }
  });
});

//error handling
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint tidak ditemukan',
    code: 'NOT_FOUND'
  });
});

app.use((err, req, res, next) => {
  console.error('Global error:', err);
  res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan pada server',
    code: 'SERVER_ERROR'
  });
});


// Jalankan Auto Winner Service (cron tiap menit)
startAutoWinner();

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📁 Uploads served from: ${path.join(__dirname, 'uploads')}`);
  console.log(`🏆 Auto Winner Service Started`);
  console.log(`\n📋 Available endpoints:`);
  console.log(`   - POST   /api/auth/login`);
  console.log(`   - POST   /api/auth/register`);
  console.log(`   - GET    /api/items`);
  console.log(`   - GET    /api/auctions`);
  console.log(`   - GET    /api/admin/users`);
  console.log(`   - GET    /api/admin/winners`);
  console.log(`   - GET    /api/admin/recent-bids`);
  console.log(`   - GET    /api/notifications`);
});