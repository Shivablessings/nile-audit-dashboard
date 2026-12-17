import React, { useState, useMemo } from 'react';
import { SlidersHorizontal, Search, FileText, Download, AlertTriangle, Bell } from 'lucide-react';
import { HotelThreshold } from '../../types';

const MOCK_THRESHOLDS: HotelThreshold[] = [
  { id: 1, hotel_id: 'radisson-kandla', threshold_key: 'LEAKAGE_THRESHOLD', threshold_name: 'Revenue Leakage Threshold', threshold_value: '50000', data_type: 'currency', category: 'Revenue', description: 'Alert when unbilled revenue exceeds ₹50K', updated_by: 'admin', updated_at: '2026-12-10' },
  { id: 2, hotel_id: 'radisson-kandla', threshold_key: 'F&B_VARIANCE', threshold_name: 'F&B Variance Threshold', threshold_value: '10', data_type: 'percentage', category: 'F&B', description: 'Flag F&B variance above 10%', updated_by: 'gm_kandla', updated_at: '2026-12-09' },
  { id: 3, hotel_id: 'radisson-kandla', threshold_key: 'GST_INPUT_CREDIT', threshold_name: 'GST Input Credit Limit', threshold_value: '200000', data_type: 'currency', category: 'Statutory', description: 'GST input credit monitoring threshold', updated_by: 'admin', updated_at: '2026-12-08' },
  { id: 4, hotel_id: 'radisson-kandla', threshold_key: 'CASH_VARIANCE', threshold_name: 'Cash Variance Threshold', threshold_value: '5000', data_type: 'currency', category: 'Cash', description: 'Cash till variance alert level', updated_by: 'hod_fo', updated_at: '2026-12-07' },
  { id: 5, hotel_id: 'radisson-kandla', threshold_key: 'EARLY_CHECKIN', threshold_name: 'Early Check-in Limit', threshold_value: '25', data_type: 'percentage', category: 'Rooms', description: 'Early check-in beyond standard time', updated_by: 'hod_fo', updated_at: '2026-12-06' },
];

interface GovernanceThresholdsProps {
  activeHotel: string;
}

export const GovernanceThresholds: React.FC<GovernanceThresholdsProps> = ({ activeHotel }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return MOCK_THRESHOLDS.filter((t) =>
      !q ||
      t.threshold_name.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.threshold_key.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <div className="flex flex-col gap-5 max-w-6xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Admin — Thresholds</h2>
            <p className="text-slate-400 text-sm mt-1">
              Configure audit thresholds per property. Alerts fire when values breach configured limits.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <SlidersHorizontal className="w-8 h-8 text-amber-400" />
            <span className="text-4xl font-extrabold text-white">{MOCK_THRESHOLDS.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Thresholds</span>
            <span className="text-2xl font-bold text-white mt-1">{MOCK_THRESHOLDS.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Categories</span>
            <span className="text-2xl font-bold text-white mt-1">5</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Active Alerts</span>
            <span className="text-2xl font-bold text-white mt-1">0</span>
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
          placeholder="Search thresholds by name, category, or key..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-400 focus:outline-none"
        />
      </div>

      {/* Thresholds Table */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">Threshold Name</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 text-right font-medium">Value</th>
                <th className="py-3 px-4 text-center font-medium">Type</th>
                <th className="py-3 px-4 text-center font-medium">Updated</th>
                <th className="py-3 px-4 text-center font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 text-slate-200 font-medium">{t.threshold_name}</td>
                  <td className="py-3 px-4 text-slate-300 text-xs">{t.category}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-white">{t.data_type === 'currency' ? `₹${t.threshold_value}` : t.threshold_value + '%'}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${t.data_type === 'currency' ? 'border-blue-500/30 text-blue-300 bg-blue-500/10' : 'border-purple-500/30 text-purple-300 bg-purple-500/10'}`}>
                      {t.data_type}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">{t.updated_at}</td>
                  <td className="py-3 px-4 text-center">
                    <button
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors"
                      title="Edit Threshold"
                    >
                      <FileText className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    No thresholds matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category Summary */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4">Thresholds by Category</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { name: 'Revenue', count: 1, color: 'text-blue-400' },
            { name: 'F&B', count: 1, color: 'text-amber-400' },
            { name: 'Statutory', count: 1, color: 'text-purple-400' },
            { name: 'Cash', count: 1, color: 'text-emerald-400' },
            { name: 'Rooms', count: 1, color: 'text-sky-400' },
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

export default GovernanceThresholds;
