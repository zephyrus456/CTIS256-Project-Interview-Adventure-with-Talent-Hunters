const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const student = require('../controllers/studentController');
const { requireRole } = require('../middleware/auth');
const { MAX_CV_SIZE_MB } = require('../config/constants');

const router = express.Router();
router.use(requireRole('student'));

const CV_DIR = path.join(__dirname, '..', '..', 'uploads', 'cvs');
fs.mkdirSync(CV_DIR, { recursive: true });

// CV uploads: PDF only, stored in uploads/cvs with a generated file name
const upload = multer({
  storage: multer.diskStorage({
    destination: CV_DIR,
    filename: (req, file, cb) => cb(null, `student_${req.session.user.id}_${Date.now()}.pdf`)
  }),
  limits: { fileSize: MAX_CV_SIZE_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const isPdf = file.mimetype === 'application/pdf' && path.extname(file.originalname).toLowerCase() === '.pdf';
    cb(isPdf ? null : new Error('Only PDF files are allowed.'), isPdf);
  }
});

// Turns upload errors into a message the controller can show instead of crashing
function uploadCv(req, res, next) {
  upload.single('cv')(req, res, err => {
    if (err) {
      req.uploadError = err.code === 'LIMIT_FILE_SIZE' ? `The file must be smaller than ${MAX_CV_SIZE_MB} MB.` : err.message;
    }
    next();
  });
}

router.get('/', student.dashboard);
router.get('/profile', student.profileForm);
router.post('/profile', student.updateProfile);
router.post('/cv', uploadCv, student.uploadCv);
router.get('/cv', student.downloadCv);
router.get('/results', student.results);

module.exports = router;
