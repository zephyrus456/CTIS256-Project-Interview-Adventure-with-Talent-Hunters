const express = require('express');
const admin = require('../controllers/adminController');
const makeLookupController = require('../controllers/lookupController');
const departmentModel = require('../models/departmentModel');
const sectorModel = require('../models/sectorModel');
const { requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireRole('admin'));

router.get('/', admin.dashboard);
router.post('/deadline', admin.setDeadline);

// Departments and sectors: add, edit, update, delete, list
const lookups = [
  ['departments', makeLookupController({ model: departmentModel, label: 'Department', plural: 'Departments', basePath: '/admin/departments' })],
  ['sectors', makeLookupController({ model: sectorModel, label: 'Sector', plural: 'Sectors', basePath: '/admin/sectors' })]
];
for (const [name, ctrl] of lookups) {
  router.get(`/${name}`, ctrl.list);
  router.post(`/${name}`, ctrl.create);
  router.get(`/${name}/:id/edit`, ctrl.editForm);
  router.post(`/${name}/:id`, ctrl.update);
  router.post(`/${name}/:id/delete`, ctrl.remove);
}

// Companies
router.get('/companies', admin.listCompanies);
router.get('/companies/new', admin.newCompanyForm);
router.post('/companies', admin.createCompany);
router.get('/companies/:id', admin.viewCompany);
router.get('/companies/:id/edit', admin.editCompanyForm);
router.post('/companies/:id', admin.updateCompany);
router.post('/companies/:id/delete', admin.deleteCompany);

// Students and evaluation
router.get('/students', admin.listStudents);
router.get('/students/:id', admin.viewStudent);
router.post('/students/:id/evaluate', admin.evaluateStudent);
router.get('/students/:id/cv', admin.downloadStudentCv);

// Matching
router.get('/matching', admin.matchingPage);
router.post('/matching/run', admin.runMatching);
router.post('/matching/add', admin.addMatch);
router.post('/matching/:id/delete', admin.removeMatch);
router.post('/matching/finalize', admin.finalizeMatching);

// Reports
router.get('/reports', admin.reports);

module.exports = router;
