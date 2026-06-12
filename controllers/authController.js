const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { success, error } = require('../utils/response');


// =========================
// AUTH CONTROLLER
// =========================
// Flow:
// - REGISTER: validasi password -> cek email unik -> bcrypt hash -> INSERT user -> 201
// - LOGIN: cari user by email -> bcrypt compare -> sign JWT -> kirim token + data user

// REGISTER
exports.register = async (req, res) => {
  try {
    // Ambil data dari request body
    const { name, email, password, password_confirmation } = req.body;

    // Validasi password confirmation
    if (password !== password_confirmation) {
      return error(res, 'Password tidak cocok!', 'VALIDATION_ERROR', 400);
    }


    // Cek apakah email sudah terdaftar
    const [existingUser] = await pool.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUser.length > 0) {
      return error(res, 'Email sudah terdaftar!', 'VALIDATION_ERROR', 400);
    }


    // Hash password agar database tidak menyimpan password plaintext
    const hashedPassword = await bcrypt.hash(password, 10);

    // Simpan user baru
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hashedPassword]
    );

    // Balikkan response sukses + id user
    return success(
      res,
      'Registrasi berhasil!',
      { userId: result.insertId },
      undefined,
      201
    );


  } catch (error) {
    // Error database/server
    console.error('REGISTER ERROR:', error);

    return error(res, 'Error server', 'SERVER_ERROR', 500, error.message);
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    // Ambil kredensial dari request body
    const { email, password } = req.body;

    // Cari user berdasarkan email
    const [users] = await pool.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    // Jika email tidak ada
    if (users.length === 0) {
      return error(res, 'Email tidak ditemukan!', 'NOT_FOUND', 404);
    }


    const user = users[0];

    // Bandingkan password input dengan hash password di database
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    // Jika password salah
    if (!isMatch) {
      return error(res, 'Password salah!', 'UNAUTHORIZED', 401);
    }


    // Buat JWT berisi payload id/email/role agar bisa dipakai auth middleware
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Kirim token + info user
    return success(res, 'Login berhasil!', {
      user: {
        id: user.id,
        username: user.name,
        role: user.role
      },
      token
    });


  } catch (error) {
    // Error database/server
    console.error('LOGIN ERROR:', error);

    return error(res, 'Error server', 'SERVER_ERROR', 500, error.message);
  }
};

