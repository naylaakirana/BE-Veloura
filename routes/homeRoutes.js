// routes/homeRoutes.js
// Endpoint HOME (buat tampilan dashboard publik)
// Biasanya dipakai pas user pertama kali buka app.

const express = require('express');

const router = express.Router();

const { getHome } = require('../controllers/homeController');

// Flow: request /api/home -> homeController.getHome -> ambil beberapa data (featured/ending/new/leaderboard)
router.get('/', getHome);

module.exports = router;

