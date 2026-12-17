import React, { useState } from 'react';
import { Gavel, ShieldCheck, FileText, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Observation } from '../../types';

interface AuditorOpinionProps {
  observations: Observation[];
}

export const AuditorOpinion: React.FC<AuditorOpinionProps> = ({ observations }) => {
  const [opinion, setOpinion] = useState<'unqualified' | 'qualified' | 'adverse' | 'disclaimer' | null>(null);
  const [basis, setBasis] = useState('');

  const totalObs = observations.length;
  const compliantCount = observations.filter((o) => o.risk_rating === 'COMPLIANT').length;
  const nonCompliant = observations.filter((o) => o.risk_rating !== 'COMPLIANT');
  const complianceRate = totalObs > 0 ? Math.round((compliantCount / totalObs) * 100) : 100;
  const totalLeakage = observations.reduce((s, o) => s + (o.leakage_amount || 0), 0);

  const opinionConfig: Record<string, { label: string; color: string; bg: string; border: string; icon: React.ReactNode }> = {
    unqualified: { label: 'Unqualified Opinion', color: 'text-emerald-400', bg: 'bg-emerald-500/5', border: 'border-emerald-500/30', icon: <CheckCircle2 className="w-5 h-5 text-emerald-400" /> },
    qualified: { label: 'Qualified Opinion', color: 'text-amber-400', bg: 'bg-amber-500/5', border: 'border-amber-500/30', icon: <AlertTriangle className="w-5 h-5 text-amber-400" /> },
    adverse: { label: 'Adverse Opinion', color: 'text-rose-400', bg: 'bg-rose-500/5', border: 'border-rose-500/30', icon: <ShieldCheck className="w-5 h-5 text-rose-400" /> },
    disclaimer: { label: 'Disclaimer of Opinion', color: 'text-slate-400', bg: 'bg-slate-500/5', border: 'border-slate-500/30', icon: <FileText className="w-5 h-5 text-slate-400" /> },
  };

  const handleSetOpinion = (type: 'unqualified' | 'qualified' | 'adverse' | 'disclaimer') => {
    setOpinion(type);
    if (!basis) {
      setBasis(`Except for ${nonCompliant.length} non-compliant item(s) totaling ₹${(totalLeakage / 1000).toFixed(1)}k in revenue exposure, the financial statements present fairly, in all material respects, the financial position of the property.`);
    }
  };

  return (
    <div className="flex flex-col gap-5 max-w-5xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Auditor — Audit Opinion</h2>
            <p className="text-slate-400 text-sm mt-1">
              Draft and finalize audit opinion (Unqualified / Qualified / Adverse / Disclaimer) for board sign-off.
            </p>
          </div>
          <div className={`flex items-center gap-3 p-4 rounded-xl ${opinion ? opinionConfig[opinion].bg : 'bg-slate-800/50'} ${opinion ? opinionConfig[opinion].border : 'border-slate-700'}`}>
            {opinion ? opinionConfig[opinion].icon : <Gavel className="w-8 h-8 text-slate-500" />}
            <div>
              <span className={`text-xs font-semibold ${opinion ? opinionConfig[opinion].color : 'text-slate-400'} uppercase`}>
                {opinion ? opinionConfig[opinion].label : 'DRAFT OPINION'}
              </span>
              <span className={`text-2xl font-bold ${opinion ? opinionConfig[opinion].color : 'text-white'} mt-1`}>
                {complianceRate}%
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Checks</span>
            <span className="text-2xl font-bold text-white mt-1">{totalObs}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-emerald-500/30 p-4">
            <span className="text-xs font-semibold text-emerald-400 uppercase">Compliant</span>
            <span className="text-2xl font-bold text-white mt-1">{compliantCount}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-rose-500/30 p-4">
            <span className="text-xs font-semibold text-rose-400 uppercase">Non-Compliant</span>
            <span className="text-2xl font-bold text-white mt-1">{nonCompliant.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Revenue Exposure</span>
            <span className="text-2xl font-bold text-white mt-1">₹{(totalLeakage / 1000).toFixed(1)}k</span>
          </div>
        </div>
      </div>

      {/* Opinion Selection */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4">Select Audit Opinion</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {['unqualified', 'qualified', 'adverse', 'disclaimer'].map((key) => {
            const cfg = opinionConfig[key];
            const isSelected = opinion === key;
            return (
              <button
                key={key}
                onClick={() => handleSetOpinion(key as any)}
                className={`p-4 rounded-xl border transition-all flex flex-col items-center gap-2 ${
                  isSelected
                    ? `${cfg.border} bg-slate-900/50 ${cfg.color.replace('text-', 'bg-')}/10 shadow`
                    : 'border-slate-700/50 hover:border-slate-500 hover:bg-slate-800/80'
                }`}
              >
                {cfg.icon}
                <span className={`text-xs font-bold ${isSelected ? cfg.color : 'text-slate-400'}`}>{cfg.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Opinion Basis Draft */}
      {opinion && (
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase mb-3 flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-slate-500" /> Opinion Basis Draft
          </h3>
          <textarea
            value={basis}
            onChange={(e) => setBasis(e.target.value)}
            rows={4}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-amber-500 focus:outline-none resize-none mb-3"
            placeholder="Basis for opinion (e.g., 'Except for F&B open checks (₹12.3L unposted)...')"
          ></textarea>
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-400">
              Based on {totalObs} checks • {complianceRate}% compliant • ₹{(totalLeakage / 1000).toFixed(1)}k exposure
            </div>
            <button
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-emerald-700 text-white text-xs font-bold shadow-lg shadow-emerald-500/20 hover:from-emerald-500 hover:to-emerald-600 transition-colors"
            >
              Finalize & Sign Opinion
            </button>
          </div>
        </div>
      )}

      {/* Non-Compliant Items Detail */}
      {nonCompliant.length > 0 && (
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
          <div className="bg-slate-900/50 border-b border-slate-700 px-4 py-3">
            <h3 className="text-xs font-semibold text-slate-300 uppercase flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Items Forming Basis for Opinion ({nonCompliant.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                  <th className="py-3 px-4 font-medium">Property</th>
                  <th className="py-3 px-4 font-medium">Parameter</th>
                  <th className="py-3 px-4 text-right font-medium">Risk</th>
                  <th className="py-3 px-4 text-right font-medium">Leakage</th>
                  <th className="py-3 px-4 text-center font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {nonCompliant.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-slate-200 font-mono text-xs">{o.hotel_id}</td>
                    <td className="py-3 px-4 text-slate-300 text-xs">{o.parameter_name}</td>
                    <td className="py-3 px-4 text-right">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${o.risk_rating === 'CRITICAL RISK' ? 'border-rose-500/30 text-rose-300 bg-rose-500/10' : o.risk_rating === 'HIGH RISK' ? 'border-orange-500/30 text-orange-300 bg-orange-500/10' : 'border-amber-500/30 text-amber-300 bg-amber-500/10'}`}>
                        {o.risk_rating}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-white">{o.leakage_amount > 0 ? `₹${o.leakage_amount}` : '—'}</td>
                    <td className="py-3 px-4 text-center text-slate-400 text-xs">{o.resolution_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditorOpinion;
