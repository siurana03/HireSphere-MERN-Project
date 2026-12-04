import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Briefcase,
  Bell,
  LogOut,
  UserCircle,
  CheckCheck,
  Menu,
  X,
} from 'lucide-react';
import { logout } from '../../redux/slices/authSlice';
import {
  markAllNotificationsRead,
  markNotificationRead,
} from '../../redux/slices/notificationsSlice';

export default function Navbar({ onToggleSidebar }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { items: notifications, unreadCount } = useSelector((state) => state.notifications);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'recruiter'
      ? '/recruiter'
      : '/candidate';

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Briefcase className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">
              Hire<span className="text-indigo-600">Sphere</span>
            </span>
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <Link to="/jobs" className="hover:text-indigo-600 transition-colors">
            Find Jobs
          </Link>
          <Link to="/companies" className="hover:text-indigo-600 transition-colors">
            Companies
          </Link>
          {user && (
            <Link to={dashboardPath} className="hover:text-indigo-600 transition-colors">
              Dashboard
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              {/* Notifications bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotifMenu((prev) => !prev)}
                  className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifMenu && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl z-40 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <span className="text-sm font-semibold text-slate-900">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => dispatch(markAllNotificationsRead())}
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                        >
                          <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-sm text-slate-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 10).map((n) => (
                          <div
                            key={n._id}
                            onClick={() => {
                              if (!n.isRead) dispatch(markNotificationRead(n._id));
                            }}
                            className={`cursor-pointer px-4 py-3 text-sm hover:bg-slate-50 ${
                              !n.isRead ? 'bg-indigo-50/40' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-slate-900">{n.title}</p>
                              {!n.isRead && (
                                <span className="h-2 w-2 rounded-full bg-indigo-600 shrink-0" />
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {new Date(n.createdAt).toLocaleString()}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to={dashboardPath}
                className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <UserCircle className="w-4 h-4 text-indigo-600" />
                <span className="max-w-28 truncate">{user.name}</span>
                <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold capitalize text-indigo-700">
                  {user.role}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <div className="hidden md:flex items-center gap-2.5">
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs"
              >
                Get Started
              </Link>
            </div>
          )}

          {!onToggleSidebar && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {mobileMenuOpen && !onToggleSidebar && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden space-y-2">
          <Link to="/jobs" className="block py-1.5 text-sm font-medium text-slate-700">
            Find Jobs
          </Link>
          <Link to="/companies" className="block py-1.5 text-sm font-medium text-slate-700">
            Companies
          </Link>
          {!user && (
            <div className="flex gap-2 pt-2">
              <Link
                to="/login"
                className="flex-1 text-center rounded-xl border border-slate-200 py-2 text-sm font-semibold"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="flex-1 text-center rounded-xl bg-indigo-600 py-2 text-sm font-semibold text-white"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
