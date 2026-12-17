import React, { useState, useMemo } from 'react';
import { FolderOpen, ClipboardList, FileText, CheckCircle2, ShieldCheck, Gavel, Calculator, Clock } from 'lucide-react';
import { Observation } from '../../types';
import { StatusPill } from '../StatusPill';

interface AuditorWorkpapersProps {
  observations: Observation[];
}

export const AuditorWorkpapers: React.FC<AuditorWorkpapersProps> = ({ observations }) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'wip' | 'done'>('all');

  const workpapers = useMemo(() => {
    return observations.map((o, i) => ({
      ...o,
      wpId: `WP-${String(o.point_no).padStart(3, '0')}`,
      samplingStatus: i % 3 === 0 ? 'done' : i % 3 === 1 ? 'wip' : 'todo',
    }));
  }, [observations]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return workpapers;
    return workpapers.filter((w) => w.samplingStatus === statusFilter);
  }, [workpapers, statusFilter]);

  const total = workpapers.length;
  const doneCount = workpapers.filter((w) => w.samplingStatus === 'done').length;
  const wipCount = workpapers.filter((w) => w.samplingStatus === 'wip').length;
  const todoCount = workpapers.filter((w) => w.samplingStatus === 'todo').length;

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Auditor — Workpapers</h2>
            <p className="text-slate-400 text-sm mt-1">
              Evidence-based testing, workpaper linkage, sampling & sign-off trail. ICAI/USALI compliant.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <FolderOpen className="w-8 h-8 text-blue-400" />
            <span className="text-4xl font-extrabold text-white">{total}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Workpapers</span>
            <span className="text-2xl font-bold text-white mt-1">{total}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-emerald-500/30 p-4">
            <span className="text-xs font-semibold text-emerald-400 uppercase">Completed</span>
            <span className="text-2xl font-bold text-white mt-1">{doneCount}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-amber-500/30 p-4">
            <span className="text-xs font-semibold text-amber-400 uppercase">In Progress</span>
            <span className="text-2xl font-bold text-white mt-1">{wipCount}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">To Do</span>
            <span className="text-2xl font-bold text-white mt-1">{todoCount}</span>
          </div>
        </div>
      </div>

      {/* Status Filter Chips */}
      <div className="flex gap-2 mb-4">
        {['all', 'todo', 'wip', 'done'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              statusFilter === s
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                : 'bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700'
            }`}
          >
            {s === 'all' ? 'All' : s === 'todo' ? 'Todo' : s === 'wip' ? 'WIP' : 'Done'}
          </button>
        ))}
      </div>

      {/* Workpapers Table */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">Workpaper</th>
                <th className="py-3 px-4 font-medium">Module / Parameter</th>
                <th className="py-3 px-4 text-right font-medium">Sample Size</th>
                <th className="py-3 px-4 text-right font-medium">Risk</th>
                <th className="py-3 px-4 text-right font-medium">Leakage</th>
                <th className="py-3 px-4 text-center font-medium">Status</th>
                <th className="py-3 px-4 text-center font-medium">Evidence</th>
                <th className="py-3 px-4 text-center font-medium">Sign-Off</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filtered.map((w) => (
                <tr key={w.id} className="hover:bg-slate-800/30 transition-colors group">
                  <td className="py-3 px-4 text-slate-200 font-mono text-xs font-medium">{w.wpId}</td>
                  <td className="py-3 px-4 text-slate-300 text-xs">{w.parameter_name}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-white">{w.sample_size || '100%'}</td>
                  <td className="py-3 px-4 text-right">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${w.risk_rating === 'CRITICAL RISK' ? 'border-rose-500/30 text-rose-300 bg-rose-500/10' : w.risk_rating === 'HIGH RISK' ? 'border-orange-500/30 text-orange-300 bg-orange-500/10' : 'border-amber-500/30 text-amber-300 bg-amber-500/10'}`}>
                      {w.risk_rating}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-white">{w.leakage_amount > 0 ? `₹${w.leakage_amount}` : '—'}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${w.samplingStatus === 'done' ? 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10' : w.samplingStatus === 'wip' ? 'border-amber-500/30 text-amber-300 bg-amber-500/10' : 'border-slate-500/30 text-slate-400 bg-slate-500/10'}`}>
                      {w.samplingStatus === 'done' ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : w.samplingStatus === 'wip' ? <Clock className="w-3 h-3 text-amber-400" /> : <ShieldCheck className="w-3 h-3 text-slate-500" />} {w.samplingStatus.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors group-hover:opacity-100 opacity-70"
                      title="View Evidence"
                    >
                      <FileText className="w-3 h-3" />
                    </button>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      className={`w-5 h-5 rounded-full border flex items-center justify-center text-[9px] transition-colors ${
                        w.samplingStatus === 'done' ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-600 text-slate-500 hover:bg-slate-700 hover:text-white'
                      }`}
                      title="Set Audit Opinion"
                    >
                      {w.samplingStatus === 'done' && <CheckCircle2 className="w-3 h-3" />}
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 text-xs">
                    No workpapers matching this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AuditorWorkpapers;
