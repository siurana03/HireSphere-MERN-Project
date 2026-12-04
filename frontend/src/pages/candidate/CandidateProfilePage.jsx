import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Upload, FileText, Plus, Trash2, UserCircle, ExternalLink } from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api, { extractErrorMessage, getAssetUrl } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { updateUserField } from '../../redux/slices/authSlice';

export default function CandidateProfilePage() {
  const dispatch = useDispatch();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completion, setCompletion] = useState(0);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [profilePicture, setProfilePicture] = useState('');
  const [resume, setResume] = useState(null);
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [profileLinks, setProfileLinks] = useState({ linkedin: '', github: '', portfolio: '' });
  const [education, setEducation] = useState([]);
  const [experience, setExperience] = useState([]);
  const [projects, setProjects] = useState([]);
  const [certifications, setCertifications] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [achievementInput, setAchievementInput] = useState('');

  useEffect(() => {
    api
      .get('/candidates/profile')
      .then((res) => {
        const { profile, completionPercentage } = res.data.data;
        setCompletion(completionPercentage || 0);
        setName(profile.userId?.name || '');
        setPhone(profile.phone || '');
        setLocation(profile.location || '');
        setHeadline(profile.headline || '');
        setBio(profile.bio || '');
        setProfilePicture(profile.profilePicture || '');
        setResume(profile.resume || null);
        setSkills(profile.skills || []);
        setProfileLinks(profile.profileLinks || { linkedin: '', github: '', portfolio: '' });
        setEducation(profile.education || []);
        setExperience(profile.experience || []);
        setProjects(profile.projects || []);
        setCertifications(profile.certifications || []);
        setAchievements(profile.achievements || []);
      })
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/candidates/profile', {
        name,
        phone,
        location,
        headline,
        bio,
        skills,
        profileLinks,
        education,
        experience,
        projects,
        certifications,
        achievements,
      });
      setCompletion(res.data.data.completionPercentage || 0);
      dispatch(updateUserField({ name }));
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('resume', file);
    try {
      const res = await api.post('/candidates/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResume(res.data.data.profile.resume);
      setCompletion(res.data.data.completionPercentage);
      toast.success('Resume uploaded successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    try {
      const res = await api.post('/candidates/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfilePicture(res.data.data.profile.profilePicture);
      setCompletion(res.data.data.completionPercentage);
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
      setSkillInput('');
    }
  };

  const addAchievement = () => {
    const trimmed = achievementInput.trim();
    if (trimmed) {
      setAchievements([...achievements, trimmed]);
      setAchievementInput('');
    }
  };

  if (loading) return <LoadingSpinner label="Loading profile..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Candidate Profile &amp; Resume</h1>
          <p className="text-sm text-slate-500">Profile Completion: {completion}%</p>
        </div>
        <div className="w-48 h-2.5 rounded-full bg-slate-200 overflow-hidden">
          <div className="h-full bg-indigo-600" style={{ width: `${completion}%` }} />
        </div>
      </div>

      {/* Avatar & Resume Upload Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex items-center gap-4">
          {profilePicture ? (
            <img
              src={getAssetUrl(profilePicture)}
              alt="Avatar"
              className="h-16 w-16 rounded-full object-cover border border-slate-200"
            />
          ) : (
            <UserCircle className="h-16 w-16 text-slate-300" />
          )}
          <div className="flex-1">
            <p className="text-sm font-bold text-slate-900">Profile Picture</p>
            <p className="text-xs text-slate-500 mb-2">JPG, PNG or WEBP (Max 2MB)</p>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" /> Upload Photo
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">Resume (PDF)</p>
              {resume?.path ? (
                <a
                  href={getAssetUrl(resume.path)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline truncate max-w-48"
                >
                  {resume.originalName} <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <p className="text-xs text-slate-500">No PDF resume uploaded yet</p>
              )}
            </div>
          </div>
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            <Upload className="w-3.5 h-3.5" /> {resume?.path ? 'Replace PDF' : 'Upload PDF'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleResumeUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Basic Info */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Personal Details &amp; Links</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, Country"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Professional Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Full-Stack MERN Developer"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Bio / Summary</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write a brief summary of your background and goals..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">LinkedIn URL</label>
              <input
                type="url"
                value={profileLinks.linkedin || ''}
                onChange={(e) => setProfileLinks({ ...profileLinks, linkedin: e.target.value })}
                placeholder="https://linkedin.com/in/..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">GitHub URL</label>
              <input
                type="url"
                value={profileLinks.github || ''}
                onChange={(e) => setProfileLinks({ ...profileLinks, github: e.target.value })}
                placeholder="https://github.com/..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Portfolio URL</label>
              <input
                type="url"
                value={profileLinks.portfolio || ''}
                onChange={(e) => setProfileLinks({ ...profileLinks, portfolio: e.target.value })}
                placeholder="https://yourportfolio.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Skills */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Skills</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
              placeholder="Add a skill (e.g. React, Node.js)"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={addSkill}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => setSkills(skills.filter((s) => s !== skill))}
                  className="text-indigo-400 hover:text-rose-600"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Education */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Education</h2>
            <button
              type="button"
              onClick={() =>
                setEducation([
                  ...education,
                  { degree: '', institution: '', fieldOfStudy: '', startYear: '', endYear: '', grade: '' },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="w-3.5 h-3.5" /> Add Education
            </button>
          </div>
          {education.map((edu, idx) => (
            <div key={idx} className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Degree (e.g. B.Tech)"
                value={edu.degree}
                onChange={(e) => {
                  const copy = [...education];
                  copy[idx] = { ...copy[idx], degree: e.target.value };
                  setEducation(copy);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Institution"
                value={edu.institution}
                onChange={(e) => {
                  const copy = [...education];
                  copy[idx] = { ...copy[idx], institution: e.target.value };
                  setEducation(copy);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Field of Study"
                value={edu.fieldOfStudy}
                onChange={(e) => {
                  const copy = [...education];
                  copy[idx] = { ...copy[idx], fieldOfStudy: e.target.value };
                  setEducation(copy);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Start Year"
                value={edu.startYear}
                onChange={(e) => {
                  const copy = [...education];
                  copy[idx] = { ...copy[idx], startYear: e.target.value };
                  setEducation(copy);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="End Year"
                value={edu.endYear}
                onChange={(e) => {
                  const copy = [...education];
                  copy[idx] = { ...copy[idx], endYear: e.target.value };
                  setEducation(copy);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Grade / CGPA"
                  value={edu.grade}
                  onChange={(e) => {
                    const copy = [...education];
                    copy[idx] = { ...copy[idx], grade: e.target.value };
                    setEducation(copy);
                  }}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setEducation(education.filter((_, i) => i !== idx))}
                  className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Work Experience */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Work Experience</h2>
            <button
              type="button"
              onClick={() =>
                setExperience([
                  ...experience,
                  { title: '', company: '', location: '', startDate: '', endDate: '', description: '' },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="w-3.5 h-3.5" /> Add Experience
            </button>
          </div>
          {experience.map((exp, idx) => (
            <div key={idx} className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Job Title"
                  value={exp.title}
                  onChange={(e) => {
                    const copy = [...experience];
                    copy[idx] = { ...copy[idx], title: e.target.value };
                    setExperience(copy);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Company"
                  value={exp.company}
                  onChange={(e) => {
                    const copy = [...experience];
                    copy[idx] = { ...copy[idx], company: e.target.value };
                    setExperience(copy);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Duration (e.g. 2024 - 2025)"
                    value={exp.startDate}
                    onChange={(e) => {
                      const copy = [...experience];
                      copy[idx] = { ...copy[idx], startDate: e.target.value };
                      setExperience(copy);
                    }}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setExperience(experience.filter((_, i) => i !== idx))}
                    className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <textarea
                rows={2}
                placeholder="Key responsibilities and impact..."
                value={exp.description}
                onChange={(e) => {
                  const copy = [...experience];
                  copy[idx] = { ...copy[idx], description: e.target.value };
                  setExperience(copy);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
              />
            </div>
          ))}
        </div>

        {/* Projects & Certifications */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Projects</h2>
              <button
                type="button"
                onClick={() =>
                  setProjects([...projects, { title: '', description: '', techStack: [], projectUrl: '' }])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project
              </button>
            </div>
            {projects.map((proj, idx) => (
              <div key={idx} className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Project Title"
                    value={proj.title}
                    onChange={(e) => {
                      const copy = [...projects];
                      copy[idx] = { ...copy[idx], title: e.target.value };
                      setProjects(copy);
                    }}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setProjects(projects.filter((_, i) => i !== idx))}
                    className="p-1.5 text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="url"
                  placeholder="Project / GitHub URL"
                  value={proj.projectUrl || ''}
                  onChange={(e) => {
                    const copy = [...projects];
                    copy[idx] = { ...copy[idx], projectUrl: e.target.value };
                    setProjects(copy);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
                <textarea
                  rows={2}
                  placeholder="Project summary..."
                  value={proj.description}
                  onChange={(e) => {
                    const copy = [...projects];
                    copy[idx] = { ...copy[idx], description: e.target.value };
                    setProjects(copy);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm"
                />
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Certifications &amp; Achievements</h2>
              <button
                type="button"
                onClick={() =>
                  setCertifications([...certifications, { name: '', issuer: '', issueDate: '' }])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <Plus className="w-3.5 h-3.5" /> Add Cert
              </button>
            </div>
            {certifications.map((cert, idx) => (
              <div key={idx} className="grid gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Certification Name"
                  value={cert.name}
                  onChange={(e) => {
                    const copy = [...certifications];
                    copy[idx] = { ...copy[idx], name: e.target.value };
                    setCertifications(copy);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    placeholder="Issuer"
                    value={cert.issuer}
                    onChange={(e) => {
                      const copy = [...certifications];
                      copy[idx] = { ...copy[idx], issuer: e.target.value };
                      setCertifications(copy);
                    }}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setCertifications(certifications.filter((_, i) => i !== idx))}
                    className="p-1.5 text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-600">Achievements</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={achievementInput}
                  onChange={(e) => setAchievementInput(e.target.value)}
                  placeholder="e.g. Winner of Campus Hackathon 2025"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={addAchievement}
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Add
                </button>
              </div>
              <ul className="space-y-1">
                {achievements.map((ach, i) => (
                  <li key={i} className="flex items-center justify-between text-xs text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg">
                    <span>&bull; {ach}</span>
                    <button
                      type="button"
                      onClick={() => setAchievements(achievements.filter((_, idx) => idx !== i))}
                      className="text-rose-500"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 shadow-sm"
          >
            {saving ? 'Saving Profile...' : 'Save All Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
