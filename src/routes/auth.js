const express = require('express');
const auth = require('../controllers/authController');
const { redirectIfLoggedIn } = require('../middleware/auth');

const router = express.Router();

router.get('/', (req, res) => res.redirect(req.session.user ? '/' + req.session.user.role : '/login'));
router.get('/login', redirectIfLoggedIn, auth.showLogin);
router.post('/login', redirectIfLoggedIn, auth.login);
router.post('/logout', auth.logout);
router.get('/register/student', redirectIfLoggedIn, auth.showStudentRegister);
router.post('/register/student', redirectIfLoggedIn, auth.registerStudent);
router.get('/register/company', redirectIfLoggedIn, auth.showCompanyRegister);
router.post('/register/company', redirectIfLoggedIn, auth.registerCompany);

module.exports = router;
