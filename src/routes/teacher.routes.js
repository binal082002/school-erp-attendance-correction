const express = require('express');
const teacherController = require('../controllers/teacher.controller');
const { requireRole } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', requireRole('teacher'), teacherController.showDashboard);
router.post('/requests', requireRole('teacher'), teacherController.submitCorrection);

module.exports = router;