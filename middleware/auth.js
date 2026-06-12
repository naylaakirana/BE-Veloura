// middleware/auth.js
// Middleware buat ngecek JWT dari header Authorization.
// Tujuan: token valid => payload disimpan ke req.user, jadi controller/middleware lain bisa akses role + id.

const jwt = require('jsonwebtoken');

exports.verifyToken = (req, res, next) => {
  // Biasanya formatnya: "Bearer <token>"
  const token = req.headers['authorization'];

  // Kalau token gak dikirim, langsung stop
  if (!token) {
    return res.status(401).json({ message: 'Token tidak ditemukan!' });
  }

  try {
    // Ambil token-only (buang kata "Bearer")
    const tokenOnly = token.replace('Bearer ', '');

    // Verify signature + expiry pake JWT_SECRET
    const decoded = jwt.verify(tokenOnly, process.env.JWT_SECRET);

    // Simpan payload buat dipakai di req.user
    req.user = decoded;

    next();
  } catch (error) {
    // Token expired / signature gak valid
    return res.status(401).json({ message: 'Token tidak valid!' });
  }
};


