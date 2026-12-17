import React, { useState, useEffect, useMemo } from 'react';
import {
  FileSpreadsheet,
  Download,
  Search,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Loader2,
  Sun,
  Moon,
  Filter
} from 'lucide-react';

interface WorkbookMeta {
  rel_path: string;
  filename: string;
  sheets: string[];
  size_bytes: number;
  hotel_id?: string;
  audit_date?: string;
}

interface CellStyle {
  b?: boolean;
  a?: string;
  bg?: string;
}

interface ExcelRow {
  row_no: number;
  cells: string[];
  is_divider?: boolean;
  styles?: (CellStyle | null)[] | null;
}

interface ExcelMerge {
  min_row: number;
  min_col: number;
  max_row: number;
  max_col: number;
}

interface ExcelWorkbookViewerProps {
  activeHotel?: string;
  auditDate?: string;
  preferredFilename?: string | null;
}

export const ExcelWorkbookViewer: React.FC<ExcelWorkbookViewerProps> = ({
  activeHotel = 'radisson-kandla',
  auditDate = '',
  preferredFilename = null,
}) => {
  const [workbooks, setWorkbooks] = useState<WorkbookMeta[]>([]);
  const [scopeFilter, setScopeFilter] = useState<'date' | 'hotel' | 'all'>('date');
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [sheets, setSheets] = useState<string[]>([]);
  const [rows, setRows] = useState<ExcelRow[]>([]);
  const [merges, setMerges] = useState<ExcelMerge[]>([]);
  const [colWidths, setColWidths] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [excelPaperMode, setExcelPaperMode] = useState<boolean>(true);
  const [hideAsciiDividers, setHideAsciiDividers] = useState<boolean>(true);
  const [colorByStatus, setColorByStatus] = useState<boolean>(false);

  useEffect(() => {
    fetch('/api/excel-workbooks')
      .then((r) => r.json())
      .then((data) => {
        const raw: WorkbookMeta[] = data.workbooks || [];
        setWorkbooks(raw);
        if (raw.length === 0) setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to list workbooks:', err);
        setLoading(false);
      });
  }, []);

  const scopedWorkbooks = useMemo(() => {
    const score = (w: WorkbookMeta) => {
      const hotelMatch = activeHotel !== 'all' && (w.hotel_id === activeHotel || w.rel_path.startsWith(`${activeHotel}/`));
      const dateMatch = auditDate && (w.audit_date === auditDate || w.rel_path.includes(`/${auditDate}/`));
      if (hotelMatch && dateMatch) return 0;
      if (hotelMatch) return 1;
      if (w.rel_path.startsWith('reference_workbooks/')) return 2;
      return 3;
    };

    let filtered = workbooks;
    if (scopeFilter === 'date' && auditDate) {
      const byDate = workbooks.filter((w) =>
        (activeHotel === 'all' || w.hotel_id === activeHotel || w.rel_path.startsWith(`${activeHotel}/`)) &&
        (w.audit_date === auditDate || w.rel_path.includes(`/${auditDate}/`))
      );
      if (byDate.length > 0) filtered = byDate;
    } else if (scopeFilter === 'hotel' && activeHotel !== 'all') {
      const byHotel = workbooks.filter((w) => w.hotel_id === activeHotel || w.rel_path.startsWith(`${activeHotel}/`));
      if (byHotel.length > 0) filtered = byHotel;
    }

    return [...filtered].sort((a, b) => score(a) - score(b) || a.filename.localeCompare(b.filename));
  }, [workbooks, activeHotel, auditDate, scopeFilter]);

  useEffect(() => {
    if (scopedWorkbooks.length === 0) return;

    if (preferredFilename) {
      const cleanName = preferredFilename.split(' (')[0].trim().toLowerCase();
      const hit = scopedWorkbooks.find(
        (w) =>
          w.filename.toLowerCase() === cleanName ||
          w.filename.toLowerCase().includes(cleanName) ||
          cleanName.includes(w.filename.toLowerCase())
      );
      if (hit) {
        setSelectedFile(hit.rel_path);
        setSelectedSheet(hit.sheets[0] || '');
        return;
      }
    }

    if (!selectedFile || !scopedWorkbooks.some((w) => w.rel_path === selectedFile)) {
      setSelectedFile(scopedWorkbooks[0].rel_path);
      setSelectedSheet(scopedWorkbooks[0].sheets[0] || '');
    }
  }, [scopedWorkbooks, preferredFilename]);

  useEffect(() => {
    if (!selectedFile) return;
    setLoading(true);
    const params = new URLSearchParams({ file: selectedFile });
    if (selectedSheet) params.set('sheet', selectedSheet);
    fetch(`/api/excel-sheet?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        setSheets(data.sheets || []);
        if (data.sheet && data.sheet !== selectedSheet) {
          setSelectedSheet(data.sheet);
        }
        setRows(data.rows || []);
        setMerges(data.merges || []);
        setColWidths(data.col_widths || []);
      })
      .catch((err) => console.error('Failed to load sheet:', err))
      .finally(() => setLoading(false));
  }, [selectedFile, selectedSheet]);

  useEffect(() => {
    if (!isFullScreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullScreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullScreen]);

  const maxCols = useMemo(() => {
    return rows.reduce((m, r) => Math.max(m, r.cells.length), 0);
  }, [rows]);

  const colLetters = useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i < maxCols; i++) {
      let n = i;
      let label = '';
      while (n >= 0) {
        label = String.fromCharCode((n % 26) + 65) + label;
        n = Math.floor(n / 26) - 1;
      }
      out.push(label);
    }
    return out;
  }, [maxCols]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      const joined = r.cells.map((c) => String(c ?? '').trim()).join('');
      const isDiv = r.is_divider || (joined !== '' && /^[-_=*~\s.]+$/.test(joined));
      if (hideAsciiDividers && isDiv) return false;
      if (!q) return true;
      return r.cells.some((cell) => cell.toLowerCase().includes(q));
    });
  }, [rows, searchQuery, hideAsciiDividers]);

  const isFiltered = searchQuery.trim().length > 0 || hideAsciiDividers;
  const mergeLookup = useMemo(() => {
    const topLeft = new Map<string, { rowSpan: number; colSpan: number }>();
    const covered = new Set<string>();
    if (!isFiltered) {
      for (const m of merges) {
        topLeft.set(`${m.min_row}:${m.min_col}`, {
          rowSpan: m.max_row - m.min_row + 1,
          colSpan: m.max_col - m.min_col + 1
        });
        for (let r = m.min_row; r <= m.max_row; r++) {
          for (let c = m.min_col; c <= m.max_col; c++) {
            if (r !== m.min_row || c !== m.min_col) {
              covered.add(`${r}:${c}`);
            }
          }
        }
      }
    }
    return { topLeft, covered };
  }, [merges, isFiltered]);

  const selectedMeta = workbooks.find((w) => w.rel_path === selectedFile);

// Detect status keyword in a cell value and return semantic bg/text/border classes
const STATUS_COLOR_MAP: Record<string, { bg: string; text: string; border: string }> = {
  CRITICAL: { bg: 'bg-red-500/20', text: 'text-red-300', border: 'border-red-500/40' },
  HIGH: { bg: 'bg-orange-500/20', text: 'text-orange-300', border: 'border-orange-500/40' },
  PENDING: { bg: 'bg-yellow-500/20', text: 'text-yellow-300', border: 'border-yellow-500/40' },
  REVIEW: { bg: 'bg-blue-500/20', text: 'text-blue-300', border: 'border-blue-500/40' },
  WAIVED: { bg: 'bg-purple-500/20', text: 'text-purple-300', border: 'border-purple-500/40' },
  COMPLIANT: { bg: 'bg-green-500/20', text: 'text-green-300', border: 'border-green-500/40' },
  'N/A': { bg: 'bg-gray-500/20', text: 'text-gray-300', border: 'border-gray-500/40' },
};

const getStatusCellClasses = (val: string): { bg: string; text: string; border: string } | null => {
  const upper = val.toUpperCase().trim();
  if (upper.includes('CRITICAL') || upper.includes('NON-COMPLIANT') || upper.includes('ESCALATED')) return STATUS_COLOR_MAP.CRITICAL;
  if (upper.includes('HIGH RISK') || upper.includes('HIGH')) return STATUS_COLOR_MAP.HIGH;
  if (upper.includes('PENDING') || upper.includes('WARNING') || upper.includes('MEDIUM')) return STATUS_COLOR_MAP.PENDING;
  if (upper.includes('UNDER REVIEW') || upper.includes('REVIEW')) return STATUS_COLOR_MAP.REVIEW;
  if (upper.includes('WAIVED') || upper.includes('WAIVER') || upper.includes('AUTHORIZED')) return STATUS_COLOR_MAP.WAIVED;
  if (upper.includes('COMPLIANT') || upper.includes('RESOLVED') || upper.includes('LOW RISK') || upper.includes('OK')) return STATUS_COLOR_MAP.COMPLIANT;
  if (upper.includes('NOT APPLICABLE') || upper === 'N/A') return STATUS_COLOR_MAP['N/A'];
  return null;
};

  return (
    <div className={isFullScreen ? 'fixed inset-0 z-50 bg-slate-950 p-3 lg:p-5 flex flex-col gap-3' : 'space-y-4'}>
      {/* Toolbar */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 shadow-lg flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-sm lg:text-base font-bold text-white">
                Actual Excel Spreadsheet Viewer
              </h2>
              <p className="text-[11px] text-slate-400">
                Clean authentic `.xlsx` view {selectedMeta?.audit_date ? `• ${selectedMeta.audit_date}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-xl px-2 py-1 text-xs">
            <Filter className="w-3.5 h-3.5 text-sky-400" />
            <select
              aria-label="Filter Excel Scope"
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as 'date' | 'hotel' | 'all')}
              className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer"
            >
              {auditDate && <option value="date" className="bg-slate-900">Selected Date ({auditDate})</option>}
              <option value="hotel" className="bg-slate-900">Active Hotel (All Dates)</option>
              <option value="all" className="bg-slate-900">All Group Workbooks</option>
            </select>
          </div>

          <select
            aria-label="Select Excel Workbook"
            value={selectedFile}
            onChange={(e) => {
              const wb = workbooks.find((w) => w.rel_path === e.target.value);
              setSelectedFile(e.target.value);
              setSelectedSheet(wb?.sheets[0] || '');
              setSearchQuery('');
            }}
            className="max-w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-amber-300 focus:outline-none"
          >
            {scopedWorkbooks.map((w) => (
              <option key={w.rel_path} value={w.rel_path}>
                {w.filename} {w.audit_date ? `[${w.audit_date}]` : ''} ({w.sheets.length}s • {(w.size_bytes / 1024).toFixed(0)} KB)
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              aria-label="Filter Excel rows"
              placeholder="Filter Excel rows..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none"
            />
          </div>

          {/* Toggle Classic Excel Paper View */}
          <button
            onClick={() => setExcelPaperMode((p) => !p)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              excelPaperMode
                ? 'bg-emerald-600 text-white border-emerald-500'
                : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Toggle Classic Excel White-Sheet Styling"
          >
            {excelPaperMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{excelPaperMode ? 'Excel Classic' : 'Dark Grid'}</span>
          </button>

          {/* Toggle Clean Divider Filtering */}
          <button
            onClick={() => setHideAsciiDividers((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-all ${
              hideAsciiDividers
                ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                : 'bg-slate-950 border-slate-700 text-slate-400'
            }`}
            title="Hide raw ASCII dashed/underscore separator lines"
          >
            {hideAsciiDividers ? 'Clean Rows' : 'Raw Lines'}
          </button>

          {/* Toggle Color by Status */}
          <button
            onClick={() => setColorByStatus((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-all ${
              colorByStatus
                ? 'bg-purple-600 text-white border-purple-500'
                : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Color cells by detected status (Critical/High/Pending/Review/Waived/Compliant/N/A)"
          >
            {colorByStatus ? 'Status Colors On' : 'Status Colors Off'}
          </button>

          {/* Zoom Controls */}
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl px-1.5 py-1 gap-1 text-xs">
            <button
              onClick={() => setZoomPct((z) => Math.max(75, z - 15))}
              disabled={zoomPct <= 75}
              className="p-1 rounded-lg text-slate-400 hover:text-white disabled:opacity-40"
              title="Reduce Size"
              aria-label="Reduce Excel Zoom"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] font-semibold text-amber-400 px-1.5 min-w-[40px] text-center">
              {zoomPct}%
            </span>
            <button
              onClick={() => setZoomPct((z) => Math.min(150, z + 15))}
              disabled={zoomPct >= 150}
              className="p-1 rounded-lg text-slate-400 hover:text-white disabled:opacity-40"
              title="Magnify"
              aria-label="Magnify Excel Zoom"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {selectedFile && (
            <a
              href={`/api/excel-download?file=${encodeURIComponent(selectedFile)}`}
              className="flex items-center gap-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-xl text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .xlsx</span>
            </a>
          )}

          <button
            onClick={() => setIsFullScreen(!isFullScreen)}
            className="flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 px-3 py-1.5 rounded-xl text-xs font-semibold"
          >
            {isFullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullScreen ? 'Exit Full Screen' : 'Full Screen'}</span>
          </button>
        </div>
      </div>

      {/* Excel Grid */}
      <div className={`flex-1 rounded-2xl border shadow-xl overflow-hidden flex flex-col min-h-0 ${
        excelPaperMode ? 'bg-white border-slate-300' : 'bg-slate-900/90 border-slate-800'
      }`}>
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3 text-slate-400 text-xs">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
            <span>Parsing Excel workbook...</span>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-16 text-center text-xs text-slate-400">
            No rows in this Excel sheet match your filter.
          </div>
        ) : (
          <div tabIndex={0} aria-label="Excel workbook grid" className={`overflow-auto ${isFullScreen ? 'flex-1' : 'max-h-[65vh]'}`}>
            <table className="w-full text-left border-collapse" style={{ fontSize: `${(12 * zoomPct) / 100}px` }}>
              <thead className={`sticky top-0 z-20 ${excelPaperMode ? 'bg-[#e8edf3]' : 'bg-slate-950'}`}>
                <tr className={`border-b text-[0.85em] font-mono ${excelPaperMode ? 'border-slate-300 text-slate-600' : 'border-slate-700 text-slate-400'}`}>
                  <th className={`py-1.5 px-2.5 text-center w-12 sticky left-0 z-30 border-r ${
                    excelPaperMode ? 'bg-[#e8edf3] border-slate-300' : 'bg-slate-950 border-slate-700'
                  }`}>
                    #
                  </th>
                  {colLetters.map((col, idx) => (
                    <th
                      key={col}
                      className={`py-1.5 px-3 text-center border-r font-semibold ${
                        excelPaperMode ? 'border-slate-300' : 'border-slate-800/80'
                      }`}
                      style={{ minWidth: `${colWidths[idx] || 105}px` }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className={excelPaperMode ? 'divide-y divide-slate-200' : 'divide-y divide-slate-800/70'}>
                {filteredRows.map((rowObj, rIdx) => {
                  const isSectionHdr = rIdx <= 3 || (rowObj.cells.filter(Boolean).length === 1 && rowObj.cells[0]?.length < 40);
                  return (
                    <tr
                      key={rowObj.row_no}
                      className={
                        excelPaperMode
                          ? (rIdx === 0 || isSectionHdr ? 'bg-emerald-50/70 font-semibold text-slate-900' : 'bg-white hover:bg-amber-50/60 text-slate-800')
                          : (rIdx === 0 ? 'bg-slate-800/60 font-bold text-amber-300' : 'hover:bg-slate-800/40')
                      }
                    >
                      <td className={`py-1.5 px-2.5 text-center font-mono text-[0.85em] sticky left-0 z-10 border-r ${
                        excelPaperMode ? 'bg-[#f1f5f9] text-slate-500 border-slate-300' : 'bg-slate-950 text-slate-500 border-slate-800'
                      }`}>
                        {rowObj.row_no}
                      </td>
                      {colLetters.map((_, cIdx) => {
                        const key = `${rowObj.row_no}:${cIdx + 1}`;
                        if (mergeLookup.covered.has(key)) return null;
                        const span = mergeLookup.topLeft.get(key);
                        const rawVal = rowObj.cells[cIdx] ?? '';
                        const bannerMatch = hideAsciiDividers ? rawVal.match(/^<[-_=*\s]*(.*?)[-_=*\s]*>$/) : null;
                        const val = bannerMatch ? (bannerMatch[1] || '').trim() : rawVal;
                        const st = rowObj.styles?.[cIdx];
                        const isNumeric = /^-?[\d,]+(\.\d{1,2})?$/.test(val.trim());
                        const alignClass =
                          bannerMatch
                            ? 'text-center font-bold'
                            : st?.a === 'right' || isNumeric
                              ? 'text-right font-mono tabular-nums'
                              : st?.a === 'center'
                                ? 'text-center'
                                : 'text-left';

                        const styleBase = excelPaperMode ? 'border-slate-200 text-slate-800' : 'border-slate-800/50 text-slate-200';
                        const statusColor = colorByStatus ? getStatusCellClasses(val) : null;

                        return (
                          <td
                            key={cIdx}
                            rowSpan={span?.rowSpan}
                            colSpan={span?.colSpan}
                            style={excelPaperMode && st?.bg ? { backgroundColor: st.bg } : undefined}
                            className={`py-1.5 px-3 border-r whitespace-pre-wrap align-top ${styleBase} ${statusColor ? `${statusColor.bg} ${statusColor.text} ${statusColor.border}` : ''} ${st?.b ? 'font-bold' : ''} ${alignClass}`}
                          >
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Excel-Style Bottom Sheet Tabs */}
        <div className="bg-slate-950 border-t border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {sheets.map((sh) => (
              <button
                key={sh}
                onClick={() => {
                  setSelectedSheet(sh);
                  setSearchQuery('');
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  selectedSheet === sh
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {sh}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            {filteredRows.length} rows × {maxCols} cols
          </span>
        </div>
      </div>
    </div>
  );
};
