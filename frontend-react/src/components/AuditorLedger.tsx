import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  ArrowUpDown,
  ChevronRight,
  RotateCcw
} from 'lucide-react';
import { Observation } from '../types';
import { StatusPill } from './StatusPill';
import { getStatusFromRisk, STATUS_TAXONOMY } from '../design-system/status';

interface AuditorLedgerProps {
  observations: Observation[];
  onSelectObservation: (obs: Observation) => void;
  severityFilter: string;
  onSeverityFilterChange: (sev: string) => void;
}

type ColKey = 'point_no' | 'severity' | 'parameter' | 'discrepancy' | 'finding' | 'hod' | 'status' | 'action';

const DEFAULT_COL_WIDTHS: Record<ColKey, number> = {
  point_no: 48,
  severity: 92,
  parameter: 210,
  discrepancy: 105,
  finding: 520,
  hod: 130,
  status: 135,
  action: 82
};

const STORAGE_KEY = 'corporate_audit_ledger_col_widths_v1';

export const AuditorLedger: React.FC<AuditorLedgerProps> = ({
  observations,
  onSelectObservation,
  severityFilter,
  onSeverityFilterChange
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'RESOLVED'>('ALL');
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [pageSize, setPageSize] = useState<number>(25);
  const [page, setPage] = useState<number>(1);
  const [sortField, setSortField] = useState<'point_no' | 'leakage_amount'>('point_no');
  const [sortAsc, setSortAsc] = useState(true);

  const [colWidths, setColWidths] = useState<Record<ColKey, number>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_COL_WIDTHS, ...JSON.parse(saved) } : DEFAULT_COL_WIDTHS;
    } catch {
      return DEFAULT_COL_WIDTHS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(colWidths));
    } catch {
      // ignore storage quota errors
    }
  }, [colWidths]);

  const resizingRef = useRef<{ col: ColKey; startX: number; startW: number } | null>(null);

  const startResize = (col: ColKey, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    resizingRef.current = { col, startX: e.clientX, startW: colWidths[col] };

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!resizingRef.current) return;
      const { col: activeCol, startX, startW } = resizingRef.current;
      const nextWidth = Math.max(44, startW + (moveEvent.clientX - startX));
      setColWidths((prev) => ({ ...prev, [activeCol]: nextWidth }));
    };

    const onMouseUp = () => {
      resizingRef.current = null;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  // Filter & Search Logic
  const filteredObservations = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return observations.filter((obs) => {
      const matchesSearch =
        (obs.parameter_name ?? '').toLowerCase().includes(q) ||
        (obs.discrepancy_summary ?? '').toLowerCase().includes(q) ||
        (obs.trx_codes_popover ?? '').toLowerCase().includes(q) ||
        (obs.responsible_hod ?? '').toLowerCase().includes(q);

      let matchesSeverity = true;
      if (severityFilter === 'HIGH RISK') {
        matchesSeverity = obs.risk_rating === 'HIGH RISK' || obs.risk_rating === 'CRITICAL RISK';
      } else if (severityFilter === 'MEDIUM RISK') {
        matchesSeverity = obs.risk_rating === 'MEDIUM RISK' || obs.risk_rating === 'WARNING';
      } else if (severityFilter === 'COMPLIANT') {
        matchesSeverity = obs.risk_rating === 'COMPLIANT' || obs.risk_rating === 'LOW RISK';
      } else if (severityFilter !== 'ALL') {
        matchesSeverity = obs.risk_rating === severityFilter;
      }

      const hod = (obs.responsible_hod ?? '').toLowerCase();
      const param = (obs.parameter_name ?? '').toLowerCase();
      let matchesDept = true;
      if (departmentFilter === 'ROOMS') {
        matchesDept = hod.includes('front office') || hod.includes('reservations') || param.includes('early') || param.includes('late') || param.includes('z-comp');
      } else if (departmentFilter === 'FB') {
        matchesDept = hod.includes('f&b') || hod.includes('chef') || param.includes('touche') || param.includes('open checks');
      } else if (departmentFilter === 'STATUTORY') {
        matchesDept = hod.includes('finance') || hod.includes('cashier') || hod.includes('tax') || hod.includes('controller') || param.includes('cash') || param.includes('gst');
      }

      let matchesStatus = true;
      const resStatus = (obs.resolution_status ?? '').toLowerCase();
      if (statusFilter === 'PENDING') {
        matchesStatus = resStatus.includes('pending') || resStatus.includes('open') || resStatus.includes('progress');
      } else if (statusFilter === 'RESOLVED') {
        matchesStatus = !resStatus.includes('pending') && !resStatus.includes('open') && !resStatus.includes('progress');
      }

      return matchesSearch && matchesSeverity && matchesDept && matchesStatus;
    }).sort((a, b) => {
      if (sortField === 'point_no') {
        return sortAsc ? a.point_no - b.point_no : b.point_no - a.point_no;
      }
      if (sortField === 'leakage_amount') {
        return sortAsc ? (a.leakage_amount || 0) - (b.leakage_amount || 0) : (b.leakage_amount || 0) - (a.leakage_amount || 0);
      }
      return 0;
    });
  }, [observations, searchQuery, severityFilter, departmentFilter, statusFilter, sortField, sortAsc]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, severityFilter, departmentFilter, statusFilter, pageSize]);

  const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredObservations.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedObservations = useMemo(() => {
    if (pageSize === 0) return filteredObservations;
    const start = (safePage - 1) * pageSize;
    return filteredObservations.slice(start, start + pageSize);
  }, [filteredObservations, pageSize, safePage]);

  const hasActiveFilters = searchQuery.trim() !== '' || departmentFilter !== 'ALL' || severityFilter !== 'ALL' || statusFilter !== 'ALL';
  const clearAllFilters = () => {
    setSearchQuery('');
    setDepartmentFilter('ALL');
    setStatusFilter('ALL');
    onSeverityFilterChange('ALL');
  };

  const toggleSort = (field: 'point_no' | 'leakage_amount') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const ResizeHandle = ({ col }: { col: ColKey }) => (
    <div
      onMouseDown={(e) => startResize(col, e)}
      onClick={(e) => e.stopPropagation()}
      title="Drag to resize column"
      className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-amber-400/80 active:bg-amber-500 transition-colors z-10"
    />
  );

  return (
    <div className="space-y-4">
      {/* FILTER & SEARCH TOOLBAR */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search parameter, Trx code, Room No, or HOD..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950/80 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-950/70 border border-slate-800 p-1 rounded-xl text-[11px]">
            {[
              { id: 'ALL', label: 'All Depts' },
              { id: 'ROOMS', label: 'Rooms & FO' },
              { id: 'FB', label: 'F&B POS' },
              { id: 'STATUTORY', label: 'Statutory' }
            ].map((d) => (
              <button
                key={d.id}
                onClick={() => setDepartmentFilter(d.id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  departmentFilter === d.id
                    ? 'bg-slate-800 text-amber-400 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center bg-slate-950/70 border border-slate-800 p-1 rounded-xl text-[11px] gap-0.5">
            <button
              onClick={() => onSeverityFilterChange('ALL')}
              className={`px-2 py-1 rounded-lg font-medium transition-colors ${
                severityFilter === 'ALL'
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({observations.length})
            </button>
            <button
              onClick={() => onSeverityFilterChange('HIGH RISK')}
              className={`px-2 py-1 rounded-lg font-medium transition-colors ${
                severityFilter === 'HIGH RISK'
                  ? 'bg-rose-500/20 text-rose-300 font-semibold border border-rose-500/40'
                  : 'text-rose-400 hover:bg-rose-500/10'
              }`}
            >
              High ({observations.filter(o => o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK').length})
            </button>
            <button
              onClick={() => onSeverityFilterChange('MEDIUM-HIGH')}
              className={`px-2 py-1 rounded-lg font-medium transition-colors ${
                severityFilter === 'MEDIUM-HIGH'
                  ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/40'
                  : 'text-amber-400 hover:bg-amber-500/10'
              }`}
            >
              Med-High ({observations.filter(o => o.risk_rating === 'MEDIUM-HIGH').length})
            </button>
            <button
              onClick={() => onSeverityFilterChange('MEDIUM RISK')}
              className={`px-2 py-1 rounded-lg font-medium transition-colors ${
                severityFilter === 'MEDIUM RISK'
                  ? 'bg-sky-500/20 text-sky-300 font-semibold border border-sky-500/40'
                  : 'text-sky-400 hover:bg-sky-500/10'
              }`}
            >
              Medium ({observations.filter(o => o.risk_rating === 'MEDIUM RISK' || o.risk_rating === 'WARNING').length})
            </button>
            <button
              onClick={() => onSeverityFilterChange('COMPLIANT')}
              className={`px-2 py-1 rounded-lg font-medium transition-colors ${
                severityFilter === 'COMPLIANT'
                  ? 'bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/40'
                  : 'text-emerald-400 hover:bg-emerald-500/10'
              }`}
            >
              Compliant ({observations.filter(o => o.risk_rating === 'COMPLIANT' || o.risk_rating === 'LOW RISK').length})
            </button>
          </div>

          <div className="flex items-center bg-slate-950/70 border border-slate-800 p-1 rounded-xl text-[11px]">
            {[
              { id: 'ALL' as const, label: 'All Status' },
              { id: 'PENDING' as const, label: 'Pending' },
              { id: 'RESOLVED' as const, label: 'Resolved' }
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setStatusFilter(s.id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  statusFilter === s.id
                    ? 'bg-slate-800 text-sky-300 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setDensity((d) => (d === 'comfortable' ? 'compact' : 'comfortable'))}
            title="Toggle row density"
            className="px-2.5 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 text-[11px] text-slate-300 font-medium transition-colors"
          >
            {density === 'compact' ? 'Compact' : 'Comfortable'}
          </button>

          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-[11px] text-amber-300 font-semibold hover:bg-amber-500/25 transition-colors"
            >
              Clear Filters
            </button>
          )}

          <button
            onClick={() => setColWidths(DEFAULT_COL_WIDTHS)}
            title="Reset column widths to default"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-amber-500/50 text-[11px] text-slate-400 hover:text-amber-400 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Cols</span>
          </button>
        </div>
      </div>

      {/* HIGH-DENSITY DRAGGABLE & WRAPPING AUDITOR REGISTER TABLE */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left text-xs border-collapse">
            <colgroup>
              <col style={{ width: `${colWidths.point_no}px` }} />
              <col style={{ width: `${colWidths.severity}px` }} />
              <col style={{ width: `${colWidths.parameter}px` }} />
              <col style={{ width: `${colWidths.discrepancy}px` }} />
              <col style={{ width: `${colWidths.finding}px` }} />
              <col style={{ width: `${colWidths.hod}px` }} />
              <col style={{ width: `${colWidths.status}px` }} />
              <col style={{ width: `${colWidths.action}px` }} />
            </colgroup>
            <thead className="sticky top-0 z-20 backdrop-blur-md">
              <tr className="bg-slate-950/90 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider select-none">
                <th className="relative py-3 px-2 cursor-pointer hover:text-slate-200" onClick={() => toggleSort('point_no')}>
                  <div className="flex items-center gap-0.5">
                    <span>#</span>
                    <ArrowUpDown className="w-3 h-3 shrink-0" />
                  </div>
                  <ResizeHandle col="point_no" />
                </th>
                <th className="relative py-3 px-2">
                  <span>Severity</span>
                  <ResizeHandle col="severity" />
                </th>
                <th className="relative py-3 px-2.5">
                  <span>Parameter & PMS Trx</span>
                  <ResizeHandle col="parameter" />
                </th>
                <th className="relative py-3 px-2 cursor-pointer hover:text-slate-200 text-right" onClick={() => toggleSort('leakage_amount')}>
                  <div className="flex items-center justify-end gap-0.5">
                    <span>Exposure</span>
                    <ArrowUpDown className="w-3 h-3 shrink-0" />
                  </div>
                  <ResizeHandle col="discrepancy" />
                </th>
                <th className="relative py-3 px-3">
                  <span>Audit Finding & Root Cause</span>
                  <ResizeHandle col="finding" />
                </th>
                <th className="relative py-3 px-2">
                  <span>Resp. HOD</span>
                  <ResizeHandle col="hod" />
                </th>
                <th className="relative py-3 px-2">
                  <span>Resolution</span>
                  <ResizeHandle col="status" />
                </th>
                <th className="relative py-3 px-2 text-right">
                  <span>Action</span>
                  <ResizeHandle col="action" />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-normal">
              {paginatedObservations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-slate-300">No observations match your current filters.</p>
                      {hasActiveFilters && (
                        <button
                          onClick={clearAllFilters}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-xs text-amber-300 font-semibold hover:bg-amber-500/25"
                        >
                          Reset All Filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedObservations.map((obs) => {
                const statusCfg = getStatusFromRisk(obs.risk_rating);

                const rowAccent = STATUS_TAXONOMY[statusCfg.key].rowAccentClasses;

                return (
                  <tr
                    key={obs.id}
                    onClick={() => onSelectObservation(obs)}
                    className={`hover:bg-slate-800/40 transition-colors cursor-pointer group ${rowAccent} ${density === 'compact' ? '[&>td]:py-1.5' : ''}`}
                  >
                    {/* Point No */}
                    <td className="py-2.5 px-2 align-top font-mono font-bold text-slate-400 group-hover:text-amber-400 whitespace-normal break-words">
                      #{obs.point_no}
                    </td>

                    {/* Severity Pill (compact & wraps) — semantic status taxonomy */}
                    <td className="py-2.5 px-2 align-top whitespace-normal break-words">
                      <StatusPill
                        riskRating={obs.risk_rating}
                        status={obs.resolution_status}
                        showIcon={false}
                        className="text-[10px] px-1.5 py-0.5 leading-tight"
                      />
                    </td>

                    {/* Parameter & PMS Code (wraps cleanly) */}
                    <td className="py-2.5 px-2.5 align-top whitespace-normal break-words">
                      <div className="font-semibold text-slate-200 group-hover:text-amber-400 transition-colors leading-snug">
                        {obs.parameter_name}
                      </div>
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 font-mono text-slate-400 border border-slate-800 break-all">
                          {obs.trx_codes_popover.split(',')[0]}
                        </span>
                        <span className="text-[10px] text-slate-400 break-words">
                          {obs.report_ref_popover.split('&')[0]}
                        </span>
                      </div>
                    </td>

                    {/* Discrepancy Amount */}
                    <td className="py-2.5 px-2 align-top text-right font-mono tabular-nums font-bold whitespace-normal break-words">
                      {obs.leakage_amount > 0 ? (
                        <span className="inline-block text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/25 text-[11px]">
                          {obs.discrepancy_figure}
                        </span>
                      ) : (
                        <span className="text-emerald-400 text-[11px]">
                          ₹0.00
                        </span>
                      )}
                    </td>

                    {/* Audit Finding & Root Cause (MAX SPACE, full wrap, no truncation) */}
                    <td className="py-2.5 px-3 align-top whitespace-normal break-words">
                      <p className="text-slate-200 leading-relaxed text-[12px]">
                        {obs.discrepancy_summary}
                      </p>
                    </td>

                    {/* Responsible HOD (compact & wraps) */}
                    <td className="py-2.5 px-2 align-top whitespace-normal break-words">
                      <span className="inline-block text-[11px] font-medium text-slate-300 bg-slate-950/60 px-2 py-0.5 rounded border border-slate-800 leading-snug">
                        {obs.responsible_hod}
                      </span>
                    </td>

                    {/* Resolution Status */}
                    <td className="py-2.5 px-2 align-top whitespace-normal break-words">
                      <StatusPill status={obs.resolution_status} riskRating={obs.risk_rating} />
                    </td>

                    {/* Action Button */}
                    <td className="py-2.5 px-2 align-top text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectObservation(obs);
                        }}
                        className="inline-flex items-center gap-0.5 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-200 px-2 py-1 rounded-lg text-[11px] font-semibold transition-all shadow-sm"
                      >
                        <span>Inspect</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Summary & Pagination Bar */}
        <div className="bg-slate-950/90 border-t border-slate-800 px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Showing <span className="font-bold text-white">{paginatedObservations.length}</span> of{' '}
              <span className="font-semibold text-slate-200">{filteredObservations.length}</span> filtered ({observations.length} total)
            </span>
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-[11px]">
              {[25, 50, 0].map((sz) => (
                <button
                  key={sz}
                  onClick={() => setPageSize(sz)}
                  className={`px-2 py-0.5 rounded font-medium ${
                    pageSize === sz ? 'bg-slate-800 text-amber-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sz === 0 ? 'All' : sz}
                </button>
              ))}
            </div>
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 disabled:opacity-40 hover:border-slate-700"
                >
                  Prev
                </button>
                <span className="font-mono text-slate-300">{safePage} / {totalPages}</span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 disabled:opacity-40 hover:border-slate-700"
                >
                  Next
                </button>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            <span>
              Unbilled Opportunity:{' '}
              <strong className="text-rose-400 font-mono">
                ₹{observations.reduce((s, o) => s + (o.leakage_amount || 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </span>
            <span>
              Compliance:{' '}
              <strong className="text-emerald-400 font-mono">
                {observations.length > 0
                  ? Math.round((observations.filter(o => o.risk_rating === 'COMPLIANT' || o.risk_rating === 'LOW RISK').length / observations.length) * 100)
                  : 0}%
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
