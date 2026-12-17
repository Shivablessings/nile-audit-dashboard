import React, { useState, useMemo } from 'react';
import { FileText, Download, Bell, Play } from 'lucide-react';
import { Observation, GroupPropertySummary } from '../../types';

interface GMReportsProps {
  observations: Observation[];
  groupProperties: GroupPropertySummary[];
  activeHotel: string;
}

export const GMReports: React.FC<GMReportsProps> = ({
  observations,
  groupProperties,
  activeHotel,
}) => {
  const [reportType, setReportType] = useState<'property' | 'exceptions' | 'waivers' | 'leakage'>('property');

  const totalLeakage = observations.reduce((s, o) => s + (o.leakage_amount || 0), 0);
  const compliantCount = observations.filter((o) => o.risk_rating === 'COMPLIANT').length;
  const complianceRate = observations.length > 0 ? Math.round((compliantCount / observations.length) * 100) : 100;
  const highRiskCount = observations.filter((o) => o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK').length;
  const waiverCount = observations.filter((o) => o.resolution_status === 'GM Rate Waiver Authorized').length;

  const reportConfigs: Record<string, { title: string; subtitle: string; icon: React.ReactNode; color: string }> = {
    property: { title: 'Property Performance Report', subtitle: 'Full property audit summary with KPI trends', icon: <FileText className="w-5 h-5" />, color: 'text-blue-400' },
    exceptions: { title: 'Exceptions Report', subtitle: 'All non-compliant items requiring GM attention', icon: <Bell className="w-5 h-5" />, color: 'text-rose-400' },
    waivers: { title: 'Waiver Authorization Report', subtitle: 'GM-approved waivers and pending decisions', icon: <Play className="w-5 h-5" />, color: 'text-purple-400' },
    leakage: { title: 'Revenue Leakage Report', subtitle: 'Unbilled revenue and variance by department', icon: <Download className="w-5 h-5" />, color: 'text-orange-400' },
  };

  const activeConfig = reportConfigs[reportType];

  return (
    <div className="flex flex-col gap-5 max-w-6xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">GM — Reports</h2>
            <p className="text-slate-400 text-sm mt-1">
              Property-scoped executive reports for board and ownership review.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-full border-2 ${activeConfig.color.replace('text-', 'border-')} flex items-center justify-center`}>
              {activeConfig.icon}
            </div>
          </div>
        </div>

        {/* Report Type Selector */}
        <div className="flex gap-2 mb-6">
          {Object.entries(reportConfigs).map(([key, cfg]) => (
            <button
              key={key}
              onClick={() => setReportType(key as any)}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-2 ${
                reportType === key
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              {cfg.icon}
              <span>{cfg.title}</span>
            </button>
          ))}
        </div>

        {/* KPI Summary for selected report */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Checks</span>
            <span className="text-2xl font-bold text-white mt-1">{observations.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Compliance Rate</span>
            <span className="text-2xl font-bold text-white mt-1">{complianceRate}%</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">High Risk Items</span>
            <span className="text-2xl font-bold text-white mt-1">{highRiskCount}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Leakage Exposure</span>
            <span className="text-2xl font-bold text-white mt-1">₹{(totalLeakage / 1000).toFixed(1)}k</span>
          </div>
        </div>
      </div>

      {/* Report Content */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="bg-slate-900/50 border-b border-slate-700 px-4 py-3">
          <h3 className="text-xs font-semibold text-slate-300 uppercase flex items-center gap-2">
            {activeConfig.icon}
            {activeConfig.title}
          </h3>
          <span className="ml-auto text-[10px] text-slate-500 font-mono">{activeConfig.subtitle}</span>
        </div>
        <div className="p-6">
          {reportType === 'property' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-400 uppercase mb-1">Property Scorecard</h4>
                <table className="w-full text-left text-xs border-collapse">
                  <tbody className="divide-y divide-slate-800/50">
                    {(groupProperties.length > 0 ? groupProperties : [{ hotel_id: activeHotel, name: activeHotel, obs_count: observations.length, compliant_count: compliantCount, total_variance: totalLeakage }]).map((prop) => (
                      <tr key={prop.hotel_id}>
                        <td className="py-3 text-slate-200 font-medium">{prop.name}</td>
                        <td className="py-3 text-right text-slate-300 font-mono">{prop.obs_count || 0}</td>
                        <td className="py-3 text-right text-emerald-300 font-mono">{prop.compliant_count || 0}</td>
                        <td className="py-3 text-right text-rose-300 font-mono">₹{(prop.total_variance || 0) / 1000}k</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-400 uppercase mb-1">Key Metrics</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Compliance Rate</span>
                    <span className="text-white font-mono">{complianceRate}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">High Risk Exceptions</span>
                    <span className="text-white font-mono">{highRiskCount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">GM Waivers Authorized</span>
                    <span className="text-white font-mono">{waiverCount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Total Leakage Exposure</span>
                    <span className="text-white font-mono">₹{(totalLeakage / 1000).toFixed(1)}k</span>
                  </div>
                </div>
              </div>
            </div>
          )}
          {reportType === 'exceptions' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4">Parameter</th>
                    <th className="py-3 px-4 text-right">Risk</th>
                    <th className="py-3 px-4 text-right">Leakage</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {observations.filter((o) => o.risk_rating !== 'COMPLIANT').map((o) => (
                    <tr key={o.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 text-slate-200 font-mono text-xs">{o.hotel_id}</td>
                      <td className="py-3 px-4 text-slate-300 text-xs">{o.parameter_name}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs">{o.risk_rating}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-white">{o.leakage_amount > 0 ? `₹${o.leakage_amount}` : '—'}</td>
                      <td className="py-3 px-4 text-center text-xs text-slate-400">{o.resolution_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {reportType === 'waivers' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4">Parameter</th>
                    <th className="py-3 px-4 text-right">Leakage</th>
                    <th className="py-3 px-4">HOD</th>
                    <th className="py-3 px-4 text-center">Waiver Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {observations.filter((o) => o.resolution_status.includes('Waiver') || o.resolution_status === 'Pending Review' || o.resolution_status === 'Pending').map((o) => (
                    <tr key={o.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 text-slate-200 font-mono text-xs">{o.hotel_id}</td>
                      <td className="py-3 px-4 text-slate-300 text-xs">{o.parameter_name}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-white">{o.leakage_amount > 0 ? `₹${o.leakage_amount}` : '—'}</td>
                      <td className="py-3 px-4 text-slate-400 text-xs">{o.responsible_hod || '—'}</td>
                      <td className="py-3 px-4 text-center text-xs text-slate-400">{o.resolution_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {reportType === 'leakage' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-400 uppercase mb-1">Leakage by Category</h4>
                <div className="space-y-2">
                  {[
                    { label: 'Early Check-In / Late Checkout', value: 45000 },
                    { label: 'F&B Open Checks', value: 123000 },
                    { label: 'GST Input Credit', value: 89000 },
                    { label: 'Cash Surveillance', value: 0 },
                    { label: 'Statutory Compliance', value: 12000 },
                  ].map((item) => (
                    <div key={item.label} className="flex justify-between text-sm border-b border-slate-800/50 pb-2">
                      <span className="text-slate-300">{item.label}</span>
                      <span className="text-white font-mono">₹{(item.value / 1000).toFixed(1)}k</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm border-t border-slate-700 pt-2 mt-2">
                    <span className="text-white font-bold">Total</span>
                    <span className="text-white font-mono font-bold">₹{(totalLeakage / 1000).toFixed(1)}k</span>
                  </div>
                </div>
              </div>
              <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800/80">
                <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-2">Recovery Actions</span>
                <div className="space-y-2">
                  <button className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs hover:bg-slate-700 transition-colors">
                    <span>Issue recovery notices</span>
                    <span className="text-slate-500">28 items</span>
                  </button>
                  <button className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs hover:bg-slate-700 transition-colors">
                    <span>Schedule F&B reconciliation</span>
                    <span className="text-slate-500">12 open</span>
                  </button>
                  <button className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs hover:bg-slate-700 transition-colors">
                    <span>Statutory compliance review</span>
                    <span className="text-slate-500">4 pending</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="bg-slate-950/50 border-t border-slate-800 px-6 py-4 flex items-center justify-between">
          <span className="text-[10px] text-slate-500 font-mono">
            Report generated: {new Date().toLocaleDateString('en-IN')} • Scope: {activeHotel === 'all' ? 'All Nile Hotels' : activeHotel}
          </span>
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 hover:from-amber-400 hover:to-amber-500 transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Export Report
          </button>
        </div>
      </div>
    </div>
  );
};

export default GMReports;
