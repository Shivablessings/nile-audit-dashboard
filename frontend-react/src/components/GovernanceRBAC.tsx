import React, { useMemo } from 'react';
import { Shield, Users, Table, AlertTriangle, CheckCircle2 } from 'lucide-react';

const RBAC_MATRIX = [
  { role: 'Admin', permissions: ['View All Hotels', 'Execute Audit', 'Edit Skills', 'Approve Waivers', 'Manage Admin', 'Export Board Pack'], level: 'Super Admin', color: 'text-amber-400' },
  { role: 'DOF', permissions: ['View All Hotels', 'Execute Audit', 'Approve Waivers', 'Export Board Pack'], level: 'Group Level', color: 'text-blue-400' },
  { role: 'MD / CEO', permissions: ['View All Hotels', 'Approve Waivers', 'Manage Admin', 'Export Board Pack'], level: 'Group Level', color: 'text-purple-400' },
  { role: 'GM', permissions: ['Execute Audit', 'Approve Waivers'], level: 'Property Level', color: 'text-emerald-400' },
  { role: 'HOD (FO/FC)', permissions: [], level: 'Department Level', color: 'text-slate-400' },
  { role: 'Auditor', permissions: ['View All Hotels', 'Execute Audit'], level: 'Group Level', color: 'text-sky-400' },
];

interface GovernanceRBACProps {
  activeHotel: string;
}

export const GovernanceRBAC: React.FC<GovernanceRBACProps> = ({ activeHotel }) => {
  const permissions = ['View All Hotels', 'Execute Audit', 'Edit Skills', 'Approve Waivers', 'Manage Admin', 'Export Board Pack'];

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Admin — RBAC Matrix</h2>
            <p className="text-slate-400 text-sm mt-1">
              Role-Based Access Control matrix — view permissions by role across the Nile governance platform.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-purple-400" />
            <span className="text-4xl font-extrabold text-white">{RBAC_MATRIX.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Defined Roles</span>
            <span className="text-2xl font-bold text-white mt-1">{RBAC_MATRIX.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Permissions</span>
            <span className="text-2xl font-bold text-white mt-1">{permissions.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Super Admin</span>
            <span className="text-2xl font-bold text-white mt-1">1</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Group Level</span>
            <span className="text-2xl font-bold text-white mt-1">3</span>
          </div>
        </div>
      </div>

      {/* RBAC Matrix */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="bg-slate-900/50 border-b border-slate-700 px-4 py-3">
          <h3 className="text-xs font-semibold text-slate-300 uppercase flex items-center gap-2">
            <Table className="w-3.5 h-3.5 text-slate-500" /> Role × Permission Matrix
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase sticky top-0 z-10 bg-slate-900/90">
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 text-center font-medium">Level</th>
                {permissions.map((p) => (
                  <th key={p} className="py-3 px-4 text-center font-medium w-16">
                    <span className="text-[9px] text-slate-500 rotate-[-45deg]">{p}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {RBAC_MATRIX.map((row) => (
                <tr key={row.role} className="hover:bg-slate-800/30 transition-colors group">
                  <td className="py-3 px-4 text-slate-200 font-medium">{row.role}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${row.level === 'Super Admin' ? 'border-amber-500/30 text-amber-300 bg-amber-500/10' : row.level === 'Group Level' ? 'border-blue-500/30 text-blue-300 bg-blue-500/10' : 'border-slate-500/30 text-slate-400 bg-slate-500/10'}`}>
                      {row.level}
                    </span>
                  </td>
                  {permissions.map((p) => {
                    const has = row.permissions.includes(p);
                    return (
                      <td key={p} className="py-3 px-4 text-center">
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center ${has ? 'bg-emerald-500 border-emerald-500' : 'bg-slate-900 border border-slate-700'}`}>
                          {has && <CheckCircle2 className="w-2 h-2 text-white" />}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Permission Details */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4">Permission Definitions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {permissions.map((p) => (
            <div key={p} className="p-3 rounded-lg bg-slate-900 border border-slate-700/80">
              <span className="text-xs font-bold text-slate-300 block mb-1">{p}</span>
              <span className="text-[10px] text-slate-500">Controls access to {p.toLowerCase()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GovernanceRBAC;
