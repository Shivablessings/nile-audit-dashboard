import React from 'react';
import { getStatusConfig } from '../design-system/status';
import type { SemanticStatusKey } from '../design-system/colors';

interface StatusPillProps {
  status?: string;
  riskRating?: string;
  className?: string;
  showIcon?: boolean;
}

/**
 * Normalize a legacy status/risk string into a SemanticStatusKey.
 * Mirrors the mapping logic in design-system/status.ts but accepts raw
 * DB values (resolution_status / risk_rating) so existing call sites
 * keep working without changing their data shape.
 */
const normalizeStatusKey = (status?: string, riskRating?: string): SemanticStatusKey => {
  const s = (status || '').toLowerCase().trim();
  const r = (riskRating || '').toLowerCase().trim();

  // Resolution status takes precedence when explicitly set
  if (s.includes('verified') || s.includes('resolved') || s.includes('billed') || s.includes('compliant')) return 'compliant';
  if (s.includes('waiver') || s.includes('authorized')) return 'waived';
  if (s.includes('under review') || s.includes('review')) return 'review';
  if (s.includes('pending')) return 'pending';
  if (s.includes('non-compliant') || s.includes('critical') || s.includes('escalated')) return 'critical';
  if (s.includes('not applicable') || s.includes('n/a')) return 'na';

  // Fallback to risk rating when status is absent/generic
  if (r.includes('critical') || r.includes('non-compliant') || r.includes('escalated')) return 'critical';
  if (r.includes('high')) return 'high';
  if (r.includes('waiver')) return 'waived';
  if (r.includes('review')) return 'review';
  if (r.includes('warning') || r.includes('medium') || r.includes('pending')) return 'pending';
  if (r.includes('compliant') || r.includes('low') || r.includes('ok')) return 'compliant';
  if (r.includes('not applicable') || r.includes('n/a')) return 'na';

  return 'pending'; // Default fallback
};

export const StatusPill: React.FC<StatusPillProps> = ({ status, riskRating, className = '', showIcon = true }) => {
  const key = normalizeStatusKey(status, riskRating);
  const config = getStatusConfig(key);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${config.pillClasses} ${className}`}
      title={config.description}
      aria-label={config.key}
    >
      {showIcon && <span className="text-[10px]">{config.icon}</span>}
      <span className="font-semibold">{config.label}</span>
    </span>
  );
};

export default StatusPill;
