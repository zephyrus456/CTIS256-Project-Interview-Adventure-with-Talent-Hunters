// The YAMS matching algorithm (our own rule-based algorithm, no AI service needed).
//
// For every company, separately:
//   1. Keep only ELIGIBLE students:
//      - the student has submitted an application (uploaded a CV),
//      - at least one of the student's preferred sectors is one of the company's preferred sectors,
//      - the student's interview language is the company's interview language
//        (a company without a language accepts any),
//      - the student's CGPA is at least the company's minimum CGPA (only if the company set one).
//   2. RANK them:
//      a) students from the company's preferred departments first,
//      b) then by evaluation score (highest first; not yet evaluated = 0),
//      c) then by CGPA (highest first) as a tie-breaker.
//   3. Take the top N students, where N is the company's interview quota, so the quota is never exceeded.
//
// A student can be suggested to more than one company (each company runs its own interviews).
// The result is only a SUGGESTION: the administrator reviews and edits it, then finalizes it.

const db = require('../config/db');

async function loadStudents() {
  const [students] = await db.query(
    `SELECT id, department_id, cgpa, interview_language, evaluation_score
     FROM students WHERE cv_filename IS NOT NULL`
  );
  const [links] = await db.query('SELECT student_id, sector_id FROM student_sectors');
  for (const s of students) {
    s.sectorIds = links.filter(l => l.student_id === s.id).map(l => l.sector_id);
  }
  return students;
}

async function loadCompanies() {
  const [companies] = await db.query('SELECT id, quota, min_cgpa, interview_language FROM companies');
  const [sectorLinks] = await db.query('SELECT company_id, sector_id FROM company_sectors');
  const [deptLinks] = await db.query('SELECT company_id, department_id FROM company_departments');
  for (const c of companies) {
    c.sectorIds = sectorLinks.filter(l => l.company_id === c.id).map(l => l.sector_id);
    c.departmentIds = deptLinks.filter(l => l.company_id === c.id).map(l => l.department_id);
  }
  return companies;
}

// Returns null if the student may be matched with the company, otherwise the reason why not.
// Also used when the administrator adds a match by hand.
function ineligibilityReason(student, company) {
  if (!student.sectorIds.some(id => company.sectorIds.includes(id))) {
    return 'none of the student\'s preferred sectors match the company\'s preferred sectors';
  }
  if (company.interview_language && student.interview_language !== company.interview_language) {
    return 'the interview languages do not match';
  }
  if (company.min_cgpa !== null && (student.cgpa === null || student.cgpa < company.min_cgpa)) {
    return 'the student\'s CGPA is below the company\'s minimum CGPA';
  }
  return null;
}

function rankStudents(students, company) {
  const rankKey = s => [
    company.departmentIds.includes(s.department_id) ? 1 : 0,
    s.evaluation_score || 0,
    s.cgpa || 0
  ];
  return [...students].sort((a, b) => {
    const ka = rankKey(a);
    const kb = rankKey(b);
    for (let i = 0; i < ka.length; i++) {
      if (ka[i] !== kb[i]) return kb[i] - ka[i]; // higher first
    }
    return a.id - b.id; // stable final tie-breaker
  });
}

// Computes the suggested matches: [{ student_id, company_id }]
async function generateMatches() {
  const students = await loadStudents();
  const companies = await loadCompanies();
  const result = [];
  for (const company of companies) {
    const eligible = students.filter(s => ineligibilityReason(s, company) === null);
    const selected = rankStudents(eligible, company).slice(0, company.quota);
    for (const s of selected) result.push({ student_id: s.id, company_id: company.id });
  }
  return result;
}

// Checks one student/company pair (used for manual additions by the administrator).
async function checkPair(studentId, companyId) {
  const students = await loadStudents();
  const companies = await loadCompanies();
  const student = students.find(s => s.id === studentId);
  const company = companies.find(c => c.id === companyId);
  if (!student) return 'the student has not submitted an application (no CV uploaded)';
  if (!company) return 'company not found';
  return ineligibilityReason(student, company);
}

module.exports = { generateMatches, checkPair, ineligibilityReason, rankStudents };
