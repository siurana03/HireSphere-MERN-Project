const express = require('express');
const {
  getMyProfile,
  updateMyProfile,
  uploadResume,
  uploadProfilePicture,
  getCandidateByUserId,
} = require('../controllers/candidateController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadResume: resumeMulter, uploadAvatar } = require('../middleware/uploadMiddleware');
const { validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/profile', protect, authorizeRoles('candidate'), getMyProfile);
router.put('/profile', protect, authorizeRoles('candidate'), updateMyProfile);
router.post(
  '/resume',
  protect,
  authorizeRoles('candidate'),
  resumeMulter.single('resume'),
  uploadResume
);
router.post(
  '/avatar',
  protect,
  authorizeRoles('candidate'),
  uploadAvatar.single('avatar'),
  uploadProfilePicture
);
router.get(
  '/:userId',
  protect,
  authorizeRoles('recruiter', 'admin'),
  validateObjectId('userId'),
  getCandidateByUserId
);

module.exports = router;
