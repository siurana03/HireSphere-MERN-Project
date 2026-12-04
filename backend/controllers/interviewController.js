const Interview = require('../models/Interview');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../utils/notify');
const { logActivity } = require('../utils/logActivity');

const combineDateAndTime = (dateStr, timeStr) => {
  const dateObj = new Date(dateStr);
  if (Number.isNaN(dateObj.getTime())) return null;
  if (timeStr && /^\d{1,2}:\d{2}$/.test(timeStr.trim())) {
    const [hours, minutes] = timeStr.trim().split(':').map(Number);
    dateObj.setHours(hours, minutes, 0, 0);
  }
  return dateObj;
};

/**
 * POST /api/interviews (Recruiter)
 */
const scheduleInterview = asyncHandler(async (req, res) => {
  const {
    applicationId,
    interviewerName,
    roundNumber = 1,
    roundTitle = 'Technical Round 1',
    date,
    time,
    interviewType,
    meetingLink = '',
    location = '',
    notes = '',
  } = req.body;

  const application = await Application.findById(applicationId).populate('jobId');
  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (
    application.jobId.recruiterId.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'Not authorized to schedule an interview for this application.');
  }

  if (application.status === 'Rejected') {
    throw new ApiError(400, 'Cannot schedule an interview for a rejected application.');
  }

  const scheduledDateTime = combineDateAndTime(date, time);
  if (!scheduledDateTime || scheduledDateTime <= new Date()) {
    throw new ApiError(400, 'Interview date and time must be in the future.');
  }

  if (interviewType === 'Online' && !meetingLink.trim()) {
    throw new ApiError(400, 'Meeting link is required for Online interviews.');
  }
  if (interviewType === 'In-Person' && !location.trim()) {
    throw new ApiError(400, 'Location is required for In-Person interviews.');
  }

  const interview = await Interview.create({
    applicationId: application._id,
    jobId: application.jobId._id,
    candidateId: application.candidateId,
    recruiterId: req.user._id,
    interviewerId: req.user._id,
    interviewerName: interviewerName || req.user.name,
    roundNumber: Number(roundNumber) || 1,
    roundTitle,
    date: scheduledDateTime,
    time,
    interviewType,
    meetingLink,
    location,
    notes,
    status: 'Scheduled',
  });

  if (application.status !== 'Interview Scheduled') {
    application.status = 'Interview Scheduled';
    application.lastUpdated = new Date();
    application.statusHistory.push({
      status: 'Interview Scheduled',
      changedBy: req.user._id,
      note: `Round ${interview.roundNumber} (${interview.roundTitle}) scheduled for ${new Date(
        scheduledDateTime
      ).toLocaleDateString()} at ${time}`,
      changedAt: new Date(),
    });
    await application.save();
  }

  await Promise.all([
    createNotification(req.app, {
      userId: application.candidateId,
      title: 'Interview Scheduled',
      message: `${interview.roundTitle} for "${application.jobId.title}" is scheduled on ${new Date(
        scheduledDateTime
      ).toLocaleDateString()} at ${time}.`,
      type: 'interview',
      relatedId: interview._id,
    }),
    logActivity({
      userId: req.user._id,
      action: 'INTERVIEW_SCHEDULED',
      entityType: 'Interview',
      entityId: interview._id,
      details: `Scheduled ${interview.roundTitle} for application ${application._id}`,
    }),
  ]);

  res.status(201).json({
    success: true,
    message: 'Interview scheduled successfully.',
    data: { interview },
  });
});

/**
 * GET /api/interviews/my
 */
const getMyInterviews = asyncHandler(async (req, res) => {
  const { status = '', upcoming = '' } = req.query;
  const query = {};

  if (req.user.role === 'candidate') {
    query.candidateId = req.user._id;
  } else if (req.user.role === 'recruiter') {
    query.$or = [{ recruiterId: req.user._id }, { interviewerId: req.user._id }];
  }

  if (status) {
    query.status = status;
  }
  if (upcoming === 'true') {
    query.date = { $gte: new Date() };
    query.status = { $in: ['Scheduled', 'Rescheduled'] };
  }

  const interviews = await Interview.find(query)
    .populate({
      path: 'jobId',
      select: 'title location jobType companyId',
      populate: { path: 'companyId', select: 'name logo' },
    })
    .populate('candidateId', 'name email')
    .populate('applicationId', 'status')
    .sort({ date: 1 });

  res.status(200).json({
    success: true,
    data: { interviews },
  });
});

/**
 * PUT /api/interviews/:id (Recruiter)
 */
const updateInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id).populate('jobId', 'title');
  if (!interview) {
    throw new ApiError(404, 'Interview not found.');
  }

  if (interview.recruiterId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to update this interview.');
  }

  const {
    date,
    time,
    interviewType,
    meetingLink,
    location,
    interviewerName,
    roundTitle,
    notes,
    status,
  } = req.body;

  let isRescheduled = false;

  if (date || time) {
    const nextDate = combineDateAndTime(date || interview.date, time || interview.time);
    if (!nextDate || nextDate <= new Date()) {
      throw new ApiError(400, 'Rescheduled interview date and time must be in the future.');
    }
    interview.date = nextDate;
    if (time) interview.time = time;
    isRescheduled = true;
  }

  if (interviewType) interview.interviewType = interviewType;
  if (meetingLink !== undefined) interview.meetingLink = meetingLink;
  if (location !== undefined) interview.location = location;
  if (interviewerName) interview.interviewerName = interviewerName;
  if (roundTitle) interview.roundTitle = roundTitle;
  if (notes !== undefined) interview.notes = notes;

  if (status && ['Scheduled', 'Rescheduled', 'Completed', 'Cancelled'].includes(status)) {
    interview.status = status;
  } else if (isRescheduled) {
    interview.status = 'Rescheduled';
  }

  await interview.save();

  await createNotification(req.app, {
    userId: interview.candidateId,
    title: interview.status === 'Cancelled' ? 'Interview Cancelled' : 'Interview Updated',
    message: `Your ${interview.roundTitle} for "${interview.jobId.title}" has been ${interview.status.toLowerCase()}.`,
    type: 'interview',
    relatedId: interview._id,
  });

  res.status(200).json({
    success: true,
    message: 'Interview updated successfully.',
    data: { interview },
  });
});

/**
 * PATCH /api/interviews/:id/cancel (Recruiter)
 */
const cancelInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id).populate('jobId', 'title');
  if (!interview) {
    throw new ApiError(404, 'Interview not found.');
  }

  if (interview.recruiterId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to cancel this interview.');
  }

  interview.status = 'Cancelled';
  await interview.save();

  await createNotification(req.app, {
    userId: interview.candidateId,
    title: 'Interview Cancelled',
    message: `Your ${interview.roundTitle} for "${interview.jobId.title}" was cancelled.`,
    type: 'interview',
    relatedId: interview._id,
  });

  res.status(200).json({
    success: true,
    message: 'Interview cancelled.',
    data: { interview },
  });
});

module.exports = {
  scheduleInterview,
  getMyInterviews,
  updateInterview,
  cancelInterview,
};
