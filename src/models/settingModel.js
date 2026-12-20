// Application-wide settings stored as name/value pairs.
const db = require('../config/db');

async function get(name) {
  const [rows] = await db.query('SELECT value FROM settings WHERE name = ?', [name]);
  return rows[0] ? rows[0].value : null;
}

async function set(name, value) {
  await db.query(
    'INSERT INTO settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
    [name, value]
  );
}

async function getDeadline() {
  return get('application_deadline'); // 'YYYY-MM-DDTHH:MM' or null
}

async function isBeforeDeadline() {
  const deadline = await getDeadline();
  return !deadline || new Date() <= new Date(deadline);
}

async function isMatchingFinalized() {
  return (await get('matching_finalized')) === '1';
}

module.exports = { get, set, getDeadline, isBeforeDeadline, isMatchingFinalized };
