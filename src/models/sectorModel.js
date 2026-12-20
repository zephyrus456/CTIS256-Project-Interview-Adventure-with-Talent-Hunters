const db = require('../config/db');

async function findAll() {
  const [rows] = await db.query('SELECT * FROM sectors ORDER BY name');
  return rows;
}

async function findById(id) {
  const [rows] = await db.query('SELECT * FROM sectors WHERE id = ?', [id]);
  return rows[0];
}

async function findByName(name) {
  const [rows] = await db.query('SELECT * FROM sectors WHERE name = ?', [name]);
  return rows[0];
}

async function create(name) {
  await db.query('INSERT INTO sectors (name) VALUES (?)', [name]);
}

async function update(id, name) {
  await db.query('UPDATE sectors SET name = ? WHERE id = ?', [name, id]);
}

async function remove(id) {
  await db.query('DELETE FROM sectors WHERE id = ?', [id]);
}

module.exports = { findAll, findById, findByName, create, update, remove };
