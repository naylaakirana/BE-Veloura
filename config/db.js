// config/db.js
// Pool koneksi MySQL (promise-based) biar query dari controller bisa jalan lebih cepat & konsisten.
// Pakainya dari env: DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME.
require('dotenv').config();

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

module.exports = pool;
