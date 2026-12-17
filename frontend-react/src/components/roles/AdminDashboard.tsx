import React, { useMemo } from 'react';
import { Building2, Users, ShieldCheck, FileText } from 'lucide-react';
import { AuthUser } from '../../types';

interface AdminDashboardProps {
  authUser: AuthUser | null;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ authUser }) => {
  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Admin — System Dashboard</h2>
            <p className="text-slate-400 text-sm mt-1">
              System administration: ingestion, user management, thresholds, skills, and RBAC.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-amber-400" />
            <span className="text-4xl font-extrabold text-white">ADMIN</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">System Status</span>
            <span className="text-2xl font-bold text-emerald-400 mt-1">Operational</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Ingestion Channels</span>
            <span className="text-2xl font-bold text-white mt-1">4 Active</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Registered Users</span>
            <span className="text-2xl font-bold text-white mt-1">12</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Active Thresholds</span>
            <span className="text-2xl font-bold text-white mt-1">28</span>
          </div>
        </div>
      </div>

      {/* Quick Admin Actions */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4">Quick Administration</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button className="flex items-center gap-2 px-4 py-3 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 transition-colors">
            <Building2 className="w-4 h-4 text-sky-400" />
            <span>System Health Check</span>
          </button>
          <button className="flex items-center gap-2 px-4 py-3 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 transition-colors">
            <Users className="w-4 h-4 text-sky-400" />
            <span>User Access Review</span>
          </button>
          <button className="flex items-center gap-2 px-4 py-3 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 transition-colors">
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span>RBAC Matrix Review</span>
          </button>
          <button className="flex items-center gap-2 px-4 py-3 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 transition-colors">
            <FileText className="w-4 h-4 text-sky-400" />
            <span>Audit Log Export</span>
          </button>
        </div>
      </div>

      {/* Recent System Activity */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="bg-slate-900/50 border-b border-slate-700 px-4 py-3">
          <h3 className="text-xs font-semibold text-slate-300 uppercase flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-slate-500" /> System Activity Log
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 text-center font-medium">Result</th>
                <th className="py-3 px-4 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {[
                { time: '2026-12-16 08:45', user: 'admin', action: 'User login', result: 'Success', details: 'Admin dashboard accessed' },
                { time: '2026-12-16 07:30', user: 'gm_kandla', action: 'Waiver authorized', result: 'Success', details: 'F&B Open Check waiver for ₹12L' },
                { time: '2026-12-16 06:15', user: 'hod_fo', action: 'Evidence attached', result: 'Success', details: 'Early Check-in ₹45K bill uploaded' },
                { time: '2026-12-16 05:00', user: 'system', action: 'Auto-ingestion', result: 'Success', details: 'PMS Census report ingested' },
              ].map((item, i) => (
                <tr key={i} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{item.time}</td>
                  <td className="py-3 px-4 text-slate-300 text-xs font-medium">{item.user}</td>
                  <td className="py-3 px-4 text-slate-200 text-xs">{item.action}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${item.result === 'Success' ? 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10' : 'border-rose-500/30 text-rose-300 bg-rose-500/10'}`}>
                      <CheckCircle2 className="w-3 h-3" /> {item.result}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400 text-xs">{item.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
