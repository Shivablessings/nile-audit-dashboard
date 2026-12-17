import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldAlert,
  CheckCircle2,
  FileText,
  Code2,
  User,
  Save,
  ExternalLink,
  Scale,
  Clock,
  History,
  Loader2,
  Paperclip,
  Image,
  Trash2,
  Image as ImageIcon,
} from 'lucide-react';
import { Observation, ActionLogEntry } from '../types';
import { StatusPill } from './StatusPill';
import { WaiverWizard } from './WaiverWizard';
import { STATUS_TAXONOMY, getStatusFromResolution, type SemanticStatusKey } from '../design-system/status';

interface EvidenceItem {
  id: number;
  filename: string;
  file_size_bytes: number;
  uploaded_by: string;
  created_at: string;
}

interface InspectionDrawerProps {
  observation: Observation | null;
  hotelName: string;
  totalObservations: number;
  onClose: () => void;
  onUpdateObservation: (updatedObs: Observation) => Promise<void>;
  onNavigateToSheet: (sheetKey: string) => void;
}

// Resolution status options — centralized 6-state semantic taxonomy
export const RESOLUTION_STATUS_OPTIONS: SemanticStatusKey[] = [
  'pending',
  'review',
  'waived',
  'compliant',
  'critical',
  'na'
];

export const InspectionDrawer: React.FC<InspectionDrawerProps> = ({
  observation,
  hotelName,
  totalObservations,
  onClose,
  onUpdateObservation,
  onNavigateToSheet
}) => {
  if (!observation) return null;

  const [activeTab, setActiveTab] = useState<'finding' | 'directives' | 'remediation'>('finding');
  const [responsibleHod, setResponsibleHod] = useState('');
  const [resolutionStatus, setResolutionStatus] = useState('');
  const [actionRemarks, setActionRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [actionHistory, setActionHistory] = useState<ActionLogEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [evidenceFiles, setEvidenceFiles] = useState<EvidenceItem[]>([]);
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [evidenceDropZoneActive, setEvidenceDropZoneActive] = useState(false);
  const [evidencePreviews, setEvidencePreviews] = useState<{ id: string; name: string; url: string }[]>([]);
  const [waiverWizardOpen, setWaiverWizardOpen] = useState(false);
  const [evidenceObjectUrls, setEvidenceObjectUrls] = useState<Record<string, string>>({});

  if (!observation) return null;

  const loadHistory = (obsId: number) => {
    setHistoryLoading(true);
    fetch(`/api/action-history?obs_id=${obsId}`)
      .then(r => r.json())
      .then(data => setActionHistory(data.history || []))
      .catch(err => console.error('Failed to load action history:', err))
      .finally(() => setHistoryLoading(false));
    fetch(`/api/evidence-list?obs_id=${obsId}`)
      .then(r => r.json())
      .then(data => {
        const files = data.files || [];
        setEvidenceFiles(files);
        const previews: { id: string; name: string; url: string }[] = [];
        const urls: Record<string, string> = {};
        files.forEach((f: EvidenceItem) => {
          const name = f.filename.toLowerCase();
          if (name.endsWith('.png') || name.endsWith('.jpg') || name.endsWith('.jpeg')) {
            const previewUrl = `/api/evidence-file?id=${f.id}`;
            previews.push({ id: String(f.id), name: f.filename, url: previewUrl });
            urls[String(f.id)] = previewUrl;
          }
        });
        setEvidencePreviews(previews);
        setEvidenceObjectUrls(urls);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!observation) return;
    setActiveTab('finding');
    setResponsibleHod(observation.responsible_hod || '');
    setResolutionStatus(observation.resolution_status || 'Pending Review');
    setActionRemarks(observation.action_remarks || '');
    setSaveSuccess(false);
    setSaveError(null);
    loadHistory(observation.id);
  }, [observation?.id]);

  useEffect(() => {
    if (!observation) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [observation, onClose]);

  const handleSave = async () => {
    if (resolutionStatus.toLowerCase().includes('waiver') && !actionRemarks.trim()) {
      setSaveError('Mandatory written justification is required when authorizing a GM Rate Waiver.');
      return;
    }
    setSaving(true);
    setSaveSuccess(false);
    setSaveError(null);
    try {
      const updated: Observation = {
        ...observation,
        responsible_hod: responsibleHod,
        resolution_status: resolutionStatus,
        action_remarks: actionRemarks
      };
      await onUpdateObservation(updated);
      setSaveSuccess(true);
      loadHistory(observation.id);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: unknown) {
      console.error("Save error:", err);
      setSaveError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !observation) return;
    setUploadingEvidence(true);
    setSaveError(null);
    try {
      const b64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const resp = await fetch('/api/upload-evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          observation_id: observation.id,
          filename: file.name,
          content_base64: b64
        })
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        loadHistory(observation.id);
      } else {
        setSaveError(data.error || 'Evidence upload failed');
      }
    } catch {
      setSaveError('Evidence upload failed');
    } finally {
      setUploadingEvidence(false);
      e.target.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setEvidenceDropZoneActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setEvidenceDropZoneActive(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setEvidenceDropZoneActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !observation) return;
    setUploadingEvidence(true);
    setSaveError(null);
    try {
      const b64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const resp = await fetch('/api/upload-evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          observation_id: observation.id,
          filename: file.name,
          content_base64: b64
        })
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        loadHistory(observation.id);
      } else {
        setSaveError(data.error || 'Evidence upload failed');
      }
    } catch {
      setSaveError('Evidence upload failed');
    } finally {
      setUploadingEvidence(false);
    }
  };

  const revokeEvidenceUrls = () => {
    Object.values(evidenceObjectUrls).forEach(url => URL.revokeObjectURL(url));
    setEvidenceObjectUrls({});
  };

  useEffect(() => {
    return () => revokeEvidenceUrls();
  }, []);

  const resolutionStatusCfg = getStatusFromResolution(observation.resolution_status);
  const riskCfg = STATUS_TAXONOMY[resolutionStatusCfg.key];
  const statusOptions = RESOLUTION_STATUS_OPTIONS.map((key) => ({
    key,
    label: STATUS_TAXONOMY[key].label,
    value: STATUS_TAXONOMY[key].label
  }));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex items-center justify-center p-2 sm:p-4 lg:p-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm transition-opacity" 
        onClick={onClose} 
      />

      <div className="relative w-full max-w-[1600px] h-[92vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col justify-between text-slate-100 overflow-hidden">
        
        {/* DRAWER HEADER */}
        <div className="px-6 py-4 bg-slate-950/90 border-b border-slate-800 flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 font-mono font-bold text-xs flex items-center justify-center border border-amber-500/30">
                #{observation.point_no}
              </span>
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${riskCfg.pillClasses}`}>
                {observation.risk_rating}
              </span>
              <span className="text-[11px] font-mono text-slate-300 bg-slate-800/80 px-2.5 py-0.5 rounded-md border border-slate-700">
                {observation.trx_codes_popover.split(',')[0]}
              </span>
              <span className="text-[11px] text-slate-400">
                Property: <strong className="text-slate-200">{hotelName}</strong> • HOD: <strong className="text-amber-300">{observation.responsible_hod}</strong>
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-white tracking-tight">
              {observation.parameter_name}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {observation.drilldown_sheet_key && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToSheet(observation.drilldown_sheet_key);
                }}
                className="flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
              >
                <span>View Census</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close Inspection"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MOBILE TABS BAR (hidden on lg where both panes sit side-by-side) */}
        <div className="flex lg:hidden border-b border-slate-800 bg-slate-950/40 px-4 text-xs shrink-0">
          <button
            onClick={() => setActiveTab('finding')}
            className={`py-2.5 px-3 font-semibold border-b-2 transition-all ${
              activeTab === 'finding' ? 'border-amber-400 text-amber-400' : 'border-transparent text-slate-400'
            }`}
          >
            Finding & SOP
          </button>
          <button
            onClick={() => setActiveTab('remediation')}
            className={`py-2.5 px-3 font-semibold border-b-2 transition-all ${
              activeTab === 'remediation' ? 'border-amber-400 text-amber-400' : 'border-transparent text-slate-400'
            }`}
          >
            Remediation & Sign-Off
          </button>
        </div>

        {/* DESKTOP TABS BAR (lg:flex alongside mobile bar) */}
        <div className="hidden lg:flex border-b border-slate-800 bg-slate-950/40 px-4 text-xs shrink-0">
          <button
            onClick={() => setActiveTab('finding')}
            className={`py-2.5 px-3 font-semibold border-b-2 transition-all ${
              activeTab === 'finding' ? 'border-amber-400 text-amber-400' : 'border-transparent text-slate-400'
            }`}
          >
            Finding & SOP
          </button>
          <button
            onClick={() => setActiveTab('remediation')}
            className={`py-2.5 px-3 font-semibold border-b-2 transition-all ${
              activeTab === 'remediation' ? 'border-amber-400 text-amber-400' : 'border-transparent text-slate-400'
            }`}
          >
            Remediation & Sign-Off
          </button>
        </div>

        {/* FULL-WORKSPACE SPLIT CONTENT AREA */}
        <div className="flex-1 overflow-y-auto p-5 lg:p-6 text-xs text-slate-300">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

            {/* LEFT PANE (7 COLS): FINDING, EVIDENCE, RECOMMENDATION & ICAI SOP */}
            <div className={`lg:col-span-7 space-y-4 ${activeTab === 'remediation' ? 'hidden lg:block' : 'block'}`}>
              {/* Discrepancy Amount Callout */}
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Unbilled Revenue Opportunity / Posting Variance
                  </span>
                  <div className="text-2xl font-extrabold text-rose-400 font-mono mt-1 tabular-nums">
                    {observation.discrepancy_figure}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Resolution Status</span>
                  <StatusPill status={observation.resolution_status} riskRating={observation.risk_rating} />
                </div>
              </div>

              {/* Finding Summary */}
              <div className="rounded-xl bg-slate-950/50 border border-slate-800/80 p-4">
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5 mb-2">
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  Audit Observation & Root Cause Narrative:
                </h4>
                <p className="text-slate-200 text-[13px] leading-relaxed">
                  {observation.discrepancy_summary}
                </p>
              </div>

              {/* Report Reference & Codes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-slate-950/50 p-3.5 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1 mb-1">
                    <FileText className="w-3 h-3 text-sky-400" /> Source Report:
                  </span>
                  <p className="font-mono text-slate-200 text-[11px] break-words">
                    {observation.report_ref_popover}
                  </p>
                </div>
                <div className="bg-slate-950/50 p-3.5 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1 mb-1">
                    <Code2 className="w-3 h-3 text-amber-400" /> Opera / Touche Trx:
                  </span>
                  <p className="font-mono text-slate-200 text-[11px] break-words">
                    {observation.trx_codes_popover}
                  </p>
                </div>
              </div>

              {/* Recommendation */}
              <div className="rounded-xl bg-amber-500/5 border border-amber-500/25 p-4">
                <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400" />
                  Auditor Recommended Rectification:
                </h4>
                <p className="text-slate-200 text-xs leading-relaxed">
                  {observation.recommendation}
                </p>
              </div>

              {/* Governing SOP & Verification Mandate */}
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-2.5">
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-emerald-400" />
                  ICAI Directives & Governing SOP Mandate:
                </h4>
                <p className="text-slate-300 text-xs leading-relaxed whitespace-pre-line">
                  {observation.guidelines_popover}
                </p>
                <div className="pt-2 border-t border-slate-800/80 flex items-center gap-2 text-[11px] text-slate-400">
                  <User className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Accountable HOD: <strong className="text-slate-200">{observation.responsible_hod}</strong> — Waivers require signed GM authorization.</span>
                </div>
              </div>
            </div>

            {/* RIGHT PANE (5 COLS): REMEDIATION, EVIDENCE UPLOAD & ACTION TRAIL */}
            <div className={`lg:col-span-5 space-y-4 ${activeTab === 'finding' ? 'hidden lg:block' : 'block'}`}>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 space-y-3.5">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  Remediation & Management Sign-Off
                </h4>
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    Responsible HOD:
                  </label>
                  <input
                    type="text"
                    value={responsibleHod}
                    onChange={(e) => setResponsibleHod(e.target.value)}
                    placeholder="e.g., Front Office Manager (FOM)"
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-100 font-medium focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    Audit Resolution Status:
                  </label>
                  <select
                    value={resolutionStatus}
                    onChange={(e) => setResolutionStatus(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-100 font-medium focus:outline-none"
                  >
                    {statusOptions.map((opt) => (
                      <option key={opt.key} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    Auditor & Management Remarks:
                  </label>
                  <textarea
                    rows={3}
                    value={actionRemarks}
                    onChange={(e) => setActionRemarks(e.target.value)}
                    placeholder="Enter follow-up action, invoice number, or GM approval reference..."
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
                  />
                </div>

                {saveError && (
                  <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                    {saveError}
                  </div>
                )}

                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold py-2.5 rounded-xl shadow-lg shadow-amber-500/20 text-xs transition-all disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving Status...</span>
                    </>
                  ) : saveSuccess ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-950" />
                      <span>Saved Successfully!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save & Sign Off Observation</span>
                    </>
                  )}
                </button>
              </div>

              {/* Supporting Evidence Docs (evidence_docs/) */}
              <div className={`rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-2.5 transition-all duration-200 ${evidenceDropZoneActive ? 'bg-amber-500/10 border-amber-400/50' : ''}`}>
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-sky-400" />
                    Supporting Vouchers & Approvals ({evidenceFiles.length})
                  </h4>
                  <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-[11px]">
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.xlsx,.csv,.txt"
                      onChange={handleEvidenceUpload}
                      className="hidden"
                    />
                    {uploadingEvidence ? 'Uploading...' : '+ Attach Proof'}
                  </label>
                </div>
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className="mt-2 rounded-lg border-2 border-dashed border-slate-700/50 bg-slate-900/50 p-3 text-center transition-colors"
                >
                  {evidenceDropZoneActive ? (
                    <p className="text-xs text-amber-300 font-medium">Drop file here to upload</p>
                  ) : (
                    <p className="text-xs text-slate-500">Drag & drop a file here, or click "+ Attach Proof"</p>
                  )}
                </div>
                {evidencePreviews.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {evidencePreviews.map((prev) => (
                      <div
                        key={prev.id}
                        className="relative rounded-lg border border-slate-700 bg-slate-900 overflow-hidden aspect-[4/3]"
                      >
                        <img src={prev.url} alt={prev.name} className="w-full h-full object-cover" />
                        <button
                          onClick={() => {
                            URL.revokeObjectURL(prev.url);
                            setEvidencePreviews(p => p.filter(x => x.id !== prev.id));
                            setEvidenceObjectUrls(o => { const { [prev.id]: _removed, ...rest } = o; return rest; });
                          }}
                          className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 hover:bg-red-500 transition-colors"
                          aria-label={`Remove ${prev.name}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {evidenceFiles.length === 0 && evidencePreviews.length === 0 ? (
                  <div className="text-[11px] text-slate-500">No supporting documents attached yet.</div>
                ) : (
                  <>
                    {evidenceFiles.length > 0 && (
                      <div className="space-y-1.5 mt-2">
                        {evidenceFiles.map((ev) => (
                          <div key={ev.id} className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px]">
                            <span className="font-mono text-slate-200 truncate">{ev.filename}</span>
                            <span className="text-slate-400 shrink-0 ml-2">{ev.uploaded_by}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Chronological Action History */}
              <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-amber-400" />
                    Chronological Action Trail
                  </h4>
                  <span className="text-[10px] font-mono text-slate-400">{actionHistory.length} entries</span>
                </div>
                {historyLoading ? (
                  <div className="text-xs text-slate-400 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading trail...
                  </div>
                ) : actionHistory.length === 0 ? (
                  <div className="text-[11px] text-slate-500">No directives recorded yet for this observation.</div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {actionHistory.map((entry) => (
                      <div key={entry.id} className="rounded-lg bg-slate-900/90 border border-slate-800/80 p-2.5 text-[11px] space-y-1">
                        <div className="flex items-center justify-between text-slate-400">
                          <span className="font-semibold text-amber-300">{entry.user_name} ({entry.user_role})</span>
                          <span className="font-mono text-[10px]">{entry.created_at}</span>
                        </div>
                        <div className="text-slate-200">{entry.remarks}</div>
                        <div className="text-[10px] text-emerald-400 font-mono">Status: {entry.resolution_status}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 px-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Last Updated: {observation.updated_at || 'Just now'}</span>
              </div>
            </div>

          </div>
        </div>

        {/* DRAWER FOOTER */}
        <div className="px-6 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <span>Point #{observation.point_no} of {totalObservations} Registered Items</span>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors"
          >
            Close Drawer [Esc]
          </button>
        </div>

      </div>
    </div>
  );
};
