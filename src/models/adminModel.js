const db = require('../config/db');

async function findByEmail(email) {
  const [rows] = await db.query('SELECT * FROM admins WHERE email = ?', [email]);
  return rows[0];
}

module.exports = { findByEmail };
