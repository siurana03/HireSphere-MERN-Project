const express = require('express');
const {
  getPlatformAnalytics,
  getAllUsers,
  updateUserStatus,
  getAllCompanies,
  verifyCompany,
  getAllJobsAdmin,
  moderateJob,
  getActivityLogs,
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/analytics', getPlatformAnalytics);
router.get('/users', getAllUsers);
router.patch('/users/:id/status', validateObjectId('id'), updateUserStatus);
router.get('/companies', getAllCompanies);
router.patch('/companies/:id/verify', validateObjectId('id'), verifyCompany);
router.get('/jobs', getAllJobsAdmin);
router.patch('/jobs/:id/moderate', validateObjectId('id'), moderateJob);
router.get('/logs', getActivityLogs);

module.exports = router;
