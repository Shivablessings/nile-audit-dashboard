import React, { useMemo } from 'react';
import { ShieldCheck, TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';
import { Observation, AuditMaster, GroupPropertySummary, Hotel } from '../../types';

interface MDExecutiveSummaryProps {
  master: AuditMaster;
  observations: Observation[];
  hotelObj?: Hotel;
  activeHotel: string;
  groupProperties: GroupPropertySummary[];
}

const RAG = (rate: number) => (rate >= 95 ? 'compliant' : rate >= 80 ? 'warning' : 'critical');

export const MDExecutiveSummary: React.FC<MDExecutiveSummaryProps> = ({
  master,
  observations,
  hotelObj,
  activeHotel,
  groupProperties,
}) => {
  const totalObs = observations.length;
  const highRiskItems = observations.filter(
    (o) => o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK'
  );
  const medItems = observations.filter(
    (o) => o.risk_rating === 'MEDIUM RISK' || o.risk_rating === 'WARNING'
  );
  const compliantItems = observations.filter((o) => o.risk_rating === 'COMPLIANT');
  const complianceRate = useMemo(
    () => (totalObs ? Math.round((compliantItems.length / totalObs) * 100) : 0),
    [totalObs, compliantItems.length]
  );
  const totalLeakage = useMemo(
    () => observations.reduce((s, o) => s + (o.leakage_amount || 0), 0),
    [observations]
  );
  const rag = RAG(complianceRate);
  const RagIcon = rag === 'compliant' ? TrendingUp : rag === 'warning' ? AlertTriangle : TrendingDown;

  return (
    <div className="flex flex-col gap-5 max-w-5xl mx-auto">
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">MD / CEO Executive Summary</h2>
            <p className="text-slate-400 text-sm mt-1">
              Group-wide governance posture — exception-based view. No skill-level noise.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <RagIcon className={`w-8 h-8 ${rag === 'compliant' ? 'text-emerald-400' : rag === 'warning' ? 'text-amber-400' : 'text-rose-400'}`} />
            <span className="text-4xl font-extrabold text-white">{complianceRate}%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Checks</span>
            <span className="text-2xl font-bold text-white mt-1">{master.total_checks || totalObs}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Compliant</span>
            <span className="text-2xl font-bold text-emerald-400 mt-1">{compliantItems.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Exceptions</span>
            <span className="text-2xl font-bold text-rose-400 mt-1">{highRiskItems.length + medItems.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Revenue Exposure</span>
            <span className="text-2xl font-bold text-white mt-1">₹{(totalLeakage / 1000).toFixed(1)}k</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-3 flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-500" /> Property Roll-Up
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-700 text-xs text-slate-400">
                <th className="pb-2 font-medium">Property</th>
                <th className="pb-2 font-medium text-right">Checks</th>
                <th className="pb-2 font-medium text-right">Compliant</th>
                <th className="pb-2 font-medium text-right">Exceptions</th>
                <th className="pb-2 font-medium text-right">Exposure</th>
              </tr>
            </thead>
            <tbody>
              {(groupProperties.length > 0 ? groupProperties : [{ hotel_id: activeHotel, name: hotelObj?.name || activeHotel, obs_count: totalObs, compliant_count: compliantItems.length, total_variance: totalLeakage }]).map((prop) => (
                <tr key={prop.hotel_id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 text-slate-200 font-medium">{prop.name}</td>
                  <td className="py-3 text-right text-slate-300 font-mono text-xs">{prop.obs_count || 0}</td>
                  <td className="py-3 text-right text-right text-emerald-300 font-mono text-xs">{prop.compliant_count || 0}</td>
                  <td className="py-3 text-right text-rose-300 font-mono text-xs">
                    {(prop.obs_count || 0) - (prop.compliant_count || 0)}
                  </td>
                  <td className="py-3 text-right font-mono text-xs text-white">₹{(prop.total_variance || 0) / 1000}k</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
