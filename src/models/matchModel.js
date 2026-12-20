const db = require('../config/db');

// All matches with student and company details (admin matching page).
async function findAll() {
  const [rows] = await db.query(
    `SELECT m.*, s.student_no, s.name, s.surname, s.cgpa, s.evaluation_score, d.name AS department_name,
            c.company_name
     FROM matches m
     JOIN students s ON s.id = m.student_id
     JOIN departments d ON d.id = s.department_id
     JOIN companies c ON c.id = m.company_id
     ORDER BY c.company_name, s.evaluation_score DESC`
  );
  return rows;
}

async function findByStudent(studentId) {
  const [rows] = await db.query(
    `SELECT c.* FROM matches m JOIN companies c ON c.id = m.company_id
     WHERE m.student_id = ? ORDER BY c.company_name`, [studentId]
  );
  return rows;
}

async function findByCompany(companyId) {
  const [rows] = await db.query(
    `SELECT s.*, d.name AS department_name FROM matches m
     JOIN students s ON s.id = m.student_id
     JOIN departments d ON d.id = s.department_id
     WHERE m.company_id = ? ORDER BY s.surname, s.name`, [companyId]
  );
  return rows;
}

async function exists(studentId, companyId) {
  const [rows] = await db.query('SELECT id FROM matches WHERE student_id = ? AND company_id = ?', [studentId, companyId]);
  return rows.length > 0;
}

async function countForCompany(companyId) {
  const [rows] = await db.query('SELECT COUNT(*) AS n FROM matches WHERE company_id = ?', [companyId]);
  return rows[0].n;
}

async function create(studentId, companyId, isManual) {
  await db.query('INSERT INTO matches (student_id, company_id, is_manual) VALUES (?, ?, ?)',
    [studentId, companyId, isManual ? 1 : 0]);
}

async function remove(id) {
  await db.query('DELETE FROM matches WHERE id = ?', [id]);
}

// Replaces every match with a new list of { student_id, company_id } in one transaction.
async function replaceAll(list) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM matches');
    for (const m of list) {
      await conn.query('INSERT INTO matches (student_id, company_id, is_manual) VALUES (?, ?, 0)',
        [m.student_id, m.company_id]);
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { findAll, findByStudent, findByCompany, exists, countForCompany, create, remove, replaceAll };
