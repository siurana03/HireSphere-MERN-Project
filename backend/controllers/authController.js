const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const Company = require('../models/Company');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../utils/logActivity');

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  createdAt: user.createdAt,
});

/**
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const allowedSignupRoles = ['candidate', 'recruiter'];
  const assignedRole = role && allowedSignupRoles.includes(role) ? role : 'candidate';

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email,
    passwordHash: password,
    role: assignedRole,
  });

  if (assignedRole === 'candidate') {
    await CandidateProfile.create({ userId: user._id });
  }

  await logActivity({
    userId: user._id,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    details: `${user.email} registered as ${user.role}`,
  });

  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
});

/**
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.status !== 'active') {
    throw new ApiError(403, `Your account is ${user.status}. Please contact the administrator.`);
  }

  const token = generateToken(user._id);

  await logActivity({
    userId: user._id,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id,
    details: `${user.email} logged in`,
  });

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
});

/**
 * GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  const userData = sanitizeUser(req.user);

  let extra = {};
  if (req.user.role === 'candidate') {
    const profile = await CandidateProfile.findOne({ userId: req.user._id });
    extra = {
      profileCompletion: profile ? profile.getCompletionPercentage() : 0,
      hasResume: Boolean(profile?.resume?.path),
      profilePicture: profile?.profilePicture || '',
    };
  } else if (req.user.role === 'recruiter') {
    const company = await Company.findOne({ recruiterId: req.user._id });
    extra = {
      company: company || null,
    };
  }

  res.status(200).json({
    success: true,
    data: {
      user: { ...userData, ...extra },
    },
  });
});

/**
 * PUT /api/auth/me
 */
const updateAccount = asyncHandler(async (req, res) => {
  const { name, currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (name && name.trim()) {
    user.name = name.trim();
  }

  if (newPassword) {
    if (!currentPassword) {
      throw new ApiError(400, 'Current password is required to set a new password.');
    }
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      throw new ApiError(400, 'Current password is incorrect.');
    }
    user.passwordHash = newPassword;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Account updated successfully.',
    data: { user: sanitizeUser(user) },
  });
});

/**
 * PATCH /api/auth/deactivate
 */
const deactivateOwnAccount = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.status = 'deactivated';
  await user.save();

  await logActivity({
    userId: user._id,
    action: 'ACCOUNT_DEACTIVATED',
    entityType: 'User',
    entityId: user._id,
    details: 'User deactivated their own account',
  });

  res.status(200).json({
    success: true,
    message: 'Your account has been deactivated.',
  });
});

/**
 * POST /api/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() });

  if (!user) {
    return res.status(200).json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been generated.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetUrl = `${clientUrl}/reset-password/${rawToken}`;

  res.status(200).json({
    success: true,
    message: 'Password reset link generated successfully.',
    // Returned in development so local testing works without an external SMTP server
    ...(process.env.NODE_ENV !== 'production' ? { data: { resetUrl, resetToken: rawToken } } : {}),
  });
});

/**
 * POST /api/auth/reset-password/:token
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  user.passwordHash = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  await logActivity({
    userId: user._id,
    action: 'PASSWORD_RESET',
    entityType: 'User',
    entityId: user._id,
    details: 'User reset their password',
  });

  res.status(200).json({
    success: true,
    message: 'Password has been reset successfully. You can now log in.',
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateAccount,
  deactivateOwnAccount,
  forgotPassword,
  resetPassword,
};
