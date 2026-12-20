const db = require('../config/db');

async function findAll() {
  const [rows] = await db.query(
    `SELECT d.*, (SELECT COUNT(*) FROM students s WHERE s.department_id = d.id) AS student_count
     FROM departments d ORDER BY d.name`
  );
  return rows;
}

async function findById(id) {
  const [rows] = await db.query('SELECT * FROM departments WHERE id = ?', [id]);
  return rows[0];
}

async function findByName(name) {
  const [rows] = await db.query('SELECT * FROM departments WHERE name = ?', [name]);
  return rows[0];
}

async function create(name) {
  await db.query('INSERT INTO departments (name) VALUES (?)', [name]);
}

async function update(id, name) {
  await db.query('UPDATE departments SET name = ? WHERE id = ?', [name, id]);
}

async function remove(id) {
  await db.query('DELETE FROM departments WHERE id = ?', [id]);
}

module.exports = { findAll, findById, findByName, create, update, remove };
