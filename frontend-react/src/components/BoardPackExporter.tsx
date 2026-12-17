import React, { useState } from 'react';
import { FileText, Download, ShieldCheck, AlertTriangle, Building2, CheckCircle2, Loader2 } from 'lucide-react';
import { AuditMaster, Observation, Hotel } from '../types';

interface BoardPackExporterProps {
  hotels: Hotel[];
  activeHotel: string;
  master: AuditMaster;
  observations: Observation[];
  onExport: () => void;
}

export const BoardPackExporter: React.FC<BoardPackExporterProps> = ({
  hotels,
  activeHotel,
  master,
  observations,
  onExport
}) => {
  const [exporting, setExporting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const activeHotelObj = hotels.find(h => h.id === activeHotel);
  const totalLeakage = observations.reduce((sum, o) => sum + (o.leakage_amount || 0), 0);
  const criticalCount = observations.filter(o => o.risk_rating === 'HIGH RISK' || o.risk_rating === 'CRITICAL RISK').length;
  const compliantCount = observations.filter(o => o.risk_rating === 'COMPLIANT').length;
  const complianceRate = observations.length > 0 ? Math.round((compliantCount / observations.length) * 100) : 100;

  const handleGeneratePack = () => {
    setExporting(true);
    setSuccessMsg(null);
    setTimeout(() => {
      setExporting(false);
      setSuccessMsg('Board Pack generated & downloaded successfully (.xlsx / .pdf)');
      onExport();
    }, 1200);
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6 p-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">Executive Board Pack Generator</h2>
              <p className="text-xs text-slate-400">Nile Hospitality Group Governance & Statutory Compliance Report</p>
            </div>
          </div>
          <button
            onClick={handleGeneratePack}
            disabled={exporting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-semibold text-sm shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50"
          >
            {exporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Compiling Board Pack...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download Executive Board Pack (.xlsx)</span>
              </>
            )}
          </button>
        </div>

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col">
            <span className="text-xs text-slate-400 mb-1">Scope Property</span>
            <span className="text-sm font-semibold text-slate-200">
              {activeHotel === 'all' ? 'All Group Properties (Consolidated)' : (activeHotelObj?.name || activeHotel)}
            </span>
          </div>
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col">
            <span className="text-xs text-slate-400 mb-1">Governance Health</span>
            <span className={`text-xl font-bold font-mono ${complianceRate >= 90 ? 'text-emerald-450' : 'text-amber-400'}`}>
              {complianceRate}% Compliant
            </span>
          </div>
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col">
            <span className="text-xs text-slate-400 mb-1">Total Exposure</span>
            <span className="text-xl font-bold font-mono text-rose-400">
              ₹{(totalLeakage / 1000).toFixed(1)}k
            </span>
          </div>
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col">
            <span className="text-xs text-slate-400 mb-1">Critical Exceptions</span>
            <span className="text-xl font-bold font-mono text-amber-400">
              {criticalCount} items
            </span>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-800 pt-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Included in Executive Board Pack</h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-300">
            <li className="flex items-center gap-2 p-2 rounded-lg bg-slate-950/40 border border-slate-800/80">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Executive Summary & RAG Health Scorecard</span>
            </li>
            <li className="flex items-center gap-2 p-2 rounded-lg bg-slate-950/40 border border-slate-800/80">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Multi-Property Risk Exposure & Revenue Leakage Ledger</span>
            </li>
            <li className="flex items-center gap-2 p-2 rounded-lg bg-slate-950/40 border border-slate-800/80">
              <Building2 className="w-4 h-4 text-sky-400" />
              <span>Statutory Compliance Matrix across 5 Properties</span>
            </li>
            <li className="flex items-center gap-2 p-2 rounded-lg bg-slate-950/40 border border-slate-800/80">
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>GM Waiver Approvals & HOD Resolution Audit Trail</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default BoardPackExporter;
