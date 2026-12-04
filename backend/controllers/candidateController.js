const fs = require('fs');
const path = require('path');
const CandidateProfile = require('../models/CandidateProfile');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const removeOldFileIfExists = (relativePath) => {
  if (!relativePath) return;
  const fullPath = path.join(__dirname, '..', relativePath.replace(/^\/+/, ''));
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
};

/**
 * GET /api/candidates/profile
 */
const getMyProfile = asyncHandler(async (req, res) => {
  let profile = await CandidateProfile.findOne({ userId: req.user._id }).populate(
    'userId',
    'name email role status'
  );

  if (!profile) {
    profile = await CandidateProfile.create({ userId: req.user._id });
    profile = await profile.populate('userId', 'name email role status');
  }

  res.status(200).json({
    success: true,
    data: {
      profile,
      completionPercentage: profile.getCompletionPercentage(),
    },
  });
});

/**
 * PUT /api/candidates/profile
 */
const updateMyProfile = asyncHandler(async (req, res) => {
  const {
    name,
    phone,
    location,
    headline,
    bio,
    education,
    experience,
    skills,
    certifications,
    projects,
    achievements,
    profileLinks,
  } = req.body;

  if (name && name.trim()) {
    await User.findByIdAndUpdate(req.user._id, { name: name.trim() });
  }

  let profile = await CandidateProfile.findOne({ userId: req.user._id });
  if (!profile) {
    profile = new CandidateProfile({ userId: req.user._id });
  }

  if (phone !== undefined) profile.phone = phone;
  if (location !== undefined) profile.location = location;
  if (headline !== undefined) profile.headline = headline;
  if (bio !== undefined) profile.bio = bio;
  if (Array.isArray(education)) profile.education = education;
  if (Array.isArray(experience)) profile.experience = experience;
  if (Array.isArray(skills)) {
    profile.skills = [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))];
  }
  if (Array.isArray(certifications)) profile.certifications = certifications;
  if (Array.isArray(projects)) profile.projects = projects;
  if (Array.isArray(achievements)) {
    profile.achievements = achievements.map((a) => String(a).trim()).filter(Boolean);
  }
  if (profileLinks && typeof profileLinks === 'object') {
    profile.profileLinks = {
      linkedin: profileLinks.linkedin ?? profile.profileLinks?.linkedin ?? '',
      github: profileLinks.github ?? profile.profileLinks?.github ?? '',
      portfolio: profileLinks.portfolio ?? profile.profileLinks?.portfolio ?? '',
    };
  }

  await profile.save();
  await profile.populate('userId', 'name email role status');

  res.status(200).json({
    success: true,
    message: 'Candidate profile updated successfully.',
    data: {
      profile,
      completionPercentage: profile.getCompletionPercentage(),
    },
  });
});

/**
 * POST /api/candidates/resume
 */
const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select a PDF resume file to upload.');
  }

  let profile = await CandidateProfile.findOne({ userId: req.user._id });
  if (!profile) {
    profile = new CandidateProfile({ userId: req.user._id });
  }

  if (profile.resume?.path) {
    removeOldFileIfExists(profile.resume.path);
  }

  profile.resume = {
    filename: req.file.filename,
    originalName: req.file.originalname,
    path: `/uploads/resumes/${req.file.filename}`,
    size: req.file.size,
    uploadedAt: new Date(),
  };

  await profile.save();
  await profile.populate('userId', 'name email role status');

  res.status(200).json({
    success: true,
    message: 'Resume uploaded successfully.',
    data: {
      profile,
      completionPercentage: profile.getCompletionPercentage(),
    },
  });
});

/**
 * POST /api/candidates/avatar
 */
const uploadProfilePicture = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }

  let profile = await CandidateProfile.findOne({ userId: req.user._id });
  if (!profile) {
    profile = new CandidateProfile({ userId: req.user._id });
  }

  if (profile.profilePicture) {
    removeOldFileIfExists(profile.profilePicture);
  }

  profile.profilePicture = `/uploads/avatars/${req.file.filename}`;
  await profile.save();
  await profile.populate('userId', 'name email role status');

  res.status(200).json({
    success: true,
    message: 'Profile picture updated successfully.',
    data: {
      profile,
      completionPercentage: profile.getCompletionPercentage(),
    },
  });
});

/**
 * GET /api/candidates/:userId (Recruiter / Admin)
 */
const getCandidateByUserId = asyncHandler(async (req, res) => {
  const profile = await CandidateProfile.findOne({ userId: req.params.userId }).populate(
    'userId',
    'name email role status createdAt'
  );

  if (!profile) {
    throw new ApiError(404, 'Candidate profile not found.');
  }

  res.status(200).json({
    success: true,
    data: {
      profile,
      completionPercentage: profile.getCompletionPercentage(),
    },
  });
});

module.exports = {
  getMyProfile,
  updateMyProfile,
  uploadResume,
  uploadProfilePicture,
  getCandidateByUserId,
};
