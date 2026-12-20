// Fills the database with demonstration data.
// WARNING: deletes all existing data first. Run with: npm run seed
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('../src/config/db');

const CV_DIR = path.join(__dirname, '..', 'uploads', 'cvs');
const DEMO_PASSWORD = 'password123';

const departments = [
  'Computer Engineering', 'Electrical and Electronics Engineering', 'Industrial Engineering',
  'Mechanical Engineering', 'Economics', 'Business Administration', 'Mathematics', 'Psychology'
];

const sectors = ['Banking', 'Software', 'Defense', 'Retail', 'Consulting', 'Telecommunications', 'Energy', 'Automotive', 'E-commerce'];

// [company, rep, email, language, quota, minCgpa, departments, sectors, description, website]
const companies = [
  ['Aselsan Demo', 'Ayşe Kaya', 'hr@aselsan-demo.com', 'Turkish', 3, 3.00,
    ['Electrical and Electronics Engineering', 'Computer Engineering'], ['Defense', 'Telecommunications'],
    'Defense electronics company building communication and radar systems.', 'https://example.com/aselsan'],
  ['CodeWave Software', 'Mehmet Demir', 'jobs@codewave.example.com', 'English', 4, null,
    ['Computer Engineering', 'Mathematics'], ['Software', 'E-commerce'],
    'Product company building cloud software and mobile apps for global customers.', 'https://example.com/codewave'],
  ['Anatolia Bank', 'Elif Şahin', 'careers@anatoliabank.example.com', 'Turkish', 3, 2.75,
    ['Economics', 'Business Administration', 'Industrial Engineering'], ['Banking', 'Consulting'],
    'Nationwide retail and corporate bank with a growing digital banking unit.', 'https://example.com/anatoliabank'],
  ['Bosphorus Consulting', 'Can Yılmaz', 'talent@bosphorus.example.com', 'English', 2, 3.20,
    ['Industrial Engineering', 'Economics', 'Business Administration'], ['Consulting'],
    'Management consulting firm helping companies with strategy and operations.', 'https://example.com/bosphorus'],
  ['ShopNow', 'Zeynep Arslan', 'hr@shopnow.example.com', 'Turkish', 3, null,
    ['Computer Engineering', 'Business Administration'], ['E-commerce', 'Retail', 'Software'],
    'Online marketplace with millions of daily visitors.', 'https://example.com/shopnow'],
  ['TelNet', 'Burak Öztürk', 'people@telnet.example.com', 'English', 2, 2.50,
    ['Electrical and Electronics Engineering', 'Computer Engineering'], ['Telecommunications', 'Software'],
    'Mobile operator investing in 5G and network software.', 'https://example.com/telnet'],
  ['GreenGrid Energy', 'Selin Aydın', 'jobs@greengrid.example.com', 'English', 2, null,
    ['Mechanical Engineering', 'Electrical and Electronics Engineering', 'Industrial Engineering'], ['Energy'],
    'Renewable energy producer running wind and solar plants.', 'https://example.com/greengrid'],
  ['Motorline Automotive', 'Emre Çelik', 'hr@motorline.example.com', 'Turkish', 2, 2.80,
    ['Mechanical Engineering', 'Industrial Engineering'], ['Automotive', 'Energy'],
    'Automotive manufacturer developing electric vehicles.', 'https://example.com/motorline']
];

// [id, name, surname, department, cgpa, language, sectors, score, hasCv]
const students = [
  ['22001001', 'Ali', 'Yıldız', 'Computer Engineering', 3.65, 'English', ['Software', 'E-commerce', 'Telecommunications'], 88, true],
  ['22001002', 'Deniz', 'Koç', 'Computer Engineering', 3.10, 'Turkish', ['Software', 'Defense', 'E-commerce'], 75, true],
  ['22001003', 'Ece', 'Aksoy', 'Electrical and Electronics Engineering', 3.45, 'Turkish', ['Defense', 'Telecommunications'], 91, true],
  ['22001004', 'Kerem', 'Polat', 'Electrical and Electronics Engineering', 2.90, 'English', ['Telecommunications', 'Energy'], 64, true],
  ['22001005', 'Merve', 'Güneş', 'Industrial Engineering', 3.30, 'English', ['Consulting', 'Energy', 'Automotive'], 82, true],
  ['22001006', 'Onur', 'Kara', 'Industrial Engineering', 2.70, 'Turkish', ['Banking', 'Automotive', 'Retail'], 58, true],
  ['22001007', 'Sena', 'Erdem', 'Economics', 3.55, 'Turkish', ['Banking', 'Consulting'], 86, true],
  ['22001008', 'Tolga', 'Uçar', 'Economics', 3.25, 'English', ['Consulting', 'Banking'], 79, true],
  ['22001009', 'Buse', 'Kurt', 'Business Administration', 3.00, 'Turkish', ['Retail', 'E-commerce', 'Banking'], 70, true],
  ['22001010', 'Arda', 'Şimşek', 'Business Administration', 2.60, 'Turkish', ['Banking', 'Retail'], 55, true],
  ['22001011', 'İrem', 'Doğan', 'Mathematics', 3.80, 'English', ['Software', 'Banking', 'Consulting'], 93, true],
  ['22001012', 'Mert', 'Bulut', 'Mechanical Engineering', 3.15, 'Turkish', ['Automotive', 'Energy', 'Defense'], 77, true],
  ['22001013', 'Ceren', 'Tekin', 'Mechanical Engineering', 2.85, 'English', ['Energy', 'Automotive'], 68, true],
  ['22001014', 'Yusuf', 'Avcı', 'Computer Engineering', 2.95, 'Turkish', ['Software', 'E-commerce', 'Retail'], 72, true],
  ['22001015', 'Ezgi', 'Özdemir', 'Computer Engineering', 3.40, 'English', ['Software', 'Telecommunications'], 84, true],
  ['22001016', 'Hakan', 'Yalçın', 'Electrical and Electronics Engineering', 3.05, 'Turkish', ['Defense', 'Energy', 'Telecommunications'], 73, true],
  ['22001017', 'Nazlı', 'Çetin', 'Psychology', 3.50, 'English', ['Consulting', 'Retail'], 80, true],
  ['22001018', 'Barış', 'Aslan', 'Industrial Engineering', 3.60, 'Turkish', ['Automotive', 'Banking', 'Consulting'], 87, true],
  ['22001019', 'Gizem', 'Korkmaz', 'Computer Engineering', 2.40, 'English', ['Software'], 50, true],
  ['22001020', 'Kaan', 'Ateş', 'Mathematics', 3.20, 'Turkish', ['Banking', 'Software'], null, true],   // not evaluated yet
  ['22001021', 'Lale', 'Sarı', 'Economics', 3.35, 'English', ['Consulting', 'Energy'], null, true],    // not evaluated yet
  ['22001022', 'Emir', 'Kılıç', 'Computer Engineering', 3.70, 'English', ['Software', 'Defense'], null, false], // no CV yet
  ['22001023', 'Pelin', 'Acar', 'Business Administration', 3.10, 'Turkish', ['Retail', 'E-commerce'], null, false] // no CV yet
];

// A tiny but valid one-page PDF containing a short text, used as a demo CV.
function makePdf(text) {
  const content = `BT /F1 18 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((obj, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach(o => { pdf += `${String(o).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;
}

// Turkish letters are not in the basic PDF font, so CV text uses plain ASCII.
function ascii(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/İ/g, 'I');
}

async function seed() {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await db.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of ['matches', 'company_sectors', 'company_departments', 'student_sectors', 'companies', 'students', 'sectors', 'departments', 'admins', 'settings']) {
    await db.query(`TRUNCATE TABLE ${t}`);
  }
  await db.query('SET FOREIGN_KEY_CHECKS = 1');

  // Remove old demo CV files
  fs.mkdirSync(CV_DIR, { recursive: true });
  for (const f of fs.readdirSync(CV_DIR)) if (f.endsWith('.pdf')) fs.unlinkSync(path.join(CV_DIR, f));

  // Deadline two weeks from now, matching not finalized
  const deadline = new Date(Date.now() + 14 * 24 * 3600 * 1000);
  const pad = n => String(n).padStart(2, '0');
  const deadlineStr = `${deadline.getFullYear()}-${pad(deadline.getMonth() + 1)}-${pad(deadline.getDate())}T17:00`;
  await db.query("INSERT INTO settings (name, value) VALUES ('application_deadline', ?), ('matching_finalized', '0')", [deadlineStr]);

  await db.query('INSERT INTO admins (name, email, password_hash) VALUES (?, ?, ?)',
    ['Career Center Admin', 'admin@bilkent.edu.tr', hash]);

  const depId = {};
  for (const name of departments) {
    const [r] = await db.query('INSERT INTO departments (name) VALUES (?)', [name]);
    depId[name] = r.insertId;
  }
  const secId = {};
  for (const name of sectors) {
    const [r] = await db.query('INSERT INTO sectors (name) VALUES (?)', [name]);
    secId[name] = r.insertId;
  }

  for (const [name, rep, email, lang, quota, minCgpa, deps, secs, desc, web] of companies) {
    const [r] = await db.query(
      `INSERT INTO companies (company_name, rep_name, email, password_hash, website, address, phone, interview_language, description, quota, min_cgpa)
       VALUES (?, ?, ?, ?, ?, 'Ankara, Türkiye', '+90 312 000 00 00', ?, ?, ?, ?)`,
      [name, rep, email, hash, web, lang, desc, quota, minCgpa]
    );
    for (const d of deps) await db.query('INSERT INTO company_departments VALUES (?, ?)', [r.insertId, depId[d]]);
    for (const s of secs) await db.query('INSERT INTO company_sectors VALUES (?, ?)', [r.insertId, secId[s]]);
  }

  for (const [no, name, surname, dep, cgpa, lang, secs, score, hasCv] of students) {
    const email = `${ascii(name).toLowerCase()}.${ascii(surname).toLowerCase()}@ug.bilkent.edu.tr`;
    const [r] = await db.query(
      `INSERT INTO students (student_no, name, surname, email, department_id, password_hash, cgpa, interview_language, evaluation_score)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [no, name, surname, email, depId[dep], hash, cgpa, lang, score]
    );
    for (const s of secs) await db.query('INSERT INTO student_sectors VALUES (?, ?)', [r.insertId, secId[s]]);
    if (hasCv) {
      const file = `student_${r.insertId}_seed.pdf`;
      fs.writeFileSync(path.join(CV_DIR, file), makePdf(`CV - ${ascii(name)} ${ascii(surname)} - ${dep} - CGPA ${cgpa}`));
      await db.query('UPDATE students SET cv_filename = ?, cv_uploaded_at = NOW() WHERE id = ?', [file, r.insertId]);
    }
  }

  console.log('Demo data loaded.');
  console.log(`All demo accounts use the password: ${DEMO_PASSWORD}`);
  console.log('  Admin:   admin@bilkent.edu.tr');
  console.log('  Student: ali.yildiz@ug.bilkent.edu.tr');
  console.log('  Company: jobs@codewave.example.com');
  await db.end();
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
