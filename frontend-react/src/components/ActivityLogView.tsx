import React, { useState, useEffect, useMemo } from 'react';
import { History, Search, RefreshCw, ShieldCheck, ArrowRight, Loader2, PlayCircle } from 'lucide-react';
import { ActivityLogEntry, AuditRun } from '../types';

// Action-type → semantic color mapping per DASHBOARD_UX_REDESIGN_PROPOSAL.md §C
// Ingest=Blue(review), Sign-off=Green(compliant), Waive=Purple(waived), Escalate=Red(critical)
const ACTION_TYPE_COLORS: Record<string, { pillClasses: string; textClasses: string; borderClasses: string }> = {
  INGEST: { pillClasses: 'bg-blue-500/10', textClasses: 'text-blue-300', borderClasses: 'border-blue-500/30' },
  'SIGN-OFF': { pillClasses: 'bg-green-500/10', textClasses: 'text-green-300', borderClasses: 'border-green-500/30' },
  WAIVE: { pillClasses: 'bg-purple-500/10', textClasses: 'text-purple-300', borderClasses: 'border-purple-500/30' },
  ESCALATE: { pillClasses: 'bg-red-500/10', textClasses: 'text-red-300', borderClasses: 'border-red-500/30' },
};

const getActionTypePillClasses = (actionType: string): string => {
  const key = actionType.toUpperCase().trim();
  const match = Object.entries(ACTION_TYPE_COLORS).find(([k]) => key.includes(k));
  const color = match ? match[1] : ACTION_TYPE_COLORS.INGEST; // fallback to blue for unknown
  return `px-2 py-0.5 rounded-full text-[10px] font-bold border ${color.pillClasses} ${color.textClasses} ${color.borderClasses}`;
};

interface ActivityLogViewProps {
  activeHotel: string;
}

export const ActivityLogView: React.FC<ActivityLogViewProps> = ({ activeHotel }) => {
  const [subTab, setSubTab] = useState<'activity' | 'runs'>('activity');
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [runs, setRuns] = useState<AuditRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const fetchLogs = () => {
    setLoading(true);
    Promise.all([
      fetch(`/api/activity-log?hotel_id=${activeHotel}&limit=200`).then((r) => r.json()),
      fetch('/api/audit-runs').then((r) => r.json())
    ])
      .then(([logData, runData]) => {
        setLogs(logData.logs || []);
        setRuns(runData.runs || []);
      })
      .catch((err) => console.error('Error fetching activity log:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchLogs();
  }, [activeHotel]);

  const actionTypes = useMemo(() => {
    const s = new Set<string>();
    logs.forEach((l) => s.add(l.action_type));
    return Array.from(s);
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        l.user_name.toLowerCase().includes(q) ||
        l.user_role.toLowerCase().includes(q) ||
        l.target_entity.toLowerCase().includes(q) ||
        (l.details || '').toLowerCase().includes(q);
      const matchesType = actionFilter === 'ALL' || l.action_type === actionFilter;
      return matchesSearch && matchesType;
    });
  }, [logs, searchQuery, actionFilter]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base lg:text-lg font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-amber-400" />
            Chronological User Activity Log
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Immutable governance timeline recording every audit run, observation sign-off, upload, and threshold update
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-950/80 border border-slate-800 p-1 rounded-xl text-xs">
            <button
              onClick={() => setSubTab('activity')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                subTab === 'activity' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              User Activity ({logs.length})
            </button>
            <button
              onClick={() => setSubTab('runs')}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg font-semibold transition-all ${
                subTab === 'runs' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Audit Runs ({runs.length})</span>
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              aria-label="Search activity log"
              placeholder="Search user, target, remarks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-400 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter activity by action type"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
          >
            <option value="ALL">All Actions</option>
            {actionTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <button
            onClick={fetchLogs}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-xl border border-slate-700 text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {subTab === 'runs' ? (
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl overflow-hidden">
          <div tabIndex={0} aria-label="Audit runs table" className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Hotel</th>
                  <th className="py-3 px-4">Period & Scope</th>
                  <th className="py-3 px-4 text-center">Observations</th>
                  <th className="py-3 px-4 text-right">Variance</th>
                  <th className="py-3 px-4">Executed By</th>
                  <th className="py-3 px-4">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {runs.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">{r.created_at}</td>
                    <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">{r.hotel_id}</td>
                    <td className="py-3 px-4 text-slate-300">
                      <div>{r.audit_date_start} ({r.run_mode})</div>
                      <div className="text-[10px] text-amber-400">{r.scope_type}</div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-white">{r.total_observations_found}</td>
                    <td className="py-3 px-4 text-right font-mono text-rose-400 font-bold">₹{(r.total_leakage_found || 0).toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{r.executed_by}</td>
                    <td className="py-3 px-4 text-slate-300 max-w-md">{r.summary_findings}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl overflow-hidden">
        {loading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-slate-400 text-xs">
            <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
            <span>Loading immutable activity trail...</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            No activity log entries recorded yet for this filter. Sign off an observation or run an audit to record entries.
          </div>
        ) : (
          <div tabIndex={0} aria-label="Audit runs table" className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">User & Role</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Before → After</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {log.created_at}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-white">{log.user_name}</div>
                      <div className="text-[10px] text-amber-400">{log.user_role}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={getActionTypePillClasses(log.action_type)}>
                        {log.action_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-200 whitespace-nowrap">
                      {log.target_entity}
                    </td>
                    <td className="py-3 px-4 text-[11px] whitespace-nowrap">
                      {log.before_value || log.after_value ? (
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <span className="text-slate-400">{log.before_value || '—'}</span>
                          <ArrowRight className="w-3 h-3 text-amber-400" />
                          <span className="text-emerald-400 font-semibold">{log.after_value || '—'}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-300 max-w-md">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="bg-slate-950/90 border-t border-slate-800 px-4 py-3 text-xs text-slate-400 flex items-center justify-between">
          <span>Showing {filteredLogs.length} chronological entries</span>
          <span className="flex items-center gap-1.5 text-emerald-400 text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5" /> Tamper-Evident Append-Only Log
          </span>
        </div>
      </div>
      )}
    </div>
  );
};
