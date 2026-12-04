const express = require('express');
const { body } = require('express-validator');
const { createReport, getReports, resolveReport } = require('../controllers/reportController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/',
  protect,
  [
    body('targetType').isIn(['job', 'user']).withMessage('targetType must be job or user'),
    body('targetId').isMongoId().withMessage('Valid targetId is required'),
    body('reason').trim().notEmpty().withMessage('Reason is required'),
    validateRequest,
  ],
  createReport
);

router.get('/', protect, authorizeRoles('admin'), getReports);
router.patch('/:id', protect, authorizeRoles('admin'), validateObjectId('id'), resolveReport);

module.exports = router;
