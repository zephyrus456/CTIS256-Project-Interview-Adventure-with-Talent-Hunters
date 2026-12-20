// Read-only statistics for the admin reports page.
const db = require('../config/db');

async function getTotals() {
  const [[row]] = await db.query(
    `SELECT
       (SELECT COUNT(*) FROM students) AS total_students,
       (SELECT COUNT(*) FROM students WHERE cv_filename IS NOT NULL) AS applied_students,
       (SELECT COUNT(*) FROM companies) AS total_companies,
       (SELECT COUNT(DISTINCT student_id) FROM matches) AS matched_students,
       (SELECT COUNT(*) FROM matches) AS total_matches,
       (SELECT COALESCE(SUM(quota), 0) FROM companies) AS total_quota`
  );
  return row;
}

async function getCompanyQuotas() {
  const [rows] = await db.query(
    `SELECT c.company_name, c.quota, COUNT(m.id) AS used,
            GREATEST(c.quota - COUNT(m.id), 0) AS remaining
     FROM companies c LEFT JOIN matches m ON m.company_id = c.id
     GROUP BY c.id ORDER BY c.company_name`
  );
  return rows;
}

async function getDepartmentStats() {
  const [rows] = await db.query(
    `SELECT d.name,
            COUNT(s.id) AS students,
            SUM(s.cv_filename IS NOT NULL) AS applied,
            SUM(EXISTS (SELECT 1 FROM matches m WHERE m.student_id = s.id)) AS matched,
            ROUND(AVG(s.cgpa), 2) AS avg_cgpa
     FROM departments d LEFT JOIN students s ON s.department_id = d.id
     GROUP BY d.id ORDER BY d.name`
  );
  return rows;
}

async function getSectorStats() {
  const [rows] = await db.query(
    `SELECT se.name,
            (SELECT COUNT(*) FROM student_sectors ss WHERE ss.sector_id = se.id) AS interested_students,
            (SELECT COUNT(*) FROM company_sectors cs WHERE cs.sector_id = se.id) AS companies,
            (SELECT COALESCE(SUM(c.quota), 0) FROM company_sectors cs JOIN companies c ON c.id = cs.company_id
              WHERE cs.sector_id = se.id) AS quota,
            (SELECT COUNT(*) FROM matches m JOIN company_sectors cs ON cs.company_id = m.company_id
              WHERE cs.sector_id = se.id) AS matches
     FROM sectors se ORDER BY se.name`
  );
  return rows;
}

module.exports = { getTotals, getCompanyQuotas, getDepartmentStats, getSectorStats };
