/**
 * Semantic Color Token System for Nile Audit Dashboard
 *
 * Based on the 6-status taxonomy from DASHBOARD_UX_REDESIGN_PROPOSAL.md
 * All colors meet WCAG AA contrast (4.5:1 minimum) on dark surfaces
 */

export const SEMANTIC_COLORS = {
  // Critical / Non-Compliant — Failed check, material leakage, statutory breach
  critical: {
    primary: '#DC2626',       // red-600
    bg: 'rgba(220, 38, 38, 0.12)',
    border: 'rgba(220, 38, 38, 0.35)',
    text: '#FCA5A5',          // red-300
    tailwind: 'red-600',
    tailwindBg: 'bg-red-500/10',
    tailwindBorder: 'border-red-500/30',
    tailwindText: 'text-red-300',
    shape: 'square',          // ■ Square for color-blind safety
    icon: '●',                // Filled circle
    label: 'CRITICAL',
  },

  // High Risk — Significant variance, policy exception
  high: {
    primary: '#EA580C',       // orange-600
    bg: 'rgba(234, 88, 12, 0.12)',
    border: 'rgba(234, 88, 12, 0.35)',
    text: '#FED7AA',          // orange-200
    tailwind: 'orange-600',
    tailwindBg: 'bg-orange-500/10',
    tailwindBorder: 'border-orange-500/30',
    tailwindText: 'text-orange-200',
    shape: 'triangle',        // ▲ Triangle for color-blind safety
    icon: '▲',
    label: 'HIGH RISK',
  },

  // Pending Justification — Awaiting GM waiver, HOD response, auditor sign-off
  pending: {
    primary: '#CA8A04',       // yellow-600
    bg: 'rgba(202, 138, 4, 0.15)',
    border: 'rgba(202, 138, 4, 0.4)',
    text: '#FDE047',          // yellow-300 (use yellow-500 bg for AA on dark)
    tailwind: 'yellow-600',
    tailwindBg: 'bg-yellow-500/15',
    tailwindBorder: 'border-yellow-500/40',
    tailwindText: 'text-yellow-300',
    shape: 'diamond',         // ◆ Diamond for color-blind safety
    icon: '◆',
    label: 'PENDING',
  },

  // Under Review — Evidence submitted, active remediation
  review: {
    primary: '#2563EB',       // blue-600
    bg: 'rgba(37, 99, 235, 0.12)',
    border: 'rgba(37, 99, 235, 0.35)',
    text: '#BFDBFE',          // blue-200
    tailwind: 'blue-600',
    tailwindBg: 'bg-blue-500/10',
    tailwindBorder: 'border-blue-500/30',
    tailwindText: 'text-blue-200',
    shape: 'circle',          // ● Circle for color-blind safety
    icon: '●',
    label: 'IN REVIEW',
  },

  // Waiver Authorized — GM-approved exception, documented
  waived: {
    primary: '#9333EA',       // purple-600
    bg: 'rgba(147, 51, 234, 0.12)',
    border: 'rgba(147, 51, 234, 0.35)',
    text: '#F3E8FF',          // purple-100
    tailwind: 'purple-600',
    tailwindBg: 'bg-purple-500/10',
    tailwindBorder: 'border-purple-500/30',
    tailwindText: 'text-purple-200',
    shape: 'star',            // ★ Star for color-blind safety
    icon: '★',
    label: 'WAIVED',
  },

  // Compliant — Verified, zero variance, signed off
  compliant: {
    primary: '#16A34A',       // green-600
    bg: 'rgba(22, 163, 74, 0.12)',
    border: 'rgba(22, 163, 74, 0.35)',
    text: '#86EFAC',          // green-300
    tailwind: 'green-600',
    tailwindBg: 'bg-green-500/10',
    tailwindBorder: 'border-green-500/30',
    tailwindText: 'text-green-300',
    shape: 'check',           // ✓ Check for color-blind safety
    icon: '✓',
    label: 'COMPLIANT',
  },

  // Not Applicable — Check not applicable to property
  na: {
    primary: '#6B7280',       // gray-500
    bg: 'rgba(107, 114, 128, 0.12)',
    border: 'rgba(107, 114, 128, 0.35)',
    text: '#D1D5DB',          // gray-300
    tailwind: 'gray-500',
    tailwindBg: 'bg-gray-500/10',
    tailwindBorder: 'border-gray-500/30',
    tailwindText: 'text-gray-300',
    shape: 'dash',            // — Dash for color-blind safety
    icon: '—',
    label: 'N/A',
  },
} as const;

// Leakage/Variance Amount Colors
export const LEAKAGE_COLORS = {
  positive: {  // Leakage > 0 (money lost)
    primary: '#DC2626',       // red-600
    tailwind: 'text-red-600',
    bg: 'bg-red-500/10',
  },
  zero: {      // Zero variance
    primary: '#16A34A',       // green-600
    tailwind: 'text-green-600',
    bg: 'bg-green-500/10',
  },
  recovered: { // Recovered amount
    primary: '#2563EB',       // blue-600
    tailwind: 'text-blue-600',
    bg: 'bg-blue-500/10',
  },
} as const;

// Type exports
export type SemanticStatusKey = keyof typeof SEMANTIC_COLORS;
export type LeakageColorKey = keyof typeof LEAKAGE_COLORS;

// CSS Variable Names for index.css
export const CSS_VARIABLES = {
  // Status Critical
  '--color-status-critical': SEMANTIC_COLORS.critical.primary,
  '--color-status-critical-bg': SEMANTIC_COLORS.critical.bg,
  '--color-status-critical-border': SEMANTIC_COLORS.critical.border,
  '--color-status-critical-text': SEMANTIC_COLORS.critical.text,
  // Status High
  '--color-status-high': SEMANTIC_COLORS.high.primary,
  '--color-status-high-bg': SEMANTIC_COLORS.high.bg,
  '--color-status-high-border': SEMANTIC_COLORS.high.border,
  '--color-status-high-text': SEMANTIC_COLORS.high.text,
  // Status Pending
  '--color-status-pending': SEMANTIC_COLORS.pending.primary,
  '--color-status-pending-bg': SEMANTIC_COLORS.pending.bg,
  '--color-status-pending-border': SEMANTIC_COLORS.pending.border,
  '--color-status-pending-text': SEMANTIC_COLORS.pending.text,
  // Status Review
  '--color-status-review': SEMANTIC_COLORS.review.primary,
  '--color-status-review-bg': SEMANTIC_COLORS.review.bg,
  '--color-status-review-border': SEMANTIC_COLORS.review.border,
  '--color-status-review-text': SEMANTIC_COLORS.review.text,
  // Status Waived
  '--color-status-waived': SEMANTIC_COLORS.waived.primary,
  '--color-status-waived-bg': SEMANTIC_COLORS.waived.bg,
  '--color-status-waived-border': SEMANTIC_COLORS.waived.border,
  '--color-status-waived-text': SEMANTIC_COLORS.waived.text,
  // Status Compliant
  '--color-status-compliant': SEMANTIC_COLORS.compliant.primary,
  '--color-status-compliant-bg': SEMANTIC_COLORS.compliant.bg,
  '--color-status-compliant-border': SEMANTIC_COLORS.compliant.border,
  '--color-status-compliant-text': SEMANTIC_COLORS.compliant.text,
  // Status N/A
  '--color-status-na': SEMANTIC_COLORS.na.primary,
  '--color-status-na-bg': SEMANTIC_COLORS.na.bg,
  '--color-status-na-border': SEMANTIC_COLORS.na.border,
  '--color-status-na-text': SEMANTIC_COLORS.na.text,
  // Leakage
  '--color-leakage-positive': LEAKAGE_COLORS.positive.primary,
  '--color-leakage-zero': LEAKAGE_COLORS.zero.primary,
  '--color-leakage-recovered': LEAKAGE_COLORS.recovered.primary,
} as const;

// Helper to get color by status key
export function getSemanticColor(status: SemanticStatusKey) {
  return SEMANTIC_COLORS[status];
}

// Helper to get leakage color
export function getLeakageColor(type: LeakageColorKey) {
  return LEAKAGE_COLORS[type];
}

// Map legacy risk_rating to new semantic status
export function mapRiskToStatus(riskRating: string): SemanticStatusKey {
  const normalized = riskRating.toUpperCase().trim();
  if (normalized.includes('CRITICAL') || normalized.includes('NON-COMPLIANT')) return 'critical';
  if (normalized.includes('HIGH')) return 'high';
  if (normalized.includes('WARNING') || normalized.includes('MED')) return 'pending';
  if (normalized.includes('COMPLIANT') || normalized.includes('LOW') || normalized.includes('OK')) return 'compliant';
  return 'pending'; // Default fallback
}