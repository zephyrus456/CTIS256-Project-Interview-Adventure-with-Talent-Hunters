const bcrypt = require('bcryptjs');
const adminModel = require('../models/adminModel');
const studentModel = require('../models/studentModel');
const companyModel = require('../models/companyModel');
const departmentModel = require('../models/departmentModel');
const v = require('../utils/validation');
const { setFlash } = require('../utils/helpers');

const SALT_ROUNDS = 10;

function showLogin(req, res) {
  res.render('auth/login', { title: 'Log in', values: { role: 'student' } });
}

async function login(req, res) {
  const values = { role: req.body.role, email: v.trim(req.body.email).toLowerCase() };
  const errors = v.validateLogin(req.body);
  if (Object.keys(errors).length) {
    return res.status(400).render('auth/login', { title: 'Log in', values, errors });
  }

  const models = { admin: adminModel, student: studentModel, company: companyModel };
  const account = await models[values.role].findByEmail(values.email);
  const ok = account && await bcrypt.compare(req.body.password, account.password_hash);
  if (!ok) {
    return res.status(401).render('auth/login', {
      title: 'Log in', values, errors: { form: 'Invalid email, password or user type.' }
    });
  }

  const displayName = values.role === 'student' ? `${account.name} ${account.surname}`
    : values.role === 'company' ? account.rep_name : account.name;
  req.session.user = { id: account.id, role: values.role, name: displayName };
  setFlash(req, 'success', `Welcome, ${displayName}!`);
  res.redirect('/' + values.role);
}

function logout(req, res) {
  req.session.destroy(() => res.redirect('/login'));
}

async function showStudentRegister(req, res) {
  res.render('auth/register-student', { title: 'Student registration', departments: await departmentModel.findAll() });
}

async function registerStudent(req, res) {
  const values = {
    student_no: v.trim(req.body.student_no),
    name: v.trim(req.body.name),
    surname: v.trim(req.body.surname),
    email: v.trim(req.body.email).toLowerCase(),
    department_id: req.body.department_id
  };
  const errors = v.validateStudentRegistration(req.body);
  if (!errors.department_id && !(await departmentModel.findById(values.department_id))) errors.department_id = 'Please choose a department.';
  if (!errors.email && await studentModel.findByEmail(values.email)) errors.email = 'This email is already registered.';
  if (!errors.student_no && await studentModel.findByStudentNo(values.student_no)) errors.student_no = 'This student ID is already registered.';

  if (Object.keys(errors).length) {
    return res.status(400).render('auth/register-student', {
      title: 'Student registration', departments: await departmentModel.findAll(), values, errors
    });
  }

  values.password_hash = await bcrypt.hash(req.body.password, SALT_ROUNDS);
  await studentModel.create(values);
  setFlash(req, 'success', 'Registration successful. You can now log in.');
  res.redirect('/login');
}

function showCompanyRegister(req, res) {
  res.render('auth/register-company', { title: 'Company registration' });
}

async function registerCompany(req, res) {
  const values = {
    company_name: v.trim(req.body.company_name),
    rep_name: v.trim(req.body.rep_name),
    email: v.trim(req.body.email).toLowerCase()
  };
  const errors = v.validateCompanyRegistration(req.body);
  if (!errors.email && await companyModel.findByEmail(values.email)) errors.email = 'This email is already registered.';
  if (!errors.company_name && await companyModel.findByName(values.company_name)) errors.company_name = 'This company is already registered.';

  if (Object.keys(errors).length) {
    return res.status(400).render('auth/register-company', { title: 'Company registration', values, errors });
  }

  values.password_hash = await bcrypt.hash(req.body.password, SALT_ROUNDS);
  await companyModel.create(values);
  setFlash(req, 'success', 'Registration successful. You can now log in.');
  res.redirect('/login');
}

module.exports = {
  SALT_ROUNDS, showLogin, login, logout,
  showStudentRegister, registerStudent, showCompanyRegister, registerCompany
};
