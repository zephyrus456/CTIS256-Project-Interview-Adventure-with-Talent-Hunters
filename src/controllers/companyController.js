const path = require('path');
const companyModel = require('../models/companyModel');
const departmentModel = require('../models/departmentModel');
const sectorModel = require('../models/sectorModel');
const matchModel = require('../models/matchModel');
const studentModel = require('../models/studentModel');
const settingModel = require('../models/settingModel');
const { LANGUAGES } = require('../config/constants');
const v = require('../utils/validation');
const { setFlash, toIdArray } = require('../utils/helpers');

const CV_DIR = path.join(__dirname, '..', '..', 'uploads', 'cvs');

async function dashboard(req, res) {
  const company = await companyModel.findById(req.session.user.id);
  res.render('company/dashboard', {
    title: 'Company dashboard',
    company,
    sectors: await companyModel.getSectorNames(company.id),
    departments: await companyModel.getDepartmentNames(company.id),
    finalized: await settingModel.isMatchingFinalized()
  });
}

// ---------- Company profile ----------

async function profileForm(req, res) {
  const company = await companyModel.findById(req.session.user.id);
  res.render('company/profile', { title: 'Company profile', languages: LANGUAGES, values: company });
}

async function updateProfile(req, res) {
  const id = req.session.user.id;
  const values = {
    company_name: v.trim(req.body.company_name),
    rep_name: v.trim(req.body.rep_name),
    email: v.trim(req.body.email).toLowerCase(),
    website: v.trim(req.body.website),
    address: v.trim(req.body.address),
    phone: v.trim(req.body.phone),
    interview_language: req.body.interview_language || '',
    description: v.trim(req.body.description)
  };
  // The password is not part of this form, so it is not validated or changed here
  const errors = v.validateCompanyInfo({ ...req.body, password: '' }, { requireProfile: true });
  const byEmail = !errors.email && await companyModel.findByEmail(values.email);
  if (byEmail && byEmail.id !== id) errors.email = 'This email is already used by another company.';
  const byName = !errors.company_name && await companyModel.findByName(values.company_name);
  if (byName && byName.id !== id) errors.company_name = 'This company name already exists.';

  if (Object.keys(errors).length) {
    return res.status(400).render('company/profile', { title: 'Company profile', languages: LANGUAGES, values, errors });
  }
  await companyModel.update(id, values);
  req.session.user.name = values.rep_name;
  setFlash(req, 'success', 'Company profile saved.');
  res.redirect('/company/profile');
}

// ---------- Interview preferences ----------

async function renderPreferences(res, values, errors = {}, status = 200) {
  res.status(status).render('company/preferences', {
    title: 'Interview preferences',
    departments: await departmentModel.findAll(),
    sectors: await sectorModel.findAll(),
    values,
    errors
  });
}

async function preferencesForm(req, res) {
  const company = await companyModel.findById(req.session.user.id);
  await renderPreferences(res, {
    quota: company.quota || '',
    min_cgpa: company.min_cgpa ?? '',
    department_ids: await companyModel.getDepartmentIds(company.id),
    sector_ids: await companyModel.getSectorIds(company.id)
  });
}

async function updatePreferences(req, res) {
  const departmentIds = toIdArray(req.body.department_ids);
  const sectorIds = toIdArray(req.body.sector_ids);
  const values = {
    quota: v.trim(req.body.quota),
    min_cgpa: v.trim(req.body.min_cgpa),
    department_ids: departmentIds,
    sector_ids: sectorIds
  };
  const errors = v.validateInterviewPreferences(req.body, departmentIds, sectorIds);
  if (Object.keys(errors).length) return renderPreferences(res, values, errors, 400);

  await companyModel.updatePreferences(req.session.user.id, {
    quota: Number(values.quota),
    min_cgpa: values.min_cgpa === '' ? null : Number(values.min_cgpa)
  }, departmentIds, sectorIds);
  setFlash(req, 'success', 'Interview preferences saved.');
  res.redirect('/company/preferences');
}

// ---------- Assigned students ----------

async function assignedStudents(req, res) {
  const finalized = await settingModel.isMatchingFinalized();
  const students = finalized ? await matchModel.findByCompany(req.session.user.id) : [];
  for (const s of students) s.sectors = await studentModel.getSectorNames(s.id);
  res.render('company/students', { title: 'Assigned students', finalized, students });
}

// A company may only download CVs of students matched with it, after matching is finalized.
async function downloadCv(req, res) {
  const studentId = Number(req.params.id);
  const allowed = await settingModel.isMatchingFinalized() && await matchModel.exists(studentId, req.session.user.id);
  const student = allowed && await studentModel.findById(studentId);
  if (!student || !student.cv_filename) {
    return res.status(404).render('error', { title: 'Not found', message: 'CV not found.' });
  }
  res.download(path.join(CV_DIR, student.cv_filename), `CV_${student.name}_${student.surname}.pdf`);
}

module.exports = { dashboard, profileForm, updateProfile, preferencesForm, updatePreferences, assignedStudents, downloadCv };
