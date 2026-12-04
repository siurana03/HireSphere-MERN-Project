const express = require('express');
const { getRecruiterAnalytics } = require('../controllers/analyticsController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/recruiter', protect, authorizeRoles('recruiter'), getRecruiterAnalytics);

module.exports = router;
