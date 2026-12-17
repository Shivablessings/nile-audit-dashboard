import React, { useMemo } from 'react';
import { Calculator, FileText, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Observation } from '../../types';
import { StatusPill } from '../StatusPill';

interface FCReconciliationProps {
  observations: Observation[];
  activeHotel: string;
}

export const FCReconciliation: React.FC<FCReconciliationProps> = ({ observations, activeHotel }) => {
  const totalObs = observations.length;
  const reconciled = observations.filter((o) => o.resolution_status === 'Billed in Opera PMS - Resolved' || o.resolution_status === 'Resolved');
  const pendingReconciliation = observations.filter((o) => o.resolution_status === 'Pending Review' || o.resolution_status === 'Pending');
  const disputed = observations.filter((o) => o.resolution_status === 'Guest Dispute');
  const totalLeakage = observations.reduce((s, o) => s + (o.leakage_amount || 0), 0);
  const reconciledAmount = reconciled.reduce((s, o) => s + (o.leakage_amount || 0), 0);
  const pendingAmount = pendingReconciliation.reduce((s, o) => s + (o.leakage_amount || 0), 0);

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">FC — Reconciliation</h2>
            <p className="text-slate-400 text-sm mt-1">
              Financial reconciliation — match observations against PMS postings, resolve disputes, close the loop.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Calculator className="w-8 h-8 text-emerald-400" />
            <span className="text-4xl font-extrabold text-white">{reconciled.length}/{totalObs}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Items</span>
            <span className="text-2xl font-bold text-white mt-1">{totalObs}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-emerald-500/30 p-4">
            <span className="text-xs font-semibold text-emerald-400 uppercase">Reconciled</span>
            <span className="text-2xl font-bold text-white mt-1">{reconciled.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-amber-500/30 p-4">
            <span className="text-xs font-semibold text-amber-400 uppercase">Pending</span>
            <span className="text-2xl font-bold text-white mt-1">{pendingReconciliation.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-rose-500/30 p-4">
            <span className="text-xs font-semibold text-rose-400 uppercase">Disputed</span>
            <span className="text-2xl font-bold text-white mt-1">{disputed.length}</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Reconciled Amount</span>
            <span className="text-2xl font-bold text-white mt-1">₹{(reconciledAmount / 1000).toFixed(1)}k</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-amber-500/30 p-4">
            <span className="text-xs font-semibold text-amber-400 uppercase">Pending Amount</span>
            <span className="text-2xl font-bold text-white mt-1">₹{(pendingAmount / 1000).toFixed(1)}k</span>
          </div>
        </div>
      </div>

      {/* Reconciliation Table */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="bg-slate-900/50 border-b border-slate-700 px-4 py-3">
          <h3 className="text-xs font-semibold text-slate-300 uppercase flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-slate-500" /> Items Requiring Reconciliation
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">Item</th>
                <th className="py-3 px-4 font-medium">Parameter</th>
                <th className="py-3 px-4 text-right font-medium">Leakage</th>
                <th className="py-3 px-4 font-medium">Discrepancy</th>
                <th className="py-3 px-4 text-center font-medium">Reconciliation Status</th>
                <th className="py-3 px-4 text-center font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {observations.filter((o) => o.resolution_status !== 'COMPLIANT').map((o) => {
                const isReconciled = o.resolution_status === 'Billed in Opera PMS - Resolved' || o.resolution_status === 'Resolved';
                return (
                  <tr key={o.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-slate-200 font-mono text-xs font-medium">#{o.point_no}</td>
                    <td className="py-3 px-4 text-slate-300 text-xs">{o.parameter_name}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-white">{o.leakage_amount > 0 ? `₹${o.leakage_amount}` : '—'}</td>
                    <td className="py-3 px-4 text-slate-400 text-xs">{o.discrepancy_summary.slice(0, 40)}…</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${isReconciled ? 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10' : 'border-amber-500/30 text-amber-300 bg-amber-500/10'}`}>
                        {isReconciled ? (
  <>
    <CheckCircle2 className="w-3 h-3" /> Reconciled
  </>
) : (
  <>
    <AlertTriangle className="w-3 h-3" /> Pending
  </>
)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors group-hover:opacity-100 opacity-70"
                        title={isReconciled ? 'View Details' : 'Reconcile'}
                      >
                        {isReconciled ? <FileText className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                        {isReconciled ? 'View' : 'Reconcile'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {observations.filter((o) => o.resolution_status !== 'COMPLIANT').length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    All items reconciled — books are clean.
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

export default FCReconciliation;
