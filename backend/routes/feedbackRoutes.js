const express = require('express');
const { body } = require('express-validator');
const { submitFeedback, getApplicationFeedback } = require('../controllers/feedbackController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/',
  protect,
  authorizeRoles('recruiter', 'admin'),
  [
    body('interviewId').isMongoId().withMessage('Valid interview ID is required'),
    body('ratings.technicalKnowledge')
      .isFloat({ min: 0, max: 30 })
      .withMessage('Technical Knowledge score must be between 0 and 30'),
    body('ratings.problemSolving')
      .isFloat({ min: 0, max: 25 })
      .withMessage('Problem Solving score must be between 0 and 25'),
    body('ratings.communication')
      .isFloat({ min: 0, max: 20 })
      .withMessage('Communication score must be between 0 and 20'),
    body('ratings.practicalSkills')
      .isFloat({ min: 0, max: 15 })
      .withMessage('Practical Skills score must be between 0 and 15'),
    body('ratings.confidenceApproach')
      .isFloat({ min: 0, max: 10 })
      .withMessage('Confidence & Approach score must be between 0 and 10'),
    body('comments').trim().notEmpty().withMessage('Comments are required'),
    body('recommendation')
      .isIn(['Strong Hire', 'Hire', 'Hold', 'No Hire'])
      .withMessage('Invalid recommendation'),
    validateRequest,
  ],
  submitFeedback
);

router.get(
  '/application/:applicationId',
  protect,
  validateObjectId('applicationId'),
  getApplicationFeedback
);

module.exports = router;
