# Nile Hospitality Group — Head Office Internal Audit & Governance Suite
## Master Phase-Wise Remediation & Enterprise Architecture Roadmap

---

## 0. Root Accountability & Automated Quality Gate (Preventing Regressions)
- **What went wrong:** A frontend rewrite (`frontend-react/`) replaced the working UI without running an automated end-to-end verification suite against `backend/server.py` and `nile_audit.db`.
- **Permanent Fix (Mandatory CI/Verification Gate):** Every build must pass an automated Playwright/Puppeteer + API contract test suite on Port 5196 before delivery:
  1. Zero console/network errors across all tabs.
  2. Save/Reload round-trip test (assert `responsible_hod`, `action_remarks`, `resolution_status`, and `audit_action_log` persist intact in SQLite).
  3. Dynamic math assertion (KPI totals == sum of `audit_observations` for active hotel & period; zero hardcoded values).
  4. All buttons, filters, theme toggles, full-screen sheet zoom, and file upload endpoints verified interactive.

---

## 1. Stakeholder Hierarchy & User-Defined Rights (RBAC Matrix)

| Role | Scope & Visibility | Allowed Actions | Restricted From |
|---|---|---|---|
| **Department HOD** *(FOM, F&B, Chef, HK, Engg, IT, Purchase)* | Own property + Own department items only | View findings & census, upload supporting vouchers/proofs, submit written justification | Editing thresholds/skills, closing high-impact exceptions, viewing other depts/hotels |
| **Financial Controller (FC)** | Own property (All departments) | Verify HOD justifications, reconcile Opera/Touche/Alif/Tally, mark "Recommended for Closure", issue debit notes | Deleting audit logs, modifying corporate skills/thresholds |
| **General Manager (GM)** | Own property (All departments) | Approve/reject unit waivers (with mandatory written reason), assign HOD deadlines, unit sign-off | Editing statutory limits or corporate audit rules |
| **Internal Auditor (CA / Bandhu)** | Assigned properties (or All) | Upload/ingest reports, run selective/full audits, log exceptions, verify evidence, reopen items | Altering immutable chronological user logs |
| **Director of Finance (DOF)** | **All Nile Properties** (Consolidated + Unit) | Issue binding directives, override/close exceptions, manage user rights & thresholds, lock audited periods | Deleting historical audit trail entries |
| **MD / CEO (Executive View)** | **All Nile Properties** (Boardroom Cockpit) | Macro cross-hotel comparison, drill-down to any unit/sheet, issue executive directives, customize visible dashboard boxes | Raw operational clutter (clean view by default) |
| **System Admin** | System-wide | Create users, assign granular **User-Defined Rights** (per module/action), configure Email-to-App inbox & 37 Skills | Bypassing immutable audit logs |

---

## 2. Diplomatic "Soft Words" Governance Dictionary
All UI labels, PDF/Excel exports, and automated narratives will replace harsh terms with constructive corporate governance phrasing:

| Avoid (Harsh) | Use Instead (Executive / Diplomatic) |
|---|---|
| Direct Leakage / Revenue Leakage | **Unbilled Revenue Opportunity** / **Posting Variance** |
| Cash Loss / Missing Cash | **Unreconciled Cash Variance** |
| Critical Failure / Red Alert | **Priority Review Required** / **High-Impact Exception** |
| Violation / Breach | **Policy Deviation** / **Threshold Exception** |
| Suspected Manipulation / Fraud | **Control Exception — Verification Awaited** |
| Error / Fault | **Observation / Reconciliation Difference** |

---

## 3. Centralized Server Data & 4-Channel Report Ingestion
All raw files, parsed census data, and HOD supporting evidence are stored permanently on the server under:
`storage/{hotel_id}/{YYYY-MM}/{YYYY-MM-DD}/` (`raw_reports/`, `audited_workbooks/`, `evidence_docs/`)

1. **Single File Upload:** `.pdf`, `.xlsx`, `.xls`, `.csv` mapped to hotel + business date.
2. **Multi-File Batch Upload:** Drag-and-drop full nightly packet (Opera + Touche + Alif/Tally files together).
3. **Compressed Archive Upload (`.zip` / `.rar`):** Server auto-extracts, classifies reports by filename/header, and queues parsing.
4. **Email-to-App Ingestion:** Dedicated configured inbox (e.g., `audit-reports@nilehospitality...` or per-hotel alias) polled via IMAP/SMTP webhook. Night Auditors or automated PMS schedulers email nightly reports; server verifies sender whitelist, extracts attachments, tags Hotel + Date, and triggers parsing automatically.

---

## 4. Phased Implementation Plan

### Phase 1: Stabilization, Bug Fixes & Diplomatic Language (Days 1–2)
- Fix `App.tsx` / `InspectionDrawer.tsx` API contract (`success` key, preserve `responsible_hod`, reset state on observation switch, load & display chronological `audit_action_log`).
- Fix `ExecutiveBento.tsx` & `AuditorLedger.tsx`: remove 100% of hardcoded Radisson Kandla numbers (`₹55,000`, `87.4%`, etc.); compute all KPIs dynamically from DB.
- Fix `WorkingSheets.tsx` drill-down routing (`sheetKey` passed directly) and `AuditRunnerModal.tsx` category filters + `selected_parameters` sync.
- Apply **Soft Words Dictionary** across UI and database display labels.

### Phase 2: Multi-Period, Chronological Logs & Executive UI Controls (Days 3–5)
- **Period Selector:** Single Date, Custom Date Range, Single Month, and Multi-Month Comparison (MTD/YTD) across single or consolidated hotels.
- **Chronological User Activity Log:** Immutable timeline recording every login, upload, audit run, status change, and directive (`Timestamp | User | Role | Action | Before -> After`).
- **Dark / Light Theme Toggle:** Boardroom Noir (Dark) & Mayfair Crisp (Light) for presentations and clean PDF printing.
- **Hide / Unhide Widget Customizer:** Toggle visibility of specific KPI cards, Heatmap, Departmental chart, or modules per user preference.
- **Full-Screen & Magnifiable Report/Sheet Viewer:** 100% viewport modal for Working Sheets & Excel-style layouts with **75%–150% Zoom/Magnifier**, frozen headers/first column, and `.xlsx`/`.csv` export.

### Phase 3: Server Storage, 4-Channel Ingestion & User-Defined RBAC (Days 6–9)
- **Authentication & User-Defined Rights UI:** Login + Admin panel to configure granular permissions per user/role (HOD, FC, GM, Auditor, DOF, MD/CEO).
- **Server-Side Upload & Archive Engine:** Single, Multi-file, `.zip`/`.rar` upload endpoints saving to `storage/` + real Opera/Touche/IDS parser integration.
- **Email-to-App Configuration:** Settings panel to configure dedicated ingestion email address (IMAP/SMTP), sender whitelist, and auto-ingestion log.

### Phase 4: Multi-Property Rollout & Automated E2E Verification Gate (Days 10–12)
- Property-specific templates & state law rulesets (Gujarat Prohibition, GIFT City SEZ, Haridwar Pure Veg, etc.) for all 5+ Nile properties.
- Consolidated Group Head Office view (compare properties side-by-side).
- Full automated Puppeteer/Playwright E2E regression suite enforced on Port 5196.
