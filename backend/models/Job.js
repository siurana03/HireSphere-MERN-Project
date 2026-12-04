const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [140, 'Job title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
    },
    responsibilities: {
      type: String,
      default: '',
      trim: true,
    },
    qualifications: {
      type: String,
      default: '',
      trim: true,
    },
    jobType: {
      type: String,
      enum: ['Full-Time', 'Part-Time', 'Internship', 'Contract', 'Remote'],
      required: [true, 'Job type is required'],
    },
    experienceLevel: {
      type: String,
      enum: ['Fresher', '0-1 Years', '1-3 Years', '3-5 Years', '5+ Years'],
      required: [true, 'Experience level is required'],
    },
    salaryMin: {
      type: Number,
      default: 0,
      min: [0, 'Minimum salary cannot be negative'],
    },
    salaryMax: {
      type: Number,
      default: 0,
      min: [0, 'Maximum salary cannot be negative'],
    },
    salaryCurrency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    requiredSkills: {
      type: [String],
      required: [true, 'At least one required skill is needed'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one required skill is needed',
      },
    },
    location: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true,
    },
    deadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
    },
    vacancyCount: {
      type: Number,
      default: 1,
      min: [1, 'Vacancy count must be at least 1'],
    },
    status: {
      type: String,
      enum: ['open', 'closed'],
      default: 'open',
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved',
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    applicantsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

jobSchema.index({ title: 'text', description: 'text', location: 'text', requiredSkills: 'text' });
jobSchema.index({ status: 1, approvalStatus: 1, createdAt: -1 });
jobSchema.index({ companyId: 1, recruiterId: 1 });
jobSchema.index({ jobType: 1, experienceLevel: 1, location: 1 });

module.exports = mongoose.model('Job', jobSchema);
