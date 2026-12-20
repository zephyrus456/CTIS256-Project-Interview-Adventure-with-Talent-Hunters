const express = require('express');
const company = require('../controllers/companyController');
const { requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireRole('company'));

router.get('/', company.dashboard);
router.get('/profile', company.profileForm);
router.post('/profile', company.updateProfile);
router.get('/preferences', company.preferencesForm);
router.post('/preferences', company.updatePreferences);
router.get('/students', company.assignedStudents);
router.get('/students/:id/cv', company.downloadCv);

module.exports = router;
