import React, { useState, useMemo } from 'react';
import { ShieldCheck, X, Clock, UserCheck, FileText, ChevronRight } from 'lucide-react';

interface Observation {
  id: number;
  hotel_id: string;
  resolution_status: string;
  action_remarks: string;
  risk_rating: string;
  parameter_name: string;
  leakage_amount: number;
}

interface WaiverWizardProps {
  isOpen: boolean;
  onClose: () => void;
  observation: Observation | null;
  onWaiverApproved: (updatedObs: { id: number; resolution_status: string; action_remarks: string }) => void;
}

const WAIVER_TEMPLATES = [
  {
    id: 'rate-waiver',
    title: 'Rate Waiver Authorization',
    reason: 'Authorized rate variance exception per GM discretion — revenue leakage within approved tolerance',
    status: 'GM Rate Waiver Authorized',
  },
  {
    id: 'statutory-waiver',
    title: 'Statutory Waiver Authorization',
    reason: 'Statutory compliance waiver granted pending corrective action at next audit cycle',
    status: 'Waiver Authorized',
  },
];

export const WaiverWizard: React.FC<WaiverWizardProps> = ({
  isOpen,
  onClose,
  observation,
  onWaiverApproved,
}) => {
  const [step, setStep] = useState<number>(1);
  const [selectedTemplate, setSelectedTemplate] = useState<{ id: string; status: string } | null>(null);
  const [approving, setApproving] = useState(false);

  const observationName = observation?.parameter_name || 'Audit Observation';

  const handleApprove = () => {
    if (!selectedTemplate || !observation) return;
    setApproving(true);
    setTimeout(() => {
      setApproving(false);
      onWaiverApproved({
        id: observation.id,
        resolution_status: selectedTemplate.status,
        action_remarks: `GM Waiver Authorized — ${selectedTemplate.id === 'rate-waiver' ? WAIVER_TEMPLATES[0].reason : WAIVER_TEMPLATES[1].reason}`,
      });
      setTimeout(() => onClose(), 200);
    }, 600);
  };

  return (
    <>
      {/* Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          aria-modal="true"
          role="dialog"
          aria-label="GM Waiver Wizard"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setStep(1)}
          />
          <div className="relative w-full max-w-lg mx-auto bg-slate-950 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-purple-400" />
                <h2 className="text-lg font-bold text-white">GM Waiver Wizard</h2>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Steps */}
            <div className="px-6 py-3 bg-slate-900/50 border-b border-slate-800 flex gap-1 text-[10px] uppercase font-bold text-slate-400">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`flex items-center gap-2 transition-colors ${
                    s < step ? 'text-emerald-400' : s === step ? 'text-amber-400 font-semibold' : 'text-slate-500'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                    s < step ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500' :
                    s === step ? 'bg-amber-500 text-white border-amber-500' : 'bg-slate-800 border-slate-700 text-slate-500'
                  }`}>{s}</div>
                  <span>{s === 1 ? 'Observation' : s === 2 ? 'Template' : 'Authorize'}</span>
                </div>
              ))}
            </div>

            {/* Step 1: Observation */}
            {step === 1 && (
              <div className="p-6">
                <p className="text-sm text-slate-300 mb-4">Select the observation requiring GM waiver authorization:</p>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
                  <div className="flex-1">
                    <div className="text-xs text-slate-400 mb-0.5">Observation</div>
                    <div className="text-sm font-medium text-white">{observationName}</div>
                  </div>
                  <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
                </div>
                <div className="mt-4 flex items-end gap-3">
                  <button
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setStep(2)}
                    className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-purple-600 hover:bg-purple-500 transition-colors"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Template Selection */}
            {step === 2 && (
              <div className="p-6">
                <p className="text-sm text-slate-300 mb-4">Choose waiver template:</p>
                <div className="space-y-3">
                  {WAIVER_TEMPLATES.map((tmpl) => (
                    <button
                      key={tmpl.id}
                      onClick={() => setSelectedTemplate({ id: tmpl.id, status: tmpl.status })}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                        selectedTemplate?.id === tmpl.id
                          ? 'bg-purple-500/10 border-purple-500/50 text-purple-400'
                          : 'bg-slate-900 border-slate-800/50 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0" />
                        <span className="font-medium">{tmpl.title}</span>
                      </div>
                      <span className="ml-auto text-[10px] text-slate-500 font-mono">{tmpl.status}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-6 flex items-end gap-3">
                  <button
                    onClick={() => setStep(1)}
                    className="px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleApprove}
                    disabled={!selectedTemplate}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                      selectedTemplate ? 'bg-purple-600 text-white hover:bg-purple-500' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Authorize Waiver
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Confirmation */}
            {step === 3 && (
              <div className="p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4 text-emerald-400">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Waiver Authorized</h3>
                <p className="text-sm text-slate-400 mb-6">
                  {observationName} has been marked as {selectedTemplate?.status}.
                </p>
                <button
                  onClick={() => { setStep(1); setSelectedTemplate(null); onClose(); }}
                  className="px-6 py-2 rounded-xl text-sm font-medium text-white bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        <div className="flex flex-col gap-2 pointer-events-auto">
          {step === 3 && (
            <div className="flex items-start gap-3 p-3 rounded-xl shadow-lg border min-w-[320px] max-w-md bg-emerald-900/90 border-emerald-500/40">
              <div className="flex-shrink-0 mt-0.5 text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold tracking-tight text-slate-100">GM Waiver Authorized</div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Observation moved to {selectedTemplate?.status || 'Waiver Authorized'} — audit trail recorded
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default WaiverWizard;
