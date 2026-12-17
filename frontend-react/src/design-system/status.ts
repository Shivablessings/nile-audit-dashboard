/**
 * Status Taxonomy System for Nile Audit Dashboard
 *
 * 6 semantic statuses with icons, labels, shapes, and accessibility patterns
 * Based on DASHBOARD_UX_REDESIGN_PROPOSAL.md Section C
 */

import { SEMANTIC_COLORS, SemanticStatusKey } from './colors';
export type { SemanticStatusKey };

export interface StatusConfig {
  key: SemanticStatusKey;
  label: string;
  shortLabel: string;
  description: string;
  icon: string;           // Unicode symbol for color-blind accessibility
  shape: 'square' | 'triangle' | 'diamond' | 'circle' | 'star' | 'check' | 'dash';
  color: typeof SEMANTIC_COLORS[SemanticStatusKey];
  // Tailwind class generators
  pillClasses: string;    // Full pill (bg + text + border)
  badgeClasses: string;   // Compact badge
  dotClasses: string;     // Status dot only
  rowAccentClasses: string; // Table row left accent
}

export const STATUS_TAXONOMY: Record<SemanticStatusKey, StatusConfig> = {
  critical: {
    key: 'critical',
    label: 'Critical',
    shortLabel: 'CRITICAL',
    description: 'Failed check, material leakage, statutory breach — immediate action required',
    icon: '■',
    shape: 'square',
    color: SEMANTIC_COLORS.critical,
    pillClasses: 'bg-red-500/10 border border-red-500/30 text-red-300',
    badgeClasses: 'bg-red-500/15 border border-red-500/40 text-red-300 px-2 py-0.5 rounded',
    dotClasses: 'w-2 h-2 bg-red-500 rounded-sm',
    rowAccentClasses: 'border-l-4 border-red-500 bg-red-500/5',
  },
  high: {
    key: 'high',
    label: 'High Risk',
    shortLabel: 'HIGH RISK',
    description: 'Significant variance, policy exception — priority remediation',
    icon: '▲',
    shape: 'triangle',
    color: SEMANTIC_COLORS.high,
    pillClasses: 'bg-orange-500/10 border border-orange-500/30 text-orange-200',
    badgeClasses: 'bg-orange-500/15 border border-orange-500/40 text-orange-200 px-2 py-0.5 rounded',
    dotClasses: 'w-2 h-2 bg-orange-500 rounded-sm',
    rowAccentClasses: 'border-l-4 border-orange-500 bg-orange-500/5',
  },
  pending: {
    key: 'pending',
    label: 'Pending Justification',
    shortLabel: 'PENDING',
    description: 'Awaiting GM waiver, HOD response, or auditor sign-off',
    icon: '◆',
    shape: 'diamond',
    color: SEMANTIC_COLORS.pending,
    pillClasses: 'bg-yellow-500/15 border border-yellow-500/40 text-yellow-300',
    badgeClasses: 'bg-yellow-500/20 border border-yellow-500/50 text-yellow-300 px-2 py-0.5 rounded',
    dotClasses: 'w-2 h-2 bg-yellow-500 rounded-sm',
    rowAccentClasses: 'border-l-4 border-yellow-500 bg-yellow-500/5',
  },
  review: {
    key: 'review',
    label: 'Under Review',
    shortLabel: 'IN REVIEW',
    description: 'Evidence submitted, active remediation in progress',
    icon: '●',
    shape: 'circle',
    color: SEMANTIC_COLORS.review,
    pillClasses: 'bg-blue-500/10 border border-blue-500/30 text-blue-200',
    badgeClasses: 'bg-blue-500/15 border border-blue-500/40 text-blue-200 px-2 py-0.5 rounded',
    dotClasses: 'w-2 h-2 bg-blue-500 rounded-sm',
    rowAccentClasses: 'border-l-4 border-blue-500 bg-blue-500/5',
  },
  waived: {
    key: 'waived',
    label: 'Waiver Authorized',
    shortLabel: 'WAIVED',
    description: 'GM-approved exception, documented and authorized',
    icon: '★',
    shape: 'star',
    color: SEMANTIC_COLORS.waived,
    pillClasses: 'bg-purple-500/10 border border-purple-500/30 text-purple-200',
    badgeClasses: 'bg-purple-500/15 border border-purple-500/40 text-purple-200 px-2 py-0.5 rounded',
    dotClasses: 'w-2 h-2 bg-purple-500 rounded-sm',
    rowAccentClasses: 'border-l-4 border-purple-500 bg-purple-500/5',
  },
  compliant: {
    key: 'compliant',
    label: 'Compliant',
    shortLabel: 'COMPLIANT',
    description: 'Verified, zero variance, signed off',
    icon: '✓',
    shape: 'check',
    color: SEMANTIC_COLORS.compliant,
    pillClasses: 'bg-green-500/10 border border-green-500/30 text-green-300',
    badgeClasses: 'bg-green-500/15 border border-green-500/40 text-green-300 px-2 py-0.5 rounded',
    dotClasses: 'w-2 h-2 bg-green-500 rounded-sm',
    rowAccentClasses: 'border-l-4 border-green-500 bg-green-500/5',
  },
  na: {
    key: 'na',
    label: 'Not Applicable',
    shortLabel: 'N/A',
    description: 'Check not applicable to this property or scope',
    icon: '—',
    shape: 'dash',
    color: SEMANTIC_COLORS.na,
    pillClasses: 'bg-gray-500/10 border border-gray-500/30 text-gray-300',
    badgeClasses: 'bg-gray-500/15 border border-gray-500/40 text-gray-300 px-2 py-0.5 rounded',
    dotClasses: 'w-2 h-2 bg-gray-500 rounded-sm',
    rowAccentClasses: 'border-l-4 border-gray-500 bg-gray-500/5',
  },
};

// Ordered array for consistent rendering
export const STATUS_ORDER: SemanticStatusKey[] = [
  'critical',
  'high',
  'pending',
  'review',
  'waived',
  'compliant',
  'na',
];

// Legacy risk_rating to status mapping
export const RISK_TO_STATUS_MAP: Record<string, SemanticStatusKey> = {
  'CRITICAL RISK': 'critical',
  'HIGH RISK': 'high',
  'MED-HIGH RISK': 'high',
  'WARNING': 'pending',
  'MEDIUM RISK': 'pending',
  'LOW RISK': 'pending',
  'COMPLIANT': 'compliant',
  'PENDING REVIEW': 'pending',
  'UNDER REVIEW': 'review',
  'RESOLVED': 'compliant',
  'GM RATE WAIVER AUTHORIZED': 'waived',
  'WAIVED': 'waived',
  'ESCALATED': 'critical',
  'NOT APPLICABLE': 'na',
  'N/A': 'na',
};

// Resolution status to semantic status mapping
export const RESOLUTION_TO_STATUS_MAP: Record<string, SemanticStatusKey> = {
  'Pending Review': 'pending',
  'Under Review': 'review',
  'Resolved': 'compliant',
  'GM Rate Waiver Authorized': 'waived',
  'Escalated to Corporate': 'critical',
  'Escalated to Legal': 'critical',
  'Deferred': 'pending',
  'Not Applicable': 'na',
  'N/A': 'na',
};

// Get status config by key
export function getStatusConfig(key: SemanticStatusKey): StatusConfig {
  return STATUS_TAXONOMY[key];
}

// Get status config by legacy risk_rating
export function getStatusFromRisk(riskRating: string): StatusConfig {
  const key = RISK_TO_STATUS_MAP[riskRating.trim().toUpperCase()] || 'pending';
  return STATUS_TAXONOMY[key];
}

// Get status config by resolution_status
export function getStatusFromResolution(resolutionStatus: string): StatusConfig {
  const key = RESOLUTION_TO_STATUS_MAP[resolutionStatus.trim()] || 'pending';
  return STATUS_TAXONOMY[key];
}

// All status keys as array
export const ALL_STATUS_KEYS: SemanticStatusKey[] = STATUS_ORDER;

// Color-blind safe pattern classes
export const COLOR_BLIND_PATTERNS = {
  critical: 'pattern-square',    // ■ square
  high: 'pattern-triangle',      // ▲ triangle
  pending: 'pattern-diamond',    // ◆ diamond
  review: 'pattern-circle',      // ● circle
  waived: 'pattern-star',        // ★ star
  compliant: 'pattern-check',    // ✓ check
  na: 'pattern-dash',            // — dash
} as const;

// ARIA labels for accessibility
export const STATUS_ARIA_LABELS: Record<SemanticStatusKey, string> = {
  critical: 'Critical status — failed check, material leakage, or statutory breach requiring immediate action',
  high: 'High risk status — significant variance or policy exception requiring priority remediation',
  pending: 'Pending justification status — awaiting GM waiver, HOD response, or auditor sign-off',
  review: 'Under review status — evidence submitted, active remediation in progress',
  waived: 'Waiver authorized status — GM-approved exception, documented and authorized',
  compliant: 'Compliant status — verified, zero variance, signed off',
  na: 'Not applicable status — check not applicable to this property or scope',
};