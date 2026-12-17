import React, { useState, useMemo } from 'react';
import { Upload, FileText, Search, Download, Bell, Cloud } from 'lucide-react';
import { IngestionFileEntry } from '../../types';

interface GovernanceIngestionProps {
  activeHotel: string;
}

const MOCK_INGESTION: IngestionFileEntry[] = [
  {
    id: 1,
    hotel_id: 'radisson-kandla',
    audit_date: '2026-12-10',
    channel: 'Server Report Upload',
    original_filename: 'Rate Variance Report Dec 2026.xlsx',
    stored_path: '/uploads/radisson-kandla/2026-12-10/rate_variance.xlsx',
    file_size_bytes: 245760,
    status: 'Processed',
    uploaded_by: 'admin',
    created_at: '2026-12-10 08:45:00',
  },
  {
    id: 2,
    hotel_id: 'radisson-kandla',
    audit_date: '2026-12-09',
    channel: 'Email Ingestion',
    original_filename: 'F&B Open Checks Report.pdf',
    stored_path: '/uploads/radisson-kandla/2026-12-09/fb_checks.pdf',
    file_size_bytes: 153600,
    status: 'Processed',
    uploaded_by: 'gm_kandla',
    created_at: '2026-12-09 14:20:00',
  },
  {
    id: 3,
    hotel_id: 'radisson-kandla',
    audit_date: '2026-12-08',
    channel: 'API Feed',
    original_filename: 'Early Check-in Census.csv',
    stored_path: '/uploads/radisson-kandla/2026-12-08/early_checkin.csv',
    file_size_bytes: 89200,
    status: 'Processing',
    uploaded_by: 'system',
    created_at: '2026-12-08 09:00:00',
  },
];

export const GovernanceIngestion: React.FC<GovernanceIngestionProps> = ({ activeHotel }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return MOCK_INGESTION.filter((f) =>
      !q ||
      f.original_filename.toLowerCase().includes(q) ||
      f.channel.toLowerCase().includes(q) ||
      f.status.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <div className="flex flex-col gap-5 max-w-6xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Admin — Ingestion</h2>
            <p className="text-slate-400 text-sm mt-1">
              4-channel ingestion: Server Upload, Email, API Feed, and PMS Direct. Monitor and manage all ingested files.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Upload className="w-8 h-8 text-emerald-400" />
            <span className="text-4xl font-extrabold text-white">{MOCK_INGESTION.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Files</span>
            <span className="text-2xl font-bold text-white mt-1">{MOCK_INGESTION.length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-emerald-500/30 p-4">
            <span className="text-xs font-semibold text-emerald-400 uppercase">Processed</span>
            <span className="text-2xl font-bold text-white mt-1">{MOCK_INGESTION.filter((f) => f.status === 'Processed').length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-amber-500/30 p-4">
            <span className="text-xs font-semibold text-amber-400 uppercase">Processing</span>
            <span className="text-2xl font-bold text-white mt-1">{MOCK_INGESTION.filter((f) => f.status === 'Processing').length}</span>
          </div>
          <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-4">
            <span className="text-xs font-semibold text-slate-400 uppercase">Active Channels</span>
            <span className="text-2xl font-bold text-white mt-1">4</span>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative w-full sm:w-96">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search ingestion by filename, channel, or status..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-400 focus:outline-none"
        />
      </div>

      {/* Ingestion Table */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-semibold text-slate-400 uppercase">
                <th className="py-3 px-4 font-medium">Filename</th>
                <th className="py-3 px-4 font-medium">Channel</th>
                <th className="py-3 px-4 text-right font-medium">Size</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 text-center font-medium">Uploaded</th>
                <th className="py-3 px-4 text-center font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filtered.map((f) => {
                const statusColor = f.status === 'Processed' ? 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10' : f.status === 'Processing' ? 'border-amber-500/30 text-amber-300 bg-amber-500/10' : 'border-rose-500/30 text-rose-300 bg-rose-500/10';
                return (
                  <tr key={f.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-slate-200 font-mono text-xs font-medium">{f.original_filename}</td>
                    <td className="py-3 px-4 text-slate-300 text-xs">{f.channel}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-white">{(f.file_size_bytes / 1024).toFixed(0)} KB</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${statusColor}`}>
                        {f.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">{f.created_at}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors"
                        title="Download"
                      >
                        <Download className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    No ingestion records matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Channel Status */}
      <div className="rounded-xl bg-slate-800/50 border border-slate-700 p-5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4">Ingestion Channels</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { name: 'Server Report Upload', icon: <Cloud className="w-4 h-4 text-blue-400" />, status: 'Active', files: 142 },
            { name: 'Email Ingestion', icon: <Bell className="w-4 h-4 text-purple-400" />, status: 'Active', files: 89 },
            { name: 'API Feed', icon: <FileText className="w-4 h-4 text-amber-400" />, status: 'Active', files: 67 },
            { name: 'PMS Direct', icon: <Cloud className="w-4 h-4 text-emerald-400" />, status: 'Active', files: 231 },
          ].map((ch) => (
            <div key={ch.name} className="p-4 rounded-lg bg-slate-900 border border-slate-700/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-slate-800 flex items-center justify-center">{ch.icon}</div>
                <div>
                  <span className="text-sm font-medium text-slate-200">{ch.name}</span>
                  <p className="text-[10px] text-slate-500">{ch.files} files ingested</p>
                </div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-1 rounded border ${ch.status === 'Active' ? 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10' : 'border-rose-500/30 text-rose-400 bg-rose-500/10'}`}>
                {ch.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

function Building2Icon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M3 10h18V3H3v7z"/><path d="M3 14h18v8H3z"/></svg>;
}

export default GovernanceIngestion;
