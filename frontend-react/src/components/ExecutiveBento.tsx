import React, { useState, useEffect, useMemo } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  TrendingUp, 
  ChevronRight,
  FileCheck2,
  PieChart,
  Activity,
  Layers,
  SlidersHorizontal,
  Eye,
  EyeOff
} from 'lucide-react';
import { StatusPill } from './StatusPill';
import { AuditMaster, Observation, Hotel, BentoWidgetVisibility, GroupPropertySummary, PeriodMode } from '../types';
import { getStatusFromRisk, STATUS_TAXONOMY, type SemanticStatusKey } from '../design-system/status';

const DEFAULT_WIDGETS: BentoWidgetVisibility = {
  kpis: true,
  departmentBreakdown: true,
  riskMatrix: true,
  priorityCards: true
};

interface ExecutiveBentoProps {
  master: AuditMaster;
  observations: Observation[];
  periodMode?: PeriodMode;
  skillsCount: number;
  sheetsCount: number;
  hotelObj?: Hotel;
  activeHotel: string;
  groupProperties: GroupPropertySummary[];
  onSelectHotel: (hotelId: string) => void;
  onSelectObservation: (obs: Observation) => void;
  onFilterSeverity: (severity: string) => void;
  onSwitchToLedger: () => void;
}

export const ExecutiveBento: React.FC<ExecutiveBentoProps> = ({
  master,
  observations,
  periodMode = 'single',
  skillsCount,
  sheetsCount,
  hotelObj,
  activeHotel,
  groupProperties,
  onSelectHotel,
  onSelectObservation,
  onFilterSeverity,
  onSwitchToLedger
}) => {
  const [widgets, setWidgets] = useState<BentoWidgetVisibility>(() => {
    try {
      const saved = localStorage.getItem('nile_bento_widgets');
      return saved ? { ...DEFAULT_WIDGETS, ...JSON.parse(saved) } : DEFAULT_WIDGETS;
    } catch {
      return DEFAULT_WIDGETS;
    }
  });
  const [showCustomizer, setShowCustomizer] = useState(false);

  useEffect(() => {
    localStorage.setItem('nile_bento_widgets', JSON.stringify(widgets));
  }, [widgets]);

  const toggleWidget = (key: keyof BentoWidgetVisibility) => {
    setWidgets((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  // Dynamic memoized computations from live observations (zero hardcoded figures)
  const {
    totalObs,
    highRiskItems,
    medHighItems,
    medItems,
    compliantItems,
    totalChecks,
    compliantCount,
    warningCount,
    criticalCount,
    complianceRate,
    totalVariance,
    topVarianceItems,
    priorityObservations,
    deptBuckets,
    cashObs,
    cashVariance
  } = useMemo(() => {
    const totalObs = observations.length;
    const highRiskItems = observations.filter(
      (o) => o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK'
    );
    const medHighItems = observations.filter((o) => o.risk_rating === 'MEDIUM-HIGH');
    const medItems = observations.filter(
      (o) => o.risk_rating === 'MEDIUM RISK' || o.risk_rating === 'WARNING'
    );
    const compliantItems = observations.filter(
      (o) => o.risk_rating === 'COMPLIANT' || o.risk_rating === 'LOW RISK'
    );

    const useAggregatedMaster = periodMode !== 'single' && (master.total_checks || 0) > 0;
    const tChecks = useAggregatedMaster ? master.total_checks : (totalObs || master.total_checks || 0);
    const cCount = useAggregatedMaster ? master.checks_compliant : (totalObs > 0 ? compliantItems.length : master.checks_compliant);
    const wCount = useAggregatedMaster ? master.checks_warning : (totalObs > 0 ? (medHighItems.length + medItems.length) : master.checks_warning);
    const crCount = useAggregatedMaster ? master.checks_critical : (totalObs > 0 ? highRiskItems.length : master.checks_critical);
    const cRate = tChecks > 0 ? Math.round((cCount / tChecks) * 100) : 0;

    const tVariance = useAggregatedMaster
      ? (master.total_leakage || 0)
      : totalObs > 0
        ? observations.reduce((sum, o) => sum + (o.leakage_amount || 0), 0)
        : (master.total_leakage || 0);

    const topVar = [...observations]
      .filter((o) => (o.leakage_amount || 0) > 0)
      .sort((a, b) => (b.leakage_amount || 0) - (a.leakage_amount || 0));

    const priorityObs = [...observations]
      .filter((o) => o.risk_rating !== 'COMPLIANT' && o.risk_rating !== 'LOW RISK')
      .sort((a, b) => (b.leakage_amount || 0) - (a.leakage_amount || 0));

    const baseDefs = [
      {
        label: 'Rooms & Front Office',
        match: (o: Observation) =>
          o.responsible_hod.toLowerCase().includes('front office') ||
          o.parameter_name.toLowerCase().includes('early check-in') ||
          o.parameter_name.toLowerCase().includes('late check-out') ||
          o.parameter_name.toLowerCase().includes('z-comp')
      },
      {
        label: 'F&B & Touche POS',
        match: (o: Observation) =>
          o.responsible_hod.toLowerCase().includes('f&b') ||
          o.responsible_hod.toLowerCase().includes('chef') ||
          o.parameter_name.toLowerCase().includes('touche')
      },
      {
        label: 'Statutory, Cash & Tax',
        match: (o: Observation) =>
          o.responsible_hod.toLowerCase().includes('cashier') ||
          o.responsible_hod.toLowerCase().includes('tax') ||
          o.parameter_name.toLowerCase().includes('cash') ||
          o.parameter_name.toLowerCase().includes('gst')
      },
      {
        label: 'Systems, Alerts & Controls',
        match: (o: Observation) =>
          o.responsible_hod.toLowerCase().includes('it') ||
          o.responsible_hod.toLowerCase().includes('controller') ||
          o.parameter_name.toLowerCase().includes('alert') ||
          o.parameter_name.toLowerCase().includes('activity log')
      }
    ];

    const severityKeyFor = (items: Observation[]): SemanticStatusKey => {
      const ratings = items.map((i) => i.risk_rating);
      if (ratings.some((r) => r === 'CRITICAL RISK' || r === 'HIGH RISK')) return 'critical';
      if (ratings.some((r) => r === 'MEDIUM-HIGH' || r === 'MEDIUM RISK' || r === 'WARNING')) return 'high';
      if (ratings.some((r) => r === 'COMPLIANT' || r === 'LOW RISK')) return 'compliant';
      return 'pending';
    };

    const matchedIds = new Set<number>();
    const buckets = baseDefs.map((b) => {
      const items = observations.filter((o) => {
        const ok = b.match(o);
        if (ok) matchedIds.add(o.id);
        return ok;
      });
      const amount = items.reduce((s, o) => s + (o.leakage_amount || 0), 0);
      const pct = tVariance > 0 ? Math.round((amount / tVariance) * 100) : 0;
      const statusKey = severityKeyFor(items);
      const color = STATUS_TAXONOMY[statusKey];
      return { ...b, count: items.length, amount, pct, statusKey, color };
    });

    const otherItems = observations.filter((o) => !matchedIds.has(o.id));
    if (otherItems.length > 0) {
      const otherAmount = otherItems.reduce((s, o) => s + (o.leakage_amount || 0), 0);
      const statusKey = severityKeyFor(otherItems);
      const color = STATUS_TAXONOMY[statusKey];
      buckets.push({
        label: 'Other Operations & Controls',
        match: () => true,
        count: otherItems.length,
        amount: otherAmount,
        pct: tVariance > 0 ? Math.round((otherAmount / tVariance) * 100) : 0,
        statusKey,
        color
      });
    }

    const cObs = observations.find((o) => o.parameter_name.toLowerCase().includes('cash'));

    return {
      totalObs,
      highRiskItems,
      medHighItems,
      medItems,
      compliantItems,
      totalChecks: tChecks,
      compliantCount: cCount,
      warningCount: wCount,
      criticalCount: crCount,
      complianceRate: cRate,
      totalVariance: tVariance,
      topVarianceItems: topVar,
      priorityObservations: priorityObs,
      deptBuckets: buckets,
      cashObs: cObs,
      cashVariance: cObs?.leakage_amount || 0
    };
  }, [observations, master, periodMode]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* EXECUTIVE WIDGET CUSTOMIZER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-400">
          Period: <span className="font-semibold text-white">{master.period_label || master.audit_date || 'Active'}</span>
          <span className="mx-2 text-slate-600">•</span>
          <StatusPill status={master.status} />
        </div>
        <div className="relative">
          <button
            onClick={() => setShowCustomizer(!showCustomizer)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-xs font-medium text-slate-300 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
            <span>Customize Boxes</span>
          </button>

          {showCustomizer && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-3 z-30 space-y-1.5 text-xs">
              <div className="font-bold text-white pb-1.5 border-b border-slate-800">
                Visible Executive Boxes
              </div>
              {[
                { key: 'kpis' as const, label: 'KPI Summary Cards' },
                { key: 'departmentBreakdown' as const, label: 'Departmental Breakdown' },
                { key: 'riskMatrix' as const, label: 'Executive Risk Matrix' },
                { key: 'priorityCards' as const, label: 'Priority Action Cards' }
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => toggleWidget(item.key)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors"
                >
                  <span>{item.label}</span>
                  {widgets[item.key] ? (
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 1: C-SUITE EXECUTIVE KPI BENTO */}
      {widgets.kpis && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Governance Health Score */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-5 shadow-lg group hover:border-amber-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Governance Health Score
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
              {complianceRate}%
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              <TrendingUp className="w-3 h-3" />
              {master.status || 'Active'}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>{compliantCount} of {totalChecks} Checks Compliant</span>
            <span className="text-slate-500">ICAI Technical Guide</span>
          </p>
          <div className="mt-3.5 w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
            <div 
              style={{ width: `${totalChecks > 0 ? (compliantCount / totalChecks) * 100 : 0}%` }} 
              className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
            />
            <div 
              style={{ width: `${totalChecks > 0 ? (warningCount / totalChecks) * 100 : 0}%` }} 
              className="bg-amber-500 h-full transition-all duration-500" 
            />
            <div 
              style={{ width: `${totalChecks > 0 ? (criticalCount / totalChecks) * 100 : 0}%` }} 
              className="bg-rose-500 h-full transition-all duration-500" 
            />
          </div>
        </div>

        {/* Card 2: Unbilled Revenue Opportunity */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-5 shadow-lg group hover:border-rose-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Unbilled Revenue Opportunity
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-rose-400 tracking-tight tabular-nums">
              {formatCurrency(totalVariance)}
            </span>
            <span className="text-xs font-medium text-rose-400/80 bg-rose-500/10 px-2 py-0.5 rounded-full">
              {criticalCount} Priority Items
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>Posting Variances & Unbilled Charges</span>
            <span className="text-amber-400 font-semibold cursor-pointer hover:underline" onClick={onSwitchToLedger}>
              Inspect Items →
            </span>
          </p>
          <div className="mt-3.5 flex items-center gap-2 text-[11px] text-slate-400 overflow-hidden">
            {topVarianceItems.length > 0 ? (
              topVarianceItems.slice(0, 2).map((item) => (
                <span key={item.id} className="px-2 py-0.5 rounded bg-slate-800/80 text-rose-300 font-mono truncate">
                  #{item.point_no}: {formatCurrency(item.leakage_amount)}
                </span>
              ))
            ) : (
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 font-mono">
                Zero Posting Variance
              </span>
            )}
          </div>
        </div>

        {/* Card 3: Audit Census Scope */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-5 shadow-lg group hover:border-sky-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Audit Census Depth
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
              {skillsCount}
            </span>
            <span className="text-sm font-semibold text-sky-400">
              Authoritative Modules
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>{sheetsCount} Live PMS Census Sheets</span>
            <span className="text-emerald-400 font-medium">100% Provenance</span>
          </p>
          <div className="mt-3.5 flex items-center gap-1.5 text-[11px] overflow-hidden">
            <span className="px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 font-medium truncate">
              {hotelObj?.pms || 'Opera PMS'}
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 font-medium truncate">
              {hotelObj?.pos || 'Touche POS'}
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 font-medium shrink-0">
              USALI 12th
            </span>
          </div>
        </div>

        {/* Card 4: Statutory Compliance & Controls */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-5 shadow-lg group hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Statutory & Cash Gate
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <FileCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl lg:text-4xl font-extrabold text-emerald-400 tracking-tight tabular-nums">
              {formatCurrency(cashVariance)}
            </span>
            <span className="text-xs font-medium text-slate-400">
              Unreconciled Cash Variance
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>Cash Surveillance (&lt;₹50k Gate)</span>
            <span className="text-emerald-400 font-medium">Sec 269ST Verified</span>
          </p>
          <div className="mt-3.5 flex items-center gap-1.5 text-[11px]">
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-medium">
              {cashObs ? cashObs.resolution_status : 'No Cash Data'}
            </span>
          </div>
        </div>

      </div>
      )}

      {/* SECTION 2: 5x5 RISK HEATMAP & DEPARTMENT EXPOSURE WATERFALL */}
      {(widgets.departmentBreakdown || widgets.riskMatrix) && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Department Exposure Breakdown */}
        {widgets.departmentBreakdown && (
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <PieChart className="w-4 h-4 text-amber-400" />
                Departmental Variance Concentration
              </h3>
              <span className="text-[11px] font-medium text-slate-400">USALI Class</span>
            </div>

            <div className="space-y-4">
              {deptBuckets.map((b) => {
                const statusColor = b.color?.color ?? STATUS_TAXONOMY.pending.color;
                return (
                  <div key={b.label}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-300 font-medium">
                        {b.label} ({b.count} items)
                      </span>
                      <span className={`${b.amount > 0 ? statusColor.tailwindText : 'text-emerald-400'} font-bold tabular-nums`}>
                        {b.amount > 0 ? `${formatCurrency(b.amount)} (${b.pct}%)` : '₹0 (Compliant)'}
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${b.amount > 0 ? Math.max(b.pct, 8) : 100}%` }}
                        className={`${b.amount > 0 ? statusColor.tailwindBg : 'bg-emerald-500/60'} h-full rounded-full transition-all duration-500`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span>Audit Standard: USALI 11th & 12th Edition</span>
            <span className="text-amber-400 font-semibold cursor-pointer hover:underline" onClick={onSwitchToLedger}>
              View All {totalObs} Findings →
            </span>
          </div>
        </div>
        )}

        {/* 5x5 Executive Risk Heatmap Matrix */}
        {widgets.riskMatrix && (
        <div className={`${widgets.departmentBreakdown ? 'lg:col-span-2' : 'lg:col-span-3'} rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg`}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-rose-400" />
                Executive Risk Matrix (Impact vs Likelihood)
              </h3>
              <p className="text-xs text-slate-400">Click any risk block to filter observations in the ledger</p>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="flex items-center gap-1 text-rose-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> High ({highRiskItems.length})
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Med ({medHighItems.length + medItems.length})
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Compliant ({compliantItems.length})
              </span>
            </div>
          </div>

          {/* Matrix Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-center">
            {/* Quadrant 1: High-Impact Exceptions */}
            <div
              onClick={() => onFilterSeverity('HIGH RISK')}
              className={`group cursor-pointer rounded-xl border p-3.5 transition-all text-left relative overflow-hidden ${STATUS_TAXONOMY.high.tailwindBg} ${STATUS_TAXONOMY.high.tailwindBorder}`}
            >
              <div className="flex justify-between items-start">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${STATUS_TAXONOMY.high.tailwindText}`}>
                  High-Impact Priority
                </span>
                <span className={`text-xs font-black ${STATUS_TAXONOMY.high.tailwindText} ${STATUS_TAXONOMY.high.color.primary}/20 px-2 py-0.5 rounded-full`}>
                  {highRiskItems.length} Items
                </span>
              </div>
              <div className="mt-2 text-lg font-extrabold text-white tabular-nums">
                {formatCurrency(highRiskItems.reduce((s, o) => s + (o.leakage_amount || 0), 0))}
              </div>
              <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">
                {highRiskItems[0]?.parameter_name || 'No high-impact exceptions recorded'}
              </p>
              <div className={`mt-2.5 text-[11px] font-semibold ${STATUS_TAXONOMY.high.tailwindText} flex items-center gap-1 group-hover:translate-x-1 transition-transform`}>
                Filter High Priority →
              </div>
            </div>

            {/* Quadrant 2: Medium-High Verification */}
            <div
              onClick={() => onFilterSeverity('MEDIUM-HIGH')}
              className={`group cursor-pointer rounded-xl border p-3.5 transition-all text-left relative overflow-hidden ${STATUS_TAXONOMY.pending.tailwindBg} ${STATUS_TAXONOMY.pending.tailwindBorder}`}
            >
              <div className="flex justify-between items-start">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${STATUS_TAXONOMY.pending.tailwindText}`}>
                  Med-High Review
                </span>
                <span className={`text-xs font-black ${STATUS_TAXONOMY.pending.tailwindText} ${STATUS_TAXONOMY.pending.color.primary}/20 px-2 py-0.5 rounded-full`}>
                  {medHighItems.length} Items
                </span>
              </div>
              <div className="mt-2 text-lg font-extrabold text-white tabular-nums">
                {formatCurrency(medHighItems.reduce((s, o) => s + (o.leakage_amount || 0), 0))}
              </div>
              <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">
                {medHighItems[0]?.parameter_name || 'Verification awaited on policy exceptions'}
              </p>
              <div className={`mt-2.5 text-[11px] font-semibold ${STATUS_TAXONOMY.pending.tailwindText} flex items-center gap-1 group-hover:translate-x-1 transition-transform`}>
                Filter Med-High →
              </div>
            </div>

            {/* Quadrant 3: Medium / Monitored Controls */}
            <div
              onClick={() => onFilterSeverity('MEDIUM RISK')}
              className={`group cursor-pointer rounded-xl border p-3.5 transition-all text-left relative overflow-hidden ${STATUS_TAXONOMY.review.tailwindBg} ${STATUS_TAXONOMY.review.tailwindBorder}`}
            >
              <div className="flex justify-between items-start">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${STATUS_TAXONOMY.review.tailwindText}`}>
                  Threshold Exceptions
                </span>
                <span className={`text-xs font-black ${STATUS_TAXONOMY.review.tailwindText} ${STATUS_TAXONOMY.review.color.primary}/20 px-2 py-0.5 rounded-full`}>
                  {medItems.length} Items
                </span>
              </div>
              <div className="mt-2 text-lg font-extrabold text-white tabular-nums">
                {formatCurrency(medItems.reduce((s, o) => s + (o.leakage_amount || 0), 0))}
              </div>
              <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">
                {medItems[0]?.parameter_name || 'Under management monitoring'}
              </p>
              <div className={`mt-2.5 text-[11px] font-semibold ${STATUS_TAXONOMY.review.tailwindText} flex items-center gap-1 group-hover:translate-x-1 transition-transform`}>
                Filter Medium →
              </div>
            </div>

            {/* Quadrant 4: Verified Compliant */}
            <div
              onClick={() => onFilterSeverity('COMPLIANT')}
              className={`group cursor-pointer rounded-xl border p-3.5 transition-all text-left relative overflow-hidden ${STATUS_TAXONOMY.compliant.tailwindBg} ${STATUS_TAXONOMY.compliant.tailwindBorder}`}
            >
              <div className="flex justify-between items-start">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${STATUS_TAXONOMY.compliant.tailwindText}`}>
                  Verified Compliant
                </span>
                <span className={`text-xs font-black ${STATUS_TAXONOMY.compliant.tailwindText} ${STATUS_TAXONOMY.compliant.color.primary}/20 px-2 py-0.5 rounded-full`}>
                  {compliantItems.length} Items
                </span>
              </div>
              <div className="mt-2 text-lg font-extrabold text-emerald-400">
                Zero Variance
              </div>
              <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">
                {compliantItems[0]?.parameter_name || 'All verified controls passed'}
              </p>
              <div className={`mt-2.5 text-[11px] font-semibold ${STATUS_TAXONOMY.compliant.tailwindText} flex items-center gap-1 group-hover:translate-x-1 transition-transform`}>
                Filter Compliant →
              </div>
            </div>
          </div>
        </div>
        )}

      </div>
      )}

      {/* SECTION 3: TOP PRIORITY ACTION ITEMS (BENTO LIST) */}
      {widgets.priorityCards && (
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              Priority Review Required (Executive Recovery & Governance)
            </h3>
            <p className="text-xs text-slate-400">
              Unbilled revenue opportunities requiring written GM authorization or guest folio posting
            </p>
          </div>
          <button
            onClick={onSwitchToLedger}
            className="flex items-center gap-1 text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors"
          >
            <span>View Full {totalObs}-Item Register</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {priorityObservations.length === 0 ? (
          <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-6 text-center text-xs text-slate-400">
            No priority exceptions recorded for this property & period.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {priorityObservations.slice(0, 3).map((obs) => (
              <div
                key={obs.id}
                onClick={() => onSelectObservation(obs)}
                className="group cursor-pointer rounded-xl bg-slate-950/70 border border-slate-800 hover:border-amber-500/50 p-4 transition-all hover:shadow-xl relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-rose-500/20 text-rose-400 font-bold text-xs flex items-center justify-center font-mono">
                        #{obs.point_no}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                        {obs.trx_codes_popover.split(',')[0]}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-rose-400 font-mono bg-rose-500/10 px-2.5 py-0.5 rounded-full border border-rose-500/20">
                      {obs.discrepancy_figure}
                    </span>
                  </div>

                  <h4 className="mt-3 text-sm font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-1">
                    {obs.parameter_name}
                  </h4>

                  <p className="mt-1.5 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {obs.discrepancy_summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">
                    {obs.responsible_hod.split('(')[0]}
                  </span>
                  <span className="text-amber-400 font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    Inspect Census →
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* SECTION 4: CONSOLIDATED MULTI-PROPERTY COMPARISON & STATUTORY RULESETS */}
      {groupProperties.length > 0 && activeHotel === 'all' && (
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">
                Nile Hospitality Group — Multi-Property Governance & Statutory Matrix ({groupProperties.length} Properties)
              </h3>
              <p className="text-xs text-slate-400">
                Live property-wise PMS/POS stack, state-specific statutory rulesets, and unbilled revenue opportunity; click any hotel to drill down
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase">
                  <th className="py-2.5 px-3">Property & Location</th>
                  <th className="py-2.5 px-3">PMS / POS Stack</th>
                  <th className="py-2.5 px-3">State & Special Statutory Rules</th>
                  <th className="py-2.5 px-3 text-center">Observations</th>
                  <th className="py-2.5 px-3 text-right">Unbilled Opportunity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {groupProperties.map((prop) => {
                  const isSelected = activeHotel === prop.hotel_id;
                  return (
                    <tr
                      key={prop.hotel_id}
                      onClick={() => onSelectHotel(prop.hotel_id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-amber-500/10' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3 px-3">
                        <div className="font-bold text-white">{prop.name}</div>
                        <div className="text-[11px] text-slate-400">{prop.city}, {prop.state} • {prop.rooms_count} Rooms</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-300">
                        {prop.pms} / {prop.pos}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-amber-300">
                        {prop.special_regulations || 'Standard ICAI & USALI'}
                      </td>
                      <td className="py-3 px-3 text-center font-mono">
                        {prop.obs_count > 0 ? (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-white">
                            {prop.compliant_count}/{prop.obs_count} Compliant
                          </span>
                        ) : (
                          <span className="text-slate-500">Awaiting Ingestion</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold tabular-nums">
                        <span className={prop.total_variance > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                          {formatCurrency(prop.total_variance)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};
