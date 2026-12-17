export interface Hotel {
  id: string;
  name: string;
  brand: string;
  city: string;
  state: string;
  pms: string;
  pos: string;
  backoffice: string;
  rooms_count: number;
  special_regulations?: string;
  active: number;
}

export interface AuditMaster {
  id?: number;
  hotel_id?: string;
  audit_date?: string;
  period_label?: string;
  total_checks: number;
  checks_compliant: number;
  checks_warning: number;
  checks_critical: number;
  total_leakage: number;
  status: string;
}

export interface ActionLogEntry {
  id: number;
  observation_id: number;
  hotel_id: string;
  audit_date: string;
  user_role: string;
  user_name: string;
  action_type: string;
  remarks: string;
  resolution_status: string;
  created_at: string;
}

export interface Observation {
  id: number;
  hotel_id: string;
  audit_date: string;
  point_no: number;
  parameter_name: string;
  discrepancy_figure: string;
  discrepancy_summary: string;
  guidelines_popover: string;
  report_ref_popover: string;
  trx_codes_popover: string;
  leakage_amount: number;
  leakage_text: string;
  risk_rating: 'CRITICAL RISK' | 'HIGH RISK' | 'WARNING' | 'COMPLIANT' | string;
  recommendation: string;
  drilldown_sheet_key: string;
  responsible_hod: string;
  action_remarks: string;
  resolution_status: string;
  updated_at: string;
  sample_size?: string | number;
}

export interface SkillReference {
  id: number;
  hotel_id: string;
  check_no: number;
  category: string;
  module_name: string;
  department: string;
  primary_report_ref: string;
  pms_pos_codes: string;
  audit_protocol: string;
  calculation_formula: string;
  statutory_mandate: string;
  pbc_handling: string;
  default_status: string;
}

export interface SheetMeta {
  sheet_key: string;
  sheet_title: string;
  category: string;
  summary_metric: string;
  record_count: number;
}

export interface WorkingSheetDetail {
  id?: number;
  hotel_id?: string;
  audit_date?: string;
  sheet_key: string;
  sheet_title: string;
  category: string;
  summary_metric: string;
  headers: string[];
  rows: (string | number)[][];
}

export interface AuditRun {
  id: number;
  hotel_id: string;
  audit_date_start: string;
  audit_date_end: string;
  run_mode: string;
  scope_type: string;
  selected_parameters?: string;
  source_path?: string;
  status: string;
  total_observations_found: number;
  total_leakage_found: number;
  summary_findings?: string;
  executed_by: string;
  created_at: string;
}

export interface ActivityLogEntry {
  id: number;
  hotel_id: string;
  user_name: string;
  user_role: string;
  action_type: string;
  target_entity: string;
  before_value?: string;
  after_value?: string;
  details?: string;
  created_at: string;
}

export type PeriodMode = 'single' | 'range' | 'month';

export interface BentoWidgetVisibility {
  kpis: boolean;
  departmentBreakdown: boolean;
  riskMatrix: boolean;
  priorityCards: boolean;
}

export interface UserRoleConfig {
  id: number;
  role_key: string;
  role_title: string;
  user_name_default: string;
  access_level: string;
  can_view_all_hotels: number;
  can_edit_skills: number;
  can_approve_waivers: number;
  can_execute_audit: number;
  description?: string;
  mobile?: string;
  email?: string;
}

export interface StakeholderUser {
  id: number;
  username: string;
  display_name: string;
  role_key: string;
  role_title?: string;
  access_level?: string;
  hotel_scope: string;
  hotel_name?: string;
  hotel_state?: string;
  mobile?: string;
  email?: string;
  is_active: number;
  can_view_all_hotels?: number;
  can_edit_skills?: number;
  can_approve_waivers?: number;
  can_execute_audit?: number;
  created_at?: string;
  updated_at?: string;
}

export interface HotelThreshold {
  id: number;
  hotel_id: string;
  threshold_key: string;
  threshold_name: string;
  threshold_value: string;
  data_type: string;
  category: string;
  description?: string;
  updated_by?: string;
  updated_at?: string;
}

export interface SystemSetting {
  id: number;
  setting_key: string;
  setting_category: string;
  setting_name: string;
  setting_value: string;
  data_type: string;
  description?: string;
  updated_at?: string;
}

export interface IngestionFileEntry {
  id: number;
  hotel_id: string;
  audit_date: string;
  channel: string;
  original_filename: string;
  stored_path: string;
  file_size_bytes: number;
  status: string;
  uploaded_by: string;
  created_at: string;
}

export interface EmailIngestionConfig {
  id?: number;
  hotel_id?: string;
  imap_host: string;
  imap_port: number;
  inbox_email: string;
  sender_whitelist: string;
  auto_parse: number;
  enabled: number;
  updated_at?: string;
}

export interface GroupPropertySummary {
  hotel_id: string;
  name: string;
  brand: string;
  city: string;
  state: string;
  pms: string;
  pos: string;
  rooms_count: number;
  special_regulations?: string;
  obs_count: number;
  compliant_count: number;
  critical_high_count: number;
  pending_count: number;
  review_count: number;
  waived_count: number;
  total_variance: number;
  last_audit_date?: string;
  consolidated_variance_rate?: number;
}

export interface AuthUser {
  username: string;
  display_name: string;
  role_key: string;
  role_title: string;
  hotel_scope: string;
  can_view_all_hotels: boolean;
  can_edit_skills: boolean;
  can_approve_waivers: boolean;
  can_execute_audit: boolean;
}
