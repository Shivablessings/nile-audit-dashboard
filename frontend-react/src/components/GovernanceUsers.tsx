import React, { useState, useMemo } from 'react';
import { Users, UserPlus, Search, Bell, ShieldCheck, FileText } from 'lucide-react';
import { UserRoleConfig } from '../../types';

const MOCK_USERS: UserRoleConfig[] = [
  { id: 1, role_key: 'admin', role_title: 'System Administrator', user_name_default: 'Admin User', access_level: 'Super Admin', can_view_all_hotels: 1, can_edit_skills: 1, can_approve_waivers: 1, can_execute_audit: 1 },
  { id: 2, role_key: 'dof', role_title: 'Director of Finance (DOF)', user_name_default: 'DF Amit (Corporate)', access_level: 'Group Level', can_view_all_hotels: 1, can_edit_skills: 0, can_approve_waivers: 1, can_execute_audit: 1 },
  { id: 3, role_key: 'md_ceo', role_title: 'MD / CEO', user_name_default: 'MD Corporate', access_level: 'Group Level', can_view_all_hotels: 1, can_edit_skills: 0, can_approve_waivers: 1, can_execute_audit: 0 },
  { id: 4, role_key: 'gm', role_title: 'General Manager', user_name_default: 'GM Kandla', access_level: 'Property Level', can_view_all_hotels: 0, can_edit_skills: 0, can_approve_waivers: 1, can_execute_audit: 1 },
  { id: 5, role_key: 'hod_fo', role_title: 'Front Office Manager', user_name_default: 'Maulin Patel', access_level: 'Department Level', can_view_all_hotels: 0, can_edit_skills: 0, can_approve_waivers: 0, can_execute_audit: 0 },
  { id: 6, role_key: 'fc', role_title: 'Financial Controller', user_name_default: 'Rajesh Kumar', access_level: 'Department Level', can_view_all_hotels: 0, can_edit_skills: 0, can_approve_waivers: 0, can_execute_audit: 0 },
  { id: 7, role_key: 'auditor', role_title: 'Internal / External Auditor', user_name_default: 'Auditor Team', access_level: 'Group Level', can_view_all_hotels: 1, can_edit_skills: 0, can_approve_waivers: 0, can_execute_audit: 1 },
];

interface GovernanceUsersProps {
  activeHotel: string;
}

export const GovernanceUsers: React.FC<GovernanceUsersProps> = ({ activeHotel }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return MOCK_USERS.filter((u) =>
      !q ||
      u.role_title.toLowerCase().includes(q) ||
      u.user_name_default.toLowerCase().includes(q) ||
      u.role_key.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <div className="flex flex-col gap-5 max-w-6xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Admin — Users</h2>
            <p className="text-slate-400 text-sm mt-1">
              Manage system users, roles, and access permissions across all Nile properties.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Users className="w-8 h-8 text-blue-400" />
            <span className="text-4xl font-extrabold text-white">{MOCK_USERS.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Users</span>
            <span className="text-2xl font-bold text-white mt-1">{MOCK_USERS.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Active Roles</span>
            <span className="text-2xl font-bold text-white mt-1">7</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Property Level</span>
            <span className="text-2xl font-bold text-white mt-1">{MOCK_USERS.filter((u) => u.access_level === 'Property Level').length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Group Level</span>
            <span className="text-2xl font-bold text-white mt-1">{MOCK_USERS.filter((u) => u.access_level === 'Group Level').length}</span>
          </div>
        </div>
      </div>

      {/* Search + Add User */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search users by name, role, or access level..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-400 focus:outline-none"
          />
        </div>
        <button
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs font-medium hover:bg-slate-700 hover:text-white transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" /> Add User
        </button>
      </div>

      {/* Users Table */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 text-center font-medium">Access Level</th>
                <th className="py-3 px-4 text-center font-medium">All Hotels</th>
                <th className="py-3 px-4 text-center font-medium">Edit Skills</th>
                <th className="py-3 px-4 text-center font-medium">Approve Waivers</th>
                <th className="py-3 px-4 text-center font-medium">Execute Audit</th>
                <th className="py-3 px-4 text-center font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 text-slate-200 font-medium">{u.user_name_default}</td>
                  <td className="py-3 px-4 text-slate-300 text-xs font-medium">{u.role_title}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${u.access_level === 'Super Admin' ? 'border-amber-500/30 text-amber-300 bg-amber-500/10' : u.access_level === 'Group Level' ? 'border-blue-500/30 text-blue-300 bg-blue-500/10' : 'border-slate-500/30 text-slate-400 bg-slate-500/10'}`}>
                      {u.access_level}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${u.can_view_all_hotels ? 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10' : 'border-slate-500/30 text-slate-500 bg-slate-500/10'}`}>
                      {u.can_view_all_hotels ? (
                        <>
                          <ShieldCheck className="w-3 h-3" /> Yes
                        </>
                      ) : (
                        'No'
                      )}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${u.can_edit_skills ? 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10' : 'border-slate-500/30 text-slate-500 bg-slate-500/10'}`}>
                      {u.can_edit_skills ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${u.can_approve_waivers ? 'border-purple-500/30 text-purple-300 bg-purple-500/10' : 'border-slate-500/30 text-slate-500 bg-slate-500/10'}`}>
                      {u.can_approve_waivers ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${u.can_execute_audit ? 'border-blue-500/30 text-blue-300 bg-blue-500/10' : 'border-slate-500/30 text-slate-500 bg-slate-500/10'}`}>
                      {u.can_execute_audit ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                        title="Edit"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                      <button
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition-colors"
                        title="Deactivate"
                      >
                        <Bell className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 text-xs">
                    No users matching your search.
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

export default GovernanceUsers;
