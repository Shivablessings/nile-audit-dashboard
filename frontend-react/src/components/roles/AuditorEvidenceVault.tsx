import React, { useState } from 'react';
import { Shield, Upload, FileText, Search, Eye, Download, CheckCircle2 } from 'lucide-react';
import { Observation } from '../../types';
import { StatusPill } from '../StatusPill';

interface AuditorEvidenceVaultProps {
  observations: Observation[];
}

export const AuditorEvidenceVault: React.FC<AuditorEvidenceVaultProps> = ({ observations }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const evidenceItems = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return observations.filter((o) =>
      !q ||
      o.parameter_name.toLowerCase().includes(q) ||
      o.discrepancy_summary.toLowerCase().includes(q) ||
      o.hotel_id.toLowerCase().includes(q)
    );
  }, [observations, searchQuery]);

  const totalEvidence = evidenceItems.length;
  const withEvidence = evidenceItems.filter((o) => (o.action_remarks || '').length > 0).length;
  const withoutEvidence = totalEvidence - withEvidence;

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Auditor — Evidence Vault</h2>
            <p className="text-slate-400 text-sm mt-1">
              Centralized evidence repository for audit workpapers. Drag-drop, preview, and link to observations.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-emerald-400" />
            <span className="text-4xl font-extrabold text-white">{totalEvidence}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Evidence Items</span>
            <span className="text-2xl font-bold text-white mt-1">{totalEvidence}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-emerald-500/30 p-4">
            <span className="text-xs font-semibold text-emerald-400 uppercase">With Evidence</span>
            <span className="text-2xl font-bold text-white mt-1">{withEvidence}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-amber-500/30 p-4">
            <span className="text-xs font-semibold text-amber-400 uppercase">Missing Evidence</span>
            <span className="text-2xl font-bold text-white mt-1">{withoutEvidence}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Coverage</span>
            <span className="text-2xl font-bold text-white mt-1">{totalEvidence ? Math.round((withEvidence / totalEvidence) * 100) : 0}%</span>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative w-full sm:w-80">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search evidence by parameter, hotel, or remarks..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-400 focus:outline-none"
        />
      </div>

      {/* Evidence Grid */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">Workpaper</th>
                <th className="py-3 px-4 font-medium">Parameter</th>
                <th className="py-3 px-4 font-medium">Evidence File</th>
                <th className="py-3 px-4 text-right font-medium">Risk</th>
                <th className="py-3 px-4 text-center font-medium">Status</th>
                <th className="py-3 px-4 text-center font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {evidenceItems.map((o) => {
                const hasEvidence = (o.action_remarks || '').length > 0;
                return (
                  <tr key={o.id} className="hover:bg-slate-800/30 transition-colors group">
                    <td className="py-3 px-4 text-slate-200 font-mono text-xs font-medium">WP-{String(o.point_no).padStart(3, '0')}</td>
                    <td className="py-3 px-4 text-slate-300 text-xs">{o.parameter_name}</td>
                    <td className="py-3 px-4 text-slate-400 text-xs">
                      {hasEvidence ? <span className="flex items-center gap-1"><FileText className="w-3 h-3 text-emerald-400" /> {o.action_remarks.slice(0, 30)}…</span> : <span className="text-slate-500">No evidence attached</span>}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${o.risk_rating === 'CRITICAL RISK' ? 'border-rose-500/30 text-rose-300 bg-rose-500/10' : o.risk_rating === 'HIGH RISK' ? 'border-orange-500/30 text-orange-300 bg-orange-500/10' : 'border-amber-500/30 text-amber-300 bg-amber-500/10'}`}>
                        {o.risk_rating}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${hasEvidence ? 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10' : 'border-amber-500/30 text-amber-300 bg-amber-500/10'}`}>
                        {hasEvidence ? (
  <>
    <CheckCircle2 className="w-3 h-3" /> Attached
  </>
) : (
  <>
    <Eye className="w-3 h-3" /> Missing
  </>
)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {hasEvidence ? (
                          <button
                            className="px-2.5 py-1 rounded-lg text-[9px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors"
                            title="Download Evidence"
                          >
                            <Download className="w-3 h-3" />
                          </button>
                        ) : (
                          <button
                            className="px-2.5 py-1 rounded-lg text-[9px] font-medium bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
                            title="Attach Evidence"
                          >
                            <Upload className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          className="px-2.5 py-1 rounded-lg text-[9px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors"
                          title="Preview"
                        >
                          <Eye className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {evidenceItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    No evidence items matching your search.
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

export default AuditorEvidenceVault;
