const express = require('express');
const { body } = require('express-validator');
const {
  createCompany,
  updateMyCompany,
  getMyCompany,
  getCompanies,
  getCompanyById,
} = require('../controllers/companyController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadLogo } = require('../middleware/uploadMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', getCompanies);
router.get('/my', protect, authorizeRoles('recruiter'), getMyCompany);

router.post(
  '/',
  protect,
  authorizeRoles('recruiter'),
  uploadLogo.single('logo'),
  [
    body('name').trim().notEmpty().withMessage('Company name is required'),
    body('description').trim().notEmpty().withMessage('Company description is required'),
    body('industry').trim().notEmpty().withMessage('Industry is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    validateRequest,
  ],
  createCompany
);

router.put(
  '/my',
  protect,
  authorizeRoles('recruiter'),
  uploadLogo.single('logo'),
  updateMyCompany
);

router.get('/:id', validateObjectId('id'), getCompanyById);

module.exports = router;
