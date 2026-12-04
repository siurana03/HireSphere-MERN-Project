const mongoose = require('mongoose');

const interviewFeedbackSchema = new mongoose.Schema(
  {
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      required: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
    interviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ratings: {
      technicalKnowledge: {
        type: Number,
        required: true,
        min: [0, 'Minimum score is 0'],
        max: [30, 'Technical Knowledge max score is 30'],
      },
      problemSolving: {
        type: Number,
        required: true,
        min: [0, 'Minimum score is 0'],
        max: [25, 'Problem Solving max score is 25'],
      },
      communication: {
        type: Number,
        required: true,
        min: [0, 'Minimum score is 0'],
        max: [20, 'Communication max score is 20'],
      },
      practicalSkills: {
        type: Number,
        required: true,
        min: [0, 'Minimum score is 0'],
        max: [15, 'Practical Skills max score is 15'],
      },
      confidenceApproach: {
        type: Number,
        required: true,
        min: [0, 'Minimum score is 0'],
        max: [10, 'Confidence & Approach max score is 10'],
      },
    },
    totalScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    comments: {
      type: String,
      required: [true, 'Evaluation comments are required'],
      trim: true,
    },
    recommendation: {
      type: String,
      enum: ['Strong Hire', 'Hire', 'Hold', 'No Hire'],
      required: [true, 'Recommendation is required'],
    },
    finalDecision: {
      type: String,
      enum: ['Pending', 'Selected', 'Rejected'],
      default: 'Pending',
    },
  },
  {
    timestamps: true,
  }
);

interviewFeedbackSchema.pre('validate', function computeTotalScore() {
  if (this.ratings) {
    const r = this.ratings;
    this.totalScore =
      Number(r.technicalKnowledge || 0) +
      Number(r.problemSolving || 0) +
      Number(r.communication || 0) +
      Number(r.practicalSkills || 0) +
      Number(r.confidenceApproach || 0);
  }
});

interviewFeedbackSchema.index({ interviewId: 1, interviewerId: 1 }, { unique: true });
interviewFeedbackSchema.index({ applicationId: 1 });

module.exports = mongoose.model('InterviewFeedback', interviewFeedbackSchema);
