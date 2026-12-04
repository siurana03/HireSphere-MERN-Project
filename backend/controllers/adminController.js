const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Report = require('../models/Report');
const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../utils/notify');
const { logActivity } = require('../utils/logActivity');

/**
 * GET /api/admin/analytics
 */
const getPlatformAnalytics = asyncHandler(async (req, res) => {
  const [
    usersByRole,
    companiesByStatus,
    jobsByStatus,
    applicationsByStatus,
    totalInterviews,
    pendingReports,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Company.aggregate([{ $group: { _id: '$verificationStatus', count: { $sum: 1 } } }]),
    Job.aggregate([{ $group: { _id: '$approvalStatus', count: { $sum: 1 } } }]),
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Interview.countDocuments(),
    Report.countDocuments({ status: 'pending' }),
  ]);

  const toMap = (arr) =>
    arr.reduce((acc, cur) => {
      acc[cur._id] = cur.count;
      return acc;
    }, {});

  const rolesMap = toMap(usersByRole);
  const companiesMap = toMap(companiesByStatus);
  const jobsMap = toMap(jobsByStatus);
  const appsMap = toMap(applicationsByStatus);

  const totalUsers = Object.values(rolesMap).reduce((a, b) => a + b, 0);
  const totalCompanies = Object.values(companiesMap).reduce((a, b) => a + b, 0);
  const totalJobs = Object.values(jobsMap).reduce((a, b) => a + b, 0);
  const totalApplications = Object.values(appsMap).reduce((a, b) => a + b, 0);

  res.status(200).json({
    success: true,
    data: {
      totals: {
        totalUsers,
        totalCompanies,
        totalJobs,
        totalApplications,
        totalInterviews,
        pendingReports,
      },
      usersByRole: rolesMap,
      companiesByStatus: companiesMap,
      jobsByApprovalStatus: jobsMap,
      applicationsByStatus: appsMap,
    },
  });
});

/**
 * GET /api/admin/users
 */
const getAllUsers = asyncHandler(async (req, res) => {
  const { role = '', status = '', search = '', page = 1, limit = 15 } = req.query;
  const query = {};

  if (role) query.role = role;
  if (status) query.status = status;
  if (search.trim()) {
    query.$or = [
      { name: { $regex: search.trim(), $options: 'i' } },
      { email: { $regex: search.trim(), $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    User.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

/**
 * PATCH /api/admin/users/:id/status
 */
const updateUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'suspended', 'deactivated'].includes(status)) {
    throw new ApiError(400, 'Invalid user status.');
  }

  if (req.params.id === req.user._id.toString()) {
    throw new ApiError(400, 'Administrators cannot suspend or deactivate their own account.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  user.status = status;
  await user.save();

  await logActivity({
    userId: req.user._id,
    action: 'ADMIN_USER_STATUS_CHANGED',
    entityType: 'User',
    entityId: user._id,
    details: `Changed ${user.email} status to ${status}`,
  });

  res.status(200).json({
    success: true,
    message: `User account marked as ${status}.`,
    data: { user },
  });
});

/**
 * GET /api/admin/companies
 */
const getAllCompanies = asyncHandler(async (req, res) => {
  const { verificationStatus = '', search = '', page = 1, limit = 15 } = req.query;
  const query = {};

  if (verificationStatus) query.verificationStatus = verificationStatus;
  if (search.trim()) {
    query.$or = [
      { name: { $regex: search.trim(), $options: 'i' } },
      { industry: { $regex: search.trim(), $options: 'i' } },
      { location: { $regex: search.trim(), $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [companies, total] = await Promise.all([
    Company.find(query)
      .populate('recruiterId', 'name email status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Company.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      companies,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

/**
 * PATCH /api/admin/companies/:id/verify
 */
const verifyCompany = asyncHandler(async (req, res) => {
  const { verificationStatus, rejectionReason = '' } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(verificationStatus)) {
    throw new ApiError(400, 'Invalid verification status.');
  }

  const company = await Company.findById(req.params.id);
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  company.verificationStatus = verificationStatus;
  company.rejectionReason = verificationStatus === 'rejected' ? rejectionReason : '';
  await company.save();

  // When a company is approved, approve its pending jobs automatically
  if (verificationStatus === 'approved') {
    await Job.updateMany(
      { companyId: company._id, approvalStatus: 'pending' },
      { $set: { approvalStatus: 'approved' } }
    );
  }

  await Promise.all([
    createNotification(req.app, {
      userId: company.recruiterId,
      title: `Company Verification ${verificationStatus}`,
      message:
        verificationStatus === 'approved'
          ? `Your company "${company.name}" has been verified by the admin.`
          : `Your company "${company.name}" status was set to ${verificationStatus}.${
              rejectionReason ? ` Reason: ${rejectionReason}` : ''
            }`,
      type: 'moderation',
      relatedId: company._id,
    }),
    logActivity({
      userId: req.user._id,
      action: 'COMPANY_VERIFICATION_UPDATED',
      entityType: 'Company',
      entityId: company._id,
      details: `Company "${company.name}" ${verificationStatus}`,
    }),
  ]);

  res.status(200).json({
    success: true,
    message: `Company ${verificationStatus} successfully.`,
    data: { company },
  });
});

/**
 * GET /api/admin/jobs
 */
const getAllJobsAdmin = asyncHandler(async (req, res) => {
  const { approvalStatus = '', status = '', search = '', page = 1, limit = 15 } = req.query;
  const query = {};

  if (approvalStatus) query.approvalStatus = approvalStatus;
  if (status) query.status = status;
  if (search.trim()) {
    query.$or = [
      { title: { $regex: search.trim(), $options: 'i' } },
      { location: { $regex: search.trim(), $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [jobs, total] = await Promise.all([
    Job.find(query)
      .populate('companyId', 'name verificationStatus')
      .populate('recruiterId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Job.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      jobs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

/**
 * PATCH /api/admin/jobs/:id/moderate
 */
const moderateJob = asyncHandler(async (req, res) => {
  const { approvalStatus } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
    throw new ApiError(400, 'Invalid job approval status.');
  }

  const job = await Job.findById(req.params.id);
  if (!job) {
    throw new ApiError(404, 'Job not found.');
  }

  job.approvalStatus = approvalStatus;
  if (approvalStatus === 'rejected') {
    job.status = 'closed';
  }
  await job.save();

  await Promise.all([
    createNotification(req.app, {
      userId: job.recruiterId,
      title: `Job Posting ${approvalStatus}`,
      message: `Your job posting "${job.title}" has been ${approvalStatus} by an administrator.`,
      type: 'moderation',
      relatedId: job._id,
    }),
    logActivity({
      userId: req.user._id,
      action: 'JOB_MODERATED',
      entityType: 'Job',
      entityId: job._id,
      details: `Job "${job.title}" marked ${approvalStatus}`,
    }),
  ]);

  res.status(200).json({
    success: true,
    message: `Job posting ${approvalStatus}.`,
    data: { job },
  });
});

/**
 * GET /api/admin/logs
 */
const getActivityLogs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 25 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (pageNum - 1) * limitNum;

  const [logs, total] = await Promise.all([
    ActivityLog.find()
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limitNum),
    ActivityLog.countDocuments(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      logs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

module.exports = {
  getPlatformAnalytics,
  getAllUsers,
  updateUserStatus,
  getAllCompanies,
  verifyCompany,
  getAllJobsAdmin,
  moderateJob,
  getActivityLogs,
};
