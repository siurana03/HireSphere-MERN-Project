const PDFDocument = require('pdfkit');
const Application = require('../models/Application');
const Job = require('../models/Job');
const CandidateProfile = require('../models/CandidateProfile');
const Interview = require('../models/Interview');
const InterviewFeedback = require('../models/InterviewFeedback');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { computeSkillMatch } = require('../utils/skillMatch');
const { createNotification } = require('../utils/notify');
const { logActivity } = require('../utils/logActivity');

/**
 * POST /api/applications (Candidate)
 */
const applyToJob = asyncHandler(async (req, res) => {
  const { jobId, coverLetter = '', useSavedResume = 'true' } = req.body;

  if (!jobId) {
    throw new ApiError(400, 'Job ID is required.');
  }

  const job = await Job.findById(jobId).populate('companyId', 'name');
  if (!job) {
    throw new ApiError(404, 'Job listing not found.');
  }

  if (job.status !== 'open' || job.approvalStatus !== 'approved') {
    throw new ApiError(400, 'This job is not accepting applications.');
  }

  if (new Date(job.deadline) < new Date()) {
    throw new ApiError(400, 'The application deadline for this job has passed.');
  }

  const existingApp = await Application.findOne({
    jobId: job._id,
    candidateId: req.user._id,
  });
  if (existingApp) {
    throw new ApiError(409, 'You have already applied to this job.');
  }

  let resumeInfo = null;
  if (req.file) {
    resumeInfo = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: `/uploads/resumes/${req.file.filename}`,
    };
  } else if (String(useSavedResume) !== 'false') {
    const profile = await CandidateProfile.findOne({ userId: req.user._id });
    if (profile?.resume?.path) {
      resumeInfo = {
        filename: profile.resume.filename,
        originalName: profile.resume.originalName,
        path: profile.resume.path,
      };
    }
  }

  if (!resumeInfo) {
    throw new ApiError(
      400,
      'Please upload a PDF resume or save a resume in your profile before applying.'
    );
  }

  const application = await Application.create({
    jobId: job._id,
    candidateId: req.user._id,
    companyId: job.companyId._id,
    resume: resumeInfo,
    coverLetter,
    status: 'Applied',
    statusHistory: [
      {
        status: 'Applied',
        changedBy: req.user._id,
        note: 'Application submitted by candidate',
        changedAt: new Date(),
      },
    ],
  });

  await Job.findByIdAndUpdate(job._id, { $inc: { applicantsCount: 1 } });

  await Promise.all([
    createNotification(req.app, {
      userId: job.recruiterId,
      title: 'New Job Application',
      message: `${req.user.name} applied for ${job.title}.`,
      type: 'application',
      relatedId: application._id,
    }),
    createNotification(req.app, {
      userId: req.user._id,
      title: 'Application Submitted',
      message: `Your application for ${job.title} at ${job.companyId.name} was received.`,
      type: 'application',
      relatedId: application._id,
    }),
    logActivity({
      userId: req.user._id,
      action: 'APPLICATION_SUBMITTED',
      entityType: 'Application',
      entityId: application._id,
      details: `Applied to "${job.title}"`,
    }),
  ]);

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
    data: { application },
  });
});

/**
 * GET /api/applications/my (Candidate)
 */
const getMyApplications = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const query = { candidateId: req.user._id };
  if (status) query.status = status;

  const applications = await Application.find(query)
    .select('-internalNotes')
    .populate({
      path: 'jobId',
      select: 'title location jobType experienceLevel salaryMin salaryMax salaryCurrency status deadline',
    })
    .populate('companyId', 'name logo location industry')
    .sort({ appliedAt: -1 })
    .lean();

  const appIds = applications.map((a) => a._id);
  const interviews = await Interview.find({ applicationId: { $in: appIds } })
    .sort({ date: 1 })
    .lean();

  const interviewMap = new Map();
  interviews.forEach((iv) => {
    const key = iv.applicationId.toString();
    if (!interviewMap.has(key)) interviewMap.set(key, []);
    interviewMap.get(key).push(iv);
  });

  const enriched = applications.map((app) => ({
    ...app,
    interviews: interviewMap.get(app._id.toString()) || [],
  }));

  res.status(200).json({
    success: true,
    data: { applications: enriched },
  });
});

/**
 * GET /api/applications/job/:jobId (Recruiter owner)
 */
const getJobApplications = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job) {
    throw new ApiError(404, 'Job not found.');
  }

  if (job.recruiterId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to view applications for this job.');
  }

  const { status = '', skill = '', search = '', experience = '' } = req.query;
  const query = { jobId: job._id };
  if (status) query.status = status;

  const applications = await Application.find(query)
    .populate('candidateId', 'name email status')
    .populate('internalNotes.addedBy', 'name')
    .sort({ appliedAt: -1 })
    .lean();

  const candidateIds = applications.map((a) => a.candidateId?._id).filter(Boolean);
  const profiles = await CandidateProfile.find({ userId: { $in: candidateIds } }).lean();
  const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

  const appIds = applications.map((a) => a._id);
  const [interviews, feedbacks] = await Promise.all([
    Interview.find({ applicationId: { $in: appIds } }).sort({ roundNumber: 1 }).lean(),
    InterviewFeedback.find({ applicationId: { $in: appIds } })
      .populate('interviewerId', 'name')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  let enriched = applications.map((app) => {
    const profile = profileMap.get(app.candidateId?._id?.toString()) || null;
    const skillMatch = computeSkillMatch(profile?.skills || [], job.requiredSkills);
    return {
      ...app,
      candidateProfile: profile,
      skillMatch,
      interviews: interviews.filter((i) => i.applicationId.toString() === app._id.toString()),
      feedbacks: feedbacks.filter((f) => f.applicationId.toString() === app._id.toString()),
    };
  });

  if (skill.trim()) {
    const skillTerm = skill.trim().toLowerCase();
    enriched = enriched.filter((app) =>
      (app.candidateProfile?.skills || []).some((s) => s.toLowerCase().includes(skillTerm))
    );
  }

  if (search.trim()) {
    const q = search.trim().toLowerCase();
    enriched = enriched.filter(
      (app) =>
        app.candidateId?.name?.toLowerCase().includes(q) ||
        app.candidateId?.email?.toLowerCase().includes(q) ||
        app.candidateProfile?.headline?.toLowerCase().includes(q)
    );
  }

  if (experience === 'experienced') {
    enriched = enriched.filter((app) => (app.candidateProfile?.experience?.length || 0) > 0);
  } else if (experience === 'fresher') {
    enriched = enriched.filter((app) => (app.candidateProfile?.experience?.length || 0) === 0);
  }

  res.status(200).json({
    success: true,
    data: {
      job,
      applications: enriched,
    },
  });
});

/**
 * GET /api/applications/:id
 */
const getApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id)
    .populate('jobId')
    .populate('companyId', 'name logo location industry')
    .populate('candidateId', 'name email')
    .populate('statusHistory.changedBy', 'name role')
    .populate('internalNotes.addedBy', 'name');

  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  const isCandidate = application.candidateId._id.toString() === req.user._id.toString();
  const isRecruiterOwner = application.jobId.recruiterId.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isCandidate && !isRecruiterOwner && !isAdmin) {
    throw new ApiError(403, 'Not authorized to view this application.');
  }

  const [profile, interviews, feedbacks] = await Promise.all([
    CandidateProfile.findOne({ userId: application.candidateId._id }).lean(),
    Interview.find({ applicationId: application._id }).sort({ roundNumber: 1 }).lean(),
    InterviewFeedback.find({ applicationId: application._id })
      .populate('interviewerId', 'name')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const appObj = application.toObject();
  if (isCandidate) {
    delete appObj.internalNotes;
  }

  res.status(200).json({
    success: true,
    data: {
      application: appObj,
      candidateProfile: profile,
      skillMatch: computeSkillMatch(profile?.skills || [], application.jobId.requiredSkills),
      interviews,
      feedbacks,
    },
  });
});

/**
 * PATCH /api/applications/:id/status (Recruiter owner)
 */
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note = '', candidateFeedback } = req.body;

  const application = await Application.findById(req.params.id).populate('jobId');
  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (
    application.jobId.recruiterId.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'Not authorized to update status for this application.');
  }

  application.status = status;
  application.lastUpdated = new Date();
  if (candidateFeedback !== undefined) {
    application.candidateFeedback = candidateFeedback;
  }

  application.statusHistory.push({
    status,
    changedBy: req.user._id,
    note: note || `Status updated to ${status}`,
    changedAt: new Date(),
  });

  await application.save();

  await Promise.all([
    createNotification(req.app, {
      userId: application.candidateId,
      title: 'Application Status Updated',
      message: `Your application for "${application.jobId.title}" is now "${status}".`,
      type: 'status_update',
      relatedId: application._id,
    }),
    logActivity({
      userId: req.user._id,
      action: 'APPLICATION_STATUS_UPDATED',
      entityType: 'Application',
      entityId: application._id,
      details: `Updated application to ${status}`,
    }),
  ]);

  res.status(200).json({
    success: true,
    message: `Application status updated to ${status}.`,
    data: { application },
  });
});

/**
 * POST /api/applications/:id/notes (Recruiter owner)
 */
const addInternalNote = asyncHandler(async (req, res) => {
  const { note } = req.body;
  if (!note || !note.trim()) {
    throw new ApiError(400, 'Note content is required.');
  }

  const application = await Application.findById(req.params.id).populate('jobId', 'recruiterId');
  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (
    application.jobId.recruiterId.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'Not authorized to add notes to this application.');
  }

  application.internalNotes.push({
    note: note.trim(),
    addedBy: req.user._id,
    createdAt: new Date(),
  });
  application.lastUpdated = new Date();
  await application.save();
  await application.populate('internalNotes.addedBy', 'name');

  res.status(201).json({
    success: true,
    message: 'Internal note added.',
    data: { internalNotes: application.internalNotes },
  });
});

/**
 * GET /api/applications/:id/offer-letter (Candidate or Recruiter owner when Selected)
 */
const downloadOfferLetter = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id)
    .populate('jobId')
    .populate('companyId')
    .populate('candidateId', 'name email');

  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  const isCandidate = application.candidateId._id.toString() === req.user._id.toString();
  const isRecruiterOwner = application.jobId.recruiterId.toString() === req.user._id.toString();
  if (!isCandidate && !isRecruiterOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to download this offer letter.');
  }

  if (application.status !== 'Selected') {
    throw new ApiError(400, 'Offer letter is only available for Selected applications.');
  }

  const doc = new PDFDocument({ margin: 60 });
  const safeTitle = application.jobId.title.replace(/[^a-zA-Z0-9_-]/g, '_');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="Offer_Letter_${safeTitle}.pdf"`
  );

  doc.pipe(res);

  doc.fontSize(22).fillColor('#1e3a8a').text(application.companyId.name, { align: 'left' });
  doc.fontSize(10).fillColor('#475569').text(application.companyId.location);
  if (application.companyId.website) {
    doc.text(application.companyId.website);
  }
  doc.moveDown(1.5);

  doc.fontSize(16).fillColor('#0f172a').text('OFFER OF EMPLOYMENT', { align: 'center' });
  doc.moveDown(1);

  doc.fontSize(11).fillColor('#334155').text(`Date: ${new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })}`);
  doc.moveDown(1);

  doc.text(`Dear ${application.candidateId.name},`);
  doc.moveDown(0.8);

  doc.text(
    `We are pleased to extend an offer of employment for the position of ${application.jobId.title} (${application.jobId.jobType}) at ${application.companyId.name}, based in ${application.jobId.location}.`,
    { lineGap: 4 }
  );
  doc.moveDown(1);

  const salaryText =
    application.jobId.salaryMax > 0
      ? `${application.jobId.salaryCurrency} ${application.jobId.salaryMin.toLocaleString()} - ${application.jobId.salaryMax.toLocaleString()} per annum`
      : 'As discussed during interviews';

  doc.fontSize(11).fillColor('#0f172a').text('Role Summary:', { underline: true });
  doc.moveDown(0.4);
  doc.fillColor('#334155').text(`• Position: ${application.jobId.title}`);
  doc.text(`• Employment Type: ${application.jobId.jobType}`);
  doc.text(`• Location: ${application.jobId.location}`);
  doc.text(`• Compensation: ${salaryText}`);
  doc.moveDown(1.2);

  doc.text(
    'This offer is contingent upon standard onboarding verification and acceptance of company policies. Please contact our recruitment team if you have any questions.',
    { lineGap: 4 }
  );
  doc.moveDown(2);

  doc.text('Sincerely,');
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor('#0f172a').text(`Recruitment Team, ${application.companyId.name}`);

  doc.end();
});

module.exports = {
  applyToJob,
  getMyApplications,
  getJobApplications,
  getApplicationById,
  updateApplicationStatus,
  addInternalNote,
  downloadOfferLetter,
};
