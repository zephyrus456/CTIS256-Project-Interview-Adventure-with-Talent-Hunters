const path = require('path');
const bcrypt = require('bcryptjs');
const studentModel = require('../models/studentModel');
const companyModel = require('../models/companyModel');
const matchModel = require('../models/matchModel');
const settingModel = require('../models/settingModel');
const reportModel = require('../models/reportModel');
const matchingService = require('../services/matchingService');
const { LANGUAGES } = require('../config/constants');
const { SALT_ROUNDS } = require('./authController');
const v = require('../utils/validation');
const { setFlash } = require('../utils/helpers');

const CV_DIR = path.join(__dirname, '..', '..', 'uploads', 'cvs');

function notFound(res, message) {
  res.status(404).render('error', { title: 'Not found', message });
}

// ---------- Dashboard ----------

async function dashboard(req, res) {
  res.render('admin/dashboard', {
    title: 'Administrator dashboard',
    totals: await reportModel.getTotals(),
    deadline: await settingModel.getDeadline(),
    finalized: await settingModel.isMatchingFinalized()
  });
}

async function setDeadline(req, res) {
  const value = v.trim(req.body.application_deadline);
  if (value && Number.isNaN(new Date(value).getTime())) {
    setFlash(req, 'danger', 'Please enter a valid date and time.');
  } else {
    await settingModel.set('application_deadline', value || null);
    setFlash(req, 'success', value ? 'Application deadline saved.' : 'Application deadline removed.');
  }
  res.redirect('/admin');
}

// ---------- Company management ----------

function companyValues(body) {
  return {
    company_name: v.trim(body.company_name),
    rep_name: v.trim(body.rep_name),
    email: v.trim(body.email).toLowerCase(),
    website: v.trim(body.website),
    address: v.trim(body.address),
    phone: v.trim(body.phone),
    interview_language: body.interview_language || '',
    description: v.trim(body.description)
  };
}

async function checkCompanyUnique(errors, values, ownId) {
  const byEmail = !errors.email && await companyModel.findByEmail(values.email);
  if (byEmail && byEmail.id !== ownId) errors.email = 'This email is already used by another company.';
  const byName = !errors.company_name && await companyModel.findByName(values.company_name);
  if (byName && byName.id !== ownId) errors.company_name = 'This company name already exists.';
}

async function listCompanies(req, res) {
  res.render('admin/companies', { title: 'Companies', companies: await companyModel.findAll() });
}

function newCompanyForm(req, res) {
  res.render('admin/company-form', { title: 'Add company', company: null, languages: LANGUAGES });
}

async function createCompany(req, res) {
  const values = companyValues(req.body);
  const errors = v.validateCompanyInfo(req.body, { requirePassword: true });
  await checkCompanyUnique(errors, values, null);
  if (Object.keys(errors).length) {
    return res.status(400).render('admin/company-form', { title: 'Add company', company: null, languages: LANGUAGES, values, errors });
  }
  values.password_hash = await bcrypt.hash(req.body.password, SALT_ROUNDS);
  await companyModel.create(values);
  setFlash(req, 'success', `Company "${values.company_name}" added.`);
  res.redirect('/admin/companies');
}

async function editCompanyForm(req, res) {
  const company = await companyModel.findById(req.params.id);
  if (!company) return notFound(res, 'Company not found.');
  res.render('admin/company-form', { title: 'Edit company', company, languages: LANGUAGES, values: company });
}

async function updateCompany(req, res) {
  const company = await companyModel.findById(req.params.id);
  if (!company) return notFound(res, 'Company not found.');
  const values = companyValues(req.body);
  const errors = v.validateCompanyInfo(req.body, { requirePassword: false });
  await checkCompanyUnique(errors, values, company.id);
  if (Object.keys(errors).length) {
    return res.status(400).render('admin/company-form', { title: 'Edit company', company, languages: LANGUAGES, values, errors });
  }
  if (req.body.password) values.password_hash = await bcrypt.hash(req.body.password, SALT_ROUNDS);
  await companyModel.update(company.id, values);
  setFlash(req, 'success', 'Company updated.');
  res.redirect('/admin/companies');
}

async function viewCompany(req, res) {
  const company = await companyModel.findById(req.params.id);
  if (!company) return notFound(res, 'Company not found.');
  res.render('admin/company-view', {
    title: company.company_name,
    company,
    sectors: await companyModel.getSectorNames(company.id),
    departments: await companyModel.getDepartmentNames(company.id),
    students: await matchModel.findByCompany(company.id)
  });
}

async function deleteCompany(req, res) {
  await companyModel.remove(req.params.id);
  setFlash(req, 'success', 'Company deleted.');
  res.redirect('/admin/companies');
}

// ---------- Student evaluation ----------

async function listStudents(req, res) {
  res.render('admin/students', { title: 'Students', students: await studentModel.findAll() });
}

async function renderStudent(req, res, extra = {}, status = 200) {
  const student = await studentModel.findById(req.params.id);
  if (!student) return notFound(res, 'Student not found.');
  res.status(status).render('admin/student-view', {
    title: `${student.name} ${student.surname}`,
    student,
    sectors: await studentModel.getSectorNames(student.id),
    matches: await matchModel.findByStudent(student.id),
    values: { evaluation_score: student.evaluation_score ?? '' },
    ...extra
  });
}

async function evaluateStudent(req, res) {
  const student = await studentModel.findById(req.params.id);
  if (!student) return notFound(res, 'Student not found.');
  const errors = v.validateScore(req.body);
  if (Object.keys(errors).length) {
    return renderStudent(req, res, { values: { evaluation_score: req.body.evaluation_score }, errors }, 400);
  }
  await studentModel.setScore(student.id, Number(req.body.evaluation_score));
  setFlash(req, 'success', `Evaluation score saved for ${student.name} ${student.surname}.`);
  res.redirect('/admin/students/' + student.id);
}

function viewStudent(req, res) {
  return renderStudent(req, res);
}

async function downloadStudentCv(req, res) {
  const student = await studentModel.findById(req.params.id);
  if (!student || !student.cv_filename) return notFound(res, 'CV not found.');
  res.download(path.join(CV_DIR, student.cv_filename), `CV_${student.name}_${student.surname}.pdf`);
}

// ---------- Interview matching ----------

async function matchingPage(req, res) {
  const matches = await matchModel.findAll();
  const companies = await companyModel.findAll();
  const students = (await studentModel.findAll()).filter(s => s.cv_filename);
  // Group matches by company for display
  const groups = companies.map(c => ({ company: c, matches: matches.filter(m => m.company_id === c.id) }));
  res.render('admin/matching', {
    title: 'Interview matching',
    groups,
    companies,
    students,
    totalMatches: matches.length,
    finalized: await settingModel.isMatchingFinalized()
  });
}

async function ensureNotFinalized(req, res) {
  if (await settingModel.isMatchingFinalized()) {
    setFlash(req, 'danger', 'Matching has already been finalized and can no longer be changed.');
    res.redirect('/admin/matching');
    return false;
  }
  return true;
}

async function runMatching(req, res) {
  if (!(await ensureNotFinalized(req, res))) return;
  const suggestions = await matchingService.generateMatches();
  await matchModel.replaceAll(suggestions);
  setFlash(req, 'success', `Matching algorithm finished: ${suggestions.length} suggested matches. Review them before finalizing.`);
  res.redirect('/admin/matching');
}

async function addMatch(req, res) {
  if (!(await ensureNotFinalized(req, res))) return;
  const studentId = Number(req.body.student_id);
  const companyId = Number(req.body.company_id);
  const company = await companyModel.findById(companyId);

  let error = null;
  if (!studentId || !company) error = 'Please choose both a student and a company.';
  else if (await matchModel.exists(studentId, companyId)) error = 'This student is already matched with this company.';
  else if (await matchModel.countForCompany(companyId) >= company.quota) error = `${company.company_name}'s quota (${company.quota}) is already full.`;
  else {
    const reason = await matchingService.checkPair(studentId, companyId);
    if (reason) error = `This match breaks the matching rules: ${reason}.`;
  }

  if (error) setFlash(req, 'danger', error);
  else {
    await matchModel.create(studentId, companyId, true);
    setFlash(req, 'success', 'Match added.');
  }
  res.redirect('/admin/matching');
}

async function removeMatch(req, res) {
  if (!(await ensureNotFinalized(req, res))) return;
  await matchModel.remove(req.params.id);
  setFlash(req, 'success', 'Match removed.');
  res.redirect('/admin/matching');
}

async function finalizeMatching(req, res) {
  if (!(await ensureNotFinalized(req, res))) return;
  await settingModel.set('matching_finalized', '1');
  setFlash(req, 'success', 'Matching finalized. Students and companies can now see their results.');
  res.redirect('/admin/matching');
}

// ---------- Reports ----------

async function reports(req, res) {
  res.render('admin/reports', {
    title: 'Reports',
    totals: await reportModel.getTotals(),
    quotas: await reportModel.getCompanyQuotas(),
    departments: await reportModel.getDepartmentStats(),
    sectors: await reportModel.getSectorStats()
  });
}

module.exports = {
  dashboard, setDeadline,
  listCompanies, newCompanyForm, createCompany, editCompanyForm, updateCompany, viewCompany, deleteCompany,
  listStudents, viewStudent, evaluateStudent, downloadStudentCv,
  matchingPage, runMatching, addMatch, removeMatch, finalizeMatching,
  reports
};
