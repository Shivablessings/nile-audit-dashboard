import React, { useMemo } from 'react';
import { CheckCircle2, Clock, FileText, AlertCircle } from 'lucide-react';
import { Observation } from '../../types';

const STATUS_COLORS: Record<string, string> = {
  COMPLIANT: 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10',
  'HIGH RISK': 'border-rose-500/30 text-rose-300 bg-rose-500/10',
  'CRITICAL RISK': 'border-rose-500/30 text-rose-300 bg-rose-500/10',
  'MEDIUM RISK': 'border-amber-500/30 text-amber-300 bg-amber-500/10',
  WARNING: 'border-amber-500/30 text-amber-300 bg-amber-500/10',
  'MEDIUM-HIGH': 'border-orange-500/30 text-orange-300 bg-orange-500/10',
  PENDING: 'border-slate-500/30 text-slate-300 bg-slate-500/10',
};

const QUICK_RESOLVE_TEMPLATES = [
  { label: 'Billed in Opera PMS - Resolved', status: 'Billed in Opera PMS - Resolved' },
  { label: 'GM Rate Waiver Authorized', status: 'GM Rate Waiver Authorized' },
  { label: 'Action Remarks Added & Verified', status: 'Action Remarks Added & Verified' },
  { label: 'Pending Recovery', status: 'Pending Recovery' },
];

interface HODMyWorkQueueProps {
  observations: Observation[];
  onUpdateObservation?: (id: number, patch: Partial<Observation>) => void;
}

export const HODMyWorkQueue: React.FC<HODMyWorkQueueProps> = ({ observations, onUpdateObservation }) => {
  const myItems = useMemo(
    () => observations.filter((o) => o.risk_rating !== 'COMPLIANT'),
    [observations]
  );
  const total = myItems.length;
  const highRisk = myItems.filter((o) => o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK').length;
  const pending = myItems.filter((o) => o.risk_rating === 'WARNING' || o.risk_rating === 'MEDIUM RISK' || o.risk_rating === 'MEDIUM-HIGH').length;

  return (
    <div className="flex flex-col gap-4 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">My Work Queue</h2>
          <p className="text-slate-400 text-sm mt-1">HOD-owned observations — delegate, resolve, and sign off.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${total > 0 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`} />
          <span className="text-xs font-medium text-slate-300">{total} open items</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
          <span className="text-xs font-semibold text-slate-400 uppercase">Open Items</span>
          <span className="text-2xl font-bold text-white mt-1">{total}</span>
        </div>
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
          <span className="text-xs font-semibold text-slate-400 uppercase">High Risk</span>
          <span className="text-2xl font-bold text-rose-400 mt-1">{highRisk}</span>
        </div>
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
          <span className="text-xs font-semibold text-slate-400 uppercase">Pending</span>
          <span className="text-2xl font-bold text-amber-400 mt-1">{pending}</span>
        </div>
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
          <span className="text-xs font-semibold text-slate-400 uppercase">Resolved</span>
          <span className="text-2xl font-bold text-emerald-400 mt-1">
            {observations.filter((o) => o.risk_rating === 'COMPLIANT').length}
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-700 bg-slate-900/50 text-xs text-slate-400 uppercase">
              <th className="py-3 px-4 font-medium">Item</th>
              <th className="py-3 px-4 font-medium">Parameter</th>
              <th className="py-3 px-4 font-medium text-right">Risk</th>
              <th className="py-3 px-4 font-medium text-right">Leakage</th>
              <th className="py-3 px-4 font-medium">Action</th>
              <th className="py-3 px-4 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {myItems.map((o) => (
              <tr key={o.id} className="hover:bg-slate-800/30 transition-colors group">
                <td className="py-3 px-4 text-slate-200 font-mono text-xs font-medium">#{o.point_no}</td>
                <td className="py-3 px-4 text-slate-300 text-xs">{o.parameter_name}</td>
                <td className="py-3 px-4 text-right">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${STATUS_COLORS[o.risk_rating] || STATUS_COLORS.PENDING}`}>
                    {o.risk_rating}
                  </span>
                </td>
                <td className="py-3 px-4 text-right font-mono text-xs text-white">{o.leakage_amount > 0 ? `₹${o.leakage_amount}` : '—'}</td>
                <td className="py-3 px-4">
                  <div className="flex flex-col gap-1.5">
                    {QUICK_RESOLVE_TEMPLATES.map((tmpl) => (
                      <button
                        key={tmpl.label}
                        onClick={() => onUpdateObservation?.(o.id, { resolution_status: tmpl.status, action_remarks: `HOD Quick Resolve: ${tmpl.label}` })}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {tmpl.label}
                      </button>
                    ))}
                  </div>
                </td>
                <td className="py-3 px-4 text-right">
                  <span className="text-xs font-mono text-slate-400">Open</span>
                </td>
              </tr>
            ))}
            {myItems.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                  No open items — queue is clear.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
