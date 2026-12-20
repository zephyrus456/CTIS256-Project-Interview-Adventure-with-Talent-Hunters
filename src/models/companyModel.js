const db = require('../config/db');

async function findAll() {
  const [rows] = await db.query(
    `SELECT c.*, (SELECT COUNT(*) FROM matches m WHERE m.company_id = c.id) AS match_count
     FROM companies c ORDER BY c.company_name`
  );
  return rows;
}

async function findById(id) {
  const [rows] = await db.query('SELECT * FROM companies WHERE id = ?', [id]);
  return rows[0];
}

async function findByEmail(email) {
  const [rows] = await db.query('SELECT * FROM companies WHERE email = ?', [email]);
  return rows[0];
}

async function findByName(name) {
  const [rows] = await db.query('SELECT * FROM companies WHERE company_name = ?', [name]);
  return rows[0];
}

async function create(c) {
  const [result] = await db.query(
    `INSERT INTO companies (company_name, rep_name, email, password_hash, website, address, phone, interview_language, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [c.company_name, c.rep_name, c.email, c.password_hash, c.website || null, c.address || null,
      c.phone || null, c.interview_language || null, c.description || null]
  );
  return result.insertId;
}

// Updates account + profile fields. Password is changed only when a new hash is given.
async function update(id, c) {
  await db.query(
    `UPDATE companies SET company_name = ?, rep_name = ?, email = ?, website = ?, address = ?, phone = ?,
       interview_language = ?, description = ? WHERE id = ?`,
    [c.company_name, c.rep_name, c.email, c.website || null, c.address || null, c.phone || null,
      c.interview_language || null, c.description || null, id]
  );
  if (c.password_hash) {
    await db.query('UPDATE companies SET password_hash = ? WHERE id = ?', [c.password_hash, id]);
  }
}

async function remove(id) {
  await db.query('DELETE FROM companies WHERE id = ?', [id]);
}

async function updatePreferences(id, p, departmentIds, sectorIds) {
  await db.query('UPDATE companies SET quota = ?, min_cgpa = ? WHERE id = ?', [p.quota, p.min_cgpa, id]);
  await db.query('DELETE FROM company_departments WHERE company_id = ?', [id]);
  for (const depId of departmentIds) {
    await db.query('INSERT INTO company_departments (company_id, department_id) VALUES (?, ?)', [id, depId]);
  }
  await db.query('DELETE FROM company_sectors WHERE company_id = ?', [id]);
  for (const secId of sectorIds) {
    await db.query('INSERT INTO company_sectors (company_id, sector_id) VALUES (?, ?)', [id, secId]);
  }
}

async function getDepartmentIds(id) {
  const [rows] = await db.query('SELECT department_id FROM company_departments WHERE company_id = ?', [id]);
  return rows.map(r => r.department_id);
}

async function getSectorIds(id) {
  const [rows] = await db.query('SELECT sector_id FROM company_sectors WHERE company_id = ?', [id]);
  return rows.map(r => r.sector_id);
}

async function getSectorNames(id) {
  const [rows] = await db.query(
    `SELECT se.name FROM company_sectors cs JOIN sectors se ON se.id = cs.sector_id
     WHERE cs.company_id = ? ORDER BY se.name`, [id]
  );
  return rows.map(r => r.name);
}

async function getDepartmentNames(id) {
  const [rows] = await db.query(
    `SELECT d.name FROM company_departments cd JOIN departments d ON d.id = cd.department_id
     WHERE cd.company_id = ? ORDER BY d.name`, [id]
  );
  return rows.map(r => r.name);
}

module.exports = {
  findAll, findById, findByEmail, findByName, create, update, remove,
  updatePreferences, getDepartmentIds, getSectorIds, getSectorNames, getDepartmentNames
};
