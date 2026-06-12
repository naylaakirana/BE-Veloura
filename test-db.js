// test-db.js
// Script buat ngecek koneksi database + lihat struktur/tampilan awal tabel auctions.
require('dotenv').config();
const mysql = require('mysql2/promise');

async function testConnection() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    console.log('✅ Database connected!');

    // Cek struktur tabel auctions
    const [columns] = await connection.execute('DESCRIBE auctions');
    console.log('\n📋 Struktur tabel auctions:');
    console.table(columns);

    // Cek sample data auctions (biar keliatan datanya kebaca)
    const [auctions] = await connection.execute('SELECT * FROM auctions LIMIT 5');
    console.log('\n📊 Data auctions (5 first):');
    console.table(auctions);

    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

testConnection();

