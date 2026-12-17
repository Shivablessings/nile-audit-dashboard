import React, { useState, useMemo } from 'react';
import { Key, ShieldCheck, Bell, Clock } from 'lucide-react';
import { Observation } from '../../types';
import { StatusPill } from '../StatusPill';

interface GMWaiverQueueProps {
  observations: Observation[];
  activeHotel: string;
}

export const GMWaiverQueue: React.FC<GMWaiverQueueProps> = ({ observations, activeHotel }) => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'authorized' | 'rejected'>('all');

  const waiverItems = useMemo(() => {
    return observations.filter((o) =>
      o.resolution_status === 'GM Rate Waiver Authorized' ||
      o.resolution_status === 'Pending Review' ||
      o.resolution_status === 'Pending' ||
      o.resolution_status.includes('waiver') ||
      o.resolution_status.includes('Waiver')
    );
  }, [observations]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return waiverItems;
    if (filter === 'pending') return waiverItems.filter((o) => o.resolution_status === 'Pending Review' || o.resolution_status === 'Pending');
    if (filter === 'authorized') return waiverItems.filter((o) => o.resolution_status === 'GM Rate Waiver Authorized');
    return waiverItems.filter((o) => o.resolution_status.includes('reject') || o.resolution_status.includes('Reject'));
  }, [waiverItems, filter]);

  const pendingCount = waiverItems.filter((o) => o.resolution_status === 'Pending Review' || o.resolution_status === 'Pending').length;
  const authorizedCount = waiverItems.filter((o) => o.resolution_status === 'GM Rate Waiver Authorized').length;
  const totalWaiverAmount = waiverItems.reduce((s, o) => s + (o.leakage_amount || 0), 0);

  const handleAuthorize = (id: number) => {
    // Waiver authorization - would POST to backend
    console.log('Waiver authorized:', id);
  };

  const handleReject = (id: number) => {
    console.log('Waiver rejected:', id);
  };

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">GM — Waiver Authorization Queue</h2>
            <p className="text-slate-400 text-sm mt-1">
              Review and authorize GM rate waivers for exceptions requiring your approval.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Key className="w-8 h-8 text-purple-400" />
            <span className="text-4xl font-extrabold text-white">{pendingCount}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Waiver Requests</span>
            <span className="text-2xl font-bold text-white mt-1">{waiverItems.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-yellow-500/30 p-4">
            <span className="text-xs font-semibold text-yellow-400 uppercase">Pending GM Decision</span>
            <span className="text-2xl font-bold text-white mt-1">{pendingCount}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-purple-500/30 p-4">
            <span className="text-xs font-semibold text-purple-400 uppercase">Authorized Waivers</span>
            <span className="text-2xl font-bold text-white mt-1">{authorizedCount}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Waiver Exposure</span>
            <span className="text-2xl font-bold text-white mt-1">₹{(totalWaiverAmount / 1000).toFixed(1)}k</span>
          </div>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 mb-3">
        {(['all', 'pending', 'authorized', 'rejected'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              filter === f
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                : 'bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700'
            }`}
          >
            {f === 'all' ? 'All' : f === 'pending' ? 'Pending' : f === 'authorized' ? 'Authorized' : 'Rejected'}
          </button>
        ))}
      </div>

      {/* Waiver Queue Table */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">Item</th>
                <th className="py-3 px-4 font-medium">Parameter</th>
                <th className="py-3 px-4 text-right font-medium">Leakage</th>
                <th className="py-3 px-4 font-medium">Requested By</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 text-center font-medium">GM Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filteredItems.map((o) => {
                const isPending = o.resolution_status === 'Pending Review' || o.resolution_status === 'Pending';
                const isAuthorized = o.resolution_status === 'GM Rate Waiver Authorized';
                return (
                  <tr key={o.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-slate-200 font-mono text-xs font-medium">#{o.point_no}</td>
                    <td className="py-3 px-4 text-slate-300 text-xs">{o.parameter_name}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-white">{o.leakage_amount > 0 ? `₹${o.leakage_amount}` : '—'}</td>
                    <td className="py-3 px-4 text-slate-400 text-xs">{o.responsible_hod || '—'}</td>
                    <td className="py-3 px-4 text-center">
                      <StatusPill
                        status={o.resolution_status}
                        riskRating={o.risk_rating}
                        showIcon={false}
                        className="text-[10px] px-2 py-0.5"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      {isPending && (
                        <>
                          <button
                            onClick={() => handleAuthorize(o.id)}
                            className="mr-1 px-2.5 py-1 rounded text-[9px] font-bold bg-purple-600 text-white hover:bg-purple-500 transition-colors"
                            title="Authorize Waiver"
                          >
                            Authorize
                          </button>
                          <button
                            onClick={() => handleReject(o.id)}
                            className="px-2.5 py-1 rounded text-[9px] font-bold bg-slate-700 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors"
                            title="Reject Waiver"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {isAuthorized && (
                        <span className="text-[9px] font-medium text-emerald-400">Authorized</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    No waiver requests matching this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Waiver Decision Banner */}
      {pendingCount > 0 && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-center gap-3">
          <Clock className="w-4 h-4 text-amber-400" />
          <div>
            <span className="text-xs font-semibold text-amber-400 uppercase">{pendingCount} waiver request(s) awaiting your decision</span>
            <p className="text-slate-300 text-xs mt-0.5">GM authorization required within 48h SLA. Authorized waivers notify HOD and DOF automatically.</p>
          </div>
          <div className="ml-auto flex gap-2">
            <button
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 transition-colors"
            >
              Authorize All Pending
            </button>
            <button
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors"
            >
              Review Individually
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GMWaiverQueue;
