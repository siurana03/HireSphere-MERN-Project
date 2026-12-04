const Report = require('../models/Report');
const Job = require('../models/Job');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../utils/logActivity');

/**
 * POST /api/reports
 */
const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, description = '' } = req.body;

  if (!['job', 'user'].includes(targetType)) {
    throw new ApiError(400, 'Target type must be job or user.');
  }

  const targetModel = targetType === 'job' ? Job : User;
  const targetExists = await targetModel.findById(targetId);
  if (!targetExists) {
    throw new ApiError(404, `Reported ${targetType} not found.`);
  }

  const report = await Report.create({
    reporterId: req.user._id,
    targetType,
    targetId,
    reason,
    description,
  });

  await logActivity({
    userId: req.user._id,
    action: 'REPORT_CREATED',
    entityType: 'Report',
    entityId: report._id,
    details: `Reported ${targetType} (${targetId}) for: ${reason}`,
  });

  res.status(201).json({
    success: true,
    message: 'Report submitted successfully. Administrators will review it shortly.',
    data: { report },
  });
});

/**
 * GET /api/reports (Admin)
 */
const getReports = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const query = {};
  if (status) query.status = status;

  const reports = await Report.find(query)
    .populate('reporterId', 'name email role')
    .populate('resolvedBy', 'name')
    .sort({ createdAt: -1 })
    .lean();

  const jobIds = reports.filter((r) => r.targetType === 'job').map((r) => r.targetId);
  const userIds = reports.filter((r) => r.targetType === 'user').map((r) => r.targetId);

  const [jobs, users] = await Promise.all([
    Job.find({ _id: { $in: jobIds } }).select('title status approvalStatus').lean(),
    User.find({ _id: { $in: userIds } }).select('name email role status').lean(),
  ]);

  const jobMap = new Map(jobs.map((j) => [j._id.toString(), j]));
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  const enriched = reports.map((rep) => ({
    ...rep,
    targetDetails:
      rep.targetType === 'job'
        ? jobMap.get(rep.targetId.toString()) || null
        : userMap.get(rep.targetId.toString()) || null,
  }));

  res.status(200).json({
    success: true,
    data: { reports: enriched },
  });
});

/**
 * PATCH /api/reports/:id (Admin)
 */
const resolveReport = asyncHandler(async (req, res) => {
  const { status, adminNote = '' } = req.body;
  if (!['pending', 'reviewed', 'resolved', 'dismissed'].includes(status)) {
    throw new ApiError(400, 'Invalid report status.');
  }

  const report = await Report.findById(req.params.id);
  if (!report) {
    throw new ApiError(404, 'Report not found.');
  }

  report.status = status;
  report.adminNote = adminNote;
  report.resolvedBy = req.user._id;
  await report.save();

  await logActivity({
    userId: req.user._id,
    action: 'REPORT_UPDATED',
    entityType: 'Report',
    entityId: report._id,
    details: `Marked report ${status}`,
  });

  res.status(200).json({
    success: true,
    message: `Report marked as ${status}.`,
    data: { report },
  });
});

module.exports = {
  createReport,
  getReports,
  resolveReport,
};
