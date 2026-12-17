import React, { useMemo } from 'react';
import { Users, Key, Bell } from 'lucide-react';
import { Observation, AuditMaster, Hotel } from '../../types';

interface GMPropertyCockpitProps {
  master: AuditMaster;
  observations: Observation[];
  hotelObj?: Hotel;
  activeHotel: string;
}

const RAG = (rate: number) => (rate >= 95 ? 'compliant' : rate >= 80 ? 'warning' : 'critical');

export const GMPropertyCockpit: React.FC<GMPropertyCockpitProps> = ({
  master,
  observations,
  hotelObj,
  activeHotel,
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

  return (
    <div className="flex flex-col gap-5 max-w-4xl mx-auto">
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">{hotelObj?.name || activeHotel} — Property Cockpit</h2>
            <p className="text-slate-400 text-sm mt-1">
              Property-scoped accountability for GM {hotelObj?.city || ''} delegation & waiver authority.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`w-8 h-8 rounded-full border-2 ${rag === 'compliant' ? 'border-emerald-400' : rag === 'warning' ? 'border-amber-400' : 'border-rose-400'} flex items-center justify-center`}>
              <span className={`text-[10px] ${rag === 'compliant' ? 'text-emerald-400' : rag === 'warning' ? 'text-amber-400' : 'text-rose-400'} font-bold`}>
                {complianceRate}%
              </span>
            </span>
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
            <span className="text-xs font-semibold text-slate-400 uppercase">Exposure</span>
            <span className="text-2xl font-bold text-white mt-1">₹{(totalLeakage / 1000).toFixed(1)}k</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-300">HOD Delegation</span>
          </div>
          <span className="text-3xl font-bold text-white">{totalObs}</span>
          <span className="text-xs text-slate-400 mt-auto">observations routed to HODs</span>
        </div>
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Key className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-300">Waiver Queue</span>
          </div>
          <span className="text-3xl font-bold text-white">{highRiskItems.length}</span>
          <span className="text-xs text-slate-400 mt-auto">pending GM waiver decisions</span>
        </div>
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Bell className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-300">Reminders</span>
          </div>
          <span className="text-3xl font-bold text-white">{medItems.length}</span>
          <span className="text-xs text-slate-400 mt-auto">HOD reminders due</span>
        </div>
      </div>
    </div>
  );
};
