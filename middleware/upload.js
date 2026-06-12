const multer = require("multer");
const path = require("path");
const fs = require("fs");

// middleware/upload.js
// Ini khusus buat upload file (misal gambar item) ke folder /uploads.
// Multer nyimpen file langsung ke disk biar gampang di-serve dari server.

const uploadDir = path.join(__dirname, "../uploads");

// Pastikan folder tujuan ada (kalau belum ada, dibuat otomatis)
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  // Semua file masuk ke uploadDir yang udah kita siapkan
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  // Nama file dibuat unik pakai Date.now() + extension asli
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

// Export multer instance biar bisa dipakai sebagai upload.single('image') di route/controller
module.exports = multer({ storage });
