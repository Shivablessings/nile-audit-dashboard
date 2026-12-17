/**
 * AppShell — Root layout component
 * Composes TopBar + ContextBar + Main Content + Drawers
 */

import React from 'react';
import { TopBar } from './TopBar';
import { ContextBar } from './ContextBar';
import { InspectionDrawer } from '../InspectionDrawer';
import { AuditRunnerModal } from '../AuditRunnerModal';
import { Hotel, Observation, AuthUser, PeriodMode } from '../../types';

interface AppShellProps {
  // TopBar props
  hotels: Hotel[];
  activeHotel: string;
  onHotelChange: (hotelId: string) => void;
  authUser: AuthUser | null;
  onLogout: () => void;
  canViewAllHotels?: boolean;
  notificationsCount?: number;
  onNotificationsClick?: () => void;
  onMenuClick?: () => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  globalZoom?: number;
  onGlobalZoomChange?: (z: number) => void;
  isFullScreenReport?: boolean;
  onToggleFullScreenReport?: () => void;

  // ContextBar props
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
  totalLeakage?: number;
  criticalCount?: number;

  // Main content
  children: React.ReactNode;

  // InspectionDrawer props
  selectedObservation: Observation | null;
  onCloseDrawer: () => void;
  onUpdateObservation: (obs: Observation) => Promise<void>;
  onNavigateToSheet: (sheetKey: string) => void;
  totalObservations: number;
  hotelName: string;

  // AuditRunnerModal props
  isAuditModalOpen: boolean;
  onCloseAuditModal: () => void;
  skills: any[];
  executedBy: string;
  userRole?: string;
  onRunSuccess: () => void;

  // Layout options
  isRefreshing?: boolean;
  loading?: boolean;
  apiError?: string | null;
  onRetry?: () => void;
}

export const AppShell: React.FC<AppShellProps> = ({
  // TopBar
  hotels,
  activeHotel,
  onHotelChange,
  authUser,
  onLogout,
  canViewAllHotels = true,
  notificationsCount = 0,
  onNotificationsClick,
  onMenuClick,

  // TopBar theme
  theme = 'dark',
  onToggleTheme = () => {},

  // ContextBar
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
  totalLeakage = 0,
  criticalCount = 0,

  // Main
  children,

  // Drawer
  selectedObservation,
  onCloseDrawer,
  onUpdateObservation,
  onNavigateToSheet,
  totalObservations,
  hotelName,

  // Modal
  isAuditModalOpen,
  onCloseAuditModal,
  skills,
  executedBy,
  userRole,
  onRunSuccess,

  // Layout
  isFullScreenReport = false,
  globalZoom = 100,
  onGlobalZoomChange,
  onToggleFullScreenReport = () => {},
  isRefreshing = false,
  loading = false,
  apiError = null,
  onRetry,
}) => {
  const activeHotelObj = hotels.find(h => h.id === activeHotel);
  const activeHotelName = activeHotel === 'all'
    ? 'All Nile Hotels (Consolidated)'
    : (activeHotelObj?.name || activeHotel);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0b0f19] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">

      {/* STICKY HEADER STACK (TopBar + ContextBar never overlap) */}
      <div className="sticky top-0 z-50 flex flex-col w-full">
        {/* TOP BAR */}
        <TopBar
          hotels={hotels}
          activeHotel={activeHotel}
          onHotelChange={onHotelChange}
          authUser={authUser}
          onLogout={onLogout}
          canViewAllHotels={canViewAllHotels}
          notificationsCount={notificationsCount}
          onNotificationsClick={onNotificationsClick}
          onMenuClick={onMenuClick}
          theme={theme}
          onToggleTheme={onToggleTheme}
          globalZoom={globalZoom}
          onGlobalZoomChange={onGlobalZoomChange}
          isFullScreenReport={isFullScreenReport}
          onToggleFullScreenReport={onToggleFullScreenReport}
        />

        {/* CONTEXT BAR */}
        <ContextBar
          activeView={activeView}
          onViewChange={onViewChange}
          periodMode={periodMode}
          onPeriodModeChange={onPeriodModeChange}
          auditDate={auditDate}
          onAuditDateChange={onAuditDateChange}
          startDate={startDate}
          onStartDateChange={onStartDateChange}
          endDate={endDate}
          onEndDateChange={onEndDateChange}
          monthVal={monthVal}
          onMonthChange={onMonthChange}
          availableDates={availableDates}
          availableMonths={availableMonths}
          onOpenAuditModal={onOpenAuditModal}
          onExport={onExport}
          canExecuteAudit={canExecuteAudit}
          authUser={authUser}
          totalLeakage={totalLeakage}
          criticalCount={criticalCount}
        />
      </div>

      {/* MAIN VIEWPORT CONTAINER */}
      <main
        className={`flex-1 w-full mx-auto transition-all ${
          isFullScreenReport ? 'max-w-full px-2 lg:px-4 py-2' : 'max-w-[1920px] px-3 lg:px-5 py-3'
        }`}
        style={{ zoom: globalZoom / 100 } as React.CSSProperties}
      >
        {/* Refreshing indicator */}
        {isRefreshing && (
          <div className="mb-3 rounded-xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-2 text-xs text-amber-300 flex items-center gap-2">
            <svg className="w-3.5 h-3.5 animate-spin text-amber-400" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
              <path className="opacity-75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" fill="currentColor" />
            </svg>
            <span>Refreshing audit data...</span>
          </div>
        )}

        {/* API Error */}
        {apiError && (
          <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-300 flex items-center justify-between">
            <span>API Connection Error: {apiError}</span>
            <button
              onClick={onRetry}
              className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 font-semibold"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="h-[60vh] flex flex-col items-center justify-center gap-4 text-slate-400">
            <svg className="w-8 h-8 animate-spin text-amber-400" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
              <path className="opacity-75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" fill="currentColor" />
            </svg>
            <div className="text-sm font-semibold tracking-wide">
              Loading Executive Audit & Governance Suite...
            </div>
            <div className="text-xs text-slate-500">
              Fetching Opera PMS & Touche POS Census Data
            </div>
          </div>
        ) : (
          children
        )}

      </main>

      {/* INSPECTION DRAWER */}
      <InspectionDrawer
        observation={selectedObservation}
        hotelName={hotelName}
        totalObservations={totalObservations}
        onClose={onCloseDrawer}
        onUpdateObservation={onUpdateObservation}
        onNavigateToSheet={onNavigateToSheet}
      />

      {/* AUDIT RUNNER MODAL */}
      <AuditRunnerModal
        isOpen={isAuditModalOpen}
        onClose={onCloseAuditModal}
        skills={skills}
        activeHotel={activeHotel === 'all' ? (hotels[0]?.id || 'radisson-kandla') : activeHotel}
        hotelName={activeHotelName}
        auditDate={auditDate}
        startDate={startDate}
        endDate={endDate}
        availableDates={availableDates}
        onAuditDateChange={onAuditDateChange}
        periodMode={periodMode}
        roleKey={authUser?.role_key}
        userRole={userRole || authUser?.role_title}
        executedBy={executedBy}
        onRunSuccess={onRunSuccess}
      />

      {/* FOOTER BAR */}
      <footer className="border-t border-slate-800/80 bg-slate-950/60 py-4 px-4 lg:px-8 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 mt-auto">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span>Audit • Nile Hospitality Group Governance Architecture</span>
          <span className="text-slate-700">•</span>
          <span>Zero Fabrication & 100% Provenance Lineage</span>
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          {activeHotelName} • Port 5196
        </div>
      </footer>

    </div>
  );
};

export default AppShell;