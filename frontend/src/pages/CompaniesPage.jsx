import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Globe, Search } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';
import api, { getAssetUrl } from '../api/axios';
import { useDebounce } from '../hooks/useDebounce';

export default function CompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const debouncedSearch = useDebounce(search, 350);

  useEffect(() => {
    setLoading(true);
    api
      .get('/companies', { params: { search: debouncedSearch, page, limit: 9 } })
      .then((res) => {
        setCompanies(res.data.data.companies || []);
        setPagination(res.data.data.pagination || { page: 1, totalPages: 1 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [debouncedSearch, page]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Verified Companies</h1>
            <p className="text-sm text-slate-500">Explore employers hiring on HireSphere</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search companies or industry..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading companies..." />
        ) : companies.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No verified companies found"
            description="Check back soon or adjust your search term."
          />
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {companies.map((company) => (
                <div
                  key={company._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      {company.logo ? (
                        <img
                          src={getAssetUrl(company.logo)}
                          alt={company.name}
                          className="h-12 w-12 rounded-xl object-cover border border-slate-100"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                          <Building2 className="w-6 h-6" />
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold text-slate-900">{company.name}</h3>
                        <p className="text-xs text-slate-500">{company.industry}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-slate-600 line-clamp-3">
                      {company.description}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <MapPin className="w-3.5 h-3.5" /> {company.location}
                    </span>
                    <div className="flex items-center gap-3">
                      {company.website && (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-slate-600 hover:text-indigo-600"
                        >
                          <Globe className="w-3.5 h-3.5" /> Site
                        </a>
                      )}
                      <Link
                        to={`/jobs?companyId=${company._id}`}
                        className="font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        View Jobs &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(p) => setPage(p)}
            />
          </>
        )}
      </div>
    </div>
  );
}
