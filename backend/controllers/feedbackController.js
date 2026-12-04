const InterviewFeedback = require('../models/InterviewFeedback');
const Interview = require('../models/Interview');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../utils/notify');
const { logActivity } = require('../utils/logActivity');

/**
 * POST /api/feedback (Recruiter / Interviewer)
 */
const submitFeedback = asyncHandler(async (req, res) => {
  const {
    interviewId,
    ratings,
    comments,
    recommendation,
    finalDecision = 'Pending',
    shareWithCandidate = false,
  } = req.body;

  const interview = await Interview.findById(interviewId).populate('jobId', 'title recruiterId');
  if (!interview) {
    throw new ApiError(404, 'Interview not found.');
  }

  const isOwner = interview.recruiterId.toString() === req.user._id.toString();
  const isAssigned =
    interview.interviewerId && interview.interviewerId.toString() === req.user._id.toString();

  if (!isOwner && !isAssigned && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to submit feedback for this interview.');
  }

  const existing = await InterviewFeedback.findOne({
    interviewId: interview._id,
    interviewerId: req.user._id,
  });

  let feedback;
  if (existing) {
    existing.ratings = ratings;
    existing.comments = comments;
    existing.recommendation = recommendation;
    existing.finalDecision = finalDecision;
    feedback = await existing.save();
  } else {
    feedback = await InterviewFeedback.create({
      interviewId: interview._id,
      applicationId: interview.applicationId,
      interviewerId: req.user._id,
      ratings,
      comments,
      recommendation,
      finalDecision,
    });
  }

  if (interview.status !== 'Completed') {
    interview.status = 'Completed';
    await interview.save();
  }

  const application = await Application.findById(interview.applicationId);
  if (application) {
    if (shareWithCandidate) {
      application.candidateFeedback = comments;
    }

    if (finalDecision === 'Selected' || finalDecision === 'Rejected') {
      application.status = finalDecision;
      application.lastUpdated = new Date();
      application.statusHistory.push({
        status: finalDecision,
        changedBy: req.user._id,
        note: `Final decision after ${interview.roundTitle}: ${finalDecision} (Score: ${feedback.totalScore}/100)`,
        changedAt: new Date(),
      });
    }
    await application.save();

    await createNotification(req.app, {
      userId: application.candidateId,
      title:
        finalDecision !== 'Pending'
          ? `Hiring Decision: ${finalDecision}`
          : 'Interview Evaluation Completed',
      message:
        finalDecision !== 'Pending'
          ? `Your application for "${interview.jobId.title}" has been marked as ${finalDecision}.`
          : `Evaluation for ${interview.roundTitle} ("${interview.jobId.title}") has been recorded.`,
      type: 'feedback',
      relatedId: application._id,
    });
  }

  await logActivity({
    userId: req.user._id,
    action: 'FEEDBACK_SUBMITTED',
    entityType: 'InterviewFeedback',
    entityId: feedback._id,
    details: `Score ${feedback.totalScore}/100, Recommendation: ${recommendation}, Decision: ${finalDecision}`,
  });

  res.status(201).json({
    success: true,
    message: 'Interview feedback saved successfully.',
    data: { feedback },
  });
});

/**
 * GET /api/feedback/application/:applicationId
 */
const getApplicationFeedback = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.applicationId).populate(
    'jobId',
    'recruiterId'
  );
  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  const isCandidate = application.candidateId.toString() === req.user._id.toString();
  const isRecruiter = application.jobId.recruiterId.toString() === req.user._id.toString();
  if (!isCandidate && !isRecruiter && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to view feedback for this application.');
  }

  const feedbacks = await InterviewFeedback.find({ applicationId: application._id })
    .populate('interviewId', 'roundNumber roundTitle date interviewType')
    .populate('interviewerId', 'name')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: { feedbacks },
  });
});

module.exports = {
  submitFeedback,
  getApplicationFeedback,
};
