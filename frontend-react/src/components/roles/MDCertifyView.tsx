import React, { useState, useMemo } from 'react';
import { ShieldCheck, FileText, Download, Users } from 'lucide-react';
import { Observation, GroupPropertySummary } from '../../types';
import { StatusPill } from '../StatusPill';

interface MDCertifyViewProps {
  observations: Observation[];
  groupProperties: GroupPropertySummary[];
  activeHotel: string;
}

export const MDCertifyView: React.FC<MDCertifyViewProps> = ({
  observations,
  groupProperties,
  activeHotel,
}) => {
  const [certified, setCertified] = useState(false);

  const totalObs = observations.length;
  const compliantCount = observations.filter((o) => o.risk_rating === 'COMPLIANT').length;
  const complianceRate = totalObs > 0 ? Math.round((compliantCount / totalObs) * 100) : 100;
  const nonCompliant = observations.filter((o) => o.risk_rating !== 'COMPLIANT');
  const totalLeakage = observations.reduce((s, o) => s + (o.leakage_amount || 0), 0);

  const handleCertify = () => {
    setCertified(true);
    setTimeout(() => setCertified(false), 3000);
  };

  return (
    <div className="flex flex-col gap-5 max-w-5xl mx-auto">
      {/* Certification Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">MD / CEO — Certify Compliance</h2>
            <p className="text-slate-400 text-sm mt-1">
              One-click board-level compliance certification. Generates signed board package.
            </p>
          </div>
          <div className={`flex items-center gap-3 p-4 rounded-xl ${certified ? 'bg-emerald-500/20 border border-emerald-500/30' : 'bg-slate-800/50 border border-slate-700'}`}>
            <ShieldCheck className={`w-8 h-8 ${certified ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
            <div>
              <span className={`text-xs font-semibold ${certified ? 'text-emerald-400' : 'text-slate-400'} uppercase`}>
                {certified ? 'CERTIFIED' : 'PENDING CERTIFICATION'}
              </span>
              <span className={`text-2xl font-bold ${certified ? 'text-emerald-400' : 'text-white'} mt-1`}>
                {complianceRate}%
              </span>
            </div>
          </div>
        </div>

        {/* Certification Metrics */}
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

        {/* Certification Action */}
        <div className="mt-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium ${certified ? 'text-emerald-400' : 'text-slate-400'}`}>
              {certified ? '✓ Board certification issued — signed package ready for download.' : 'Non-compliant items must be resolved or waived before certification.'}
            </span>
          </div>
          <button
            onClick={handleCertify}
            disabled={certified || nonCompliant.length > 0}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
              certified || nonCompliant.length > 0
                ? 'bg-slate-700 border border-slate-600 text-slate-500 cursor-not-allowed opacity-60'
                : 'bg-emerald-500 border border-emerald-500/30 text-slate-950 hover:bg-emerald-400 hover:scale-[1.02] shadow-lg shadow-emerald-500/20'
            }`}
            title={nonCompliant.length > 0 ? 'Resolve or waive non-compliant items before certifying' : 'Issue board compliance certification'}
          >
            <ShieldCheck className={`w-4 h-4 ${certified ? 'text-white' : 'text-slate-950'}`} />
            <span>{certified ? 'Certified' : 'Certify Group Compliance'}</span>
          </button>
        </div>
      </div>

      {/* Non-Compliant Items Requiring Certification Decision */}
      {nonCompliant.length > 0 && (
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
          <div className="bg-slate-900/50 border-b border-slate-700 px-4 py-3">
            <h3 className="text-xs font-semibold text-slate-300 uppercase flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Items Blocking Certification ({nonCompliant.length})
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
                  <th className="py-3 px-4 text-center font-medium">Required Action</th>
                  <th className="py-3 px-4 text-center font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {nonCompliant.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-slate-200 font-mono text-xs font-medium">{o.hotel_id}</td>
                    <td className="py-3 px-4 text-slate-300 text-xs">{o.parameter_name}</td>
                    <td className="py-3 px-4 text-right">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${o.risk_rating === 'CRITICAL RISK' ? 'border-rose-500/30 text-rose-300 bg-rose-500/10' : o.risk_rating === 'HIGH RISK' ? 'border-orange-500/30 text-orange-300 bg-orange-500/10' : 'border-amber-500/30 text-amber-300 bg-amber-500/10'}`}>
                        {o.risk_rating}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-white">{o.leakage_amount > 0 ? `₹${o.leakage_amount}` : '—'}</td>
                    <td className="py-3 px-4 text-center">
                      <button className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors">
                        <ShieldCheck className="w-3 h-3" />
                        {o.resolution_status === 'GM Rate Waiver Authorized' ? 'Approve Waiver' : 'Resolve'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <StatusPill status={o.resolution_status} riskRating={o.risk_rating} showIcon={false} className="text-[10px]" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Board Pack Preview */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-slate-400 uppercase flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-slate-500" /> Board Pack Preview
          </h3>
          <span className="text-[10px] text-slate-500 font-mono">Nile Hospitality Group • {activeHotel === 'all' ? 'All Properties' : activeHotel}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800/80">
            <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">Executive Summary</span>
            <span className="text-sm font-semibold text-slate-200">{complianceRate}% compliant across {totalObs} checks</span>
            <span className="text-[10px] text-slate-500 mt-1">Revenue exposure: ₹{(totalLeakage / 1000).toFixed(1)}k</span>
          </div>
          <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800/80">
            <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">Waiver & Resolution Trail</span>
            <span className="text-sm font-semibold text-slate-200">{nonCompliant.length} items require MD decision</span>
            <span className="text-[10px] text-slate-500 mt-1">GM waiver authorizations tracked</span>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs font-medium hover:bg-slate-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Download PDF Board Pack
          </button>
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs font-medium hover:bg-slate-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Download Excel Pack
          </button>
        </div>
      </div>
    </div>
  );
};

export default MDCertifyView;
