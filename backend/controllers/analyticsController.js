const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Company = require('../models/Company');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/analytics/recruiter
 * Uses MongoDB aggregation pipelines for recruitment funnel & job metrics.
 */
const getRecruiterAnalytics = asyncHandler(async (req, res) => {
  const recruiterJobs = await Job.find({ recruiterId: req.user._id }).select('_id title status');
  const jobIds = recruiterJobs.map((j) => j._id);

  const [company, statusBreakdown, perJobCounts, upcomingInterviewsCount] = await Promise.all([
    Company.findOne({ recruiterId: req.user._id }).select('name verificationStatus'),
    Application.aggregate([
      { $match: { jobId: { $in: jobIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { jobId: { $in: jobIds } } },
      {
        $group: {
          _id: '$jobId',
          totalApplications: { $sum: 1 },
          shortlisted: {
            $sum: { $cond: [{ $eq: ['$status', 'Shortlisted'] }, 1, 0] },
          },
          selected: {
            $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'jobs',
          localField: '_id',
          foreignField: '_id',
          as: 'job',
        },
      },
      { $unwind: '$job' },
      {
        $project: {
          jobId: '$_id',
          title: '$job.title',
          status: '$job.status',
          totalApplications: 1,
          shortlisted: 1,
          selected: 1,
        },
      },
      { $sort: { totalApplications: -1 } },
      { $limit: 10 },
    ]),
    Interview.countDocuments({
      recruiterId: req.user._id,
      date: { $gte: new Date() },
      status: { $in: ['Scheduled', 'Rescheduled'] },
    }),
  ]);

  const stageCounts = {
    Applied: 0,
    'Under Review': 0,
    Shortlisted: 0,
    'Interview Scheduled': 0,
    Selected: 0,
    Rejected: 0,
  };

  let totalApplications = 0;
  statusBreakdown.forEach((item) => {
    stageCounts[item._id] = item.count;
    totalApplications += item.count;
  });

  const activeJobs = recruiterJobs.filter((j) => j.status === 'open').length;
  const selectionRate =
    totalApplications > 0
      ? Number(((stageCounts.Selected / totalApplications) * 100).toFixed(1))
      : 0;

  res.status(200).json({
    success: true,
    data: {
      company: company || null,
      summary: {
        totalJobs: recruiterJobs.length,
        activeJobs,
        closedJobs: recruiterJobs.length - activeJobs,
        totalApplications,
        selectedCount: stageCounts.Selected,
        selectionRate,
        upcomingInterviewsCount,
      },
      stageCounts,
      applicationsPerJob: perJobCounts,
    },
  });
});

module.exports = { getRecruiterAnalytics };
