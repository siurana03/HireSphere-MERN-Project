const fs = require('fs');
const path = require('path');
const Company = require('../models/Company');
const Job = require('../models/Job');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../utils/notify');
const { logActivity } = require('../utils/logActivity');

const removeOldLogo = (relativePath) => {
  if (!relativePath) return;
  const fullPath = path.join(__dirname, '..', relativePath.replace(/^\/+/, ''));
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
};

/**
 * POST /api/companies
 */
const createCompany = asyncHandler(async (req, res) => {
  const existing = await Company.findOne({ recruiterId: req.user._id });
  if (existing) {
    throw new ApiError(409, 'You already have a registered company profile. Please update it instead.');
  }

  const { name, description, industry, location, website, size } = req.body;
  const logoPath = req.file ? `/uploads/logos/${req.file.filename}` : '';

  const company = await Company.create({
    name,
    description,
    industry,
    location,
    website: website || '',
    size: size || '11-50',
    logo: logoPath,
    recruiterId: req.user._id,
    verificationStatus: 'pending',
  });

  // Notify admins of new company registration
  const admins = await User.find({ role: 'admin', status: 'active' }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      createNotification(req.app, {
        userId: admin._id,
        title: 'New Company Registration',
        message: `${company.name} registered and awaits verification.`,
        type: 'moderation',
        relatedId: company._id,
      })
    )
  );

  await logActivity({
    userId: req.user._id,
    action: 'COMPANY_CREATED',
    entityType: 'Company',
    entityId: company._id,
    details: `Registered company ${company.name}`,
  });

  res.status(201).json({
    success: true,
    message: 'Company profile created and submitted for admin verification.',
    data: { company },
  });
});

/**
 * PUT /api/companies/my
 */
const updateMyCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ recruiterId: req.user._id });
  if (!company) {
    throw new ApiError(404, 'Company profile not found. Please register your company first.');
  }

  const { name, description, industry, location, website, size } = req.body;
  if (name !== undefined) company.name = name;
  if (description !== undefined) company.description = description;
  if (industry !== undefined) company.industry = industry;
  if (location !== undefined) company.location = location;
  if (website !== undefined) company.website = website;
  if (size !== undefined) company.size = size;

  if (req.file) {
    removeOldLogo(company.logo);
    company.logo = `/uploads/logos/${req.file.filename}`;
  }

  // If previously rejected and updated, resubmit for verification
  if (company.verificationStatus === 'rejected') {
    company.verificationStatus = 'pending';
    company.rejectionReason = '';
  }

  await company.save();

  res.status(200).json({
    success: true,
    message: 'Company profile updated successfully.',
    data: { company },
  });
});

/**
 * GET /api/companies/my
 */
const getMyCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ recruiterId: req.user._id });
  res.status(200).json({
    success: true,
    data: { company: company || null },
  });
});

/**
 * GET /api/companies
 */
const getCompanies = asyncHandler(async (req, res) => {
  const { search = '', industry = '', page = 1, limit = 12 } = req.query;
  const query = { verificationStatus: 'approved' };

  if (search.trim()) {
    query.$or = [
      { name: { $regex: search.trim(), $options: 'i' } },
      { location: { $regex: search.trim(), $options: 'i' } },
      { industry: { $regex: search.trim(), $options: 'i' } },
    ];
  }
  if (industry.trim()) {
    query.industry = { $regex: industry.trim(), $options: 'i' };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [companies, total] = await Promise.all([
    Company.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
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
 * GET /api/companies/:id
 */
const getCompanyById = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id).populate('recruiterId', 'name email');
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  const jobs = await Job.find({
    companyId: company._id,
    status: 'open',
    approvalStatus: 'approved',
    deadline: { $gte: new Date() },
  }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: { company, jobs },
  });
});

module.exports = {
  createCompany,
  updateMyCompany,
  getMyCompany,
  getCompanies,
  getCompanyById,
};
