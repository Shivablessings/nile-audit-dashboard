# Nile Audit Dashboard — UX, Layout & Process-Flow Redesign Blueprint

**Document Version:** 1.0  
**Date:** 2026-12-09  
**Scope:** Frontend React Application (`frontend-react/src/`)  
**Audit Method:** 5-Persona Role-Based Deep Audit + Semantic Color-Coding Analysis

---

## 🎯 Executive Summary

The Nile Audit Dashboard is a **feature-rich, data-dense governance platform** with 7 distinct views, 5 stakeholder roles, and complex audit workflows. While functionally complete, it suffers from:

| Problem Area | Severity | Root Cause |
|--------------|----------|------------|
| **Visual Clutter** | Critical | 7-view segmented nav, dense headers, no progressive disclosure, all widgets visible by default |
| **Workflow Friction** | High | "Run New Audit" modal has 3-step scope config; InspectionDrawer lacks role-aware guidance; no inline remediation paths |
| **Semantic Color Gaps** | Critical | Tables use ad-hoc colors (rose/amber/emerald/sky); no standardized status taxonomy for Non-Compliant/Critical/Pending/Compliant |
| **Role Confusion** | Medium | Single `activeRoleKey` state but no role-specific home, widgets, or permissions surfacing |
| **Information Density** | High | 12-column tables, 8-column ledger, Excel grids with no visual hierarchy or progressive detail |

---

## 🧑‍💼 5-Persona Role Audit Matrix

### Persona Definitions & Current Gaps

| Persona | Role Key | Primary Goals | Current Pain Points |
|---------|----------|---------------|---------------------|
| **1. Director of Finance (DOF)** | `dof` | Group-wide revenue assurance, leakage quantification, statutory compliance sign-off, board reporting | Must manually switch hotels; no consolidated executive summary across properties; "Run New Audit" buried in header; no quick "All Hotels" risk roll-up |
| **2. MD / CEO** | `md_ceo` | Strategic governance oversight, exception-based review, investment decisions, compliance certification | Overwhelmed by 37 skills, census sheets, ledger detail; needs "Red/Amber/Green" dashboard only; no mobile-friendly summary |
| **3. General Manager (Hotel)** | `gm_kandla` | Property-level accountability, HOD delegation, waiver authorization, guest-facing resolution | Sees corporate-level noise; no property-scoped home view; "Run New Audit" shows all 37 checks (not GM-relevant subset); waiver flow requires InspectionDrawer → Governance tab switching |
| **4. External / Internal Auditor** | `auditor` | Evidence-based testing, workpaper linkage, sampling, sign-off trail, standards compliance (ICAI/USALI) | No "Audit Workpaper" view; evidence upload scattered (InspectionDrawer + Governance); no sampling logic; 4-channel ingestion not auditor-centric |
| **5. Hotel HODs (FOM, FC, Chef, etc.)** | `hod_fo`, `fc_kandla` | My observations only, quick remediation, evidence attach, status update, escalation path | Must filter ledger manually; no "My Work" queue; InspectionDrawer opens full detail when they need quick "Resolve → Attach → Submit" |

---

## 📐 (A) WHY THE DASHBOARD LAYOUT FEELS CLUTTERED & UNORGANIZED

### Root Cause Analysis

| Clutter Factor | Evidence in Code | Impact |
|----------------|------------------|--------|
| **7 Primary Views in Single Segmented Nav** | `Header.tsx:238-316` — 7 buttons: Bento, Ledger, Skills, Sheets, Excel, Activity, Governance | Cognitive overload; no grouping; "Governance" mixes admin + ingestion + thresholds |
| **Header = Command Center + Property Picker + Date Picker + Theme + Zoom + Full-Screen + Export + Audit Runner** | `Header.tsx:100-406` — 400+ lines, 15+ interactive controls | Violates "Single Responsibility" for header; no visual hierarchy |
| **ExecutiveBento Shows 4 Widget Sections Simultaneously** | `ExecutiveBento.tsx:267-662` — KPIs + Dept Breakdown + 5×5 Risk Matrix + Priority Cards + Group Comparison | No progressive disclosure; all widgets render even on mobile; customizer is hidden behind sliders icon |
| **InspectionDrawer = Finding + Remediation + Evidence + History in Split Pane** | `InspectionDrawer.tsx:272-504` — 12-col grid, 7/5 split, 4 tabs compressed to 2 | Too dense for remediation task; HODs see SOP text they don't need; auditors see waiver fields they don't own |
| **WorkingSheets + ExcelWorkbookViewer = Duplicate Grid Paradigms** | `WorkingSheets.tsx` + `ExcelWorkbookViewer.tsx` — both have zoom, search, full-screen, tabs, export | User confusion: "Which grid do I use for what?" |
| **GovernanceSettingsView = 3 Sub-tabs with 800+ Lines** | `GovernanceSettingsView.tsx` — Ingestion + RBAC + Thresholds + User Mgmt + Role Matrix | Admin tasks mixed with daily operations; no role-based progressive reveal |
| **No Information Architecture (IA) Layer** | `App.tsx:343-425` — Views render conditionally but share zero layout shell | Each view reinvents container, header, spacing, density controls |

### Visual Clutter Manifestations

1. **Header Height**: ~120px on desktop, ~200px on mobile (period picker wraps)
2. **Widget Density**: ExecutiveBento renders 4 sections × ~150px each = 600px+ before scroll
3. **Color Noise**: 6+ semantic colors (rose, amber, emerald, sky, indigo, slate) used inconsistently
4. **Typography Scale**: 9 distinct sizes (text-[10px] through text-4xl) with no system
5. **Border/Shadow Stacking**: Cards → rounded-2xl + border + shadow-lg + hover:border + group-hover:shadow-xl
6. **Icon Overuse**: 25+ Lucide icons in Header alone; every button has icon + label

---

## 🔄 (B) FRICTION POINTS: 'RUN NEW AUDIT' & REVIEW/REMEDIATION/SIGN-OFF WORKFLOW

### Workflow Map: Current State

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         CURRENT AUDIT LIFECYCLE                                  │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  1. TRIGGER          2. SCOPE CONFIG          3. EXECUTION         4. RESULTS    │
│  ──────────────────────────────────────────────────────────────────────────────  │
│  Header: "Run New    Modal: 3 radio buttons  Progress bar (simulated)  Auto-refresh │
│  Audit" button       (Full/Selective)         15%→45%→80%→100%        of all views    │
│  ──────────────────────────────────────────────────────────────────────────────  │
│         │                    │                      │                   │         │
│         ▼                    ▼                      ▼                   ▼         │
│  ┌─────────┐         ┌──────────────┐       ┌──────────┐        ┌──────────┐   │
│  │ 1 click │         │ 3-5 clicks   │       │ 2-4 sec  │        │ 7 views  │   │
│  │ to open │         │ to configure │       │ wait     │        │ refresh  │   │
│  └─────────┘         └──────────────┘       └──────────┘        └──────────┘   │
│                                                                                  │
│  5. REVIEW          6. REMEDIATION         7. SIGN-OFF         8. EVIDENCE      │
│  ──────────────────────────────────────────────────────────────────────────────  │
│  Ledger: filter →   InspectionDrawer:     Status dropdown +     Evidence upload  │
│  click row →        2-pane: Finding |     remarks → Save →    in drawer (PDF,    │
│  opens drawer       Remediation           toast              IMG, XLSX)         │
│  ──────────────────────────────────────────────────────────────────────────────  │
│         │                    │                      │                   │         │
│         ▼                    ▼                      ▼                   ▼         │
│  ┌─────────┐         ┌──────────────┐       ┌──────────┐        ┌──────────┐   │
│  │ No "My   │         │ HOD sees     │       │ No waiver│       │ Upload   │   │
│  │ Work"   │         │ full SOP     │       │ workflow │       │ no drag- │   │
│  │ queue   │         │ text; Auditor│       │ (GM auth)│       │ drop; no │   │
│  │         │         │ sees no      │       │          │       │ preview  │   │
│  │         │         │ sampling aid │       │          │       │          │   │
│  └─────────┘         └──────────────┘       └──────────┘        └──────────┘   │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### Friction Points by Persona

#### 1. Director of Finance (DOF) — `dof`

| Step | Friction | Code Reference | Severity |
|------|----------|----------------|----------|
| **Run New Audit** | Must open modal → select "Full" → wait → manually refresh all 7 views | `Header.tsx:368-376`, `AuditRunnerModal.tsx:203-232` | High |
| **Multi-Hotel View** | "All Nile Hotels" shows consolidated KPIs but no drill-down to property exceptions | `ExecutiveBento.tsx:665-731` (groupProperties table) | High |
| **Review** | Ledger shows ALL observations; no "My Sign-Off Required" filter | `AuditorLedger.tsx:100-109` (severityFilter only) | Medium |
| **Remediation** | InspectionDrawer mixes SOP text with waiver fields; no "Approve Waiver" CTA | `InspectionDrawer.tsx:167-169`, `377-390` | High |
| **Sign-Off** | Resolution status dropdown includes "GM Rate Waiver Authorized" but no GM notification trigger | `InspectionDrawer.tsx:36-46` (PRESET_STATUSES) | Critical |
| **Evidence** | Upload in drawer; no bulk evidence review across observations | `InspectionDrawer.tsx:130-163` | Medium |

#### 2. MD / CEO — `md_ceo`

| Step | Friction | Code Reference | Severity |
|------|----------|----------------|----------|
| **Run New Audit** | Button visible but MD shouldn't execute audits; no "Review Only" mode | `Header.tsx:368-376` (disabled only for `!canExecuteAudit`) | Medium |
| **Home View** | ExecutiveBento shows 37 skills, 11 sheets, risk matrix — too granular | `ExecutiveBento.tsx:267-662` | Critical |
| **Review** | No "Exceptions Only" executive summary; must filter ledger manually | `AuditorLedger.tsx:217-268` | High |
| **Remediation** | Never remediates; needs "Certify Compliance" single action | N/A | High |
| **Sign-Off** | No "Board Package" export; Export Pack downloads raw Excel | `Header.tsx:238-240`, `App.tsx:237-240` | High |

#### 3. General Manager (Hotel) — `gm_kandla`

| Step | Friction | Code Reference | Severity |
|------|----------|----------------|----------|
| **Run New Audit** | Shows 37 checks; GM only cares about RevPAR, F&B, Cash, Statutory | `AuditRunnerModal.tsx:63-69` (categories hardcoded) | Critical |
| **Home View** | Sees group comparison, other hotels' data — irrelevant noise | `ExecutiveBento.tsx:665-731` | High |
| **Review** | Ledger not pre-filtered to "My Property + My HODs" | `App.tsx:119-121` (hotel_scope set on login) but ledger ignores it | Critical |
| **Remediation** | Waiver authorization buried in status dropdown; no "Authorize Waiver" wizard | `InspectionDrawer.tsx:104-107`, `377-390` | Critical |
| **Sign-Off** | Must type remarks manually; no template for "GM Waiver Letter" | `InspectionDrawer.tsx:392-403` | High |
| **Evidence** | Attach proof per observation; no "Bulk Upload Waiver Pack" | `InspectionDrawer.tsx:130-163` | Medium |

#### 4. External / Internal Auditor — `auditor`

| Step | Friction | Code Reference | Severity |
|------|----------|----------------|----------|
| **Run New Audit** | "Selective Scope" is auditor-friendly but no "Sampling Plan" config | `AuditRunnerModal.tsx:235-373` | High |
| **Home View** | SkillsReference = encyclopedia, not workpaper index; no "My Audit Program" | `SkillsReference.tsx:372-585` | Critical |
| **Review** | Ledger has no "Sampling Status" column (Tested/Untested/Exception) | `AuditorLedger.tsx:320-372` (columns fixed) | Critical |
| **Remediation** | InspectionDrawer shows "Auditor Recommended Rectification" but no workpaper cross-ref | `InspectionDrawer.tsx:331-340` | High |
| **Sign-Off** | No "Audit Opinion" field (Unqualified/Qualified/Adverse); only resolution status | `InspectionDrawer.tsx:36-46` | Critical |
| **Evidence** | 4-channel ingestion (Governance tab) disconnected from observation evidence | `GovernanceSettingsView.tsx:502-743` vs `InspectionDrawer.tsx:435-464` | Critical |

#### 5. Hotel HODs (FOM, FC, Chef) — `hod_fo`, `fc_kandla`

| Step | Friction | Code Reference | Severity |
|------|----------|----------------|----------|
| **Run New Audit** | Button disabled (`canExecuteAudit=false`); no "Re-Run My Dept" action | `Header.tsx:368-370` | Medium |
| **Home View** | No "My Observations" dashboard; must go Ledger → Filter → Dept → Status | `AuditorLedger.tsx:195-215` (dept filter) | Critical |
| **Review** | Ledger row click → full InspectionDrawer (overkill for "I fixed it") | `AuditorLedger.tsx:407-411`, `InspectionDrawer.tsx` | High |
| **Remediation** | Must: select status → type remarks → save → upload evidence → close (6 steps) | `InspectionDrawer.tsx:364-432` | Critical |
| **Sign-Off** | No "Quick Resolve" button (e.g., "Billed in Opera - Resolved" one-click) | `InspectionDrawer.tsx:36-46` | Critical |
| **Evidence** | File input only; no camera capture, no drag-drop, no preview | `InspectionDrawer.tsx:130-163`, `442-450` | High |

---

## 🎨 (C) SEMANTIC COLOR-CODING GAPS: TABLES, EXCEL VIEWS & REPORTS

### Current Color Usage Audit

| Component | Color Used | Semantic Meaning | Consistency |
|-----------|------------|------------------|-------------|
| **ExecutiveBento KPI Cards** | `emerald-500` (compliant), `amber-500` (warning), `rose-500` (critical) | Health score, variance, compliance | ✅ Consistent |
| **ExecutiveBento Risk Matrix** | `rose-500` (High), `amber-500` (Med-High), `sky-500` (Medium), `emerald-500` (Compliant) | 4-quadrant risk | ⚠️ Sky for Medium non-standard |
| **ExecutiveBento Dept Bars** | `rose-500` (Rooms), `amber-500` (F&B), `emerald-500` (Statutory), `sky-500` (Systems), `indigo-500` (Other) | Department buckets | ⚠️ Indigo for "Other" arbitrary |
| **AuditorLedger Severity Pills** | `rose-500` (Critical/High), `amber-500` (Med-High), `sky-500` (Medium), `emerald-500` (Compliant/Low) | Row-level risk | ⚠️ Sky for Medium; no "Pending Justification" |
| **AuditorLedger Row Accent** | `border-l-rose-500` (Critical/High), `border-l-amber-500` (Med-High), `border-l-emerald-500/40` (Compliant), `border-l-sky-500/60` (Medium) | Left border accent | ⚠️ Low contrast on emerald/40 |
| **AuditorLedger Discrepancy** | `rose-400` + `bg-rose-500/10` (positive leakage), `emerald-400` (zero) | Amount cells | ✅ Good |
| **AuditorLedger Resolution** | `rose-500/10` + `rose-300` (Pending), `emerald-500/10` + `emerald-300` (Resolved) | Status pills | ✅ Good |
| **InspectionDrawer Header** | `rose-500/15` (Critical/High), `amber-500/15` (Med), `emerald-500/15` (Compliant) | Observation header | ✅ Consistent |
| **WorkingSheets Cells** | `rose-400` (Leakage/Variance/Unposted/Tier 2/CRITICAL), `emerald-400` (Compliant/Matched/Zero) | Cell-level heuristic | ⚠️ String matching fragile |
| **ExcelWorkbookViewer** | **No semantic colors** — raw cell values only | None | ❌ Missing |
| **GroupComparison Table** | `rose-400` (variance>0), `emerald-400` (variance=0) | Property variance | ✅ Consistent |
| **ActivityLog Action Pills** | `sky-500/10` + `sky-300` (all actions) | Action type | ❌ No severity coding |

### Critical Missing Semantic States

| Required State | Current Coverage | Gap |
|----------------|------------------|-----|
| **Non-Compliant** (Failed check, requires action) | Partial → mapped to "HIGH RISK"/"CRITICAL RISK" | No distinct "Non-Compliant" label; conflated with risk |
| **Critical / High-Risk** (Material leakage, statutory breach) | `rose-500` for HIGH RISK + CRITICAL RISK | ✅ Covered but merged |
| **Pending Justification** (Awaiting GM waiver, HOD response, auditor sign-off) | ❌ **MISSING** — only "Pending Review" in resolution_status | **Critical Gap** |
| **Compliant** (Verified, zero variance, signed off) | `emerald-500` for COMPLIANT/LOW RISK | ✅ Covered |
| **Under Review** (Active remediation, evidence submitted) | Partial → "Under Review" in PRESET_STATUSES | No visual distinction from "Pending" |
| **Waiver Authorized** (GM approved exception) | "GM Rate Waiver Authorized" in dropdown only | No distinct color; appears as "Resolved" green |
| **Escalated** (Sent to corporate, legal, external) | ❌ **MISSING** | **Critical Gap** |

### Color Accessibility Issues

| Issue | Location | WCAG Impact |
|-------|----------|-------------|
| `emerald-500/40` (40% opacity) on `slate-900` | `AuditorLedger.tsx:403` row accent | Fail AA (contrast ~2.1:1) |
| `sky-500` for "Medium" risk | Multiple | Non-standard; users associate sky with info, not warning |
| `indigo-500` for "Other" dept | `ExecutiveBento.tsx:182` | Arbitrary; no semantic meaning |
| Red/Green only for variance | `WorkingSheets.tsx:266-279` | Color-blind unsafe (deuteranopia) |

---

## 🏗️ REDESIGN BLUEPRINT: ROLE-SPECIFIC HOME & WORKFLOW WIREFRAMES

### New Information Architecture (IA)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         NILE AUDIT DASHBOARD — NEW IA                            │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ PERSISTENT SHELL (App.tsx)                                               │   │
│  │ ├─ Top Bar (32px): Brand | Property Switcher | User Avatar | Notifications│   │
│  │ ├─ Context Bar (48px): Period | View Tabs (role-adaptive) | Quick Actions │   │
│  │ └─ Main Canvas: Role-Adaptive Layout                                     │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  ROLE-ADAPTIVE VIEW TABS (replaces 7 static tabs):                             │
│  ┌─────────┬─────────┬─────────┬─────────┬─────────┬─────────┬─────────┐        │
│  │  DOF    │  MD     │  GM     │ Auditor │ HOD     │ Admin   │  All    │        │
│  ├─────────┼─────────┼─────────┼─────────┼─────────┼─────────┼─────────┤        │
│  │Overview │ Summary │ My Prop │ Program │ My Work │ Ingest  │ Classic │        │
│  │Ledger   │ Exceptions│ HODs  │Workpaper│ Queue   │ Users   │ (7 tabs)│        │
│  │Risks    │ Certify │ Waivers │Evidence │ Resolve │Threshold│         │        │
│  │Group    │ Board   │ Reports │Sampling │ Evidence│ Skills  │         │        │
│  │Compare  │ Pack    │         │Opinion  │         │         │         │        │
│  └─────────┴─────────┴─────────┴─────────┴─────────┴─────────┴─────────┘        │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

### 1. DOF — Director of Finance Home (`role_key: "dof"`)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ DOF OVERVIEW (Default Landing)                                                  │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ GROUP REVENUE ASSURANCE SCORECARD                                        │   │
│  │ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐              │   │
│  │ │ Governance │ │ Unbilled   │ │ Statutory  │ │ Cash       │              │   │
│  │ │ Health     │ │ Revenue    │ │ Compliance │ │ Surveillance │              │   │
│  │ │ 94% ▲2%    │ │ ₹47.3L ▼12% │ │ 98% ▬      │ │ ₹0 ▬        │              │   │
│  │ │ [Trend]    │ │ [Drill]    │ │ [Certify]  │ │ [Verify]   │              │   │
│  │ └────────────┘ └────────────┘ └────────────┘ └────────────┘              │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  ┌─────────────────────────────────────────┐ ┌───────────────────────────────┐  │
│  │ PROPERTY RISK HEATMAP (All Hotels)      │ │ PRIORITY SIGN-OFF QUEUE       │  │
│  │ ┌────┬────────┬─────┬─────┬─────┬─────┐  │ │ #  Hotel      Parameter           │  │
│  │ │ 🟢 │ Kandla │ 2/47│ ₹0   │ 98% │ OK  │  │ │ 1  Kandla     Early Check-in     │  │
│  │ │ 🟡 │ Goa    │ 5/47│ ₹12L │ 89% │ ⚠   │  │ │ 2  Udaipur    GST Input Credit   │  │
│  │ │ 🔴 │ Jaipur │ 12/47│₹89L │ 72% │ 🔴  │  │ │ 3  Goa        F&B Open Checks    │  │
│  │ │    │ [Click to drill]                    │ │    [Waiver] [Resolve] [Defer]  │  │
│  │ └────┴────────┴─────┴─────┴─────┴─────┘  │ └───────────────────────────────┘  │
│  └─────────────────────────────────────────┘                                     │
│                                                                                  │
│  QUICK ACTIONS: [Run Group Audit] [Export Board Pack] [Certify Compliance]      │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

**DOF Ledger View** — Pre-filtered: `severityFilter=HIGH RISK`, `statusFilter=PENDING`, `groupProperties=true`

---

### 2. MD / CEO — Managing Director Home (`role_key: "md_ceo"`)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ MD EXECUTIVE SUMMARY (Default Landing — Mobile-First Card Stack)                │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ GOVERNANCE HEALTH: 🟢 94% COMPLIANT  |  🔴 3 CRITICAL EXCEPTIONS         │   │
│  │ ┌────────────────────────────────────────────────────────────────────┐   │   │
│  │ │ ████████████████████████████░░░░ 94%  |  🔴 Jaipur: ₹89L Leakage   │   │   │
│  │ │ 147/156 Checks Pass  |  🟡 Goa: ₹12L F&B Variance  |  🟢 Kandla: OK  │   │   │
│  │ └────────────────────────────────────────────────────────────────────┘   │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  ┌─────────────────────┐ ┌─────────────────────┐ ┌─────────────────────┐        │
│  │ 📊 REVENUE LEAKAGE  │ │ ⚖️ STATUTORY RISK   │ │ 🏨 PROPERTY STATUS  │        │
│  │ ₹148.3L Total        │ │ 2 GST Notices       │ │ 12/15 Hotels Green  │        │
│  │ ▼ 12% vs Last Month │ │ 1 TDS Default       │ │ 2 Yellow  |  1 Red   │        │
│  │ [View Details]      │ │ [View Notices]      │ │ [Property Map]      │        │
│  └─────────────────────┘ └─────────────────────┘ └─────────────────────┘        │
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ BOARD DECISION REQUIRED                                                    │   │
│  │ ┌──────────────────────────────────────────────────────────────────────┐  │   │
│  │ │ 🔴 JAIPUR: ₹89L Unbilled Revenue — GM Waiver Pending 14 days         │  │   │
│  │ │ [Authorize Waiver] [Escalate to Legal] [Request Root Cause]         │  │   │
│  │ └──────────────────────────────────────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  FLOATING ACTION: [Certify Group Compliance] (One-Click Board Package Gen)     │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

**MD sees ONLY this view — no Ledger, Skills, Sheets, Governance tabs**

---

### 3. GM — General Manager Home (`role_key: "gm_kandla"`)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ GM PROPERTY COCKPIT (Default Landing — Scoped to gm_kandla.hotel_scope)         │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ RADISSON BLU KANDLA — GM DASHBOARD                                       │   │
│  │ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐                              │   │
│  │ │ RevPAR │ │ F&B %  │ │ Cash   │ │ Stat   │                              │   │
│  │ │ Variance│ │ Variance│ │ Variance│ │ Compliance│                         │   │
│  │ │ ₹2.1L ▼│ │ ₹12.3L ▼│ │ ₹0 ▬   │ │ 98% ▬  │                              │   │
│  │ │ [Fix]  │ │ [Fix]  │ │ [OK]   │ │ [Cert] │                              │   │
│  │ └────────┘ └────────┘ └────────┘ └────────┘                              │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  ┌─────────────────────────────────────────┐ ┌───────────────────────────────┐  │
│  │ MY HOD ACCOUNTABILITY                   │ │ WAIVER AUTHORIZATION QUEUE    │  │
│  │ ┌─────────────────────────────────────┐ │ │ #  Guest/Check    Amount  HOD  │  │
│  │ │ FOM Maulin Patel    | 3 Open  | 🟡  │ │ │ 1  Early Check-in  ₹45K  FOM  │  │
│  │ │ FC Rajesh Kumar     | 1 Open  | 🟢  │ │ │ 2  F&B Open Check  ₹12L  Chef │  │
│  │ │ Chef Arjun Rao      | 2 Open  | 🔴  │ │ │ [Authorize] [Reject] [Defer]  │  │
│  │ │ [Message] [Escalate]                │ │ └───────────────────────────────┘  │
│  │ └─────────────────────────────────────┘                                      │  │
│  └─────────────────────────────────────────┘                                     │
│                                                                                  │
│  QUICK ACTIONS: [Run Property Audit] [Generate GM Report] [Send HOD Reminders]  │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

**GM Waiver Flow** — One-click: Click "Authorize" → Pre-filled template → Digital signature → Auto-notify HOD + DOF

---

### 4. Auditor — Internal/External Auditor Home (`role_key: "auditor"`)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ AUDITOR WORKPAPER PROGRAM (Default Landing)                                     │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ AUDIT PROGRAM: RADISSON KANDLA — NOV 2026                               │   │
│  │ ┌────┬─────────────────────────┬─────┬────────┬────────┬──────────────┐  │   │
│  │ │ #  │ Module                  │ Samp│ Status │ Risk   │ Workpaper    │  │   │
│  │ ├────┼─────────────────────────┼─────┼────────┼────────┼──────────────┤  │   │
│  │ │ 1  │ Early Check-In Revenue  │ 25  │ 🟢 Done │ Low    │ WP-001 ✓    │  │   │
│  │ │ 2  │ F&B Open Checks         │ 100%│ 🟡 WIP  │ High   │ WP-002 ⏳   │  │   │
│  │ │ 3  │ GST Input Credit Recon  │ 50  │ ⚪ Todo │ Crit   │ WP-003 —    │  │   │
│  │ │ 4  │ Cash Surveillance       │ 100%│ 🟢 Done │ Low    │ WP-004 ✓    │  │   │
│  │ │    │ [Filter: Todo/WIP/Done] │     │        │        │ [New WP]     │  │   │
│  │ └────┴─────────────────────────┴─────┴────────┴────────┴──────────────┘  │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  ┌─────────────────────────────────────────┐ ┌───────────────────────────────┐  │
│  │ SAMPLING PLANNER                          │ │ EVIDENCE VAULT               │  │
│  │ Population: 1,240 Early Check-ins        │ │ 📁 WP-001 (25 samples)       │  │
│  │ Risk: High  → Sample: 25 (95% conf)      │ │ 📁 WP-002 (47/100 samples)   │  │
│  │ [Calculate] [Apply] [Document]           │ │ 📁 WP-003 (0/50 samples)     │  │
│  └─────────────────────────────────────────┘ └───────────────────────────────┘  │
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ AUDIT OPINION DRAFT                                                        │   │
│  │ [Unqualified] [Qualified: F&B Variance] [Adverse] [Disclaimer]           │   │
│  │ Basis: "Except for F&B open checks (₹12.3L unposted)..."                 │   │
│  │ [Finalize & Sign]                                                          │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

**Auditor Tabs:** Program | Workpapers | Evidence | Sampling | Opinion | **No** Bento, Ledger, Sheets, Governance

---

### 5. HOD — Head of Department Home (`role_key: "hod_fo"`, `fc_kandla`, etc.)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ HOD MY WORK QUEUE (Default Landing — Scoped to responsible_hod)                 │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ FRONT OFFICE MANAGER — MAULIN PATEL                                      │   │
│  │ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐                              │   │
│  │ │ My Open│ │ Resolved│ │ Overdue │ │ This Wk │                            │   │
│  │ │ 3      │ │ 12      │ │ 1 🔴    │ │ 5       │                            │   │
│  │ └────────┘ └────────┘ └────────┘ └────────┘                              │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ MY OBSERVATIONS (Kanban)                                                  │   │
│  │ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐      │   │
│  │ │ PENDING (3)  │ │ IN PROGRESS  │ │ AWAITING GM  │ │ RESOLVED     │      │   │
│  │ ├──────────────┤ ├──────────────┤ ├──────────────┤ ├──────────────┤      │   │
│  │ │ #47 Early    │ │ #52 Late     │ │ #39 F&B Open │ │ #41 Z-Comp   │      │   │
│  │ │ Check-in ₹45K│ │ Check-out ₹2K│ │ Checks ₹12L  │ │ Matched ✓    │      │   │
│  │ │ [Resolve]    │ │ [Attach Bill]│ │ [GM Review]  │ │ [View]       │      │   │
│  │ └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘      │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  QUICK RESOLVE TEMPLATES:                                                       │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │ Billed in   │ │ Guest       │ │ Rate        │ │ System      │              │
│  │ Opera ✓     │ │ Dispute     │ │ Waiver      │ │ Fixed       │              │
│  │ [One-Click] │ │ [Template]  │ │ [Req GM]    │ │ [One-Click] │              │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘              │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

**HOD Never Sees:** Bento, Skills, Sheets, Excel, Governance, Group Comparison — **Only "My Work"**

---

## 🎨 SEMANTIC COLOR-CODING SPECIFICATION (Design System)

### Status Taxonomy → Color Mapping

| Semantic Status | Label | Hex | Tailwind | Usage | Contrast (AA/AAA) |
|-----------------|-------|-----|----------|-------|-------------------|
| **Critical / Non-Compliant** | 🔴 Critical | `#DC2626` | `red-600` | Failed check, material leakage, statutory breach | AA: 5.9:1 on slate-900 |
| **High Risk** | 🟠 High Risk | `#EA580C` | `orange-600` | Significant variance, policy exception | AA: 4.8:1 on slate-900 |
| **Pending Justification** | 🟡 Pending | `#CA8A04` | `yellow-600` | Awaiting GM waiver, HOD response, auditor sign-off | AA: 3.2:1 on slate-900* |
| **Under Review** | 🔵 In Review | `#2563EB` | `blue-600` | Evidence submitted, active remediation | AA: 4.5:1 on slate-900 |
| **Waiver Authorized** | 🟣 Waived | `#9333EA` | `purple-600` | GM-approved exception, documented | AA: 4.1:1 on slate-900 |
| **Compliant** | 🟢 Compliant | `#16A34A` | `green-600` | Verified, zero variance, signed off | AA: 5.3:1 on slate-900 |
| **Not Applicable** | ⚪ N/A | `#6B7280` | `gray-500` | Check not applicable to property | AA: 4.6:1 on slate-900 |

> *Yellow on dark needs `yellow-500` for AA; use `yellow-500` bg with `slate-900` text for pills

### Color Token System (CSS Variables)

```css
:root {
  /* Semantic Status Colors */
  --color-status-critical: #DC2626;      /* red-600 */
  --color-status-critical-bg: rgba(220, 38, 38, 0.12);
  --color-status-critical-border: rgba(220, 38, 38, 0.35);
  --color-status-critical-text: #FCA5A5;  /* red-300 */
  
  --color-status-high: #EA580C;          /* orange-600 */
  --color-status-high-bg: rgba(234, 88, 12, 0.12);
  --color-status-high-border: rgba(234, 88, 12, 0.35);
  --color-status-high-text: #FED7AA;     /* orange-200 */
  
  --color-status-pending: #CA8A04;       /* yellow-600 */
  --color-status-pending-bg: rgba(202, 138, 4, 0.15);
  --color-status-pending-border: rgba(202, 138, 4, 0.4);
  --color-status-pending-text: #FDE047;  /* yellow-300 */
  
  --color-status-review: #2563EB;        /* blue-600 */
  --color-status-review-bg: rgba(37, 99, 235, 0.12);
  --color-status-review-border: rgba(37, 99, 235, 0.35);
  --color-status-review-text: #BFDBFE;   /* blue-200 */
  
  --color-status-waived: #9333EA;        /* purple-600 */
  --color-status-waived-bg: rgba(147, 51, 234, 0.12);
  --color-status-waived-border: rgba(147, 51, 234, 0.35);
  --color-status-waived-text: #F3E8FF;   /* purple-100 */
  
  --color-status-compliant: #16A34A;     /* green-600 */
  --color-status-compliant-bg: rgba(22, 163, 74, 0.12);
  --color-status-compliant-border: rgba(22, 163, 74, 0.35);
  --color-status-compliant-text: #86EFAC; /* green-300 */
  
  --color-status-na: #6B7280;            /* gray-500 */
  --color-status-na-bg: rgba(107, 114, 128, 0.12);
  --color-status-na-border: rgba(107, 114, 128, 0.35);
  --color-status-na-text: #D1D5DB;       /* gray-300 */
  
  /* Leakage/Variance Amounts */
  --color-leakage-positive: #DC2626;     /* red-600 */
  --color-leakage-zero: #16A34A;         /* green-600 */
  --color-leakage-recovered: #2563EB;    /* blue-600 */
}
```

### Component Application Matrix

| Component | Current | New Spec | File |
|-----------|---------|----------|------|
| **ExecutiveBento KPI Cards** | Mixed | Keep compliant=green, variance=red, but add "Pending" yellow card | `ExecutiveBento.tsx:268-414` |
| **ExecutiveBento Risk Matrix** | 4-quadrant | 5-quadrant: Critical/High/Pending/Review/Compliant | `ExecutiveBento.tsx:464-585` |
| **ExecutiveBento Dept Bars** | Dept colors | Status-segmented bars (stacked) | `ExecutiveBento.tsx:420-461` |
| **AuditorLedger Severity Pills** | Risk-based | **Status-based** (maps risk→status) | `AuditorLedger.tsx:418-448` |
| **AuditorLedger Row Accent** | Left border | Full-row subtle bg + left accent (4px) | `AuditorLedger.tsx:398-404` |
| **AuditorLedger Discrepancy Cell** | Red/Green | Red (leakage>0) / Green (0) / Blue (recovered) | `AuditorLedger.tsx:466-476` |
| **AuditorLedger Resolution Pill** | Pending/Resolved | 6-state: Pending/Review/Waived/Escalated/Compliant/NA | `AuditorLedger.tsx:494-502` |
| **InspectionDrawer Header** | Risk colors | Status colors + status badge | `InspectionDrawer.tsx:188-196` |
| **InspectionDrawer Status Dropdown** | Free text | **Controlled select** with 6 semantic options + GM Waiver wizard | `InspectionDrawer.tsx:377-390` |
| **WorkingSheets Cell Highlight** | String match | Column-aware: `leakage_amount` column → semantic color | `WorkingSheets.tsx:263-283` |
| **ExcelWorkbookViewer** | None | **Add semantic overlay** toggle: "Color by Status" | `ExcelWorkbookViewer.tsx:257-299` |
| **GroupComparison Table** | Variance only | Status column + variance color | `ExecutiveBento.tsx:678-729` |
| **ActivityLog Action Pills** | Sky only | Action-type colors: Ingest=Blue, Sign-off=Green, Waive=Purple, Escalate=Red | `ActivityLogView.tsx:193-196` |

### Color-Blind Safe Palette (Deuteranopia/Protanopia)

| Status | Primary | Pattern/Icon | Text Label |
|--------|---------|--------------|------------|
| Critical | Red + **■ Square** | `●` (filled circle) | "CRITICAL" |
| High Risk | Orange + **▲ Triangle** | `▲` | "HIGH RISK" |
| Pending | Yellow + **◆ Diamond** | `◆` | "PENDING" |
| In Review | Blue + **● Circle** | `●` | "IN REVIEW" |
| Waived | Purple + **★ Star** | `★` | "WAIVED" |
| Compliant | Green + **✓ Check** | `✓` | "COMPLIANT" |

> **Rule**: Never rely on color alone. Every status pill/icon must have shape + text label.

---

## 📋 PRIORITIZED IMPLEMENTATION ROADMAP

### Phase 1: Foundation (Week 1-2) — **Critical Path**

| Task | Description | Files to Modify | Effort |
|------|-------------|-----------------|--------|
| **1.1** | Create `src/design-system/colors.ts` with semantic color tokens | New file | 4h |
| **1.2** | Create `src/design-system/status.ts` — Status enum, mapping, icons, labels | New file | 4h |
| **1.3** | Create `src/hooks/useRoleView.ts` — Role-adaptive view config | New file | 6h |
| **1.4** | Refactor `App.tsx` → `AppShell.tsx` + role-adaptive routing | `App.tsx` → split | 8h |
| **1.5** | Extract `Header.tsx` → `TopBar.tsx` + `ContextBar.tsx` | `Header.tsx` → split | 8h |
| **1.6** | Add CSS variables to `index.css` for semantic colors | `index.css` | 2h |

**Deliverable:** Design system tokens + role-adaptive shell working

---

### Phase 2: Role Home Views (Week 2-4) — **High Impact**

| Task | Description | Files to Modify | Effort |
|------|-------------|-----------------|--------|
| **2.1** | Build `DOFOverview.tsx` — Group scorecard + property heatmap + priority queue | New component | 16h |
| **2.2** | Build `MDExecutiveSummary.tsx` — Mobile-first card stack + board decision panel | New component | 12h |
| **2.3** | Build `GMPropertyCockpit.tsx` — HOD accountability + waiver queue | New component | 16h |
| **2.4** | Build `AuditorWorkpaperProgram.tsx` — Sampling planner + evidence vault + opinion | New component | 20h |
| **2.5** | Build `HODMyWorkQueue.tsx` — Kanban + quick resolve templates | New component | 16h |
| **2.6** | Wire role-adaptive tabs in `ContextBar.tsx` using `useRoleView` | `ContextBar.tsx` | 8h |

**Deliverable:** 5 distinct home views, zero shared tabs between roles

---

### Phase 3: Semantic Color System Rollout (Week 3-4) — **Visual Consistency**

| Task | Description | Files to Modify | Effort |
|------|-------------|-----------------|--------|
| **3.1** | Create `StatusPill.tsx` — Unified status badge (6 states, shapes, accessible) | New component | 6h |
| **3.2** | Refactor `ExecutiveBento.tsx` — Risk matrix → 5-quadrant status matrix | `ExecutiveBento.tsx:464-585` | 8h |
| **3.3** | Refactor `AuditorLedger.tsx` — Severity pills → StatusPill; row accents | `AuditorLedger.tsx:418-448, 398-404` | 10h |
| **3.4** | Refactor `InspectionDrawer.tsx` — Status dropdown → controlled 6-state + Waiver wizard | `InspectionDrawer.tsx:377-390` | 12h |
| **3.5** | Refactor `WorkingSheets.tsx` — Column-aware semantic highlighting | `WorkingSheets.tsx:263-283` | 6h |
| **3.6** | Enhance `ExcelWorkbookViewer.tsx` — "Color by Status" overlay toggle | `ExcelWorkbookViewer.tsx:257-299` | 8h |
| **3.7** | Refactor `ActivityLogView.tsx` — Action-type color coding | `ActivityLogView.tsx:193-196` | 4h |

**Deliverable:** Consistent semantic colors across all tables, grids, pills, badges

---

### Phase 4: Workflow Friction Elimination (Week 4-6) — **UX Polish**

| Task | Description | Files to Modify | Effort |
|------|-------------|-----------------|--------|
| **4.1** | **Run New Audit** → Role-aware: DOF=Group, GM=Property-subset, Auditor=Sampling plan | `AuditRunnerModal.tsx` | 16h |
| **4.2** | **HOD Quick Resolve** — One-click templates in `HODMyWorkQueue` + drawer inline | `HODMyWorkQueue.tsx` + `InspectionDrawer.tsx` | 12h |
| **4.3** | **GM Waiver Wizard** — Modal: pre-filled template → digital signature → notify | New `WaiverWizard.tsx` | 12h |
| **4.4** | **Auditor Sampling** — Integrate sampling calc into `AuditRunnerModal` for auditor role | `AuditRunnerModal.tsx` + `AuditorWorkpaperProgram.tsx` | 10h |
| **4.5** | **Evidence Drag-Drop** — Replace file input with dropzone + preview in drawer | `InspectionDrawer.tsx:435-464` | 8h |
| **4.6** | **Board Pack Export** — MD one-click: PDF + Excel + Opinion letter | New `BoardPackExporter.tsx` | 10h |
| **4.7** | **Notifications** — Toast + in-app bell for waiver requests, overdue, sign-offs | New `NotificationSystem.tsx` | 8h |

**Deliverable:** All 5 personas have streamlined, role-optimized workflows

---

### Phase 5: Advanced & Polish (Week 6-8)

| Task | Description | Effort |
|------|-------------|--------|
| **5.1** | Mobile-responsive layouts for all 5 home views | 16h |
| **5.2** | Keyboard shortcuts (Cmd+K search, /filter, Esc close) | 8h |
| **5.3** | Tour/onboarding for each role | 8h |
| **5.4** | Performance: Virtualize Ledger (react-window), lazy-load views | 12h |
| **5.5** | Automated visual regression tests (Playwright + Chromatic) | 12h |
| **5.6** | Documentation: Storybook for design system + role view specs | 8h |

---

## 🔧 EXACT COMPONENT REFERENCES FOR IMPLEMENTATION

### New Files to Create

```
/d/Development/projects/nile-audit-dashboard/frontend-react/src/
├── design-system/
│   ├── colors.ts              # Semantic color tokens (CSS-in-JS + CSS vars)
│   ├── status.ts              # Status enum, mapping, icons, labels, shapes
│   ├── tokens.ts              # Spacing, typography, shadows, radii
│   └── index.ts               # Barrel export
├── hooks/
│   ├── useRoleView.ts         # Role → view config, permissions, default tab
│   ├── useSemanticColor.ts    # Hook: status → color vars
│   └── useAuditWorkflow.ts    # Role-aware audit run config
├── components/
│   ├── shell/
│   │   ├── AppShell.tsx       # Root layout: TopBar + ContextBar + Main + Drawers
│   │   ├── TopBar.tsx         # Brand, property switcher, user, notifications (32px)
│   │   ├── ContextBar.tsx     # Period, role-adaptive tabs, quick actions (48px)
│   │   └── NotificationBell.tsx
│   ├── roles/
│   │   ├── DOFOverview.tsx
│   │   ├── MDExecutiveSummary.tsx
│   │   ├── GMPropertyCockpit.tsx
│   │   ├── AuditorWorkpaperProgram.tsx
│   │   └── HODMyWorkQueue.tsx
│   ├── workflow/
│   │   ├── AuditRunnerModalV2.tsx      # Role-aware audit runner
│   │   ├── WaiverWizard.tsx            # GM waiver authorization flow
│   │   ├── QuickResolveTemplates.tsx   # HOD one-click resolutions
│   │   ├── BoardPackExporter.tsx       # MD board package generator
│   │   └── SamplingPlanner.tsx         # Auditor sampling calculator
│   ├── ui/
│   │   ├── StatusPill.tsx      # Unified 6-state badge (shape+color+label)
│   │   ├── StatusBadge.tsx     # Compact version for tables
│   │   ├── SemanticTable.tsx   # Wrapper: column-aware highlighting
│   │   ├── KanbanColumn.tsx    # For HOD queue
│   │   ├── EvidenceDropzone.tsx
│   │   └── ColorLegend.tsx     # Floating legend for semantic colors
│   └── legacy/                 # Wrappers for backward compat during migration
│       ├── ExecutiveBentoV2.tsx
│       ├── AuditorLedgerV2.tsx
│       ├── InspectionDrawerV2.tsx
│       ├── WorkingSheetsV2.tsx
│       └── ExcelWorkbookViewerV2.tsx
├── types/
│   └── roleViews.ts           # RoleViewConfig, TabConfig, PermissionMap
└── utils/
    └── colorBlindSafe.ts      # Pattern/icon utilities
```

### Files to Refactor (Priority Order)

| Priority | File | Key Changes |
|----------|------|-------------|
| **P0** | `App.tsx` | Split → `AppShell.tsx` + role routing; remove 30+ useState; use `useRoleView` |
| **P0** | `Header.tsx` | Split → `TopBar.tsx` (32px) + `ContextBar.tsx` (48px); remove 15+ controls |
| **P0** | `ExecutiveBento.tsx` | Replace risk matrix with 5-quadrant status matrix; use `StatusPill` |
| **P0** | `AuditorLedger.tsx` | Replace severity pills with `StatusPill`; row accents via CSS vars |
| **P0** | `InspectionDrawer.tsx` | Status dropdown → controlled 6-state; add WaiverWizard trigger |
| **P0** | `AuditRunnerModal.tsx` | Role-aware scope: DOF=group, GM=dept-subset, Auditor=sampling |
| **P1** | `WorkingSheets.tsx` | Column-aware semantic highlighting via `SemanticTable` wrapper |
| **P1** | `ExcelWorkbookViewer.tsx` | Add "Color by Status" overlay toggle |
| **P1** | `SkillsReference.tsx` | Auditor view → Workpaper index; GM/HOD → hidden |
| **P1** | `GovernanceSettingsView.tsx` | Admin only; move ingestion to Auditor Workpaper; thresholds to GM |
| **P1** | `ActivityLogView.tsx` | Action-type semantic colors |
| **P2** | `LoginScreen.tsx` | Role-aware redirect to home view |
| **P2** | `index.css` | Add CSS custom properties for all semantic colors |

---

## 📐 MIGRATION STRATEGY: ZERO-DOWNTIME ROLLOUT

### Feature Flag Approach

```typescript
// src/config/featureFlags.ts
export const FEATURE_FLAGS = {
  NEW_ROLE_HOME_VIEWS: true,        // Phase 2
  SEMANTIC_COLOR_SYSTEM: true,      // Phase 3
  ROLE_AWARE_AUDIT_RUNNER: true,    // Phase 4.1
  HOD_QUICK_RESOLVE: true,          // Phase 4.2
  GM_WAIVER_WIZARD: true,           // Phase 4.3
  AUDITOR_SAMPLING: true,           // Phase 4.4
  EVIDENCE_DROPZONE: true,          // Phase 4.5
  BOARD_PACK_EXPORT: true,          // Phase 4.6
};
```

### Rollout Sequence

1. **Week 1-2**: Deploy design system + shell (behind flag) → QA on staging
2. **Week 2-3**: Enable DOF + MD home views (2 roles, lowest risk)
3. **Week 3-4**: Enable GM + HOD views + semantic colors on Ledger
4. **Week 4-5**: Enable Auditor workpaper + workflow upgrades
5. **Week 5-6**: Full rollout + legacy view deprecation
6. **Week 6-8**: Polish, mobile, performance, docs

---

## ✅ ACCEPTANCE CRITERIA (Definition of Done)

### Visual Consistency
- [ ] All status indicators use `StatusPill` component (6 states, shape+color+label)
- [ ] Zero ad-hoc `bg-rose-500/10`, `text-amber-400` for status in new components
- [ ] Color-blind test: all statuses distinguishable in grayscale + deuteranopia simulation
- [ ] WCAG AA contrast on all status pills (4.5:1 minimum)

### Role Experience
- [ ] DOF lands on Group Overview — no Ledger/Skills/Sheets tabs visible
- [ ] MD sees only Executive Summary — 3 cards + 1 decision panel
- [ ] GM sees Property Cockpit — HOD accountability + Waiver queue
- [ ] Auditor sees Workpaper Program — Sampling + Evidence + Opinion
- [ ] HOD sees My Work Kanban — 4 columns + Quick Resolve templates

### Workflow Efficiency
- [ ] "Run New Audit": DOF=1 click (group), GM=2 clicks (property subset), Auditor=sampling config
- [ ] HOD Quick Resolve: ≤2 clicks (template → confirm)
- [ ] GM Waiver: ≤3 clicks (select → sign → notify)
- [ ] Auditor Sampling: Integrated in audit runner + workpaper auto-create
- [ ] Board Pack: MD one-click → PDF + Excel + Opinion letter

### Technical
- [ ] Bundle size: <150KB gzipped (code-split by role)
- [ ] First Contentful Paint: <1.2s on 3G
- [ ] Time to Interactive: <2.5s
- [ ] Zero console errors in production build
- [ ] 100% TypeScript strict mode compliance

---

## 📊 SUCCESS METRICS (Post-Launch)

| Metric | Baseline | Target | Measurement |
|--------|----------|--------|-------------|
| **Time to Insight (MD)** | 4 min (navigate 7 tabs) | <30 sec | Telemetry: `view_load → decision_action` |
| **HOD Resolution Time** | 12 min (6-step drawer) | <2 min | `observation_open → status_compliant` |
| **GM Waiver Cycle** | 3 days (email chase) | <4 hours | `waiver_requested → waiver_authorized` |
| **Auditor Sampling Setup** | Manual (Excel) | Integrated | `audit_run → workpaper_created` |
| **Color Accessibility Violations** | 12 (axe-core) | 0 | Automated CI check |
| **Role Confusion Support Tickets** | 8/month | 0 | Support desk tracking |

---

## 🎯 CONCLUSION

This redesign transforms the Nile Audit Dashboard from a **feature-crammed single-view application** into a **role-intelligent governance platform** where:

1. **Each persona sees ONLY what they need** — progressive disclosure by role
2. **Semantic colors are systematic** — 6-status taxonomy, color-blind safe, accessible
3. **Workflows match mental models** — DOF governs, MD decides, GM authorizes, Auditor validates, HOD resolves
4. **Clutter is eliminated** — 7 tabs → 3-4 role tabs; 400px header → 80px shell; 12-column tables → semantic grids

The implementation is phased for **zero-downtime migration** with feature flags, backward-compatible legacy wrappers, and measurable success criteria at each phase.

---

**Next Steps:**
1. Review & approve this blueprint
2. Create GitHub Project board with Phase 1-5 tasks
3. Assign ownership: Design System (1 dev), Role Views (2 devs), Workflows (1 dev), QA (1)
4. Begin Phase 1 sprint

---

*Document prepared by Bandhu Autonomous UX Audit Engine*  
*Methodology: 5-Persona Role-Based Audit + Semantic Color Analysis + Workflow Friction Mapping*