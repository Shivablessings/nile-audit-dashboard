import React, { useState, useMemo } from 'react';
import { Plus, CheckCircle2 } from 'lucide-react';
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

interface AuditorWorkpaperProgramProps {
  observations: Observation[];
  onUpdateObservation?: (id: number, patch: Partial<Observation>) => void;
  onFinalizeOpinion?: () => void;
}

export const AuditorWorkpaperProgram: React.FC<AuditorWorkpaperProgramProps> = ({
  observations,
  onFinalizeOpinion,
}) => {
  const [opinion, setOpinion] = useState<'unqualified' | 'qualified' | 'adverse' | null>(null);

  const workpapers = useMemo(() => observations.map((o, i) => ({ ...o, index: i })), [observations]);

  return (
    <div className="flex flex-col gap-4 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Audit Workpaper Program</h2>
          <p className="text-slate-400 text-sm mt-1">
            Evidence-based testing, workpaper linkage, sampling & sign-off trail.
          </p>
        </div>
        <button
          onClick={() => setOpinion(null)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs font-medium hover:bg-slate-700 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> New Workpaper
        </button>
      </div>

      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-700 bg-slate-900/50 text-xs text-slate-400 uppercase">
              <th className="py-3 px-4 font-medium">Workpaper</th>
              <th className="py-3 px-4 font-medium">Parameter</th>
              <th className="py-3 px-4 font-medium text-right">Risk</th>
              <th className="py-3 px-4 font-medium text-right">Leakage</th>
              <th className="py-3 px-4 font-medium">Evidence</th>
              <th className="py-3 px-4 font-medium">Sign-Off</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {workpapers.map((o) => (
              <tr key={o.id} className="hover:bg-slate-800/30 transition-colors group">
                <td className="py-3 px-4 text-slate-200 font-mono text-xs font-medium">
                  WP-{String(o.point_no).padStart(3, '0')}
                </td>
                <td className="py-3 px-4 text-slate-300 text-xs">{o.parameter_name}</td>
                <td className="py-3 px-4 text-right">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${STATUS_COLORS[o.risk_rating] || STATUS_COLORS.PENDING}`}>
                    {o.risk_rating}
                  </span>
                </td>
                <td className="py-3 px-4 text-right font-mono text-xs text-white">{o.leakage_amount > 0 ? `₹${o.leakage_amount}` : '—'}</td>
                <td className="py-3 px-4 text-slate-400 text-xs">{o.discrepancy_summary.slice(0, 40)}…</td>
                <td className="py-3 px-4 text-center">
                  <button
                    onClick={() => setOpinion(o.risk_rating === 'COMPLIANT' ? 'unqualified' : 'qualified')}
                    className={`w-5 h-5 rounded-full border flex items-center justify-center text-[9px] ${
                      opinion !== null
                        ? opinion === (o.risk_rating === 'COMPLIANT' ? 'unqualified' : 'qualified')
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'bg-slate-700 border-slate-600 text-slate-400'
                        : 'border-slate-600 text-slate-500 hover:bg-slate-700'
                    }`}
                    title="Set audit opinion"
                  >
                    {opinion !== null && <CheckCircle2 className="w-3 h-3" />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {opinion && (
        <div className={`rounded-xl p-4 border ${opinion === 'unqualified' ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-amber-500/30 bg-amber-500/5'}`}>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold ${opinion === 'unqualified' ? 'text-emerald-400' : 'text-amber-400'}`}>
              {opinion === 'unqualified' ? 'Unqualified Opinion' : 'Qualified Opinion'}
            </span>
            <span className="text-xs text-slate-400">ready for sign-off</span>
            <button
              onClick={onFinalizeOpinion}
              className="ml-auto px-3 py-1 rounded text-[10px] font-bold border border-current text-current hover:bg-current hover:text-white transition-colors"
            >
              Finalize Opinion
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
