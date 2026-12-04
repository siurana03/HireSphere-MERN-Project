const express = require('express');
const { body } = require('express-validator');
const {
  scheduleInterview,
  getMyInterviews,
  updateInterview,
  cancelInterview,
} = require('../controllers/interviewController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/',
  protect,
  authorizeRoles('recruiter', 'admin'),
  [
    body('applicationId').isMongoId().withMessage('Valid application ID is required'),
    body('date').notEmpty().withMessage('Interview date is required'),
    body('time').trim().notEmpty().withMessage('Interview time is required'),
    body('interviewType')
      .isIn(['Online', 'In-Person', 'Phone'])
      .withMessage('Invalid interview type'),
    validateRequest,
  ],
  scheduleInterview
);

router.get('/my', protect, getMyInterviews);

router.put(
  '/:id',
  protect,
  authorizeRoles('recruiter', 'admin'),
  validateObjectId('id'),
  updateInterview
);

router.patch(
  '/:id/cancel',
  protect,
  authorizeRoles('recruiter', 'admin'),
  validateObjectId('id'),
  cancelInterview
);

module.exports = router;
