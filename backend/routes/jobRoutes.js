const express = require('express');
const { body } = require('express-validator');
const {
  createJob,
  getJobs,
  getJobById,
  getRecruiterJobs,
  updateJob,
  toggleJobStatus,
  deleteJob,
  toggleSaveJob,
  getSavedJobs,
} = require('../controllers/jobController');
const { protect, optionalProtect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', optionalProtect, getJobs);
router.get('/recruiter/my', protect, authorizeRoles('recruiter'), getRecruiterJobs);
router.get('/saved/my', protect, authorizeRoles('candidate'), getSavedJobs);

router.post(
  '/',
  protect,
  authorizeRoles('recruiter'),
  [
    body('title').trim().notEmpty().withMessage('Job title is required'),
    body('description').trim().notEmpty().withMessage('Job description is required'),
    body('jobType')
      .isIn(['Full-Time', 'Part-Time', 'Internship', 'Contract', 'Remote'])
      .withMessage('Invalid job type'),
    body('experienceLevel')
      .isIn(['Fresher', '0-1 Years', '1-3 Years', '3-5 Years', '5+ Years'])
      .withMessage('Invalid experience level'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('deadline').notEmpty().withMessage('Application deadline is required'),
    validateRequest,
  ],
  createJob
);

router.get('/:id', optionalProtect, validateObjectId('id'), getJobById);
router.put('/:id', protect, authorizeRoles('recruiter', 'admin'), validateObjectId('id'), updateJob);
router.patch(
  '/:id/status',
  protect,
  authorizeRoles('recruiter', 'admin'),
  validateObjectId('id'),
  toggleJobStatus
);
router.delete('/:id', protect, authorizeRoles('recruiter', 'admin'), validateObjectId('id'), deleteJob);
router.post('/:id/save', protect, authorizeRoles('candidate'), validateObjectId('id'), toggleSaveJob);

module.exports = router;
