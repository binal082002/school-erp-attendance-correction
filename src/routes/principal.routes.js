const express = require('express');
const principalController = require('../controllers/principal.controller');
const { requireRole } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', requireRole('principal'), principalController.showDashboard);
router.post('/requests/:id/decision', requireRole('principal'), principalController.decideRequest);

module.exports = router;