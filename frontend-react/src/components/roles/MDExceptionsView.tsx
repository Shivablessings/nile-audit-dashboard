import React, { useMemo } from 'react';
import { AlertTriangle, FileText, ShieldCheck } from 'lucide-react';
import { StatusPill } from '../StatusPill';
import { Observation, GroupPropertySummary, Hotel } from '../../types';

interface MDExceptionsViewProps {
  observations: Observation[];
  groupProperties: GroupPropertySummary[];
  activeHotel: string;
  hotelObj?: Hotel;
}

export const MDExceptionsView: React.FC<MDExceptionsViewProps> = ({
  observations,
  groupProperties,
  activeHotel,
  hotelObj,
}) => {
  const totalObs = observations.length;
  const highRisk = observations.filter((o) => o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK');
  const mediumRisk = observations.filter((o) => o.risk_rating === 'WARNING' || o.risk_rating === 'MEDIUM RISK' || o.risk_rating === 'MEDIUM-HIGH');
  const pending = observations.filter((o) => o.resolution_status === 'Pending Review' || o.resolution_status === 'Pending');
  const escalated = observations.filter((o) => o.resolution_status === 'Escalated to Corporate' || o.resolution_status === 'Escalated to Legal');
  const waived = observations.filter((o) => o.resolution_status === 'GM Rate Waiver Authorized');

  const byProperty = useMemo(() => {
    const map = new Map<string, { name: string; critical: number; high: number; medium: number; pending: number }>();
    observations.forEach((o) => {
      const existing = map.get(o.hotel_id) || { name: o.hotel_id, critical: 0, high: 0, medium: 0, pending: 0 };
      if (o.risk_rating === 'CRITICAL RISK') existing.critical++;
      else if (o.risk_rating === 'HIGH RISK') existing.high++;
      else if (o.risk_rating === 'WARNING' || o.risk_rating === 'MEDIUM RISK' || o.risk_rating === 'MEDIUM-HIGH') existing.medium++;
      if (o.resolution_status === 'Pending Review' || o.resolution_status === 'Pending') existing.pending++;
      map.set(o.hotel_id, existing);
    });
    return Array.from(map.values());
  }, [observations]);

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">MD / CEO — Exceptions Only</h2>
            <p className="text-slate-400 text-sm mt-1">
              Exception-based governance view — only items requiring MD attention.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-rose-400" />
            <span className="text-4xl font-extrabold text-white">{highRisk.length + mediumRisk.length}</span>
          </div>
        </div>

        {/* Exception KPI Row */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Observations</span>
            <span className="text-2xl font-bold text-white mt-1">{totalObs}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-rose-500/30 p-4">
            <span className="text-xs font-semibold text-rose-400 uppercase">High Risk</span>
            <span className="text-2xl font-bold text-white mt-1">{highRisk.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-amber-500/30 p-4">
            <span className="text-xs font-semibold text-amber-400 uppercase">Medium Risk</span>
            <span className="text-2xl font-bold text-white mt-1">{mediumRisk.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-yellow-500/30 p-4">
            <span className="text-xs font-semibold text-yellow-400 uppercase">Pending Justification</span>
            <span className="text-2xl font-bold text-white mt-1">{pending.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-purple-500/30 p-4">
            <span className="text-xs font-semibold text-purple-400 uppercase">Waiver Authorized</span>
            <span className="text-2xl font-bold text-white mt-1">{waived.length}</span>
          </div>
        </div>

        {/* Escalations Banner */}
        {escalated.length > 0 && (
          <div className="mt-4 rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 flex items-center gap-3">
            <ShieldCheck className="w-4 h-4 text-rose-400" />
            <div>
              <span className="text-xs font-semibold text-rose-300 uppercase">{escalated.length} escalated item(s)</span>
              <p className="text-slate-300 text-xs mt-0.5">Requires MD review — sent to Corporate or Legal.</p>
            </div>
            <button
              className="ml-auto px-3 py-1.5 rounded-lg text-xs font-bold border border-rose-500 text-rose-300 hover:bg-rose-500 hover:text-slate-950 transition-colors"
            >
              View All Escalations
            </button>
          </div>
        )}
      </div>

      {/* Property Exception Table */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="bg-slate-900/50 border-b border-slate-700 px-4 py-3">
          <h3 className="text-xs font-semibold text-slate-300 uppercase flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-slate-500" /> Property-Level Exception Roll-Up
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">Property</th>
                <th className="py-3 px-4 text-right font-medium">Critical</th>
                <th className="py-3 px-4 text-right font-medium">High Risk</th>
                <th className="py-3 px-4 text-right font-medium">Medium</th>
                <th className="py-3 px-4 text-right font-medium">Pending</th>
                <th className="py-3 px-4 text-right font-medium">Total</th>
                <th className="py-3 px-4 text-center font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {byProperty.map((prop) => {
                const total = prop.critical + prop.high + prop.medium + prop.pending;
                const riskLevel = prop.critical > 0 ? 'critical' : prop.high > 0 ? 'high' : prop.pending > 0 ? 'pending' : 'compliant';
                return (
                  <tr key={prop.name} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-slate-200 font-medium">{prop.name}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-rose-300">{prop.critical}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-orange-300">{prop.high}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-amber-300">{prop.medium}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-yellow-300">{prop.pending}</td>
                    <td className="py-3 px-4 text-right font-bold text-white">{total}</td>
                    <td className="py-3 px-4 text-center">
                      <StatusPill status={riskLevel === 'critical' ? 'Non-Compliant' : riskLevel === 'high' ? 'High Risk' : riskLevel === 'pending' ? 'Pending Review' : 'Compliant'} showIcon={false} />
                    </td>
                  </tr>
                );
              })}
              {byProperty.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                    No exception data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MD Decision Panel */}
      {escalated.length > 0 || pending.length > 0 && (
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase mb-3 flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-500" /> MD Decision Required
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {escalated.length > 0 && (
              <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30">
                <span className="text-xs font-semibold text-rose-400 block mb-1">Escalations</span>
                <span className="text-xl font-bold text-white block">{escalated.length}</span>
                <span className="text-xs text-slate-400 mt-1">Sent to Corporate / Legal</span>
              </div>
            )}
            {pending.length > 0 && (
              <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                <span className="text-xs font-semibold text-yellow-400 block mb-1">Pending Justification</span>
                <span className="text-xl font-bold text-white block">{pending.length}</span>
                <span className="text-xs text-slate-400 mt-1">Awaiting GM waiver / HOD response</span>
              </div>
            )}
            <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
              <span className="text-xs font-semibold text-amber-400 block mb-1">Decision Cycle</span>
              <span className="text-xl font-bold text-white block">48h</span>
              <span className="text-xs text-slate-400 mt-1">MD review SLA</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MDExceptionsView;
