// MySQL connection pool shared by all models.
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3307),
  user: process.env.DB_USER || 'yams',
  password: process.env.DB_PASSWORD || 'yams123',
  database: process.env.DB_NAME || 'yams',
  connectionLimit: 10,
  decimalNumbers: true, // return DECIMAL columns (cgpa) as numbers
  dateStrings: true,
  allowPublicKeyRetrieval: true
});

module.exports = pool;
