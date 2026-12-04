require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Company = require('./models/Company');
const Job = require('./models/Job');
const CandidateProfile = require('./models/CandidateProfile');

/**
 * Optional CLI database seeder for initial Admin, sample Company, Recruiter, Candidate, and Jobs.
 * Run with: npm run seed
 */
const seedDatabase = async () => {
  await connectDB();

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    console.log('Database already has an admin account. Skipping duplicate seed.');
    await mongoose.connection.close();
    return;
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
  const userPassword = process.env.SEED_USER_PASSWORD || 'Password@123';

  const admin = await User.create({
    name: 'Platform Admin',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@hiresphere.local',
    passwordHash: adminPassword,
    role: 'admin',
  });

  const recruiter = await User.create({
    name: 'Aarav Mehta',
    email: 'recruiter@techpulse.local',
    passwordHash: userPassword,
    role: 'recruiter',
  });

  const candidate = await User.create({
    name: 'Priya Sharma',
    email: 'candidate@hiresphere.local',
    passwordHash: userPassword,
    role: 'candidate',
  });

  await CandidateProfile.create({
    userId: candidate._id,
    phone: '+91 9876543210',
    location: 'Bengaluru, India',
    headline: 'Full-Stack MERN Developer | Fresher',
    bio: 'Computer Science graduate passionate about building clean REST APIs and responsive React applications.',
    skills: ['React', 'Node.js', 'Express', 'MongoDB', 'JavaScript', 'Tailwind CSS', 'Git'],
    education: [
      {
        degree: 'B.Tech in Computer Science',
        institution: 'National Institute of Technology',
        fieldOfStudy: 'Computer Science & Engineering',
        startYear: '2022',
        endYear: '2026',
        grade: '8.7 CGPA',
      },
    ],
    projects: [
      {
        title: 'TaskFlow Manager',
        description: 'Kanban-style team task tracker built with React, Redux Toolkit, and Express.',
        techStack: ['React', 'Node.js', 'MongoDB'],
        projectUrl: 'https://github.com/example/taskflow',
      },
    ],
    profileLinks: {
      linkedin: 'https://linkedin.com/in/example',
      github: 'https://github.com/example',
    },
  });

  const company = await Company.create({
    name: 'TechPulse Innovations',
    description:
      'A fast-growing product engineering company building cloud-native web applications and developer tools.',
    industry: 'Software & IT Services',
    location: 'Bengaluru, India',
    website: 'https://techpulse.example.com',
    size: '51-200',
    recruiterId: recruiter._id,
    verificationStatus: 'approved',
  });

  const futureDate = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  await Job.insertMany([
    {
      title: 'Junior Full-Stack MERN Developer',
      description:
        'Join our core product team to build scalable web applications using React, Node.js, Express, and MongoDB.',
      responsibilities:
        'Develop reusable React components, build RESTful APIs, write clean MongoDB schemas, and collaborate in agile sprints.',
      qualifications:
        'B.E./B.Tech in CS/IT or equivalent hands-on project experience with MERN stack.',
      jobType: 'Full-Time',
      experienceLevel: 'Fresher',
      salaryMin: 500000,
      salaryMax: 800000,
      salaryCurrency: 'INR',
      requiredSkills: ['React', 'Node.js', 'Express', 'MongoDB', 'JavaScript'],
      location: 'Bengaluru, India',
      deadline: futureDate(30),
      vacancyCount: 3,
      status: 'open',
      approvalStatus: 'approved',
      companyId: company._id,
      recruiterId: recruiter._id,
    },
    {
      title: 'Frontend React Developer Intern',
      description:
        'Work closely with senior UI engineers to craft responsive dashboards and accessible forms in React and Tailwind CSS.',
      responsibilities:
        'Implement responsive UI components, integrate REST APIs with Axios, and manage state with Redux Toolkit.',
      qualifications:
        'Strong foundation in HTML5, CSS3, JavaScript ES6+, and React hooks.',
      jobType: 'Internship',
      experienceLevel: 'Fresher',
      salaryMin: 20000,
      salaryMax: 30000,
      salaryCurrency: 'INR',
      requiredSkills: ['React', 'Tailwind CSS', 'JavaScript', 'Redux Toolkit'],
      location: 'Remote',
      deadline: futureDate(20),
      vacancyCount: 2,
      status: 'open',
      approvalStatus: 'approved',
      companyId: company._id,
      recruiterId: recruiter._id,
    },
    {
      title: 'Backend Node.js Engineer',
      description:
        'Design and maintain secure microservices, MongoDB aggregations, and authentication workflows.',
      responsibilities:
        'Build validated Express endpoints, optimize MongoDB indexes, and maintain automated API documentation.',
      qualifications: '1-3 years of experience with Node.js, Express, MongoDB, and JWT auth.',
      jobType: 'Full-Time',
      experienceLevel: '1-3 Years',
      salaryMin: 900000,
      salaryMax: 1400000,
      salaryCurrency: 'INR',
      requiredSkills: ['Node.js', 'Express', 'MongoDB', 'JWT', 'REST API'],
      location: 'Hyderabad, India',
      deadline: futureDate(45),
      vacancyCount: 1,
      status: 'open',
      approvalStatus: 'approved',
      companyId: company._id,
      recruiterId: recruiter._id,
    },
  ]);

  console.log('Seed completed successfully:');
  console.log(`  Admin:     ${admin.email} / ${adminPassword}`);
  console.log(`  Recruiter: ${recruiter.email} / ${userPassword}`);
  console.log(`  Candidate: ${candidate.email} / ${userPassword}`);

  await mongoose.connection.close();
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
