import React, { useState, useEffect } from 'react';
import { AppShell } from './components/shell/AppShell';
import { AuditorLedger } from './components/AuditorLedger';
import { SkillsReference } from './components/SkillsReference';
import { WorkingSheets } from './components/WorkingSheets';
import { ActivityLogView } from './components/ActivityLogView';
import { GovernanceSettingsView } from './components/GovernanceSettingsView';
import { ExcelWorkbookViewer } from './components/ExcelWorkbookViewer';
import { LoginScreen } from './components/LoginScreen';
import { DOFOverview } from './components/roles/DOFOverview';
import { MDExecutiveSummary } from './components/roles/MDExecutiveSummary';
import { GMPropertyCockpit } from './components/roles/GMPropertyCockpit';
import { AuditorWorkpaperProgram } from './components/roles/AuditorWorkpaperProgram';
import { HODMyWorkQueue } from './components/roles/HODMyWorkQueue';
import { MDExceptionsView } from './components/roles/MDExceptionsView';
import { MDCertifyView } from './components/roles/MDCertifyView';
import { GMHODAccountability } from './components/roles/GMHODAccountability';
import { GMWaiverQueue } from './components/roles/GMWaiverQueue';
import { GMReports } from './components/roles/GMReports';
import { AuditorWorkpapers } from './components/roles/AuditorWorkpapers';
import { AuditorEvidenceVault } from './components/roles/AuditorEvidenceVault';
import { AuditorSamplingPlanner } from './components/roles/AuditorSamplingPlanner';
import { AuditorOpinion } from './components/roles/AuditorOpinion';
import { HODEvidence } from './components/roles/HODEvidence';
import { FCReconciliation } from './components/roles/FCReconciliation';
import { AdminDashboard } from './components/roles/AdminDashboard';
import { GovernanceIngestion } from './components/GovernanceIngestion';
import { GovernanceUsers } from './components/GovernanceUsers';
import { GovernanceThresholds } from './components/GovernanceThresholds';
import { GovernanceSkills } from './components/GovernanceSkills';
import { GovernanceRBAC } from './components/GovernanceRBAC';
import {
  Hotel,
  AuditMaster,
  Observation,
  SkillReference,
  SheetMeta,
  PeriodMode,
  UserRoleConfig,
  GroupPropertySummary,
  AuthUser
} from './types';
import { Loader2 } from 'lucide-react';

export const App: React.FC = () => {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [activeHotel, setActiveHotel] = useState<string>('radisson-kandla');
  const [periodMode, setPeriodMode] = useState<PeriodMode>('single');
  const [auditDate, setAuditDate] = useState<string>('2026-11-21');
  const [startDate, setStartDate] = useState<string>('2026-11-01');
  const [endDate, setEndDate] = useState<string>('2026-11-21');
  const [monthVal, setMonthVal] = useState<string>('2026-11');
  const [availableDates, setAvailableDates] = useState<string[]>(['2026-11-21']);
  const [availableMonths, setAvailableMonths] = useState<string[]>(['2026-11', '2026-10']);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('nile_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    localStorage.setItem('nile_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('theme-light');
    } else {
      document.documentElement.classList.remove('theme-light');
    }
  }, [theme]);

  const [master, setMaster] = useState<AuditMaster>({
    hotel_id: 'radisson-kandla',
    audit_date: '2026-11-21',
    total_checks: 0,
    checks_compliant: 0,
    checks_warning: 0,
    checks_critical: 0,
    total_leakage: 0,
    status: 'Loading...'
  });

  const [observations, setObservations] = useState<Observation[]>([]);
  const [skills, setSkills] = useState<SkillReference[]>([]);
  const [sheets, setSheets] = useState<SheetMeta[]>([]);
  const [roles, setRoles] = useState<UserRoleConfig[]>([]);
  const [activeRoleKey, setActiveRoleKey] = useState<string>('dof');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [groupProperties, setGroupProperties] = useState<GroupPropertySummary[]>([]);

  const [activeView, setActiveView] = useState<string>('bento');
  const [selectedObservation, setSelectedObservation] = useState<Observation | null>(null);
  const [targetSheetKey, setTargetSheetKey] = useState<string | null>(null);
  const [preferredExcelFile, setPreferredExcelFile] = useState<string | null>(null);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [notificationsCount, setNotificationsCount] = useState(3);

  const handleNotificationsClick = () => {
    // NotificationSystem is self-managed; bell click opens/closes dropdown locally
  };
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [globalZoom, setGlobalZoom] = useState<number>(() => {
    const saved = Number(localStorage.getItem('nile_global_zoom'));
    return saved >= 75 && saved <= 150 ? saved : 100;
  });
  const [isFullScreenReport, setIsFullScreenReport] = useState(false);

  useEffect(() => {
    localStorage.setItem('nile_global_zoom', String(globalZoom));
  }, [globalZoom]);

  const toggleFullScreenReport = () => {
    setIsFullScreenReport((prev) => {
      const next = !prev;
      if (next && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      return next;
    });
  };

  // Keyboard shortcuts: Cmd/Ctrl+K or / to focus search, Esc to close modals/drawers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      const isSlash = e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
      const isEsc = e.key === 'Escape';

      if (isEsc) {
        if (selectedObservation) setSelectedObservation(null);
        if (isAuditModalOpen) setIsAuditModalOpen(false);
      }

      if (isCmdK || isSlash) {
        e.preventDefault();
        const searchInput = document.querySelector('input[type="search"]') as HTMLInputElement | null;
        if (searchInput) searchInput.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedObservation, isAuditModalOpen]);

  const loadRoles = () => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(data => {
        if (data.roles) setRoles(data.roles);
      })
      .catch(err => console.error("Error fetching roles:", err));
  };

  // 1. Check Session + Load Hotels & Roles
  useEffect(() => {
    fetch('/api/me')
      .then(r => r.json())
      .then(data => {
        if (data.authenticated && data.user) {
          setAuthUser(data.user);
          setActiveRoleKey(data.user.role_key);
          if (data.user.hotel_scope && data.user.hotel_scope !== 'all') {
            setActiveHotel(data.user.hotel_scope);
          }
        }
      })
      .catch(() => {})
      .finally(() => setAuthChecking(false));

    fetch('/api/hotels')
      .then(res => res.json())
      .then(data => {
        if (data.hotels) {
          setHotels(data.hotels);
        }
      })
      .catch(err => console.error("Error fetching hotels:", err));
    loadRoles();
  }, []);

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' }).catch(() => {});
    setAuthUser(null);
  };

  // Load available dates when activeHotel changes
  useEffect(() => {
    fetch(`/api/dates?hotel_id=${activeHotel}`)
      .then(r => r.json())
      .then(data => {
        if (data.dates && data.dates.length > 0) setAvailableDates(data.dates);
        if (data.months && data.months.length > 0) setAvailableMonths(data.months);
      })
      .catch(err => console.error("Error fetching dates:", err));
  }, [activeHotel]);

  // 2. Fetch Audit Summary & Observations (non-blocking after initial load)
  const fallbackHotelId = hotels[0]?.id || 'radisson-kandla';
  const loadAuditData = (hotelId: string, signal?: AbortSignal) => {
    if (!hasLoadedOnce) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }
    // Reset per-hotel data immediately so stale metrics from the previous
    // hotel never render in KPI cards while the new data is fetching.
    setObservations([]);
    setMaster({
      hotel_id: hotelId === 'all' ? fallbackHotelId : hotelId,
      audit_date: auditDate,
      total_checks: 0,
      checks_compliant: 0,
      checks_warning: 0,
      checks_critical: 0,
      total_leakage: 0,
      status: 'Loading...'
    });
    setApiError(null);
    const summaryUrl = `/api/audit-summary?hotel_id=${hotelId}&mode=${periodMode}&audit_date=${auditDate}&start_date=${startDate}&end_date=${endDate}&month=${monthVal}`;
    const resolvedHotel = hotelId === 'all' ? fallbackHotelId : hotelId;
    const fetchJson = async (url: string) => {
      const r = await fetch(url, { signal });
      if (!r.ok) throw new Error(`HTTP ${r.status} from ${url}`);
      return r.json();
    };
    Promise.all([
      fetchJson(summaryUrl),
      fetchJson(`/api/skills-reference?hotel_id=${resolvedHotel}`),
      fetchJson(`/api/available-sheets?hotel_id=${resolvedHotel}&audit_date=${auditDate}`),
      fetchJson('/api/group-comparison')
    ])
    .then(([summaryData, skillsData, sheetsData, groupData]) => {
      if (summaryData.master) setMaster(summaryData.master);
      if (summaryData.observations) setObservations(summaryData.observations);
      if (skillsData.skills) setSkills(skillsData.skills);
      if (sheetsData.sheets) setSheets(sheetsData.sheets);
      if (groupData.properties) setGroupProperties(groupData.properties);
      setHasLoadedOnce(true);
    })
    .catch(err => {
      if (err?.name === 'AbortError') return;
      console.error("Error loading audit data:", err);
      setApiError(err instanceof Error ? err.message : 'Failed to load audit data');
    })
    .finally(() => {
      if (!signal?.aborted) {
        setLoading(false);
        setIsRefreshing(false);
      }
    });
  };

  useEffect(() => {
    const controller = new AbortController();
    loadAuditData(activeHotel, controller.signal);
    return () => controller.abort();
  }, [activeHotel, periodMode, auditDate, startDate, endDate, monthVal]);

  // Handler: Update Observation via POST /api/update-observation
  const activeRoleObj = roles.find(r => r.role_key === activeRoleKey);
  const handleUpdateObservation = async (updatedObs: Observation) => {
    const resp = await fetch('/api/update-observation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: updatedObs.id,
        responsible_hod: updatedObs.responsible_hod,
        resolution_status: updatedObs.resolution_status,
        action_remarks: updatedObs.action_remarks,
        user_role: activeRoleObj?.role_title || authUser?.role_title || 'Director of Finance (DOF)',
        user_name: authUser?.display_name || activeRoleObj?.user_name_default || 'DF Amit (Corporate)'
      })
    });
    const data = await resp.json();
    if (data.success) {
      const savedObs = { ...updatedObs, updated_at: new Date().toISOString().slice(0, 19).replace('T', ' ') };
      setObservations(prev => prev.map(o => o.id === savedObs.id ? savedObs : o));
      setSelectedObservation(savedObs);
    } else {
      throw new Error(data.error || 'Failed to update observation');
    }
  };

  // Handler: Navigate to sheet from drawer
  const handleNavigateToSheet = (sheetKey: string) => {
    setTargetSheetKey(sheetKey);
    setActiveView('sheets');
  };

  const activeHotelObj = hotels.find(h => h.id === activeHotel);
  const activeHotelName = activeHotel === 'all' ? 'All Nile Hotels (Consolidated)' : (activeHotelObj?.name || activeHotel);

  // Handler: Export Live Boardroom Excel Pack (.xlsx)
  const handleExport = () => {
    window.location.href = `/api/export-pack?hotel_id=${encodeURIComponent(activeHotel)}&audit_date=${encodeURIComponent(auditDate)}`;
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#0b0f19] text-slate-300 flex items-center justify-center gap-3 text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
        <span>Verifying Governance Session...</span>
      </div>
    );
  }

  if (!authUser) {
    return (
      <LoginScreen
        onLoginSuccess={(u) => {
          setAuthUser(u);
          setActiveRoleKey(u.role_key);
          if (u.hotel_scope && u.hotel_scope !== 'all') {
            setActiveHotel(u.hotel_scope);
          }
        }}
      />
    );
  }

  const onMenuClick = () => {
    // Mobile hamburger — toggle drawer if future drawer is added; for now no-op
  };

  return (
    <AppShell
      // TopBar props
      hotels={hotels}
      activeHotel={activeHotel}
      onHotelChange={(hId) => {
        setActiveHotel(hId);
        setSelectedObservation(null);
        setTargetSheetKey(null);
      }}
      authUser={authUser}
      onLogout={handleLogout}
      canViewAllHotels={authUser.can_view_all_hotels}
      canExecuteAudit={authUser.can_execute_audit}
      notificationsCount={notificationsCount}
      onNotificationsClick={handleNotificationsClick}
      theme={theme}
      onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}

      // ContextBar props
      activeView={activeView}
      onViewChange={(view) => setActiveView(view)}
      periodMode={periodMode}
      onPeriodModeChange={(m) => setPeriodMode(m)}
      auditDate={auditDate}
      onAuditDateChange={(d) => setAuditDate(d)}
      startDate={startDate}
      onStartDateChange={(d) => setStartDate(d)}
      endDate={endDate}
      onEndDateChange={(d) => setEndDate(d)}
      monthVal={monthVal}
      onMonthChange={(m) => setMonthVal(m)}
      availableDates={availableDates}
      availableMonths={availableMonths}
      onOpenAuditModal={() => setIsAuditModalOpen(true)}
      onExport={handleExport}
      totalLeakage={periodMode === 'single' ? observations.reduce((s, o) => s + (o.leakage_amount || 0), 0) : (master.total_leakage || 0)}
      criticalCount={periodMode === 'single' ? observations.filter(o => o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK').length : (master.checks_critical || 0)}

      // Main content
      children={
        <>
          {/* VIEW 1: ROLE HOME VIEW (persona-tailored home view via useRoleView) */}
          {activeView === 'bento' && (
            <>
              {activeRoleKey === 'dof' && (
                <DOFOverview
                  master={master}
                  observations={observations}
                  periodMode={periodMode}
                  skillsCount={skills.length}
                  sheetsCount={sheets.length}
                  skills={skills}
                  auditDate={auditDate}
                  hotelObj={activeHotelObj}
                  activeHotel={activeHotel}
                  groupProperties={groupProperties}
                  onSelectHotel={(hId) => {
                    setActiveHotel(hId);
                    setSelectedObservation(null);
                    setTargetSheetKey(null);
                  }}
                  onSelectObservation={(obs) => setSelectedObservation(obs)}
                  onFilterSeverity={(sev) => {
                    setSeverityFilter(sev);
                    setActiveView('ledger');
                  }}
                  onSwitchToLedger={() => setActiveView('ledger')}
                />
              )}
              {activeRoleKey === 'md_ceo' && activeView === 'bento' && (
                <MDExecutiveSummary
                  master={master}
                  observations={observations}
                  hotelObj={activeHotelObj}
                  activeHotel={activeHotel}
                  groupProperties={groupProperties}
                />
              )}
              {activeRoleKey === 'gm' && activeView === 'bento' && (
                <GMPropertyCockpit
                  master={master}
                  observations={observations}
                  hotelObj={activeHotelObj}
                  activeHotel={activeHotel}
                />
              )}
              {activeRoleKey === 'auditor' && activeView === 'bento' && (
                <AuditorWorkpaperProgram
                  observations={observations}
                />
              )}
              {activeRoleKey === 'hod_fo' && activeView === 'bento' && (
                <HODMyWorkQueue
                  observations={observations}
                />
              )}
            </>
          )}

          {/* MD Sub-tabs */}
          {activeRoleKey === 'md_ceo' && activeView === 'exceptions' && (
            <MDExceptionsView
              observations={observations}
              groupProperties={groupProperties}
              activeHotel={activeHotel}
              hotelObj={activeHotelObj}
            />
          )}
          {activeRoleKey === 'md_ceo' && activeView === 'certify' && (
            <MDCertifyView
              observations={observations}
              groupProperties={groupProperties}
              activeHotel={activeHotel}
            />
          )}
          {activeRoleKey === 'md_ceo' && activeView === 'board' && (
            <BoardPackExporter
              hotels={hotels}
              activeHotel={activeHotel}
              master={master}
              observations={observations}
              onExport={handleExport}
            />
          )}

          {/* GM Sub-tabs */}
          {activeRoleKey === 'gm' && activeView === 'hods' && (
            <GMHODAccountability
              observations={observations}
              activeHotel={activeHotel}
            />
          )}
          {activeRoleKey === 'gm' && activeView === 'waivers' && (
            <GMWaiverQueue
              observations={observations}
              activeHotel={activeHotel}
            />
          )}
          {activeRoleKey === 'gm' && activeView === 'reports' && (
            <GMReports
              observations={observations}
              groupProperties={groupProperties}
              activeHotel={activeHotel}
            />
          )}

          {/* Auditor Sub-tabs */}
          {activeRoleKey === 'auditor' && activeView === 'workpapers' && (
            <AuditorWorkpapers observations={observations} />
          )}
          {activeRoleKey === 'auditor' && activeView === 'evidence' && (
            <AuditorEvidenceVault observations={observations} />
          )}
          {activeRoleKey === 'auditor' && activeView === 'sampling' && (
            <AuditorSamplingPlanner observations={observations} />
          )}
          {activeRoleKey === 'auditor' && activeView === 'opinion' && (
            <AuditorOpinion observations={observations} />
          )}

          {/* HOD/FC Sub-tabs */}
          {(activeRoleKey === 'hod_fo' || activeRoleKey === 'fc') && activeView === 'evidence' && (
            <HODEvidence observations={observations} activeHotel={activeHotel} />
          )}
          {activeRoleKey === 'fc' && activeView === 'reconciliation' && (
            <FCReconciliation observations={observations} activeHotel={activeHotel} />
          )}

          {/* Admin Sub-tabs */}
          {activeRoleKey === 'admin' && activeView === 'ingestion' && (
            <GovernanceIngestion activeHotel={activeHotel} />
          )}
          {activeRoleKey === 'admin' && activeView === 'users' && (
            <GovernanceUsers activeHotel={activeHotel} />
          )}
          {activeRoleKey === 'admin' && activeView === 'thresholds' && (
            <GovernanceThresholds activeHotel={activeHotel} />
          )}
          {activeRoleKey === 'admin' && activeView === 'skills' && (
            <GovernanceSkills activeHotel={activeHotel} />
          )}
          {activeRoleKey === 'admin' && activeView === 'roles' && (
            <GovernanceRBAC activeHotel={activeHotel} />
          )}
          {activeRoleKey === 'admin' && activeView === 'bento' && (
            <AdminDashboard authUser={authUser} />
          )}

          {/* VIEW 2: AUDITOR LEDGER REGISTER */}
          {activeView === 'ledger' && (
            <AuditorLedger
              observations={observations}
              onSelectObservation={(obs) => setSelectedObservation(obs)}
              severityFilter={severityFilter}
              onSeverityFilterChange={(sev) => setSeverityFilter(sev)}
            />
          )}

          {/* VIEW 3: MASTER 37 SKILLS ENCYCLOPEDIA */}
          {activeView === 'skills' && (
            <SkillsReference
              skills={skills}
              activeHotel={activeHotel === 'all' ? fallbackHotelId : activeHotel}
              hotelName={activeHotelObj?.name || 'Radisson Blu Resort & Spa Kandla'}
              hotelState={activeHotelObj?.state || 'Gujarat'}
              canEditSkills={authUser.can_edit_skills}
              onSkillUpdated={() => loadAuditData(activeHotel)}
            />
          )}

          {/* VIEW 4: LIVE PMS WORKING SHEETS */}
          {activeView === 'sheets' && (
            <WorkingSheets
              sheets={sheets}
              activeHotel={activeHotel === 'all' ? fallbackHotelId : activeHotel}
              auditDate={auditDate}
              initialSheetKey={targetSheetKey}
              onOpenActualExcel={(sheetTitle) => {
                setPreferredExcelFile(sheetTitle);
                setActiveView('excel');
              }}
            />
          )}

          {/* VIEW 5: ACTUAL EXCEL WORKBOOK VIEWER */}
          {activeView === 'excel' && (
            <ExcelWorkbookViewer
              activeHotel={activeHotel}
              auditDate={auditDate}
              preferredFilename={preferredExcelFile}
            />
          )}

          {/* VIEW 6: CHRONOLOGICAL ACTIVITY LOG */}
          {activeView === 'activity' && (
            <ActivityLogView activeHotel={activeHotel} />
          )}

          {/* VIEW 7: SETTINGS & MORE TOOLS */}
          {(activeView === 'governance' || activeView === 'risks' || activeView === 'group' || activeView === 'signoff') && (
            <GovernanceSettingsView
              activeHotel={activeHotel}
              auditDate={auditDate}
              onAuditDateChange={(d) => setAuditDate(d)}
              onAuditCompleted={() => loadAuditData(activeHotel)}
              hotels={hotels}
              roles={roles}
              activeRoleKey={activeRoleKey}
              onActiveRoleChange={(rk) => setActiveRoleKey(rk)}
              onRolesUpdated={loadRoles}
              canManageAdmin={authUser.role_key === 'admin' || authUser.role_key === 'dof' || authUser.role_key === 'md_ceo'}
              canEditThresholds={authUser.can_edit_skills || authUser.role_key === 'admin' || authUser.role_key === 'dof' || authUser.role_key === 'md_ceo'}
              canEditSkills={authUser.can_edit_skills}
              skills={skills}
              observations={observations}
              groupProperties={groupProperties}
              onSkillUpdated={() => loadAuditData(activeHotel)}
              onSelectHotel={(hId) => {
                setActiveHotel(hId);
                setSelectedObservation(null);
                setTargetSheetKey(null);
              }}
              onSelectObservation={(obs) => setSelectedObservation(obs)}
              initialSubTab={activeView === 'risks' || activeView === 'group' || activeView === 'signoff' ? 'more' : 'ingestion'}
              initialMoreTab={activeView === 'risks' || activeView === 'group' || activeView === 'signoff' ? activeView : 'skills'}
            />
          )}
        </>
      }

      // InspectionDrawer props
      selectedObservation={selectedObservation}
      onCloseDrawer={() => setSelectedObservation(null)}
      onUpdateObservation={handleUpdateObservation}
      onNavigateToSheet={handleNavigateToSheet}
      totalObservations={observations.length}
      hotelName={activeHotelName}

      // AuditRunnerModal props
      isAuditModalOpen={isAuditModalOpen}
      onCloseAuditModal={() => setIsAuditModalOpen(false)}
      skills={skills}
      executedBy={activeRoleObj?.user_name_default || 'Bandhu Automated Audit Engine'}
      userRole={activeRoleObj?.role_title || authUser?.role_title || 'Internal Auditor'}
      onRunSuccess={() => loadAuditData(activeHotel)}

      // Layout options
      isFullScreenReport={isFullScreenReport}
      globalZoom={globalZoom}
      onGlobalZoomChange={setGlobalZoom}
      onToggleFullScreenReport={toggleFullScreenReport}
      isRefreshing={isRefreshing}
      loading={loading}
      apiError={apiError}
    />
  );
};

export default App;