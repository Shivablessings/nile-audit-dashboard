import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Play,
  CheckSquare,
  Square,
  Search,
  Loader2,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { SkillReference, PeriodMode } from '../types';
import { ReportUploadPanel } from './ReportUploadPanel';

const getLocalTodayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

interface ReportDateCheckResult {
  has_raw_reports: boolean;
  files_count: number;
  files?: { filename: string; detected_date: string | null; source: string; is_monthly: boolean; matches: boolean }[];
  detected_dates: string[];
  mismatches: { filename: string; detected_date: string; source: string }[];
  is_future?: boolean;
}

interface AuditRunnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  skills: SkillReference[];
  activeHotel: string;
  hotelName: string;
  auditDate?: string;
  startDate?: string;
  endDate?: string;
  availableDates?: string[];
  onAuditDateChange?: (d: string) => void;
  periodMode?: PeriodMode;
  roleKey?: string;
  userRole?: string;
  executedBy?: string;
  onRunSuccess: () => void;
}

export const AuditRunnerModal: React.FC<AuditRunnerModalProps> = ({
  isOpen,
  onClose,
  skills,
  activeHotel,
  hotelName,
  auditDate = '2026-11-21',
  startDate = '2026-11-01',
  endDate = '2026-11-21',
  availableDates = [],
  onAuditDateChange,
  periodMode = 'single',
  roleKey = 'dof',
  userRole = 'Internal Auditor',
  executedBy = 'Bandhu Automated Audit Engine',
  onRunSuccess
}) => {
  const todayIso = getLocalTodayIso();

  // Role-aware scope defaults
  const defaultScope = useMemo(() => {
    const r = (roleKey || 'dof').toLowerCase();
    if (r === 'gm' || r === 'hod_fo') return 'selective';
    if (r === 'auditor') return 'selective';
    return 'full';
  }, [roleKey]);

  const [scopeMode, setScopeMode] = useState<'full' | 'selective'>(defaultScope);
  const [selectedChecks, setSelectedChecks] = useState<number[]>(
    defaultScope === 'full' ? skills.map(s => s.check_no) : []
  );
  const [selectedDate, setSelectedDate] = useState<string>(auditDate <= todayIso ? auditDate : todayIso);
  const [selectedStartDate, setSelectedStartDate] = useState<string>(startDate <= todayIso ? startDate : todayIso);
  const [selectedEndDate, setSelectedEndDate] = useState<string>(endDate <= todayIso ? endDate : todayIso);
  const [dateCheck, setDateCheck] = useState<ReportDateCheckResult | null>(null);
  const [checkingDate, setCheckingDate] = useState(false);
  const [reportRefreshTick, setReportRefreshTick] = useState(0);

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [running, setRunning] = useState(false);
  const [runProgress, setRunProgress] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedChecks(skills.map(s => s.check_no));
  }, [skills, activeHotel]);

  useEffect(() => {
    setSelectedDate(auditDate <= todayIso ? auditDate : todayIso);
    setSelectedStartDate(startDate <= todayIso ? startDate : todayIso);
    setSelectedEndDate(endDate <= todayIso ? endDate : todayIso);
    if (isOpen) {
      setValidationError(null);
    }
  }, [isOpen, auditDate, startDate, endDate, todayIso]);

  // Verify raw reports vs chosen Audit Date whenever modal is open and date/hotel changes
  const effectiveUploadDate = periodMode === 'range' ? selectedEndDate : selectedDate;
  useEffect(() => {
    if (!isOpen || !effectiveUploadDate || !activeHotel) return;
    if (effectiveUploadDate > todayIso) {
      setDateCheck({ has_raw_reports: false, files_count: 0, files: [], detected_dates: [], mismatches: [], is_future: true });
      return;
    }
    const controller = new AbortController();
    let cancelled = false;
    setCheckingDate(true);
    fetch(`/api/verify-report-dates?hotel_id=${encodeURIComponent(activeHotel)}&audit_date=${encodeURIComponent(effectiveUploadDate)}`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && !data.error) setDateCheck(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCheckingDate(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isOpen, activeHotel, effectiveUploadDate, todayIso, reportRefreshTick]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !running) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, running, onClose]);

  const categories = useMemo(() => [
    { key: 'ALL', label: `All (${skills.length})` },
    { key: 'FO', label: 'Rooms & FO' },
    { key: 'FB', label: 'F&B & POS' },
    { key: 'FIN', label: 'Finance & Tax' },
    { key: 'OPS', label: 'Stores, HR & IT' }
  ], [skills.length]);

  const visibleSkills = useMemo(() => {
    return skills.filter(s => {
      const matchesSearch =
        s.module_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.pms_pos_codes.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(s.check_no).includes(searchQuery);

      const dept = s.department.toLowerCase();
      let matchesCat = true;
      if (categoryFilter === 'FO') {
        matchesCat = dept.includes('front office') || dept.includes('reservations') || dept.includes('revenue management');
      } else if (categoryFilter === 'FB') {
        matchesCat = dept.includes('food & beverage') || dept.includes('banquet');
      } else if (categoryFilter === 'FIN') {
        matchesCat = dept.includes('finance') || dept.includes('accounts') || dept.includes('cashier');
      } else if (categoryFilter === 'OPS') {
        matchesCat = dept.includes('stores') || dept.includes('purchasing') || dept.includes('human resources') || dept.includes('systems');
      }

      return matchesSearch && matchesCat;
    });
  }, [skills, searchQuery, categoryFilter]);

  if (!isOpen) return null;

  const isFutureDate =
    periodMode === 'range'
      ? (selectedStartDate > todayIso || selectedEndDate > todayIso)
      : selectedDate > todayIso;

  const toggleCheck = (checkNo: number) => {
    if (selectedChecks.includes(checkNo)) {
      setSelectedChecks(selectedChecks.filter(c => c !== checkNo));
    } else {
      setSelectedChecks([...selectedChecks, checkNo]);
    }
  };

  const handleSelectAll = () => setSelectedChecks(skills.map(s => s.check_no));
  const handleClearAll = () => setSelectedChecks([]);

  const handleExecuteAudit = async () => {
    setValidationError(null);
    if (isFutureDate) {
      setValidationError(`Future audit dates are not allowed (cannot exceed today ${todayIso}).`);
      return;
    }
    if (scopeMode !== 'full' && selectedChecks.length === 0) {
      setValidationError('Please select at least one audit parameter.');
      return;
    }

    setRunning(true);
    setRunProgress(15);

    try {
      const p1 = setTimeout(() => setRunProgress(45), 300);
      const p2 = setTimeout(() => setRunProgress(80), 600);

      const resp = await fetch('/api/run-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotel_id: activeHotel,
          date_start: periodMode === 'range' ? selectedStartDate : selectedDate,
          date_end: periodMode === 'range' ? selectedEndDate : selectedDate,
          mode: periodMode,
          executed_by: executedBy,
          scope_type: scopeMode === 'full' ? 'all' : 'selective',
          selected_parameters: scopeMode === 'full' ? skills.map(s => s.check_no) : selectedChecks
        })
      });

      clearTimeout(p1);
      clearTimeout(p2);
      setRunProgress(100);

      const result = await resp.json();
      if (!resp.ok || !result.success) {
        throw new Error(result.error || `Audit run failed (HTTP ${resp.status})`);
      }
      if (periodMode !== 'range' && onAuditDateChange) {
        onAuditDateChange(selectedDate);
      }
      setTimeout(() => {
        setRunning(false);
        onRunSuccess();
        onClose();
      }, 400);
    } catch (err) {
      console.error('Audit run error:', err);
      setValidationError(err instanceof Error ? err.message : 'Audit run failed');
      setRunning(false);
    }
  };

  const validQuickDates = availableDates.filter((d) => d <= todayIso).slice(0, 6);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="min-h-screen px-4 flex items-center justify-center py-8">
        <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-100 flex flex-col max-h-[90vh]">

          {/* MODAL HEADER */}
          <div className="px-6 py-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Play className="w-5 h-5 fill-current" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-tight">
                  Automated Hotel Audit Pipeline Runner
                </h2>
                <p className="text-xs text-slate-400">
                  Target: {hotelName} • Standard: ICAI Technical Guide & USALI 11th/12th
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              aria-label="Close Audit Runner Modal"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* SCROLLABLE MODAL BODY */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 min-h-0">
            {/* AUDIT DATE SELECTION BAR */}
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-500/40 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                    <Calendar className="w-4 h-4" />
                    <span>Select Audit Date:</span>
                  </div>

                  {periodMode === 'range' ? (
                    <div className="flex items-center gap-2 text-xs">
                      <input
                        type="date"
                        aria-label="Modal Audit Start Date"
                        max={todayIso}
                        value={selectedStartDate}
                        onChange={(e) => {
                          setSelectedStartDate(e.target.value);
                          setValidationError(null);
                        }}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:border-amber-400 focus:outline-none"
                      />
                      <span className="text-slate-400">to</span>
                      <input
                        type="date"
                        aria-label="Modal Audit End Date"
                        max={todayIso}
                        value={selectedEndDate}
                        onChange={(e) => {
                          setSelectedEndDate(e.target.value);
                          setValidationError(null);
                        }}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  ) : (
                    <input
                      type="date"
                      aria-label="Modal Audit Date"
                      max={todayIso}
                      value={selectedDate}
                      onChange={(e) => {
                        if (e.target.value) {
                          setSelectedDate(e.target.value);
                          setValidationError(null);
                        }
                      }}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none cursor-pointer"
                    />
                  )}

                  <span className="text-[11px] text-slate-400">
                    Max allowed: <strong className="font-mono text-slate-200">{todayIso}</strong> (future dates blocked)
                  </span>
                </div>

                {/* Pre-flight Report Date Match Status */}
                <div className="text-xs flex items-center gap-2">
                  {isFutureDate ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Future date blocked
                    </span>
                  ) : checkingDate ? (
                    <span className="inline-flex items-center gap-1.5 text-slate-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                      Verifying reports...
                    </span>
                  ) : dateCheck?.mismatches && dateCheck.mismatches.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Mismatch: reports dated {dateCheck.mismatches[0].detected_date}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedDate(dateCheck.mismatches[0].detected_date)}
                        className="px-2 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-[11px]"
                      >
                        Use {dateCheck.mismatches[0].detected_date}
                      </button>
                    </div>
                  ) : dateCheck && dateCheck.files_count > 0 ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {dateCheck.files_count} report(s) verified for {effectiveUploadDate}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      No raw uploads in folder — upload below or check existing DB
                    </span>
                  )}
                </div>
              </div>

              {/* Quick Available Date Chips */}
              {validQuickDates.length > 0 && periodMode !== 'range' && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-slate-400 mr-1">Recent Dates:</span>
                  {validQuickDates.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setSelectedDate(d);
                        setValidationError(null);
                      }}
                      className={`px-2 py-0.5 rounded-md font-mono border transition-colors ${
                        selectedDate === d
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* SERVER REPORT UPLOAD (CHANNELS 1-3) */}
            <div className="space-y-2">
              <ReportUploadPanel
                compact
                hotelId={activeHotel}
                auditDate={effectiveUploadDate}
                todayIso={todayIso}
                uploadedBy={executedBy}
                userRole={userRole}
                onUploadSuccess={() => setReportRefreshTick((t) => t + 1)}
                onSwitchAuditDate={(detectedDate) => {
                  if (periodMode === 'range') {
                    setSelectedEndDate(detectedDate);
                  } else {
                    setSelectedDate(detectedDate);
                  }
                  setValidationError(null);
                }}
              />
              {dateCheck?.files && dateCheck.files.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 px-1 text-[11px]">
                  <span className="text-slate-400 font-medium inline-flex items-center gap-1 mr-1">
                    <FileText className="w-3 h-3 text-emerald-400" />
                    Folder files ({dateCheck.files.length}):
                  </span>
                  {dateCheck.files.map((f) => (
                    <span
                      key={f.filename}
                      className={`px-2 py-0.5 rounded-md font-mono border ${
                        f.matches
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {f.filename}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* SCOPE SELECTION RADIO BAR */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Option 1: Full Audit */}
                <label
                  className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    scopeMode === 'full'
                      ? 'bg-amber-500/10 border-amber-500 shadow-md'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                  onClick={() => {
                    setScopeMode('full');
                    handleSelectAll();
                  }}
                >
                  <input
                    type="radio"
                    name="scopeMode"
                    checked={scopeMode === 'full'}
                    onChange={() => {}}
                    className="mt-1 text-amber-500 focus:ring-0"
                  />
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>Full Comprehensive Master Audit</span>
                      <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-amber-500/20 text-amber-300">
                        {skills.length} of {skills.length} Checks
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Executes all 37 authoritative modules across Opera PMS, Touche POS, Cash, and Balance Sheet.
                    </p>
                  </div>
                </label>

                {/* Option 2: Selective Scope */}
                <label
                  className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    scopeMode === 'selective'
                      ? 'bg-amber-500/10 border-amber-500 shadow-md'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                  onClick={() => setScopeMode('selective')}
                >
                  <input
                    type="radio"
                    name="scopeMode"
                    checked={scopeMode === 'selective'}
                    onChange={() => {}}
                    className="mt-1 text-amber-500 focus:ring-0"
                  />
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>Selective Scope Audit</span>
                      <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-sky-500/20 text-sky-300">
                        Custom Checklist
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Choose specific departments or individual parameters to run a targeted micro-audit.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* SELECTIVE SCOPE CONFIGURATION PANEL */}
            <div className="space-y-3">
              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {categories.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCategoryFilter(c.key)}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                        categoryFilter === c.key
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search parameter or code..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg pl-8 pr-3 py-1 text-xs text-slate-100 placeholder-slate-500 focus:outline-none w-44"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs px-1 text-slate-400">
                <span className="flex items-center gap-2">
                  <span className="font-semibold text-white">
                    {selectedChecks.length} of {skills.length}
                  </span>
                  <span>Audit Parameters Selected</span>
                </span>
                <span className="text-[11px] text-amber-400">
                  Click any row or checkbox to include/exclude
                </span>
              </div>

              <div className="max-h-56 overflow-y-auto border border-slate-800/80 rounded-2xl bg-slate-950/40 p-2 divide-y divide-slate-800/50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {visibleSkills.map((skill) => {
                    const isChecked = selectedChecks.includes(skill.check_no);

                    return (
                      <div
                        key={skill.id}
                        onClick={() => toggleCheck(skill.check_no)}
                        className={`p-2.5 rounded-xl border cursor-pointer select-none transition-all flex items-start gap-2.5 ${
                          isChecked
                            ? 'bg-amber-500/10 border-amber-500/30 text-white'
                            : 'bg-slate-900/60 border-slate-800/80 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <button type="button" className="mt-0.5 text-amber-400 shrink-0">
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 fill-amber-500/20 text-amber-400" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-600" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-amber-400">
                              #{skill.check_no < 10 ? `0${skill.check_no}` : skill.check_no}
                            </span>
                            <span className="text-xs font-semibold truncate">
                              {skill.module_name}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 truncate mt-0.5">
                            {skill.pms_pos_codes.split('|')[1]?.trim() || skill.primary_report_ref.split('&')[0]}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* RUNNING PROGRESS OVERLAY */}
          {running && (
            <div className="px-6 py-2 bg-slate-950/90 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-amber-400 font-medium">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running automated audit pipeline ({selectedChecks.length} checks for {selectedDate})...
                </span>
                <span className="font-mono">{runProgress}%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${runProgress}%` }}
                />
              </div>
            </div>
          )}

          {validationError && (
            <div className="mx-6 mb-3 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2 text-xs text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* MODAL FOOTER */}
          <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Selected: <strong className="text-white font-mono">{selectedChecks.length} Parameters</strong> • Date: <strong className="text-amber-400 font-mono">{periodMode === 'range' ? `${selectedStartDate}..${selectedEndDate}` : selectedDate}</strong>
            </span>

            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteAudit}
                disabled={running || selectedChecks.length === 0 || isFutureDate}
                className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-amber-500/20 text-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {running ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Executing Pipeline...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Execute Audit Pipeline</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
