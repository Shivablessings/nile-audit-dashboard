import React, { useState, useMemo } from 'react';
import { BookOpen, Search, FileText, Download, ShieldCheck, AlertTriangle } from 'lucide-react';
import { SkillReference } from '../../types';

const MOCK_SKILLS: SkillReference[] = [
  { id: 1, hotel_id: 'radisson-kandla', check_no: 1, category: 'Rooms', module_name: 'Early Check-in Revenue', primary_report_ref: 'PMS Front Office Report', pms_pos_codes: 'CHKIN-001', audit_protocol: 'Verify early check-in folio against PMS timestamp', calculation_formula: 'Early check-in count × standard rate', statutory_mandate: 'GST applicable on early check-in fees', pbc_handling: 'PMS audit trail', default_status: 'COMPLIANT' },
  { id: 2, hotel_id: 'radisson-kandla', check_no: 2, category: 'F&B', module_name: 'F&B Open Checks', primary_report_ref: 'POS F&B Detail Report', pms_pos_codes: 'F&B-OPEN', audit_protocol: 'Trace open checks to settlement', calculation_formula: 'Sum of open check amounts', statutory_mandate: 'VAT on F&B sales', pbc_handling: 'POS settlement report', default_status: 'WARNING' },
  { id: 3, hotel_id: 'radisson-kandla', check_no: 3, category: 'Cash', module_name: 'Cash Surveillance', primary_report_ref: 'Cash Till Report', pms_pos_codes: 'CASH-001', audit_protocol: 'Reconcile cash till against POS', calculation_formula: 'Expected cash - actual cash', statutory_mandate: 'Cash handling policy', pbc_handling: 'Till count sheet', default_status: 'COMPLIANT' },
  { id: 4, hotel_id: 'radisson-kandla', check_no: 4, category: 'Statutory', module_name: 'GST Input Credit', primary_report_ref: 'GST Return Summary', pms_pos_codes: 'GST-ITC', audit_protocol: 'Match input credit against GSTR-2B', calculation_formula: 'Eligible ITC × applicable rate', statutory_mandate: 'CGST Act Section 16', pbc_handling: 'GST portal extract', default_status: 'PENDING REVIEW' },
  { id: 5, hotel_id: 'radisson-kandla', check_no: 5, category: 'Rooms', module_name: 'Late Checkout Charges', primary_report_ref: 'Front Office Report', pms_pos_codes: 'LATECO', audit_protocol: 'Verify late checkout folio charges', calculation_formula: 'Late checkout count × fee', statutory_mandate: 'Service tax on late checkout', pbc_handling: 'Folio audit', default_status: 'COMPLIANT' },
];

interface GovernanceSkillsProps {
  activeHotel: string;
}

export const GovernanceSkills: React.FC<GovernanceSkillsProps> = ({ activeHotel }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return MOCK_SKILLS.filter((s) =>
      !q ||
      s.module_name.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.primary_report_ref.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Admin — Skills</h2>
            <p className="text-slate-400 text-sm mt-1">
              Master 37 audit skills library. Configure checks, calculations, and statutory mandates per property.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <BookOpen className="w-8 h-8 text-purple-400" />
            <span className="text-4xl font-extrabold text-white">{MOCK_SKILLS.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Skills</span>
            <span className="text-2xl font-bold text-white mt-1">{MOCK_SKILLS.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Categories</span>
            <span className="text-2xl font-bold text-white mt-1">5</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Compliant Defaults</span>
            <span className="text-2xl font-bold text-white mt-1">{MOCK_SKILLS.filter((s) => s.default_status === 'COMPLIANT').length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Properties</span>
            <span className="text-2xl font-bold text-white mt-1">1</span>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative w-full sm:w-96 mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search skills by module, category, or report ref..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-400 focus:outline-none"
        />
      </div>

      {/* Skills Table */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">Check #</th>
                <th className="py-3 px-4 font-medium">Module</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Report Ref</th>
                <th className="py-3 px-4 text-right font-medium">Default Status</th>
                <th className="py-3 px-4 text-center font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs text-slate-300">{s.check_no}</td>
                  <td className="py-3 px-4 text-slate-200 text-xs font-medium">{s.module_name}</td>
                  <td className="py-3 px-4 text-slate-300 text-xs">{s.category}</td>
                  <td className="py-3 px-4 text-slate-400 text-xs font-mono">{s.primary_report_ref}</td>
                  <td className="py-3 px-4 text-right">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${s.default_status === 'COMPLIANT' ? 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10' : s.default_status === 'WARNING' || s.default_status === 'PENDING REVIEW' ? 'border-amber-500/30 text-amber-300 bg-amber-500/10' : 'border-slate-500/30 text-slate-400 bg-slate-500/10'}`}>
                      {s.default_status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors"
                      title="Edit Skill"
                    >
                      <FileText className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    No skills matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category Distribution */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4">Skills by Category</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { name: 'Rooms', count: 2, color: 'text-blue-400' },
            { name: 'F&B', count: 1, color: 'text-amber-400' },
            { name: 'Cash', count: 1, color: 'text-emerald-400' },
            { name: 'Statutory', count: 1, color: 'text-purple-400' },
          ].map((cat) => (
            <div key={cat.name} className="p-4 rounded-lg bg-slate-900 border border-slate-700/80">
              <span className={`text-xs font-bold ${cat.color} block`}>{cat.count}</span>
              <span className="text-[10px] text-slate-500">{cat.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GovernanceSkills;
