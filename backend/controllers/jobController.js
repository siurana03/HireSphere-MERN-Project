const Job = require('../models/Job');
const Company = require('../models/Company');
const SavedJob = require('../models/SavedJob');
const Application = require('../models/Application');
const CandidateProfile = require('../models/CandidateProfile');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { computeSkillMatch } = require('../utils/skillMatch');
const { createNotification } = require('../utils/notify');
const { logActivity } = require('../utils/logActivity');

const parseSkills = (skillsInput) => {
  if (Array.isArray(skillsInput)) {
    return [...new Set(skillsInput.map((s) => String(s).trim()).filter(Boolean))];
  }
  if (typeof skillsInput === 'string') {
    return [...new Set(skillsInput.split(',').map((s) => s.trim()).filter(Boolean))];
  }
  return [];
};

/**
 * POST /api/jobs (Recruiter)
 */
const createJob = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ recruiterId: req.user._id });
  if (!company) {
    throw new ApiError(400, 'Please register your company profile before posting a job.');
  }
  if (company.verificationStatus === 'rejected') {
    throw new ApiError(403, 'Your company verification was rejected. Please update your company profile for review.');
  }

  const {
    title,
    description,
    responsibilities,
    qualifications,
    jobType,
    experienceLevel,
    salaryMin,
    salaryMax,
    salaryCurrency,
    requiredSkills,
    location,
    deadline,
    vacancyCount,
  } = req.body;

  const parsedDeadline = new Date(deadline);
  if (Number.isNaN(parsedDeadline.getTime()) || parsedDeadline <= new Date()) {
    throw new ApiError(400, 'Application deadline must be a valid future date.');
  }

  const minSal = Number(salaryMin) || 0;
  const maxSal = Number(salaryMax) || 0;
  if (maxSal > 0 && minSal > maxSal) {
    throw new ApiError(400, 'Minimum salary cannot exceed maximum salary.');
  }

  const skills = parseSkills(requiredSkills);
  if (skills.length === 0) {
    throw new ApiError(400, 'Please provide at least one required skill.');
  }

  const approvalStatus = company.verificationStatus === 'approved' ? 'approved' : 'pending';

  const job = await Job.create({
    title,
    description,
    responsibilities: responsibilities || '',
    qualifications: qualifications || '',
    jobType,
    experienceLevel,
    salaryMin: minSal,
    salaryMax: maxSal,
    salaryCurrency: salaryCurrency || 'INR',
    requiredSkills: skills,
    location,
    deadline: parsedDeadline,
    vacancyCount: Number(vacancyCount) || 1,
    companyId: company._id,
    recruiterId: req.user._id,
    approvalStatus,
  });

  if (approvalStatus === 'pending') {
    const admins = await User.find({ role: 'admin', status: 'active' }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification(req.app, {
          userId: admin._id,
          title: 'Job Pending Approval',
          message: `"${job.title}" by ${company.name} requires moderation approval.`,
          type: 'moderation',
          relatedId: job._id,
        })
      )
    );
  }

  await logActivity({
    userId: req.user._id,
    action: 'JOB_CREATED',
    entityType: 'Job',
    entityId: job._id,
    details: `Posted job "${job.title}"`,
  });

  res.status(201).json({
    success: true,
    message:
      approvalStatus === 'approved'
        ? 'Job posted and published successfully.'
        : 'Job created and queued for admin approval (company verification pending).',
    data: { job },
  });
});

/**
 * GET /api/jobs (Public with optional candidate personalization)
 */
const getJobs = asyncHandler(async (req, res) => {
  const {
    search = '',
    location = '',
    jobType = '',
    experienceLevel = '',
    companyId = '',
    minSalary = '',
    maxSalary = '',
    sort = 'recent',
    page = 1,
    limit = 9,
  } = req.query;

  const query = {
    status: 'open',
    approvalStatus: 'approved',
    deadline: { $gte: new Date() },
  };

  if (location.trim()) {
    query.location = { $regex: location.trim(), $options: 'i' };
  }
  if (jobType.trim()) {
    query.jobType = jobType.trim();
  }
  if (experienceLevel.trim()) {
    query.experienceLevel = experienceLevel.trim();
  }
  if (companyId.trim()) {
    query.companyId = companyId.trim();
  }
  if (minSalary !== '' && !Number.isNaN(Number(minSalary))) {
    query.salaryMax = { $gte: Number(minSalary) };
  }
  if (maxSalary !== '' && !Number.isNaN(Number(maxSalary))) {
    query.salaryMin = { $lte: Number(maxSalary) };
  }

  if (search.trim()) {
    const term = search.trim();
    const matchingCompanies = await Company.find({
      name: { $regex: term, $options: 'i' },
    }).select('_id');
    const companyIds = matchingCompanies.map((c) => c._id);

    query.$or = [
      { title: { $regex: term, $options: 'i' } },
      { description: { $regex: term, $options: 'i' } },
      { requiredSkills: { $regex: term, $options: 'i' } },
      ...(companyIds.length > 0 ? [{ companyId: { $in: companyIds } }] : []),
    ];
  }

  let sortObj = { createdAt: -1 };
  if (sort === 'salary_high') sortObj = { salaryMax: -1, createdAt: -1 };
  if (sort === 'salary_low') sortObj = { salaryMin: 1, createdAt: -1 };
  if (sort === 'deadline') sortObj = { deadline: 1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 9));
  const skip = (pageNum - 1) * limitNum;

  const [jobs, total] = await Promise.all([
    Job.find(query)
      .populate('companyId', 'name logo location industry verificationStatus')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Job.countDocuments(query),
  ]);

  let savedJobIds = new Set();
  let appliedJobIds = new Set();
  let candidateSkills = [];

  if (req.user && req.user.role === 'candidate') {
    const [savedDocs, appDocs, profile] = await Promise.all([
      SavedJob.find({ userId: req.user._id }).select('jobId').lean(),
      Application.find({ candidateId: req.user._id }).select('jobId').lean(),
      CandidateProfile.findOne({ userId: req.user._id }).select('skills').lean(),
    ]);
    savedJobIds = new Set(savedDocs.map((d) => d.jobId.toString()));
    appliedJobIds = new Set(appDocs.map((d) => d.jobId.toString()));
    candidateSkills = profile?.skills || [];
  }

  const enrichedJobs = jobs.map((job) => ({
    ...job,
    isSaved: savedJobIds.has(job._id.toString()),
    hasApplied: appliedJobIds.has(job._id.toString()),
    skillMatch:
      req.user?.role === 'candidate'
        ? computeSkillMatch(candidateSkills, job.requiredSkills)
        : null,
  }));

  res.status(200).json({
    success: true,
    data: {
      jobs: enrichedJobs,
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
 * GET /api/jobs/:id
 */
const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id)
    .populate('companyId', 'name logo description industry location website size verificationStatus')
    .populate('recruiterId', 'name email')
    .lean();

  if (!job) {
    throw new ApiError(404, 'Job listing not found.');
  }

  let isSaved = false;
  let existingApplication = null;
  let skillMatch = null;

  if (req.user && req.user.role === 'candidate') {
    const [saved, app, profile] = await Promise.all([
      SavedJob.findOne({ userId: req.user._id, jobId: job._id }).lean(),
      Application.findOne({ candidateId: req.user._id, jobId: job._id })
        .select('status appliedAt lastUpdated')
        .lean(),
      CandidateProfile.findOne({ userId: req.user._id }).select('skills').lean(),
    ]);
    isSaved = Boolean(saved);
    existingApplication = app;
    skillMatch = computeSkillMatch(profile?.skills || [], job.requiredSkills);
  }

  res.status(200).json({
    success: true,
    data: {
      job: {
        ...job,
        isSaved,
        hasApplied: Boolean(existingApplication),
        existingApplication,
        skillMatch,
      },
    },
  });
});

/**
 * GET /api/jobs/recruiter/my
 */
const getRecruiterJobs = asyncHandler(async (req, res) => {
  const { status = '', search = '' } = req.query;
  const query = { recruiterId: req.user._id };

  if (status && ['open', 'closed'].includes(status)) {
    query.status = status;
  }
  if (search.trim()) {
    query.title = { $regex: search.trim(), $options: 'i' };
  }

  const jobs = await Job.find(query)
    .populate('companyId', 'name logo verificationStatus')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: { jobs },
  });
});

/**
 * PUT /api/jobs/:id (Recruiter owner)
 */
const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    throw new ApiError(404, 'Job listing not found.');
  }

  if (job.recruiterId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to edit this job listing.');
  }

  const updatable = [
    'title',
    'description',
    'responsibilities',
    'qualifications',
    'jobType',
    'experienceLevel',
    'salaryMin',
    'salaryMax',
    'salaryCurrency',
    'location',
    'deadline',
    'vacancyCount',
    'status',
  ];

  updatable.forEach((field) => {
    if (req.body[field] !== undefined) {
      job[field] = req.body[field];
    }
  });

  if (req.body.requiredSkills !== undefined) {
    const parsed = parseSkills(req.body.requiredSkills);
    if (parsed.length === 0) {
      throw new ApiError(400, 'At least one required skill is needed.');
    }
    job.requiredSkills = parsed;
  }

  if (job.salaryMax > 0 && job.salaryMin > job.salaryMax) {
    throw new ApiError(400, 'Minimum salary cannot exceed maximum salary.');
  }

  await job.save();

  await logActivity({
    userId: req.user._id,
    action: 'JOB_UPDATED',
    entityType: 'Job',
    entityId: job._id,
    details: `Updated job "${job.title}"`,
  });

  res.status(200).json({
    success: true,
    message: 'Job updated successfully.',
    data: { job },
  });
});

/**
 * PATCH /api/jobs/:id/status (Recruiter owner)
 */
const toggleJobStatus = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    throw new ApiError(404, 'Job listing not found.');
  }

  if (job.recruiterId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to modify this job status.');
  }

  const nextStatus = req.body.status || (job.status === 'open' ? 'closed' : 'open');
  if (!['open', 'closed'].includes(nextStatus)) {
    throw new ApiError(400, 'Status must be open or closed.');
  }

  job.status = nextStatus;
  await job.save();

  res.status(200).json({
    success: true,
    message: `Job marked as ${job.status}.`,
    data: { job },
  });
});

/**
 * DELETE /api/jobs/:id (Recruiter owner or Admin)
 */
const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    throw new ApiError(404, 'Job listing not found.');
  }

  if (job.recruiterId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to delete this job.');
  }

  await Promise.all([
    SavedJob.deleteMany({ jobId: job._id }),
    Application.deleteMany({ jobId: job._id }),
    job.deleteOne(),
  ]);

  await logActivity({
    userId: req.user._id,
    action: 'JOB_DELETED',
    entityType: 'Job',
    entityId: job._id,
    details: `Deleted job "${job.title}"`,
  });

  res.status(200).json({
    success: true,
    message: 'Job deleted successfully.',
  });
});

/**
 * POST /api/jobs/:id/save (Candidate)
 */
const toggleSaveJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    throw new ApiError(404, 'Job not found.');
  }

  const existing = await SavedJob.findOne({ userId: req.user._id, jobId: job._id });
  if (existing) {
    await existing.deleteOne();
    return res.status(200).json({
      success: true,
      message: 'Job removed from saved wishlist.',
      data: { isSaved: false },
    });
  }

  await SavedJob.create({ userId: req.user._id, jobId: job._id });
  return res.status(201).json({
    success: true,
    message: 'Job saved to your wishlist.',
    data: { isSaved: true },
  });
});

/**
 * GET /api/jobs/saved/my (Candidate)
 */
const getSavedJobs = asyncHandler(async (req, res) => {
  const saved = await SavedJob.find({ userId: req.user._id })
    .populate({
      path: 'jobId',
      populate: { path: 'companyId', select: 'name logo location industry' },
    })
    .sort({ createdAt: -1 });

  const items = saved.filter((s) => s.jobId !== null);

  res.status(200).json({
    success: true,
    data: { savedJobs: items },
  });
});

module.exports = {
  createJob,
  getJobs,
  getJobById,
  getRecruiterJobs,
  updateJob,
  toggleJobStatus,
  deleteJob,
  toggleSaveJob,
  getSavedJobs,
};
