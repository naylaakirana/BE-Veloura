// middleware/adminOnly.js
// Middleware buat nguatin akses: route ini cuma buat user role "admin".
// Catatan: req.user harus sudah diisi dulu oleh middleware verifyToken.

module.exports = (req, res, next) => {
  // Kalau bukan admin, stop di sini
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      message: 'Akses ditolak. Admin only.'
    });
  }

  // Admin boleh lanjut
  next();
};



