import React, { useState, useEffect } from 'react';
import { HardDrive, FileArchive, Loader2 } from 'lucide-react';

export interface ReportUploadPanelProps {
  hotelId: string;
  auditDate: string;
  todayIso: string;
  uploadedBy?: string;
  userRole?: string;
  compact?: boolean;
  onUploadSuccess?: (result: { stored_files: string[]; storage_dir: string }) => void;
  onSwitchAuditDate?: (detectedDate: string) => void;
}

export const ReportUploadPanel: React.FC<ReportUploadPanelProps> = ({
  hotelId,
  auditDate,
  todayIso,
  uploadedBy = 'Internal Auditor',
  userRole = 'Internal Auditor',
  compact = false,
  onUploadSuccess,
  onSwitchAuditDate,
}) => {
  const [uploadChannel, setUploadChannel] = useState<'single' | 'batch' | 'archive'>('single');
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [mismatchDetectedDate, setMismatchDetectedDate] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setMismatchDetectedDate(null);
    setUploadMsg(null);
  }, [hotelId, auditDate]);

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    setUploading(true);
    setUploadMsg(null);
    setMismatchDetectedDate(null);

    if (auditDate > todayIso) {
      setUploadMsg(`Upload rejected: Future audit date (${auditDate}) is not allowed.`);
      setUploading(false);
      return;
    }

    try {
      const filesPayload = await Promise.all(
        Array.from(fileList).map(
          (file) =>
            new Promise<{ filename: string; content_base64: string }>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () =>
                resolve({ filename: file.name, content_base64: String(reader.result || '') });
              reader.onerror = reject;
              reader.readAsDataURL(file);
            })
        )
      );

      const resp = await fetch('/api/upload-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotel_id: hotelId,
          audit_date: auditDate,
          channel: uploadChannel,
          uploaded_by: uploadedBy,
          user_role: userRole,
          files: filesPayload,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        setUploadMsg(`Stored ${data.stored_files.length} file(s) in ${data.storage_dir}`);
        setMismatchDetectedDate(null);
        onUploadSuccess?.(data);
      } else {
        if (data.detected_date) setMismatchDetectedDate(data.detected_date);
        setUploadMsg(`Upload rejected: ${data.error || `HTTP ${resp.status}`}`);
      }
    } catch (err) {
      console.error('Upload error:', err);
      setUploadMsg('Upload failed. Please check file format.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    await processFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    await processFiles(e.dataTransfer.files);
  };

  return (
    <div
      className={`rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg ${
        compact ? 'p-4 space-y-3' : 'p-5 space-y-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-amber-400" />
          Server Report Upload (Channels 1–3)
        </h3>
        <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
          storage/{hotelId}/{auditDate}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        {[
          { key: 'single' as const, label: 'Single Report', desc: '.pdf / .xlsx / .csv' },
          { key: 'batch' as const, label: 'Multi-File Batch', desc: 'Full Nightly Packet' },
          { key: 'archive' as const, label: 'Archive (.zip)', desc: 'Auto-Extract & Store' },
        ].map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setUploadChannel(c.key)}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              uploadChannel === c.key
                ? 'bg-amber-500/10 border-amber-500 text-white'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="font-bold">{c.label}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">{c.desc}</div>
          </button>
        ))}
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`block rounded-2xl border-2 border-dashed bg-slate-950/50 text-center cursor-pointer transition-colors ${
          compact ? 'p-4' : 'p-6'
        } ${
          isDragging
            ? 'border-amber-400 bg-amber-500/10'
            : 'border-slate-700 hover:border-amber-500/60'
        }`}
      >
        <input
          type="file"
          aria-label="Upload PMS or POS Report File"
          multiple={uploadChannel === 'batch'}
          accept={uploadChannel === 'archive' ? '.zip' : '.pdf,.xlsx,.xls,.csv,.txt,.zip'}
          onChange={handleFileInputChange}
          className="hidden"
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2 text-amber-400 text-xs">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>Uploading & archiving to server storage...</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-xs text-slate-300">
            <FileArchive className="w-7 h-7 text-amber-400" />
            <span className="font-semibold">
              Click to select{' '}
              {uploadChannel === 'batch'
                ? 'multiple Opera/Touche files'
                : uploadChannel === 'archive'
                ? '.zip archive'
                : 'PMS/POS report file'}
            </span>
            <span className="text-[11px] text-slate-500">
              Files are permanently stored on server under {hotelId}/{auditDate}/raw_reports/
            </span>
          </div>
        )}
      </label>

      {uploadMsg && (
        <div
          className={`rounded-xl border p-3 text-xs font-mono break-all flex flex-wrap items-center justify-between gap-2 ${
            uploadMsg.startsWith('Upload rejected')
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          }`}
        >
          <span>{uploadMsg}</span>
          {mismatchDetectedDate && onSwitchAuditDate && (
            <button
              type="button"
              onClick={() => {
                onSwitchAuditDate(mismatchDetectedDate);
                setMismatchDetectedDate(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-sans font-bold text-[11px]"
            >
              Switch Audit Date to {mismatchDetectedDate}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
