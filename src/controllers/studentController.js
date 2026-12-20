const fs = require('fs');
const path = require('path');
const studentModel = require('../models/studentModel');
const departmentModel = require('../models/departmentModel');
const sectorModel = require('../models/sectorModel');
const matchModel = require('../models/matchModel');
const companyModel = require('../models/companyModel');
const settingModel = require('../models/settingModel');
const { LANGUAGES, MAX_STUDENT_SECTORS } = require('../config/constants');
const v = require('../utils/validation');
const { setFlash, toIdArray } = require('../utils/helpers');

const CV_DIR = path.join(__dirname, '..', '..', 'uploads', 'cvs');

async function dashboard(req, res) {
  const student = await studentModel.findById(req.session.user.id);
  const sectorIds = await studentModel.getSectorIds(student.id);
  res.render('student/dashboard', {
    title: 'Student dashboard',
    student,
    profileComplete: student.cgpa !== null && student.interview_language && sectorIds.length > 0,
    deadline: await settingModel.getDeadline(),
    beforeDeadline: await settingModel.isBeforeDeadline(),
    finalized: await settingModel.isMatchingFinalized()
  });
}

async function renderProfile(req, res, values, errors = {}, status = 200) {
  const student = await studentModel.findById(req.session.user.id);
  res.status(status).render('student/profile', {
    title: 'My profile',
    student,
    departments: await departmentModel.findAll(),
    sectors: await sectorModel.findAll(),
    languages: LANGUAGES,
    maxSectors: MAX_STUDENT_SECTORS,
    values,
    errors
  });
}

async function profileForm(req, res) {
  const student = await studentModel.findById(req.session.user.id);
  const values = { ...student, sector_ids: await studentModel.getSectorIds(student.id) };
  await renderProfile(req, res, values);
}

async function updateProfile(req, res) {
  const sectorIds = toIdArray(req.body.sector_ids);
  const values = {
    name: v.trim(req.body.name),
    surname: v.trim(req.body.surname),
    department_id: Number(req.body.department_id) || '',
    phone: v.trim(req.body.phone),
    cgpa: v.trim(req.body.cgpa),
    interview_language: req.body.interview_language || '',
    sector_ids: sectorIds
  };
  const errors = v.validateStudentProfile(req.body, sectorIds);
  if (!errors.department_id && !(await departmentModel.findById(values.department_id))) errors.department_id = 'Please choose a department.';
  if (Object.keys(errors).length) return renderProfile(req, res, values, errors, 400);

  const id = req.session.user.id;
  await studentModel.updateProfile(id, { ...values, cgpa: Number(values.cgpa) });
  await studentModel.setSectors(id, sectorIds);
  req.session.user.name = `${values.name} ${values.surname}`;
  setFlash(req, 'success', 'Profile saved.');
  res.redirect('/student/profile');
}

// Called after multer has stored the file (see routes/student.js).
async function uploadCv(req, res) {
  const deleteUploaded = () => req.file && fs.unlink(req.file.path, () => {});

  if (!(await settingModel.isBeforeDeadline())) {
    deleteUploaded();
    setFlash(req, 'danger', 'The application deadline has passed. The CV can no longer be uploaded or replaced.');
    return res.redirect('/student');
  }
  if (req.uploadError || !req.file) {
    setFlash(req, 'danger', req.uploadError || 'Please choose a PDF file to upload.');
    return res.redirect('/student');
  }
  // Check the file really is a PDF (every PDF starts with "%PDF")
  const header = Buffer.alloc(4);
  const fd = fs.openSync(req.file.path, 'r');
  fs.readSync(fd, header, 0, 4, 0);
  fs.closeSync(fd);
  if (header.toString() !== '%PDF') {
    deleteUploaded();
    setFlash(req, 'danger', 'Only PDF files are allowed.');
    return res.redirect('/student');
  }

  const student = await studentModel.findById(req.session.user.id);
  await studentModel.setCv(student.id, req.file.filename);
  if (student.cv_filename) fs.unlink(path.join(CV_DIR, student.cv_filename), () => {}); // remove the replaced CV
  setFlash(req, 'success', student.cv_filename ? 'Your CV was replaced.' : 'Your CV was uploaded. Your application is submitted.');
  res.redirect('/student');
}

async function downloadCv(req, res) {
  const student = await studentModel.findById(req.session.user.id);
  if (!student.cv_filename) return res.status(404).render('error', { title: 'Not found', message: 'You have not uploaded a CV yet.' });
  res.download(path.join(CV_DIR, student.cv_filename), `CV_${student.name}_${student.surname}.pdf`);
}

async function results(req, res) {
  const finalized = await settingModel.isMatchingFinalized();
  const companies = finalized ? await matchModel.findByStudent(req.session.user.id) : [];
  for (const c of companies) c.sectors = await companyModel.getSectorNames(c.id);
  res.render('student/results', { title: 'My matching result', finalized, companies });
}

module.exports = { dashboard, profileForm, updateProfile, uploadCv, downloadCv, results };
