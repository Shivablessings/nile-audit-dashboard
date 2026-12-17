/**
 * ContextBar — 48px adaptive context bar
 * Period | Role-Adaptive Tabs | Quick Actions
 */

import React from 'react';
import { Calendar, Play, Download, Zap, ShieldCheck, Bell, FileText, Users, Key, Calculator, Gavel, Check, Upload, Mail, UserPlus, SlidersHorizontal, Plus, Eye, Settings2, Table2, LayoutDashboard } from 'lucide-react';
import { PeriodMode, AuthUser } from '../../types';
import { useRoleView } from '../../hooks/useRoleView';

interface ContextBarProps {
  activeView: string;
  onViewChange: (view: string) => void;
  periodMode: PeriodMode;
  onPeriodModeChange: (mode: PeriodMode) => void;
  auditDate: string;
  onAuditDateChange: (d: string) => void;
  startDate: string;
  onStartDateChange: (d: string) => void;
  endDate: string;
  onEndDateChange: (d: string) => void;
  monthVal: string;
  onMonthChange: (m: string) => void;
  availableDates: string[];
  availableMonths: string[];
  onOpenAuditModal: () => void;
  onExport: () => void;
  canExecuteAudit: boolean;
  authUser: AuthUser | null;
  totalLeakage?: number;
  criticalCount?: number;
}

const getLocalTodayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const TAB_ICONS: Record<string, React.ReactNode> = {
  bento: <LayoutDashboard className="w-3.5 h-3.5" />,
  overview: <Zap className="w-3.5 h-3.5" />,
  ledger: <FileText className="w-3.5 h-3.5" />,
  risks: <ShieldCheck className="w-3.5 h-3.5" />,
  group: <Users className="w-3.5 h-3.5" />,
  signoff: <Check className="w-3.5 h-3.5" />,
  summary: <Zap className="w-3.5 h-3.5" />,
  exceptions: <ShieldCheck className="w-3.5 h-3.5" />,
  certify: <ShieldCheck className="w-3.5 h-3.5" />,
  board: <FileText className="w-3.5 h-3.5" />,
  cockpit: <Zap className="w-3.5 h-3.5" />,
  hods: <Users className="w-3.5 h-3.5" />,
  waivers: <Key className="w-3.5 h-3.5" />,
  reports: <FileText className="w-3.5 h-3.5" />,
  program: <FileText className="w-3.5 h-3.5" />,
  workpapers: <FileText className="w-3.5 h-3.5" />,
  evidence: <ShieldCheck className="w-3.5 h-3.5" />,
  sampling: <Calculator className="w-3.5 h-3.5" />,
  opinion: <Gavel className="w-3.5 h-3.5" />,
  queue: <FileText className="w-3.5 h-3.5" />,
  reconciliation: <Calculator className="w-3.5 h-3.5" />,
  ingestion: <Bell className="w-3.5 h-3.5" />,
  users: <Users className="w-3.5 h-3.5" />,
  thresholds: <SlidersHorizontal className="w-3.5 h-3.5" />,
  skills: <FileText className="w-3.5 h-3.5" />,
  roles: <ShieldCheck className="w-3.5 h-3.5" />,
  governance: <Settings2 className="w-3.5 h-3.5" />,
  excel: <Table2 className="w-3.5 h-3.5" />,
};

const QUICK_ACTION_ICONS: Record<string, React.ReactNode> = {
  runGroupAudit: <Play className="w-3.5 h-3.5" />,
  exportBoardPack: <Download className="w-3.5 h-3.5" />,
  certifyCompliance: <ShieldCheck className="w-3.5 h-3.5" />,
  viewDetails: <Eye className="w-3.5 h-3.5" />,
  runPropertyAudit: <Play className="w-3.5 h-3.5" />,
  sendReminders: <Bell className="w-3.5 h-3.5" />,
  generateReport: <FileText className="w-3.5 h-3.5" />,
  runAuditSampling: <Play className="w-3.5 h-3.5" />,
  newWorkpaper: <Plus className="w-3.5 h-3.5" />,
  finalizeOpinion: <ShieldCheck className="w-3.5 h-3.5" />,
  quickResolve: <Check className="w-3.5 h-3.5" />,
  attachEvidence: <Upload className="w-3.5 h-3.5" />,
  requestWaiver: <Key className="w-3.5 h-3.5" />,
  reconcile: <Calculator className="w-3.5 h-3.5" />,
  pollEmail: <Mail className="w-3.5 h-3.5" />,
  manageUsers: <UserPlus className="w-3.5 h-3.5" />,
  updateThresholds: <SlidersHorizontal className="w-3.5 h-3.5" />,
};

export const ContextBar: React.FC<ContextBarProps> = ({
  activeView,
  onViewChange,
  periodMode,
  onPeriodModeChange,
  auditDate,
  onAuditDateChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  monthVal,
  onMonthChange,
  availableDates,
  availableMonths,
  onOpenAuditModal,
  onExport,
  canExecuteAudit,
  authUser,
  totalLeakage = 0,
  criticalCount = 0,
}) => {
  const roleConfig = useRoleView(authUser);
  const tabs = roleConfig.tabs;
  const quickActions = roleConfig.quickActions;

  const todayIso = getLocalTodayIso();
  const validDates = availableDates.filter((d) => d <= todayIso);

  // Filter tabs based on permissions
  const availableTabs = tabs.filter(tab =>
    !tab.requiredPermissions || tab.requiredPermissions.every(p => roleConfig.permissions[p as keyof typeof roleConfig.permissions])
  );

  return (
    <div className="min-h-[46px] bg-slate-900/95 backdrop-blur-sm border-b border-slate-800/80 px-3 lg:px-4 py-1.5 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
      {/* Left: Period Selector & Exposure Alert */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Period Mode & Date Selector */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-900/50 border border-slate-700/50 rounded-lg px-2 py-1.5 text-xs">
          <Calendar className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <select
            aria-label="Period Mode"
            value={periodMode}
            onChange={(e) => onPeriodModeChange(e.target.value as PeriodMode)}
            className="bg-transparent text-amber-400 font-semibold focus:outline-none cursor-pointer"
          >
            <option value="single" className="bg-slate-900 text-slate-100">Single Date</option>
            <option value="range" className="bg-slate-900 text-slate-100">Date Range</option>
            <option value="month" className="bg-slate-900 text-slate-100">Full Month</option>
          </select>

          {periodMode === 'single' && (
            <>
              <input
                type="date"
                aria-label="Audit Date"
                max={todayIso}
                value={auditDate}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val && val <= todayIso) onAuditDateChange(val);
                }}
                className="bg-transparent text-slate-200 font-mono focus:outline-none cursor-pointer"
                list="audit-dates-list"
              />
              {validDates.length > 0 && (
                <datalist id="audit-dates-list">
                  {validDates.map((d) => <option key={d} value={d} />)}
                </datalist>
              )}
            </>
          )}

          {periodMode === 'range' && (
            <div className="flex items-center gap-1">
              <input
                type="date"
                aria-label="Start Date"
                max={todayIso}
                value={startDate}
                onChange={(e) => { if (!e.target.value || e.target.value <= todayIso) onStartDateChange(e.target.value); }}
                className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-slate-200"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                aria-label="End Date"
                max={todayIso}
                value={endDate}
                onChange={(e) => { if (!e.target.value || e.target.value <= todayIso) onEndDateChange(e.target.value); }}
                className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-slate-200"
              />
            </div>
          )}

          {periodMode === 'month' && (
            <select
              aria-label="Audit Month"
              value={monthVal}
              onChange={(e) => onMonthChange(e.target.value)}
              className="bg-transparent text-slate-200 font-mono focus:outline-none cursor-pointer"
            >
              {(availableMonths.length > 0 ? availableMonths : ['2026-11', '2026-10']).map((m) => {
                const code = m.split(' ')[0];
                return (
                  <option key={code} value={code} className="bg-slate-900 text-slate-100">{m}</option>
                );
              })}
            </select>
          )}
        </div>

        {/* Exposure Alert Pill */}
        {criticalCount && criticalCount > 0 && (
          <div className="flex items-center bg-rose-500/10 border border-rose-500/30 rounded-lg px-2.5 py-1 text-[11px] text-rose-300 font-medium" title="High-Impact Priority Exceptions & Unbilled Revenue Opportunity">
            <ShieldCheck className="w-3 h-3 text-rose-400 mr-1.5" />
            <span>{criticalCount} Priority</span>
            <span className="ml-1.5 text-[10px] text-rose-300 font-mono">
              ₹{(totalLeakage / 1000).toFixed(1)}k
            </span>
          </div>
        )}
      </div>

      {/* Center: Role-Adaptive Tabs (single clean scrollable row) */}
      <div className="flex-1 min-w-0 flex items-center overflow-x-auto">
        <div className="inline-flex items-center bg-slate-950/90 border border-slate-700/70 p-0.5 rounded-xl gap-0.5 whitespace-nowrap">
          {availableTabs.map((tab) => {
            const isActive = activeView === tab.id;
            const Icon = TAB_ICONS[tab.id] || <FileText className="w-3.5 h-3.5 shrink-0" />;
            return (
              <button
                key={tab.id}
                onClick={() => onViewChange(tab.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium text-[11px] whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {Icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Primary Actions (Run New Audit & Export — zero duplicate/dead buttons) */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenAuditModal}
            disabled={!canExecuteAudit}
            title={canExecuteAudit ? 'Execute Automated Audit Pipeline' : 'Current role does not have Execute Audit permission'}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-3 py-1.5 rounded-xl shadow-lg shadow-amber-500/20 text-xs transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">Run New Audit</span>
          </button>

          <button
            onClick={onExport}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-medium transition-all"
            title="Download Executive Audit Report"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ContextBar;