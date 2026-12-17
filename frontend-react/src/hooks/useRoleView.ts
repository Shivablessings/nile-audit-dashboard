/**
 * Role-Adaptive View Configuration Hook
 *
 * Maps each role to its specific home view, available tabs, permissions, and defaults
 * Based on DASHBOARD_UX_REDESIGN_PROPOSAL.md role definitions
 */

import { useMemo } from 'react';
import { AuthUser } from '../types';

export type RoleKey =
  | 'dof'
  | 'md_ceo'
  | 'gm'
  | 'auditor'
  | 'hod_fo'
  | 'fc'
  | 'admin';

export interface TabConfig {
  id: string;
  label: string;
  icon: string;
  component: string; // Component name to lazy load
  requiredPermissions?: string[];
}

export interface RoleViewConfig {
  roleKey: RoleKey;
  roleTitle: string;
  defaultTab: string;
  homeView: string; // Special landing view component
  tabs: TabConfig[];
  permissions: {
    canViewAllHotels: boolean;
    canExecuteAudit: boolean;
    canEditSkills: boolean;
    canApproveWaivers: boolean;
    canManageAdmin: boolean;
    canViewGroupComparison: boolean;
    canExportBoardPack: boolean;
  };
  quickActions: QuickAction[];
}

export interface QuickAction {
  id: string;
  label: string;
  icon: string;
  action: string; // Action identifier
  variant: 'primary' | 'secondary' | 'ghost';
  requiredPermissions?: string[];
}

// Role configurations based on the redesign proposal
const ROLE_CONFIGS: Record<RoleKey, RoleViewConfig> = {
  dof: {
    roleKey: 'dof',
    roleTitle: 'Director of Finance',
    defaultTab: 'bento',
    homeView: 'DOFOverview',
    tabs: [
      { id: 'bento', label: 'Dashboard', icon: 'LayoutDashboard', component: 'DOFOverview' },
      { id: 'ledger', label: 'Auditor Ledger', icon: 'Table', component: 'AuditorLedgerV2' },
      { id: 'sheets', label: 'PMS Census', icon: 'FileSpreadsheet', component: 'WorkingSheets' },
      { id: 'excel', label: 'Actual Excel', icon: 'Table2', component: 'ExcelWorkbookViewer' },
      { id: 'governance', label: 'Settings', icon: 'Settings2', component: 'GovernanceSettingsView' },
    ],
    permissions: {
      canViewAllHotels: true,
      canExecuteAudit: true,
      canEditSkills: true,
      canApproveWaivers: true,
      canManageAdmin: true,
      canViewGroupComparison: true,
      canExportBoardPack: true,
    },
    quickActions: [
      { id: 'runGroupAudit', label: 'Run Group Audit', icon: 'Play', action: 'runAudit:group', variant: 'primary' },
      { id: 'exportBoardPack', label: 'Export Board Pack', icon: 'Download', action: 'export:boardpack', variant: 'secondary', requiredPermissions: ['canExportBoardPack'] },
      { id: 'certifyCompliance', label: 'Certify Compliance', icon: 'ShieldCheck', action: 'certify:compliance', variant: 'primary' },
    ],
  },
  md_ceo: {
    roleKey: 'md_ceo',
    roleTitle: 'MD / CEO',
    defaultTab: 'summary',
    homeView: 'MDExecutiveSummary',
    tabs: [
      { id: 'summary', label: 'Executive Summary', icon: 'LayoutDashboard', component: 'MDExecutiveSummary' },
      { id: 'exceptions', label: 'Exceptions', icon: 'AlertTriangle', component: 'MDExceptionsView' },
      { id: 'certify', label: 'Certify', icon: 'ShieldCheck', component: 'MDCertifyView' },
      { id: 'board', label: 'Board Pack', icon: 'FileText', component: 'BoardPackExporter' },
    ],
    permissions: {
      canViewAllHotels: true,
      canExecuteAudit: false,
      canEditSkills: false,
      canApproveWaivers: true,
      canManageAdmin: true,
      canViewGroupComparison: true,
      canExportBoardPack: true,
    },
    quickActions: [
      { id: 'certifyCompliance', label: 'Certify Group Compliance', icon: 'ShieldCheck', action: 'certify:compliance', variant: 'primary' },
      { id: 'exportBoardPack', label: 'Generate Board Pack', icon: 'Download', action: 'export:boardpack', variant: 'primary', requiredPermissions: ['canExportBoardPack'] },
      { id: 'viewDetails', label: 'View Details', icon: 'Eye', action: 'navigate:detail', variant: 'ghost' },
    ],
  },
  gm: {
    roleKey: 'gm',
    roleTitle: 'General Manager',
    defaultTab: 'cockpit',
    homeView: 'GMPropertyCockpit',
    tabs: [
      { id: 'cockpit', label: 'Property Cockpit', icon: 'LayoutDashboard', component: 'GMPropertyCockpit' },
      { id: 'hods', label: 'My HODs', icon: 'Users', component: 'GMHODAccountability' },
      { id: 'waivers', label: 'Waiver Queue', icon: 'Key', component: 'GMWaiverQueue' },
      { id: 'reports', label: 'Reports', icon: 'FileText', component: 'GMReports' },
    ],
    permissions: {
      canViewAllHotels: false,
      canExecuteAudit: true,
      canEditSkills: false,
      canApproveWaivers: true,
      canManageAdmin: false,
      canViewGroupComparison: false,
      canExportBoardPack: false,
    },
    quickActions: [
      { id: 'runPropertyAudit', label: 'Run Property Audit', icon: 'Play', action: 'runAudit:property', variant: 'primary' },
      { id: 'sendReminders', label: 'Send HOD Reminders', icon: 'Bell', action: 'notify:hods', variant: 'secondary' },
      { id: 'generateReport', label: 'Generate GM Report', icon: 'FileText', action: 'export:gmreport', variant: 'ghost' },
    ],
  },
  auditor: {
    roleKey: 'auditor',
    roleTitle: 'Internal / External Auditor',
    defaultTab: 'program',
    homeView: 'AuditorWorkpaperProgram',
    tabs: [
      { id: 'program', label: 'Audit Program', icon: 'ClipboardList', component: 'AuditorWorkpaperProgram' },
      { id: 'workpapers', label: 'Workpapers', icon: 'FolderOpen', component: 'AuditorWorkpapers' },
      { id: 'evidence', label: 'Evidence Vault', icon: 'Shield', component: 'AuditorEvidenceVault' },
      { id: 'sampling', label: 'Sampling', icon: 'Calculator', component: 'AuditorSamplingPlanner' },
      { id: 'opinion', label: 'Opinion', icon: 'Gavel', component: 'AuditorOpinion' },
    ],
    permissions: {
      canViewAllHotels: true,
      canExecuteAudit: true,
      canEditSkills: false,
      canApproveWaivers: false,
      canManageAdmin: false,
      canViewGroupComparison: false,
      canExportBoardPack: false,
    },
    quickActions: [
      { id: 'runAuditSampling', label: 'Run Audit with Sampling', icon: 'Play', action: 'runAudit:sampling', variant: 'primary' },
      { id: 'newWorkpaper', label: 'New Workpaper', icon: 'Plus', action: 'create:workpaper', variant: 'secondary' },
      { id: 'finalizeOpinion', label: 'Finalize Opinion', icon: 'CheckCircle2', action: 'finalize:opinion', variant: 'primary' },
    ],
  },
  hod_fo: {
    roleKey: 'hod_fo',
    roleTitle: 'Front Office Manager',
    defaultTab: 'queue',
    homeView: 'HODMyWorkQueue',
    tabs: [
      { id: 'queue', label: 'My Work', icon: 'Kanban', component: 'HODMyWorkQueue' },
      { id: 'evidence', label: 'My Evidence', icon: 'FolderOpen', component: 'HODEvidence' },
    ],
    permissions: {
      canViewAllHotels: false,
      canExecuteAudit: false,
      canEditSkills: false,
      canApproveWaivers: false,
      canManageAdmin: false,
      canViewGroupComparison: false,
      canExportBoardPack: false,
    },
    quickActions: [
      { id: 'quickResolve', label: 'Quick Resolve', icon: 'Check', action: 'quick:resolve', variant: 'primary' },
      { id: 'attachEvidence', label: 'Attach Evidence', icon: 'Upload', action: 'attach:evidence', variant: 'secondary' },
      { id: 'requestWaiver', label: 'Request Waiver', icon: 'Key', action: 'request:waiver', variant: 'ghost' },
    ],
  },
  fc: {
    roleKey: 'fc',
    roleTitle: 'Financial Controller',
    defaultTab: 'queue',
    homeView: 'HODMyWorkQueue',
    tabs: [
      { id: 'queue', label: 'My Work', icon: 'Kanban', component: 'HODMyWorkQueue' },
      { id: 'evidence', label: 'My Evidence', icon: 'FolderOpen', component: 'HODEvidence' },
      { id: 'reconciliation', label: 'Reconciliation', icon: 'Calculator', component: 'FCReconciliation' },
    ],
    permissions: {
      canViewAllHotels: false,
      canExecuteAudit: false,
      canEditSkills: false,
      canApproveWaivers: false,
      canManageAdmin: false,
      canViewGroupComparison: false,
      canExportBoardPack: false,
    },
    quickActions: [
      { id: 'quickResolve', label: 'Quick Resolve', icon: 'Check', action: 'quick:resolve', variant: 'primary' },
      { id: 'attachEvidence', label: 'Attach Evidence', icon: 'Upload', action: 'attach:evidence', variant: 'secondary' },
      { id: 'reconcile', label: 'Reconcile', icon: 'Calculator', action: 'reconcile', variant: 'secondary' },
    ],
  },
  admin: {
    roleKey: 'admin',
    roleTitle: 'System Administrator',
    defaultTab: 'ingestion',
    homeView: 'AdminDashboard',
    tabs: [
      { id: 'ingestion', label: 'Ingestion', icon: 'Upload', component: 'GovernanceIngestion' },
      { id: 'users', label: 'Users', icon: 'Users', component: 'GovernanceUsers' },
      { id: 'thresholds', label: 'Thresholds', icon: 'SlidersHorizontal', component: 'GovernanceThresholds' },
      { id: 'skills', label: 'Skills', icon: 'BookOpen', component: 'GovernanceSkills' },
      { id: 'roles', label: 'RBAC Matrix', icon: 'Shield', component: 'GovernanceRBAC' },
    ],
    permissions: {
      canViewAllHotels: true,
      canExecuteAudit: true,
      canEditSkills: true,
      canApproveWaivers: true,
      canManageAdmin: true,
      canViewGroupComparison: true,
      canExportBoardPack: true,
    },
    quickActions: [
      { id: 'pollEmail', label: 'Poll Email Inbox', icon: 'Mail', action: 'ingest:email', variant: 'secondary' },
      { id: 'manageUsers', label: 'Manage Users', icon: 'UserPlus', action: 'manage:users', variant: 'secondary' },
      { id: 'updateThresholds', label: 'Update Thresholds', icon: 'SlidersHorizontal', action: 'manage:thresholds', variant: 'ghost' },
    ],
  },
};

// Default fallback for unknown roles
const DEFAULT_CONFIG: RoleViewConfig = ROLE_CONFIGS.dof;

/**
 * Hook to get role-adaptive view configuration
 */
export function useRoleView(authUser: AuthUser | null): RoleViewConfig {
  const roleKey = (authUser?.role_key as RoleKey) || 'dof';

  const config = useMemo(() => {
    const baseConfig = ROLE_CONFIGS[roleKey] || DEFAULT_CONFIG;

    // Override permissions from authUser if available
    if (authUser) {
      return {
        ...baseConfig,
        permissions: {
          ...baseConfig.permissions,
          canViewAllHotels: authUser.can_view_all_hotels,
          canExecuteAudit: authUser.can_execute_audit,
          canEditSkills: authUser.can_edit_skills,
          canApproveWaivers: authUser.can_approve_waivers,
          canManageAdmin: authUser.role_key === 'admin' || authUser.role_key === 'dof' || authUser.role_key === 'md_ceo',
          canViewGroupComparison: authUser.can_view_all_hotels,
          canExportBoardPack: authUser.role_key === 'md_ceo' || authUser.role_key === 'dof' || authUser.role_key === 'admin',
        },
      };
    }
    return baseConfig;
  }, [authUser]);

  return config;
}

/**
 * Hook to check if a feature/action is permitted for current role
 */
export function usePermission(authUser: AuthUser | null, permission: keyof RoleViewConfig['permissions']): boolean {
  const config = useRoleView(authUser);
  return config.permissions[permission];
}

/**
 * Get available tabs for current role
 */
export function useRoleTabs(authUser: AuthUser | null): TabConfig[] {
  const config = useRoleView(authUser);
  return config.tabs;
}

/**
 * Get quick actions for current role
 */
export function useQuickActions(authUser: AuthUser | null): QuickAction[] {
  const config = useRoleView(authUser);
  return config.quickActions.filter(action =>
    !action.requiredPermissions || action.requiredPermissions.every(p => config.permissions[p as keyof typeof config.permissions])
  );
}

/**
 * Get default home view component for role
 */
export function useHomeView(authUser: AuthUser | null): string {
  const config = useRoleView(authUser);
  return config.homeView;
}

/**
 * Get default tab for role
 */
export function useDefaultTab(authUser: AuthUser | null): string {
  const config = useRoleView(authUser);
  return config.defaultTab;
}