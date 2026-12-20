const db = require('../config/db');

const BASE_SELECT = `
  SELECT s.*, d.name AS department_name
  FROM students s JOIN departments d ON d.id = s.department_id`;

async function findAll() {
  const [rows] = await db.query(`${BASE_SELECT} ORDER BY s.surname, s.name`);
  return rows;
}

async function findById(id) {
  const [rows] = await db.query(`${BASE_SELECT} WHERE s.id = ?`, [id]);
  return rows[0];
}

async function findByEmail(email) {
  const [rows] = await db.query('SELECT * FROM students WHERE email = ?', [email]);
  return rows[0];
}

async function findByStudentNo(studentNo) {
  const [rows] = await db.query('SELECT * FROM students WHERE student_no = ?', [studentNo]);
  return rows[0];
}

async function create(s) {
  const [result] = await db.query(
    `INSERT INTO students (student_no, name, surname, email, department_id, password_hash)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [s.student_no, s.name, s.surname, s.email, s.department_id, s.password_hash]
  );
  return result.insertId;
}

async function updateProfile(id, p) {
  await db.query(
    `UPDATE students SET name = ?, surname = ?, department_id = ?, phone = ?, cgpa = ?, interview_language = ?
     WHERE id = ?`,
    [p.name, p.surname, p.department_id, p.phone || null, p.cgpa, p.interview_language, id]
  );
}

async function getSectorIds(id) {
  const [rows] = await db.query('SELECT sector_id FROM student_sectors WHERE student_id = ?', [id]);
  return rows.map(r => r.sector_id);
}

async function getSectorNames(id) {
  const [rows] = await db.query(
    `SELECT se.name FROM student_sectors ss JOIN sectors se ON se.id = ss.sector_id
     WHERE ss.student_id = ? ORDER BY se.name`, [id]
  );
  return rows.map(r => r.name);
}

async function setSectors(id, sectorIds) {
  await db.query('DELETE FROM student_sectors WHERE student_id = ?', [id]);
  for (const sectorId of sectorIds) {
    await db.query('INSERT INTO student_sectors (student_id, sector_id) VALUES (?, ?)', [id, sectorId]);
  }
}

async function setCv(id, filename) {
  await db.query('UPDATE students SET cv_filename = ?, cv_uploaded_at = NOW() WHERE id = ?', [filename, id]);
}

async function setScore(id, score) {
  await db.query('UPDATE students SET evaluation_score = ? WHERE id = ?', [score, id]);
}

module.exports = {
  findAll, findById, findByEmail, findByStudentNo, create, updateProfile,
  getSectorIds, getSectorNames, setSectors, setCv, setScore
};
