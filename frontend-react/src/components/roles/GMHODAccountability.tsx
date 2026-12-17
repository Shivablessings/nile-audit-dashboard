import React, { useMemo } from 'react';
import { Users, Key, Bell, AlertTriangle } from 'lucide-react';
import { Observation } from '../../types';
import { StatusPill } from '../StatusPill';

interface GMHODAccountabilityProps {
  observations: Observation[];
  activeHotel: string;
}

export const GMHODAccountability: React.FC<GMHODAccountabilityProps> = ({
  observations,
  activeHotel,
}) => {
  const hodMap = useMemo(() => {
    const map = new Map<string, {
      name: string;
      total: number;
      open: number;
      highRisk: number;
      overdue: number;
      lastAction?: string;
    }>();
    observations.forEach((o) => {
      const hod = o.responsible_hod || 'Unassigned';
      const existing = map.get(hod) || { name: hod, total: 0, open: 0, highRisk: 0, overdue: 0 };
      existing.total++;
      if (o.risk_rating !== 'COMPLIANT') existing.open++;
      if (o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK') existing.highRisk++;
      if (o.resolution_status === 'Pending Review' || o.resolution_status === 'Pending') existing.overdue++;
      map.set(hod, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.open - a.open);
  }, [observations]);

  const totalOpen = observations.filter((o) => o.risk_rating !== 'COMPLIANT').length;
  const totalHighRisk = observations.filter((o) => o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK').length;

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto">
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">GM — HOD Accountability</h2>
            <p className="text-slate-400 text-sm mt-1">
              Property-scoped delegation — track each HOD's open items, risk exposure, and overdue items.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Users className="w-8 h-8 text-amber-400" />
            <span className="text-4xl font-extrabold text-white">{hodMap.size}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total HODs</span>
            <span className="text-2xl font-bold text-white mt-1">{hodMap.size}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-amber-500/30 p-4">
            <span className="text-xs font-semibold text-amber-400 uppercase">Open Items</span>
            <span className="text-2xl font-bold text-white mt-1">{totalOpen}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-rose-500/30 p-4">
            <span className="text-xs font-semibold text-rose-400 uppercase">High Risk</span>
            <span className="text-2xl font-bold text-white mt-1">{totalHighRisk}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-yellow-500/30 p-4">
            <span className="text-xs font-semibold text-yellow-400 uppercase">Overdue</span>
            <span className="text-2xl font-bold text-white mt-1">{hodMap.reduce((s, h) => s + h.overdue, 0)}</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="bg-slate-900/50 border-b border-slate-700 px-4 py-3">
          <h3 className="text-xs font-semibold text-slate-300 uppercase flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-slate-500" /> HOD Ownership Matrix
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">HOD</th>
                <th className="py-3 px-4 text-right font-medium">Total Items</th>
                <th className="py-3 px-4 text-right font-medium">Open</th>
                <th className="py-3 px-4 text-right font-medium">High Risk</th>
                <th className="py-3 px-4 text-right font-medium">Overdue</th>
                <th className="py-3 px-4 text-center font-medium">Capacity</th>
                <th className="py-3 px-4 text-center font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {hodMap.map((hod) => {
                const loadPct = Math.min(100, Math.round((hod.open / Math.max(hod.total, 1)) * 100));
                const barClass = loadPct > 80 ? 'bg-rose-500 text-white' : loadPct > 50 ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500 text-white';
                return (
                  <tr key={hod.name} className="hover:bg-slate-800/30 transition-colors group">
                    <td className="py-3 px-4 text-slate-200 font-medium">{hod.name}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-300">{hod.total}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-bold text-white">{hod.open}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs {hod.highRisk > 0 ? 'text-rose-400' : 'text-slate-400'}">{hod.highRisk}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs {hod.overdue > 0 ? 'text-amber-400' : 'text-slate-400'}">{hod.overdue}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="w-16 bg-slate-950/50 rounded-full overflow-hidden border border-slate-700">
                        <div className={`h-full text-xs font-bold text-center ${barClass}`} style={{ width: `${loadPct}%` }}>
                          {loadPct}%
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors group-hover:opacity-100 opacity-70"
                        title={`Message ${hod.name}`}
                      >
                        <Bell className="w-3 h-3" />
                        {hod.open > 0 ? 'Reminder' : 'OK'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {hodMap.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                    No HOD accountability data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-3 flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> HODs Needing Attention
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {hodMap.filter((h) => h.highRisk > 0 || h.overdue > 0).map((hod) => (
            <div key={hod.name} className="p-4 rounded-lg bg-slate-900 border border-slate-700/80">
              <div className="flex items-start justify-between mb-2">
                <span className="text-sm font-bold text-white">{hod.name}</span>
                <span className="text-[10px] font-bold text-rose-400">{hod.highRisk} High Risk</span>
              </div>
              <div className="space-y-1 text-xs">
                <span className="text-slate-300">{hod.open} open items • {hod.overdue} overdue</span>
                <button
                  className="mt-2 px-3 py-1 rounded text-[10px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 transition-colors"
                >
                  Send Reminder
                </button>
              </div>
            </div>
          ))}
          {hodMap.filter((h) => h.highRisk === 0 && h.overdue === 0).length === hodMap.size && hodMap.length > 0 && (
            <div className="col-span-3 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
              <span className="text-xs font-semibold text-emerald-400 block mb-1">All HODs Current</span>
              <span className="text-sm text-slate-300">No overdue or high-risk items pending.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GMHODAccountability;
