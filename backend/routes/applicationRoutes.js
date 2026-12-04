const express = require('express');
const { body } = require('express-validator');
const {
  applyToJob,
  getMyApplications,
  getJobApplications,
  getApplicationById,
  updateApplicationStatus,
  addInternalNote,
  downloadOfferLetter,
} = require('../controllers/applicationController');
const { APPLICATION_STATUSES } = require('../models/Application');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadResume } = require('../middleware/uploadMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/',
  protect,
  authorizeRoles('candidate'),
  uploadResume.single('resume'),
  [body('jobId').isMongoId().withMessage('Valid job ID is required'), validateRequest],
  applyToJob
);

router.get('/my', protect, authorizeRoles('candidate'), getMyApplications);

router.get(
  '/job/:jobId',
  protect,
  authorizeRoles('recruiter', 'admin'),
  validateObjectId('jobId'),
  getJobApplications
);

router.get('/:id', protect, validateObjectId('id'), getApplicationById);

router.patch(
  '/:id/status',
  protect,
  authorizeRoles('recruiter', 'admin'),
  validateObjectId('id'),
  [
    body('status').isIn(APPLICATION_STATUSES).withMessage('Invalid application status'),
    validateRequest,
  ],
  updateApplicationStatus
);

router.post(
  '/:id/notes',
  protect,
  authorizeRoles('recruiter', 'admin'),
  validateObjectId('id'),
  [body('note').trim().notEmpty().withMessage('Note is required'), validateRequest],
  addInternalNote
);

router.get('/:id/offer-letter', protect, validateObjectId('id'), downloadOfferLetter);

module.exports = router;
