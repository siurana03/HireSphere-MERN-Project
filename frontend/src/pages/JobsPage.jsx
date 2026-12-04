import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import JobCard from '../components/jobs/JobCard';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { fetchJobs, toggleJobSavedLocal } from '../redux/slices/jobsSlice';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../api/axios';

const INITIAL_FILTERS = {
  search: '',
  location: '',
  jobType: '',
  experienceLevel: '',
  minSalary: '',
  companyId: '',
  sort: 'recent',
};

export default function JobsPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useSelector((state) => state.auth);
  const { list: jobs, pagination, loading, error } = useSelector((state) => state.jobs);

  const [filters, setFilters] = useState({
    ...INITIAL_FILTERS,
    companyId: searchParams.get('companyId') || '',
  });
  const [page, setPage] = useState(1);
  const [companies, setCompanies] = useState([]);

  const debouncedSearch = useDebounce(filters.search, 350);
  const debouncedLocation = useDebounce(filters.location, 350);

  useEffect(() => {
    api
      .get('/companies', { params: { limit: 50 } })
      .then((res) => setCompanies(res.data.data.companies || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    dispatch(
      fetchJobs({
        search: debouncedSearch,
        location: debouncedLocation,
        jobType: filters.jobType,
        experienceLevel: filters.experienceLevel,
        minSalary: filters.minSalary,
        companyId: filters.companyId,
        sort: filters.sort,
        page,
        limit: 9,
      })
    );
  }, [
    dispatch,
    debouncedSearch,
    debouncedLocation,
    filters.jobType,
    filters.experienceLevel,
    filters.minSalary,
    filters.companyId,
    filters.sort,
    page,
  ]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
    setSearchParams({});
  };

  const handleToggleSave = useCallback(
    async (jobId) => {
      try {
        const res = await api.post(`/jobs/${jobId}/save`);
        dispatch(toggleJobSavedLocal({ jobId, isSaved: res.data.data.isSaved }));
        toast.success(res.data.message);
      } catch (err) {
        toast.error(extractErrorMessage(err));
      }
    },
    [dispatch, toast]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Browse Open Jobs</h1>
            <p className="text-sm text-slate-500">
              {pagination.total} active job{pagination.total === 1 ? '' : 's'} matching your criteria
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
          </button>
        </div>

        {/* Search & Combined Filters */}
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Search by job title, skill (e.g. React), or company..."
                className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <input
              type="text"
              value={filters.location}
              onChange={(e) => handleFilterChange('location', e.target.value)}
              placeholder="Location (e.g. Bengaluru, Remote)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />

            <select
              value={filters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="recent">Sort: Recently Posted</option>
              <option value="salary_high">Sort: Highest Salary</option>
              <option value="salary_low">Sort: Lowest Salary</option>
              <option value="deadline">Sort: Nearest Deadline</option>
            </select>

            <select
              value={filters.jobType}
              onChange={(e) => handleFilterChange('jobType', e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Job Types</option>
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
              <option value="Remote">Remote</option>
            </select>

            <select
              value={filters.experienceLevel}
              onChange={(e) => handleFilterChange('experienceLevel', e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Experience Levels</option>
              <option value="Fresher">Fresher</option>
              <option value="0-1 Years">0-1 Years</option>
              <option value="1-3 Years">1-3 Years</option>
              <option value="3-5 Years">3-5 Years</option>
              <option value="5+ Years">5+ Years</option>
            </select>

            <select
              value={filters.companyId}
              onChange={(e) => handleFilterChange('companyId', e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Companies</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              type="number"
              min="0"
              value={filters.minSalary}
              onChange={(e) => handleFilterChange('minSalary', e.target.value)}
              placeholder="Min Salary (e.g. 400000)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Searching jobs..." />
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={SlidersHorizontal}
            title="No matching jobs found"
            description="Try clearing or adjusting your search keywords and filters."
            action={
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Reset All Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <JobCard
                  key={job._id}
                  job={job}
                  showSave={user?.role === 'candidate'}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </>
        )}
      </div>
    </div>
  );
}
