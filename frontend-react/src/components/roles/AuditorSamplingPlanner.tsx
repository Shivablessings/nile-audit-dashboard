import React, { useState, useMemo } from 'react';
import { Calculator, Users, FileText, ShieldCheck } from 'lucide-react';
import { Observation } from '../../types';
import { StatusPill } from '../StatusPill';

interface AuditorSamplingPlannerProps {
  observations: Observation[];
}

export const AuditorSamplingPlanner: React.FC<AuditorSamplingPlannerProps> = ({ observations }) => {
  const [population, setPopulation] = useState<string>('');
  const [confidence, setConfidence] = useState<'90' | '95' | '99'>('95');
  const [marginError, setMarginError] = useState<string>('5');

  const samplingPlan = useMemo(() => {
    const pop = parseInt(population, 10) || observations.length;
    const confZ = confidence === '90' ? 1.645 : confidence === '95' ? 1.96 : 2.576;
    const e = parseInt(marginError, 10) || 5;
    const p = 0.5; // worst-case proportion
    const n = Math.ceil((confZ * confZ * p * (1 - p) * pop) / ((e / 100) * (e / 100) * (pop - 1) + confZ * confZ * p * (1 - p)));
    return { population: pop, sampleSize: Math.min(n, pop), confidence, marginError: e };
  }, [population, confidence, marginError, observations.length]);

  return (
    <div className="flex flex-col gap-5 max-w-6xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Auditor — Sampling Planner</h2>
            <p className="text-slate-400 text-sm mt-1">
              Statistical sampling calculator for audit testing. ICAI-compliant sample size determination.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Calculator className="w-8 h-8 text-purple-400" />
            <span className="text-4xl font-extrabold text-white">{samplingPlan.sampleSize}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Population</span>
            <span className="text-2xl font-bold text-white mt-1">{samplingPlan.population}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-purple-500/30 p-4">
            <span className="text-xs font-semibold text-purple-400 uppercase">Sample Size</span>
            <span className="text-2xl font-bold text-white mt-1">{samplingPlan.sampleSize}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Confidence Level</span>
            <span className="text-2xl font-bold text-white mt-1">{samplingPlan.confidence}%</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Margin of Error</span>
            <span className="text-2xl font-bold text-white mt-1">±{samplingPlan.marginError}%</span>
          </div>
        </div>
      </div>

      {/* Sampling Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4">Population Parameters</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Population Size</label>
              <input
                type="number"
                value={population}
                onChange={(e) => setPopulation(e.target.value)}
                placeholder="e.g. 1240"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Confidence Level</label>
              <select
                value={confidence}
                onChange={(e) => setConfidence(e.target.value as '90' | '95' | '99')}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
              >
                <option value="90">90% Confidence</option>
                <option value="95">95% Confidence</option>
                <option value="99">99% Confidence</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Margin of Error</label>
              <input
                type="number"
                value={marginError}
                onChange={(e) => setMarginError(e.target.value)}
                placeholder="e.g. 5"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5 flex flex-col justify-between">
          <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4">Sampling Method</h3>
          <div className="space-y-2">
            <button className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs hover:bg-slate-700 transition-colors">
              <span>Random Sampling</span>
              <span className="text-slate-500">Simple random selection</span>
            </button>
            <button className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs hover:bg-slate-700 transition-colors">
              <span>Stratified Sampling</span>
              <span className="text-slate-500">By risk category</span>
            </button>
            <button className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs hover:bg-slate-700 transition-colors">
              <span>Systematic Sampling</span>
              <span className="text-slate-500">Every Nth item</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5 flex flex-col justify-between">
          <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4">Actions</h3>
          <div className="space-y-2">
            <button
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-700 text-white text-xs font-bold shadow-lg shadow-purple-500/20 hover:from-purple-500 hover:to-purple-600 transition-colors"
            >
              <span>Generate Sampling Plan</span>
              <span className="text-purple-200">WP auto-created</span>
            </button>
            <button className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs hover:bg-slate-700 transition-colors">
              <span>Export to Excel</span>
              <span className="text-slate-500">Sampling sheet</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sample Items Preview */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="bg-slate-900/50 border-b border-slate-700 px-4 py-3">
          <h3 className="text-xs font-semibold text-slate-300 uppercase flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-slate-500" /> Sampled Items Preview ({samplingPlan.sampleSize} of {samplingPlan.population})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">Sample #</th>
                <th className="py-3 px-4 font-medium">Parameter</th>
                <th className="py-3 px-4 text-right font-medium">Risk</th>
                <th className="py-3 px-4 text-right font-medium">Leakage</th>
                <th className="py-3 px-4 text-center font-medium">Test Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {observations.slice(0, Math.min(samplingPlan.sampleSize, 10)).map((o, i) => (
                <tr key={o.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 text-slate-200 font-mono text-xs font-medium">Sample #{i + 1}</td>
                  <td className="py-3 px-4 text-slate-300 text-xs">{o.parameter_name}</td>
                  <td className="py-3 px-4 text-right">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${o.risk_rating === 'CRITICAL RISK' ? 'border-rose-500/30 text-rose-300 bg-rose-500/10' : o.risk_rating === 'HIGH RISK' ? 'border-orange-500/30 text-orange-300 bg-orange-500/10' : 'border-amber-500/30 text-amber-300 bg-amber-500/10'}`}>
                      {o.risk_rating}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-white">{o.leakage_amount > 0 ? `₹${o.leakage_amount}` : '—'}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border border-yellow-500/30 text-yellow-300 bg-yellow-500/10">
                      <ShieldCheck className="w-3 h-3" /> To Test
                    </span>
                  </td>
                </tr>
              ))}
              {samplingPlan.sampleSize > 10 && (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-slate-500 text-xs">
                    Showing first 10 of {samplingPlan.sampleSize} sampled items
                  </td>
                </tr>
              )}
              {observations.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 text-xs">
                    No data available for sampling.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AuditorSamplingPlanner;
