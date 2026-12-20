// Server-side form validation. Every function returns an object of
// { fieldName: 'error message' }. An empty object means the input is valid.
const { LANGUAGES, MAX_STUDENT_SECTORS, STUDENT_EMAIL_DOMAIN } = require('../config/constants');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function trim(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function isBilkentEmail(email) {
  const domain = email.toLowerCase().split('@')[1] || '';
  return domain === STUDENT_EMAIL_DOMAIN || domain.endsWith('.' + STUDENT_EMAIL_DOMAIN);
}

function checkRequired(errors, data, field, label) {
  if (!trim(data[field])) errors[field] = `${label} is required.`;
}

function checkLength(errors, data, field, label, max) {
  if (!errors[field] && trim(data[field]).length > max) errors[field] = `${label} must be at most ${max} characters.`;
}

function checkPassword(errors, password, required = true) {
  if (!password) {
    if (required) errors.password = 'Password is required.';
    return;
  }
  if (password.length < 6) errors.password = 'Password must be at least 6 characters.';
}

function checkCgpa(errors, value, field, label, required) {
  const v = trim(value);
  if (!v) {
    if (required) errors[field] = `${label} is required.`;
    return;
  }
  const n = Number(v);
  if (Number.isNaN(n) || n < 0 || n > 4) errors[field] = `${label} must be a number between 0.00 and 4.00.`;
}

function checkLanguage(errors, value, required) {
  if (!value) {
    if (required) errors.interview_language = 'Interview language is required.';
    return;
  }
  if (!LANGUAGES.includes(value)) errors.interview_language = 'Please choose a valid language.';
}

function validateLogin(data) {
  const errors = {};
  if (!['admin', 'student', 'company'].includes(data.role)) errors.role = 'Please choose a user type.';
  checkRequired(errors, data, 'email', 'Email');
  if (!data.password) errors.password = 'Password is required.';
  return errors;
}

function validateStudentRegistration(data) {
  const errors = {};
  checkRequired(errors, data, 'student_no', 'Student ID');
  if (!errors.student_no && !/^\d{5,12}$/.test(trim(data.student_no))) {
    errors.student_no = 'Student ID must contain only digits (5-12).';
  }
  checkRequired(errors, data, 'name', 'Name');
  checkLength(errors, data, 'name', 'Name', 100);
  checkRequired(errors, data, 'surname', 'Surname');
  checkLength(errors, data, 'surname', 'Surname', 100);
  checkRequired(errors, data, 'email', 'Email');
  if (!errors.email) {
    const email = trim(data.email);
    if (!EMAIL_RE.test(email)) errors.email = 'Please enter a valid email address.';
    else if (!isBilkentEmail(email)) errors.email = 'Please use your Bilkent email address (@bilkent.edu.tr).';
  }
  if (!data.department_id) errors.department_id = 'Department is required.';
  checkPassword(errors, data.password);
  return errors;
}

function validateCompanyRegistration(data) {
  const errors = {};
  checkRequired(errors, data, 'company_name', 'Company name');
  checkLength(errors, data, 'company_name', 'Company name', 150);
  checkRequired(errors, data, 'rep_name', 'Representative name');
  checkLength(errors, data, 'rep_name', 'Representative name', 150);
  checkRequired(errors, data, 'email', 'Email');
  if (!errors.email && !EMAIL_RE.test(trim(data.email))) errors.email = 'Please enter a valid email address.';
  checkPassword(errors, data.password);
  return errors;
}

// Company account + profile fields. Used by the admin company form and the company profile page.
// requirePassword: true when creating (password optional when editing; empty = keep the old one)
// requireProfile: true on the company's own profile page (interview language and description required)
function validateCompanyInfo(data, { requirePassword = false, requireProfile = false } = {}) {
  const errors = validateCompanyRegistration(data);
  delete errors.password;
  checkPassword(errors, data.password, requirePassword);
  checkLength(errors, data, 'website', 'Website', 255);
  if (!errors.website && trim(data.website) && !/^https?:\/\/\S+$/i.test(trim(data.website))) {
    errors.website = 'Website must start with http:// or https://';
  }
  checkLength(errors, data, 'address', 'Address', 255);
  if (trim(data.phone) && !/^[0-9+()\-\s]{7,20}$/.test(trim(data.phone))) errors.phone = 'Please enter a valid phone number.';
  checkLanguage(errors, data.interview_language, requireProfile);
  if (requireProfile) checkRequired(errors, data, 'description', 'Company description');
  checkLength(errors, data, 'description', 'Description', 2000);
  return errors;
}

function validateStudentProfile(data, sectorIds) {
  const errors = {};
  checkRequired(errors, data, 'name', 'Name');
  checkLength(errors, data, 'name', 'Name', 100);
  checkRequired(errors, data, 'surname', 'Surname');
  checkLength(errors, data, 'surname', 'Surname', 100);
  if (!data.department_id) errors.department_id = 'Department is required.';
  if (trim(data.phone) && !/^[0-9+()\-\s]{7,20}$/.test(trim(data.phone))) errors.phone = 'Please enter a valid phone number.';
  checkCgpa(errors, data.cgpa, 'cgpa', 'CGPA', true);
  checkLanguage(errors, data.interview_language, true);
  if (sectorIds.length === 0) errors.sector_ids = 'Please choose at least one preferred sector.';
  else if (sectorIds.length > MAX_STUDENT_SECTORS) errors.sector_ids = `You can choose at most ${MAX_STUDENT_SECTORS} sectors.`;
  return errors;
}

function validateInterviewPreferences(data, departmentIds, sectorIds) {
  const errors = {};
  const quota = trim(data.quota);
  if (!quota) errors.quota = 'Interview quota is required.';
  else if (!/^\d+$/.test(quota) || Number(quota) < 1 || Number(quota) > 1000) errors.quota = 'Quota must be a whole number between 1 and 1000.';
  checkCgpa(errors, data.min_cgpa, 'min_cgpa', 'Minimum CGPA', false);
  if (departmentIds.length === 0) errors.department_ids = 'Please choose at least one preferred department.';
  if (sectorIds.length === 0) errors.sector_ids = 'Please choose at least one preferred sector.';
  return errors;
}

function validateName(data, label) {
  const errors = {};
  checkRequired(errors, data, 'name', label);
  checkLength(errors, data, 'name', label, 150);
  return errors;
}

function validateScore(data) {
  const errors = {};
  const v = trim(data.evaluation_score);
  if (!v) errors.evaluation_score = 'Score is required.';
  else if (!/^\d+$/.test(v) || Number(v) > 100) errors.evaluation_score = 'Score must be a whole number between 0 and 100.';
  return errors;
}

module.exports = {
  trim,
  validateLogin,
  validateStudentRegistration,
  validateCompanyRegistration,
  validateCompanyInfo,
  validateStudentProfile,
  validateInterviewPreferences,
  validateName,
  validateScore
};
