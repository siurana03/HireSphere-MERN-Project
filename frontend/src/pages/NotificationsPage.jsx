import { useDispatch, useSelector } from 'react-redux';
import { Bell, CheckCheck } from 'lucide-react';
import {
  markAllNotificationsRead,
  markNotificationRead,
} from '../redux/slices/notificationsSlice';
import EmptyState from '../components/common/EmptyState';

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const { items, unreadCount } = useSelector((state) => state.notifications);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">{unreadCount} unread notification(s)</p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => dispatch(markAllNotificationsRead())}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
          >
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All caught up"
          description="Notifications about applications, interviews, and moderation updates appear here."
        />
      ) : (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {items.map((n) => (
            <div
              key={n._id}
              onClick={() => {
                if (!n.isRead) dispatch(markNotificationRead(n._id));
              }}
              className={`flex items-start justify-between gap-4 p-4 cursor-pointer hover:bg-slate-50 ${
                !n.isRead ? 'bg-indigo-50/40' : ''
              }`}
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{n.title}</p>
                <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              {!n.isRead && (
                <span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-indigo-600 shrink-0" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
