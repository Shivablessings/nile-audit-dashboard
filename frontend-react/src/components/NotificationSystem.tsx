import React, { useState, useCallback } from 'react';
import { Bell, X, ShieldCheck, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';

export type NotificationType = 'info' | 'success' | 'warning' | 'error' | 'waiver';

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

interface NotificationSystemProps {
  notificationsCount?: number;
  onNotificationsClick?: () => void;
}

const NOTIFICATION_TYPES: Record<NotificationType, { color: string; bg: string; icon: React.ReactNode; label: string }> = {
  info: { color: 'text-blue-400', bg: 'bg-blue-500/10', icon: <ShieldCheck className="w-4 h-4" />, label: 'Info' },
  success: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', icon: <CheckCircle2 className="w-4 h-4" />, label: 'Success' },
  warning: { color: 'text-amber-400', bg: 'bg-amber-500/10', icon: <AlertTriangle className="w-4 h-4" />, label: 'Warning' },
  error: { color: 'text-rose-400', bg: 'bg-rose-500/10', icon: <AlertTriangle className="w-4 h-4" />, label: 'Error' },
  waiver: { color: 'text-purple-400', bg: 'bg-purple-500/10', icon: <ShieldCheck className="w-4 h-4" />, label: 'Waiver' },
};

export const NotificationSystem: React.FC<NotificationSystemProps> = ({
  notificationsCount = 0,
  onNotificationsClick,
}) => {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});

  const baseNotifications: Notification[] = React.useMemo(() => [
    {
      id: 'n-1',
      type: 'waiver',
      title: 'Waiver Requires GM Authorization',
      message: '2 rate-waiver requests pending review at Radisson Blu Kandla',
      timestamp: '2 min ago',
      read: false,
    },
    {
      id: 'n-2',
      type: 'success',
      title: 'Audit Pipeline Completed',
      message: '48 checks completed at Hyatt Place Haridwar — 100% compliant',
      timestamp: '14 min ago',
      read: false,
    },
    {
      id: 'n-3',
      type: 'warning',
      title: 'HOD Queue Alert',
      message: '3 overdue Quick Resolve items awaiting FOM action',
      timestamp: '45 min ago',
      read: true,
    },
  ], []);

  const notifications = React.useMemo(
    () => baseNotifications.map((n) => ({ ...n, read: n.read || !!readIds[n.id] })),
    [baseNotifications, readIds]
  );

  const unreadCount = notifications.filter(n => !n.read).length + notificationsCount;

  const markRead = (id: string) => {
    setReadIds(prev => ({ ...prev, [id]: true }));
  };

  const markAllRead = () => {
    const next: Record<string, boolean> = {};
    baseNotifications.forEach(n => { next[n.id] = true; });
    setReadIds(next);
  };

  return (
    <>
      {/* TopBar Bell Button (inline in parent via props) */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => { setOpen(!open); onNotificationsClick?.(); }}
          className="relative p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-rose-500 border-2 border-slate-950" />
          )}
        </button>

        {/* Dropdown Panel */}
        <div
          className={`absolute top-10 right-0 mt-2 w-72 rounded-xl border border-slate-700 bg-slate-950 shadow-2xl p-2 z-50 ${open ? 'opacity-100 scale-100 pointer-events-auto' : 'opacity-0 scale-95 pointer-events-none hidden'}`}
          style={{ transition: 'all 0.2s ease' }}
          aria-hidden={!open ? 'true' : undefined}
        >
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800 mb-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Notifications ({unreadCount} new)</h3>
            <button
              onClick={markAllRead}
              className="text-[10px] text-slate-400 hover:text-white"
            >
              Mark all read
            </button>
          </div>
          <div className="max-h-60 overflow-y-auto pr-1 space-y-1">
            {notifications.length === 0 && (
              <div className="px-3 py-4 text-center text-xs text-slate-500">No new notifications</div>
            )}
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => markRead(n.id)}
                className={`flex items-center gap-2.5 p-2.5 rounded-lg cursor-pointer transition-colors ${
                  n.read ? 'bg-slate-900/40 hover:bg-slate-800' : 'bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/20'
                }`}
              >
                <div className={`flex-shrink-0 w-7 h-7 rounded-md flex items-center justify-center ${NOTIFICATION_TYPES[n.type].bg}`}>
                  {NOTIFICATION_TYPES[n.type].icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`flex items-center gap-1 text-[10px] font-semibold mb-0.5 ${NOTIFICATION_TYPES[n.type].color}`}>
                    {NOTIFICATION_TYPES[n.type].label}
                  </div>
                  <div className="text-xs font-medium text-slate-200 leading-snug">{n.title}</div>
                  <div className="text-[10px] text-slate-500 truncate leading-none">{n.message}</div>
                </div>
                <div className="text-[10px] text-slate-600">{n.timestamp}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default NotificationSystem;
