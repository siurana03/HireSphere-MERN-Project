const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema(
  {
    degree: { type: String, required: true, trim: true },
    institution: { type: String, required: true, trim: true },
    fieldOfStudy: { type: String, trim: true, default: '' },
    startYear: { type: String, trim: true, default: '' },
    endYear: { type: String, trim: true, default: '' },
    grade: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const experienceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, trim: true, default: '' },
    startDate: { type: String, trim: true, default: '' },
    endDate: { type: String, trim: true, default: '' },
    isCurrent: { type: Boolean, default: false },
    description: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const certificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    issuer: { type: String, required: true, trim: true },
    issueDate: { type: String, trim: true, default: '' },
    credentialUrl: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    techStack: { type: [String], default: [] },
    projectUrl: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const candidateProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    phone: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    headline: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, default: '' },
    profilePicture: { type: String, default: '' },
    education: { type: [educationSchema], default: [] },
    experience: { type: [experienceSchema], default: [] },
    skills: { type: [String], default: [] },
    certifications: { type: [certificationSchema], default: [] },
    projects: { type: [projectSchema], default: [] },
    achievements: { type: [String], default: [] },
    resume: {
      filename: { type: String, default: '' },
      originalName: { type: String, default: '' },
      path: { type: String, default: '' },
      size: { type: Number, default: 0 },
      uploadedAt: { type: Date },
    },
    profileLinks: {
      linkedin: { type: String, trim: true, default: '' },
      github: { type: String, trim: true, default: '' },
      portfolio: { type: String, trim: true, default: '' },
    },
  },
  {
    timestamps: true,
  }
);

candidateProfileSchema.index({ skills: 1 });

/**
 * Compute dynamic profile completion percentage (0-100).
 */
candidateProfileSchema.methods.getCompletionPercentage = function getCompletionPercentage() {
  const checks = [
    Boolean(this.phone && this.location && this.headline), // 15%
    Boolean(this.bio), // 10%
    Boolean(this.profilePicture), // 10%
    Array.isArray(this.skills) && this.skills.length > 0, // 15%
    Array.isArray(this.education) && this.education.length > 0, // 15%
    (Array.isArray(this.experience) && this.experience.length > 0) ||
      (Array.isArray(this.projects) && this.projects.length > 0), // 15%
    Boolean(this.resume && this.resume.path), // 15%
    Boolean(this.profileLinks && (this.profileLinks.linkedin || this.profileLinks.github)), // 5%
  ];
  const weights = [15, 10, 10, 15, 15, 15, 15, 5];
  return checks.reduce((sum, passed, idx) => (passed ? sum + weights[idx] : sum), 0);
};

module.exports = mongoose.model('CandidateProfile', candidateProfileSchema);
