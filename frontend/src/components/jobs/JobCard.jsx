import { Link } from 'react-router-dom';
import {
  MapPin,
  Briefcase,
  Clock,
  Bookmark,
  Building2,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { getAssetUrl } from '../../api/axios';

export default function JobCard({ job, onToggleSave, showSave = false }) {
  const company = job.companyId;
  const salaryText =
    job.salaryMax > 0
      ? `${job.salaryCurrency} ${job.salaryMin.toLocaleString()} - ${job.salaryMax.toLocaleString()}`
      : 'Salary not disclosed';

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {company?.logo ? (
              <img
                src={getAssetUrl(company.logo)}
                alt={company.name}
                className="h-11 w-11 rounded-xl object-cover border border-slate-100 shrink-0"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Building2 className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <Link
                to={`/jobs/${job._id}`}
                className="block truncate text-base font-semibold text-slate-900 group-hover:text-indigo-600"
              >
                {job.title}
              </Link>
              <p className="truncate text-sm text-slate-500">
                {company?.name || 'Company'}
              </p>
            </div>
          </div>

          {showSave && onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(job._id)}
              className={`rounded-lg p-2 transition-colors ${
                job.isSaved
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
              }`}
              title={job.isSaved ? 'Remove from wishlist' : 'Save job'}
            >
              <Bookmark className={`w-4 h-4 ${job.isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
            {job.jobType}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {job.experienceLevel}
          </span>
        </div>

        <p className="mt-3 text-sm font-semibold text-slate-800">{salaryText}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(job.requiredSkills || []).slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700"
            >
              {skill}
            </span>
          ))}
          {job.requiredSkills?.length > 4 && (
            <span className="rounded-md px-2 py-0.5 text-xs text-slate-400">
              +{job.requiredSkills.length - 4} more
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
        <div className="flex items-center gap-2">
          {job.skillMatch && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700"
              title="Informational skill overlap only"
            >
              <Sparkles className="w-3 h-3" />
              {job.skillMatch.matchPercentage}% skill match
            </span>
          )}
          {job.hasApplied && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <CheckCircle2 className="w-3.5 h-3.5" /> Applied
            </span>
          )}
        </div>

        <Link
          to={`/jobs/${job._id}`}
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          View Details &rarr;
        </Link>
      </div>
    </div>
  );
}
