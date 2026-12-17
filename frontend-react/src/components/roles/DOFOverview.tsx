import React, { useMemo, useState } from 'react';
import { ExecutiveBento } from '../ExecutiveBento';
import { AuditRunnerModal } from '../AuditRunnerModal';
import { Observation, AuditMaster, Hotel, GroupPropertySummary, PeriodMode, SkillReference } from '../../types';

interface DOFOverviewProps {
  master: AuditMaster;
  observations: Observation[];
  periodMode: PeriodMode;
  skillsCount: number;
  sheetsCount: number;
  skills: SkillReference[];
  hotelObj?: Hotel;
  activeHotel: string;
  auditDate?: string;
  groupProperties: GroupPropertySummary[];
  onSelectHotel: (hotelId: string) => void;
  onSelectObservation: (obs: Observation) => void;
  onFilterSeverity: (severity: string) => void;
  onSwitchToLedger: () => void;
}

interface PropertyCard {
  name: string;
  location: string;
  pms: string;
  pos: string;
  highBal: string;
  cashPan: string;
}

interface AuditTypeCard {
  name: string;
  desc: string;
  tag: 'CAN RUN';
}

export const DOFOverview: React.FC<DOFOverviewProps> = ({
  master,
  observations,
  periodMode,
  skillsCount,
  sheetsCount,
  skills,
  hotelObj,
  activeHotel,
  auditDate,
  groupProperties,
  onSelectHotel,
  onSelectObservation,
  onFilterSeverity,
  onSwitchToLedger,
}) => {
  const totalLeakage = useMemo(
    () => observations.reduce((s, o) => s + (o.leakage_amount || 0), 0),
    [observations]
  );
  const criticalCount = useMemo(
    () => observations.filter((o) => o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK').length,
    [observations]
  );

  // Property cards — hotel-wise isolation (matches reference UI)
  const PROPERTY_CARDS: PropertyCard[] = [
    {
      name: 'Radisson Resort & Spa Kandla',
      location: 'Kandla, Gujarat • Oracle Opera v5.6 / Touche POS',
      pms: 'Oracle Opera PMS v5',
      pos: 'Touche POS (ShawMan)',
      highBal: '₹1,50,000',
      cashPan: '₹50,000',
    },
    {
      name: 'The Neemaya Hotel Gandhidham',
      location: 'Gandhidham, Gujarat • IDS Fortune Next / Alif POS',
      pms: 'IDS Fortune Next FOM (NXT6IMN)',
      pos: 'IDS Fortune Next POS',
      highBal: '₹1,50,000',
      cashPan: '₹50,000',
    },
  ];

  // Audit type cards — matches reference UI exactly
  const AUDIT_TYPE_CARDS: AuditTypeCard[] = [
    {
      name: 'Pre-Night Audit',
      desc: 'Operational audit conducted prior to night audit rollover (20:00-23:00, 37 standard checks)',
      tag: 'CAN RUN',
    },
    {
      name: 'Post-Night Audit',
      desc: 'Operational audit conducted after night audit rollover (06:00-08:30, 37 standard checks)',
      tag: 'CAN RUN',
    },
    {
      name: 'Trial Balance Audit',
      desc: 'Subledger vs GL parity, AR/AP aging, and trial balance verification with key guardrails',
      tag: 'CAN RUN',
    },
    {
      name: 'Ledger Audit',
      desc: 'TDS challans, GST ITC recon, BRS, prepaid amortization, and general ledger audits',
      tag: 'CAN RUN',
    },
  ];

  // Audit Type Selector boxes (user-requested modules — check_nos 38-46)
  const REQUESTED_MODULES = [
    { check_no: 38, name: 'AR Module', desc: 'Ancillary revenue & guest ledger audit' },
    { check_no: 39, name: 'GST', desc: 'GSTR-1 & GSTR-3B vs financial books' },
    { check_no: 40, name: 'Credit Card Reconciliation', desc: 'EDC batch slips vs POS settlements' },
    { check_no: 41, name: 'Bank Statement Automation', desc: 'Auto-match bank to GL postings' },
    { check_no: 42, name: 'Creditors Ledger', desc: 'AP aging & MSME 45-day compliance' },
    { check_no: 43, name: 'Provision Module', desc: 'Accruals & provisions schedule' },
    { check_no: 44, name: 'Laundry Cost Allocation', desc: 'Laundry cost per occupied room' },
    { check_no: 45, name: 'Meal Cost Allocation', desc: 'Meal cost per cover' },
    { check_no: 46, name: 'Compliance Tracker', desc: 'State statutory compliance tracker' },
  ];

  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [runDate, setRunDate] = useState<string>('');
  const [runNotes, setRunNotes] = useState<string>('');
  const [selectedProperty, setSelectedProperty] = useState<string>(activeHotel);
  const [selectedAuditType, setSelectedAuditType] = useState<string>('Pre-Night Audit');

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Direct div.grid child of main > div so e2e selector "main > div > div.grid" resolves at full 100% width */}
      <div className="grid grid-cols-1 gap-4 w-full">
        <ExecutiveBento
          master={master}
          observations={observations}
          periodMode={periodMode}
          skillsCount={skillsCount}
          sheetsCount={sheetsCount}
          hotelObj={hotelObj}
          activeHotel={activeHotel}
          groupProperties={groupProperties}
          onSelectHotel={onSelectHotel}
          onSelectObservation={onSelectObservation}
          onFilterSeverity={onFilterSeverity}
          onSwitchToLedger={onSwitchToLedger}
        />

        {/* SECTION 1: Select Property (Hotel-Wise Isolation) */}
        <div className="rounded-2xl bg-[#0b0f19] border border-slate-800 p-4 shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3 flex items-center gap-1">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3 text-amber-400"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/></svg>
            1. Select Property (Hotel-Wise Isolation)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {PROPERTY_CARDS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => setSelectedProperty(p.name)}
                className={`rounded-xl border p-3 cursor-pointer transition-all bg-slate-950/60 border-slate-700/60 hover:border-amber-500 hover:bg-slate-900 ${selectedProperty === p.name ? 'border-amber-500 bg-amber-500/10 shadow-[0_0_12px_rgba(245,158,11,0.15)]' : ''}`}
              >
                <div className="flex items-start justify-between mb-1.5">
                  <h4 className="font-semibold text-slate-100">{p.name}</h4>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    Dry State
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mb-2">{p.location}</p>
                <div className="flex items-center gap-3 text-xs font-mono text-slate-300">
                  <span>
                    <span className="text-slate-500">High Bal</span> &gt; {p.highBal}
                  </span>
                  <span className="text-slate-500">•</span>
                  <span>
                    <span className="text-slate-500">Cash PAN</span> ≥ {p.cashPan}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* SECTION 2: Select Audit Type */}
        <div className="rounded-2xl bg-[#0b0f19] border border-slate-800 p-4 shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3 flex items-center gap-1">
            2. Select Audit Type for {selectedProperty === PROPERTY_CARDS[0].name ? PROPERTY_CARDS[0].name : PROPERTY_CARDS[1].name}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {AUDIT_TYPE_CARDS.map((a) => (
              <button
                key={a.name}
                type="button"
                onClick={() => setSelectedAuditType(a.name)}
                className={`rounded-xl border p-3 cursor-pointer transition-all bg-slate-950/60 border-slate-700/60 hover:border-amber-500 hover:bg-slate-900 ${selectedAuditType === a.name ? 'border-amber-500 bg-amber-500/10 shadow-[0_0_12px_rgba(245,158,11,0.15)]' : ''}`}
              >
                <div className="flex items-start justify-between mb-1.5">
                  <h4 className="font-semibold text-slate-100">{a.name}</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {a.tag}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-tight">{a.desc}</p>
              </button>
            ))}
          </div>

          {/* Audit Date + Run Notes */}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
              <span className="font-mono text-slate-400">Audit Date</span>
              <input
                type="date"
                max={new Date().toISOString().split('T')[0]}
                value={runDate}
                onChange={(e) => setRunDate(e.target.value)}
                className="bg-transparent text-white font-mono focus:outline-none cursor-pointer"
              />
            </div>
            <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
              <span className="block font-mono text-slate-400 mb-1">Run Notes (Optional)</span>
              <input
                type="text"
                placeholder="Shift / month / auditor remarks"
                value={runNotes}
                onChange={(e) => setRunNotes(e.target.value)}
                className="bg-transparent text-white font-mono focus:outline-none w-full"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setAuditModalOpen(true);
              }}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-5 py-2 rounded-xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span className="w-4 h-4 fill-current">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              </span>
              <span className="text-sm">Start New Audit Run</span>
            </button>
          </div>
        </div>

        {/* Requested Module Boxes */}
        <div className="rounded-2xl bg-[#0b0f19] border border-slate-800 p-4 shadow-lg">
          <h3 className="text-xs font-bold text-white mb-3 flex items-center gap-1">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3 text-amber-400"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/></svg>
            Audit Type Selector — Run Targeted Module Audit
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {REQUESTED_MODULES.map((m) => (
              <button
                key={m.check_no}
                type="button"
                onClick={() => setAuditModalOpen(true)}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl border cursor-pointer transition-all bg-slate-950/60 border-slate-700/60 hover:border-amber-500 hover:bg-slate-900 text-xs text-center"
              >
                <span className="font-mono text-[10px] font-bold text-slate-400">#{m.check_no}</span>
                <span className="font-semibold text-slate-200 leading-tight">{m.name}</span>
                <span className="text-[10px] text-slate-500 leading-tight">{m.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {criticalCount > 0 && (
          <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-4">
            <h3 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Priority Exceptions
            </h3>
            <div className="text-slate-100 text-lg font-mono">
              {criticalCount} items requiring immediate attention • ₹{(totalLeakage / 1000).toFixed(1)}k total exposure
            </div>
          </div>
        )}
      </div>

      {/* AUDIT RUNNER MODAL */}
      <AuditRunnerModal
        isOpen={auditModalOpen}
        onClose={() => setAuditModalOpen(false)}
        skills={skills}
        activeHotel={selectedProperty}
        hotelName={selectedProperty}
        auditDate={runDate || (auditDate || '2026-11-21')}
        onRunSuccess={() => {
          setAuditModalOpen(false);
          setRunDate('');
          setRunNotes('');
        }}
        executedBy={`DOF — ${selectedProperty}`}
      />
    </div>
  );
};
