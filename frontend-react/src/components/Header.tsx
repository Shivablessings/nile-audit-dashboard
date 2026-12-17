import React from 'react';
import { 
  Play, 
  Download, 
  Building2, 
  Calendar, 
  LayoutGrid, 
  Table, 
  BookOpen, 
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  History,
  Sun,
  Moon,
  Settings2,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Table2,
  LogOut,
  UserCheck
} from 'lucide-react';
import { Hotel, PeriodMode, AuthUser } from '../types';

export type NavView = 'bento' | 'ledger' | 'skills' | 'sheets' | 'excel' | 'activity' | 'governance';

interface HeaderProps {
  hotels: Hotel[];
  activeHotel: string;
  onHotelChange: (hotelId: string) => void;
  activeView: NavView;
  onViewChange: (view: NavView) => void;
  onOpenAuditModal: () => void;
  onExport: () => void;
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
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  globalZoom: number;
  onGlobalZoomChange: (z: number) => void;
  isFullScreenReport: boolean;
  onToggleFullScreenReport: () => void;
  totalLeakage: number;
  criticalCount: number;
  sheetsCount: number;
  skillsCount: number;
  canViewAllHotels?: boolean;
  canExecuteAudit?: boolean;
  authUser?: AuthUser | null;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  hotels,
  activeHotel,
  onHotelChange,
  activeView,
  onViewChange,
  onOpenAuditModal,
  onExport,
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
  theme,
  onToggleTheme,
  globalZoom,
  onGlobalZoomChange,
  isFullScreenReport,
  onToggleFullScreenReport,
  totalLeakage,
  criticalCount,
  sheetsCount,
  skillsCount,
  canViewAllHotels = true,
  canExecuteAudit = true,
  authUser,
  onLogout
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-slate-100 px-3 lg:px-5 py-2.5 shadow-xl transition-all">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        
        {/* Brand & Property Context */}
        <div className="flex items-center gap-3.5">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 text-slate-950 font-black shadow-lg shadow-amber-500/25 border border-amber-300/60">
            <span className="text-lg tracking-tighter">CA</span>
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-900 flex items-center justify-center">
              <CheckCircle2 className="w-2.5 h-2.5 text-slate-950 stroke-[3]" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base lg:text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
                Corporate Audit
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/35">
                  Nile Hospitality
                </span>
              </h1>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
              <span>Governance & Revenue Assurance Engine</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                ICAI & USALI Compliant
              </span>
            </p>
          </div>
        </div>

        {/* Hotel & Date Switchers */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Hotel Select */}
          <div className="flex items-center bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs transition-colors">
            <Building2 className="w-3.5 h-3.5 text-amber-400 mr-2 shrink-0" />
            <select
              aria-label="Select Hotel"
              value={activeHotel}
              onChange={(e) => onHotelChange(e.target.value)}
              className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer pr-1"
            >
              {canViewAllHotels && (
                <option value="all" className="bg-slate-900 text-amber-300 font-semibold">
                  All Nile Hotels (Consolidated)
                </option>
              )}
              {hotels.map((h) => (
                <option key={h.id} value={h.id} className="bg-slate-900 text-slate-100">
                  {h.name} ({h.rooms_count} Rooms)
                </option>
              ))}
            </select>
          </div>

          {/* Period Mode & Date Selector */}
          <div className="flex flex-wrap items-center bg-slate-950/70 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-300 gap-1.5">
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
              <input
                type="date"
                aria-label="Audit Date"
                value={auditDate}
                onChange={(e) => { if (e.target.value) onAuditDateChange(e.target.value); }}
                className="bg-transparent text-slate-200 font-mono focus:outline-none cursor-pointer"
                list="audit-dates-list"
              />
            )}
            {periodMode === 'single' && availableDates.length > 0 && (
              <datalist id="audit-dates-list">
                {availableDates.map((d) => <option key={d} value={d} />)}
              </datalist>
            )}

            {periodMode === 'range' && (
              <div className="flex items-center gap-1">
                <input
                  type="date"
                  aria-label="Start Date"
                  value={startDate}
                  onChange={(e) => onStartDateChange(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-slate-200"
                />
                <span className="text-slate-400">to</span>
                <input
                  type="date"
                  aria-label="End Date"
                  value={endDate}
                  onChange={(e) => onEndDateChange(e.target.value)}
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
          {criticalCount > 0 && (
            <div className="flex items-center bg-rose-500/10 border border-rose-500/30 rounded-lg px-2.5 py-1.5 text-xs text-rose-300 font-medium" title="High-Impact Priority Exceptions & Unbilled Revenue Opportunity">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 mr-1.5" />
              <span>{criticalCount} Priority</span>
              <span className="ml-1.5 text-[10px] text-rose-300 font-mono">
                ₹{(totalLeakage / 1000).toFixed(1)}k
              </span>
            </div>
          )}
        </div>

        {/* View Mode Nav & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented View Switcher */}
          <div className="flex flex-wrap items-center bg-slate-950/80 border border-slate-800 p-1 rounded-xl shadow-inner text-[11px] gap-0.5">
            <button
              onClick={() => onViewChange('bento')}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg font-medium whitespace-nowrap transition-all ${
                activeView === 'bento'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>Executive Bento</span>
            </button>
            <button
              onClick={() => onViewChange('ledger')}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg font-medium whitespace-nowrap transition-all ${
                activeView === 'ledger'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Table className="w-3.5 h-3.5 shrink-0" />
              <span>Auditor Ledger</span>
            </button>
            <button
              onClick={() => onViewChange('skills')}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg font-medium whitespace-nowrap transition-all ${
                activeView === 'skills'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Master {skillsCount || 37} Skills</span>
            </button>
            <button
              onClick={() => onViewChange('sheets')}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg font-medium whitespace-nowrap transition-all ${
                activeView === 'sheets'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              <span>PMS Census ({sheetsCount})</span>
            </button>
            <button
              onClick={() => onViewChange('excel')}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg font-medium whitespace-nowrap transition-all ${
                activeView === 'excel'
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Table2 className="w-3.5 h-3.5 shrink-0" />
              <span>Actual Excel</span>
            </button>
            <button
              onClick={() => onViewChange('activity')}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg font-medium whitespace-nowrap transition-all ${
                activeView === 'activity'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <History className="w-3.5 h-3.5 shrink-0" />
              <span>Activity Log</span>
            </button>
            <button
              onClick={() => onViewChange('governance')}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg font-medium whitespace-nowrap transition-all ${
                activeView === 'governance'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5 shrink-0" />
              <span>Governance</span>
            </button>
          </div>

          {/* Global Magnification / Reduce Controls */}
          <div className="flex items-center bg-slate-950/80 border border-slate-800 rounded-xl px-1.5 py-1 gap-0.5 text-xs" title="Magnify or Reduce Entire Report View">
            <button
              onClick={() => onGlobalZoomChange(Math.max(75, globalZoom - 10))}
              disabled={globalZoom <= 75}
              className="p-1 rounded-lg text-slate-400 hover:text-white disabled:opacity-40"
              aria-label="Global Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] font-semibold text-amber-400 px-1 min-w-[38px] text-center">
              {globalZoom}%
            </span>
            <button
              onClick={() => onGlobalZoomChange(Math.min(150, globalZoom + 10))}
              disabled={globalZoom >= 150}
              className="p-1 rounded-lg text-slate-400 hover:text-white disabled:opacity-40"
              aria-label="Global Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Global Full-Screen Report Toggle */}
          <button
            onClick={onToggleFullScreenReport}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-all ${
              isFullScreenReport
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
            }`}
            title={isFullScreenReport ? 'Exit Full-Screen Report' : 'Expand Report to Full Screen'}
            aria-label="Toggle Full-Screen Report"
          >
            {isFullScreenReport ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden xl:inline">{isFullScreenReport ? 'Exit Full' : 'Full View'}</span>
          </button>

          {/* Theme Toggle */}
          <button
            onClick={onToggleTheme}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-xl border border-slate-700 text-xs font-medium transition-all"
            title={theme === 'dark' ? 'Switch to Mayfair Light Mode' : 'Switch to Boardroom Dark Mode'}
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-400" />}
            <span className="hidden xl:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          {/* Action: Run New Audit */}
          <button
            onClick={onOpenAuditModal}
            disabled={!canExecuteAudit}
            title={canExecuteAudit ? 'Execute Automated Audit Pipeline' : 'Current role does not have Execute Audit permission'}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-3.5 py-1.5 rounded-xl shadow-lg shadow-amber-500/20 text-xs transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Run New Audit</span>
          </button>

          {/* Action: Export Report */}
          <button
            onClick={onExport}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-medium transition-all"
            title="Download Executive Audit Report"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {/* Signed-in User Badge & Sign Out */}
          {authUser && onLogout && (
            <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-800 rounded-xl px-2.5 py-1 text-[11px]">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="font-semibold text-slate-200 hidden md:inline">{authUser.display_name}</span>
              <button
                onClick={onLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="ml-1 p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
};
