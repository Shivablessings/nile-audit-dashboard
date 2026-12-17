import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  Search, 
  Download, 
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Loader2
} from 'lucide-react';
import { SheetMeta, WorkingSheetDetail } from '../types';
import { StatusPill } from './StatusPill';

interface WorkingSheetsProps {
  sheets: SheetMeta[];
  activeHotel: string;
  auditDate: string;
  initialSheetKey?: string | null;
  onOpenActualExcel?: (sheetTitle: string) => void;
}

export const WorkingSheets: React.FC<WorkingSheetsProps> = ({
  sheets,
  activeHotel,
  auditDate,
  initialSheetKey,
  onOpenActualExcel
}) => {
  const [selectedSheetKey, setSelectedSheetKey] = useState<string>(
    initialSheetKey || sheets[0]?.sheet_key || ''
  );
  const [currentSheetData, setCurrentSheetData] = useState<WorkingSheetDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [rowSearch, setRowSearch] = useState('');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [zoomPct, setZoomPct] = useState<number>(100);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullScreen) setIsFullScreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullScreen]);

  const handleExportCsv = () => {
    if (!currentSheetData) return;
    const neutralizeFormula = (s: string) => {
      if (/^[=+\-@\t\r]/.test(s) && !/^-\d+(\.\d+)?$/.test(s)) {
        return `'${s}`;
      }
      return s;
    };
    const esc = (v: string | number) => `"${neutralizeFormula(String(v ?? '')).replace(/"/g, '""')}"`;
    const lines = [
      ['#', ...currentSheetData.headers].map(esc).join(','),
      ...filteredRows.map((row, idx) => [idx + 1, ...row].map(esc).join(','))
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeHotel}_${currentSheetData.sheet_key}_${auditDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Sync selectedSheetKey when initialSheetKey or sheets list changes
  useEffect(() => {
    if (initialSheetKey && sheets.some(s => s.sheet_key === initialSheetKey)) {
      setSelectedSheetKey(initialSheetKey);
      setRowSearch('');
    } else if (sheets.length > 0 && !sheets.some(s => s.sheet_key === selectedSheetKey)) {
      setSelectedSheetKey(sheets[0].sheet_key);
    } else if (sheets.length === 0) {
      setSelectedSheetKey('');
      setCurrentSheetData(null);
    }
  }, [initialSheetKey, sheets]);

  // Fetch sheet data on tab switch
  useEffect(() => {
    if (!selectedSheetKey) return;
    setLoading(true);
    fetch(`/api/working-sheet?hotel_id=${activeHotel}&audit_date=${auditDate}&sheet_key=${selectedSheetKey}`)
      .then(res => res.json())
      .then(data => {
        if (data.sheet) {
          setCurrentSheetData(data.sheet);
        }
      })
      .catch(err => console.error("Error loading working sheet:", err))
      .finally(() => setLoading(false));
  }, [selectedSheetKey, activeHotel, auditDate]);

  // Filter out pure ASCII divider rows and filter by search
  const filteredRows = (currentSheetData?.rows || []).filter(row => {
    const joined = row.map(c => String(c ?? '').trim()).join('');
    if (!joined || /^[-_=*~\s.]+$/.test(joined)) return false;
    if (!rowSearch) return true;
    return row.some(cell => String(cell).toLowerCase().includes(rowSearch.toLowerCase()));
  });

  return (
    <div className={isFullScreen ? 'fixed inset-0 z-50 bg-slate-950 p-4 lg:p-6 overflow-y-auto space-y-4' : 'space-y-6'}>
      
      {/* HEADER & TABS BAR */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base lg:text-lg font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-amber-400" />
              Live PMS Working Sheets & Census Records
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Exact transaction-level audit evidence extracted directly from Oracle Opera PMS and Touche POS reports
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Row Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search room no, guest name, bill..."
                value={rowSearch}
                onChange={(e) => setRowSearch(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none transition-colors"
              />
            </div>

            {/* Zoom / Magnifier Controls (75% - 150%) */}
            <div className="flex items-center bg-slate-950/80 border border-slate-800 rounded-xl px-1.5 py-1 gap-1 text-xs">
              <button
                onClick={() => setZoomPct((z) => Math.max(75, z - 25))}
                disabled={zoomPct <= 75}
                className="p-1 rounded-lg text-slate-400 hover:text-white disabled:opacity-40"
                title="Zoom Out"
                aria-label="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] font-semibold text-amber-400 px-1.5 min-w-[42px] text-center">
                {zoomPct}%
              </span>
              <button
                onClick={() => setZoomPct((z) => Math.min(150, z + 25))}
                disabled={zoomPct >= 150}
                className="p-1 rounded-lg text-slate-400 hover:text-white disabled:opacity-40"
                title="Zoom In"
                aria-label="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Export CSV */}
            <button
              onClick={handleExportCsv}
              disabled={!currentSheetData}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-xl border border-slate-700 text-xs font-medium disabled:opacity-40"
              title="Export current working sheet to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            {/* Open Actual Excel */}
            {onOpenActualExcel && currentSheetData && (
              <button
                onClick={() => onOpenActualExcel(currentSheetData.sheet_title)}
                className="flex items-center gap-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 px-3 py-2 rounded-xl text-xs font-semibold"
                title="Open original .xlsx spreadsheet in Actual Excel viewer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Actual Excel</span>
              </button>
            )}

            {/* Full-Screen Toggle */}
            <button
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 px-3 py-2 rounded-xl text-xs font-semibold"
              title={isFullScreen ? 'Exit Full Screen (Esc)' : 'Expand to Full Screen'}
            >
              {isFullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullScreen ? 'Exit Full Screen' : 'Full Screen'}</span>
            </button>
          </div>
        </div>

        {/* 11 Working Sheet Tabs */}
        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-800">
          {sheets.map((sheet) => (
            <button
              key={sheet.sheet_key}
              onClick={() => {
                setSelectedSheetKey(sheet.sheet_key);
                setRowSearch('');
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedSheetKey === sheet.sheet_key
                  ? 'bg-amber-500 text-slate-950 shadow-md scale-[1.02]'
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span>{sheet.sheet_title}</span>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                selectedSheetKey === sheet.sheet_key
                  ? 'bg-slate-950 text-amber-400'
                  : 'bg-slate-800 text-slate-400'
              }`}>
                {sheet.record_count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ACTIVE SHEET METRICS BANNER */}
      {currentSheetData && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-bold text-white text-sm">
              {currentSheetData.sheet_title}
            </span>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-medium">
              {currentSheetData.category}
            </span>
          </div>

          <div className="flex items-center gap-4 text-slate-300">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="text-slate-400">Finding Metric:</span>
              <strong className="text-amber-400 font-mono">{currentSheetData.summary_metric}</strong>
            </span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-400">
              Total Records: <strong className="text-white font-mono">{currentSheetData.rows?.length || 0}</strong>
            </span>
          </div>
        </div>
      )}

      {/* WORKING SHEET DATA TABLE */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
            <span className="text-xs">Loading PMS census records...</span>
          </div>
        ) : !currentSheetData || !currentSheetData.rows || currentSheetData.rows.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs">
            No census records found for this working sheet.
          </div>
        ) : (
          <div tabIndex={0} aria-label="Working sheet records table" className={`overflow-x-auto ${isFullScreen ? 'max-h-[calc(100vh-290px)]' : 'max-h-[600px]'} overflow-y-auto`}>
            <table className="w-full text-left border-collapse" style={{ fontSize: `${(12 * zoomPct) / 100}px` }}>
              <thead className="sticky top-0 z-20 bg-slate-950 shadow-md">
                <tr className="border-b border-slate-800 text-[0.9em] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-3.5 w-10 text-center sticky left-0 z-30 bg-slate-950 border-r border-slate-800/80">#</th>
                  {currentSheetData.headers.map((header, idx) => (
                    <th key={idx} className={`py-3 px-3.5 whitespace-nowrap ${idx === 0 ? 'sticky left-10 z-30 bg-slate-950 border-r border-slate-800/80' : ''}`}>
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-normal">
                {filteredRows.map((row, rIdx) => (
                  <tr 
                    key={rIdx}
                    className="hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3.5 text-center font-mono text-[0.9em] text-slate-500 sticky left-0 z-10 bg-slate-900 border-r border-slate-800/60">
                      {rIdx + 1}
                    </td>
                    {row.map((cell, cIdx) => {
                      const strCell = String(cell ?? '').trim();
                      const colHeader = String(currentSheetData.headers[cIdx] || '').toLowerCase();
                      const isStatusColumn =
                        colHeader.includes('status') ||
                        colHeader.includes('compliance') ||
                        colHeader.includes('risk') ||
                        colHeader === 'flag';
                      const lowerCell = strCell.toLowerCase();
                      const isNonCompliant =
                        lowerCell === 'non-compliant' ||
                        lowerCell.startsWith('non-compliant') ||
                        lowerCell === 'critical risk' ||
                        lowerCell === 'high risk' ||
                        (isStatusColumn && (lowerCell.includes('unposted') || lowerCell.includes('unbilled') || lowerCell.includes('breach') || lowerCell.includes('undercharged')));
                      const isCompliant =
                        lowerCell === 'compliant' ||
                        lowerCell === 'verified ok' ||
                        lowerCell === 'matched' ||
                        (isStatusColumn && (lowerCell === 'ok' || lowerCell.includes('zero variance')));
                      const isMoney = strCell.includes('₹') || (/^-?[\d,]+\.\d{2}$/.test(strCell) && (colHeader.includes('rate') || colHeader.includes('charged') || colHeader.includes('variance') || colHeader.includes('amount') || colHeader.includes('cvgr')));

                      return (
                        <td
                          key={cIdx}
                          className={`py-2.5 px-3.5 whitespace-nowrap ${
                            cIdx === 0 ? 'sticky left-10 z-10 bg-slate-900 border-r border-slate-800/60 font-semibold' : ''
                          } ${
                            isMoney ? 'font-mono tabular-nums text-right text-slate-200' : 'text-slate-300'
                          }`}
                        >
                          {isNonCompliant ? (
                            <StatusPill status="Non-Compliant" riskRating="CRITICAL RISK" className="text-[10px] px-2 py-0.5" />
                          ) : isCompliant ? (
                            <StatusPill status="Compliant" className="text-[10px] px-2 py-0.5" />
                          ) : (
                            cell
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        {currentSheetData && (
          <div className="bg-slate-950/90 border-t border-slate-800 px-4 py-3 text-xs text-slate-400 flex justify-between items-center">
            <span>
              Showing <strong className="text-white">{filteredRows.length}</strong> of {currentSheetData.rows?.length || 0} census rows
            </span>
            <span className="text-[11px] text-slate-400">
              Source: Opera PMS Arrivals/Departures & Financial Trx Logs
            </span>
          </div>
        )}
      </div>

    </div>
  );
};
