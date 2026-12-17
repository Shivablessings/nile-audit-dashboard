import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  UploadCloud,
  Mail,
  Sliders,
  Save,
  CheckCircle2,
  Users,
  Loader2,
  Plus,
  Trash2,
  Edit3,
  Phone,
  AtSign,
  Building2,
  UserPlus,
  BookOpen,
  History,
  AlertTriangle,
  Layers,
  CheckSquare
} from 'lucide-react';
import {
  Hotel,
  UserRoleConfig,
  StakeholderUser,
  HotelThreshold,
  IngestionFileEntry,
  EmailIngestionConfig,
  SkillReference,
  Observation,
  GroupPropertySummary
} from '../types';
import { SkillsReference } from './SkillsReference';
import { ActivityLogView } from './ActivityLogView';
import { StatusPill } from './StatusPill';
import { ReportUploadPanel } from './ReportUploadPanel';

const getLocalTodayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

type SettingsSubTab = 'ingestion' | 'rbac' | 'thresholds' | 'more';
type MoreToolTab = 'skills' | 'activity' | 'risks' | 'group' | 'signoff';

interface GovernanceSettingsViewProps {
  activeHotel: string;
  auditDate: string;
  onAuditDateChange?: (d: string) => void;
  onAuditCompleted?: () => void;
  hotels?: Hotel[];
  roles: UserRoleConfig[];
  activeRoleKey: string;
  onActiveRoleChange: (roleKey: string) => void;
  onRolesUpdated: () => void;
  canManageAdmin?: boolean;
  canEditThresholds?: boolean;
  canEditSkills?: boolean;
  skills?: SkillReference[];
  observations?: Observation[];
  groupProperties?: GroupPropertySummary[];
  onSkillUpdated?: () => void;
  onSelectHotel?: (hotelId: string) => void;
  onSelectObservation?: (obs: Observation) => void;
  initialSubTab?: SettingsSubTab;
  initialMoreTab?: MoreToolTab;
}

export const GovernanceSettingsView: React.FC<GovernanceSettingsViewProps> = ({
  activeHotel,
  auditDate,
  hotels = [],
  roles,
  activeRoleKey,
  onActiveRoleChange,
  onRolesUpdated,
  canManageAdmin = true,
  canEditThresholds = true,
  canEditSkills = false,
  skills = [],
  observations = [],
  groupProperties = [],
  onSkillUpdated,
  onSelectHotel,
  onSelectObservation,
  onAuditDateChange,
  onAuditCompleted,
  initialSubTab = 'ingestion',
  initialMoreTab = 'skills',
}) => {
  const todayIso = getLocalTodayIso();
  const [subTab, setSubTab] = useState<SettingsSubTab>(initialSubTab);
  const [moreTab, setMoreTab] = useState<MoreToolTab>(initialMoreTab);
  const [localAuditDate, setLocalAuditDate] = useState<string>(auditDate <= todayIso ? auditDate : todayIso);
  const effectiveAuditDate = (localAuditDate || auditDate) <= todayIso ? (localAuditDate || auditDate) : todayIso;
  const [ingestedFiles, setIngestedFiles] = useState<IngestionFileEntry[]>([]);
  const [emailConfig, setEmailConfig] = useState<EmailIngestionConfig>({
    imap_host: 'imap.nilehospitality.com',
    imap_port: 993,
    inbox_email: 'audit-reports@nilehospitality.com',
    sender_whitelist: '',
    auto_parse: 1,
    enabled: 1
  });

  // Detailed Stakeholder Users & HOD Directory
  const [stakeholders, setStakeholders] = useState<StakeholderUser[]>([]);
  const [userHotelFilter, setUserHotelFilter] = useState<string>('all');
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [uUsername, setUUsername] = useState('');
  const [uDisplayName, setUDisplayName] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRoleKey, setURoleKey] = useState('hod');
  const [uHotelScope, setUHotelScope] = useState('radisson-kandla');
  const [uMobile, setUMobile] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uActive, setUActive] = useState(true);

  // Hotel-Wise Thresholds State
  const targetHotel = activeHotel === 'all' ? (hotels[0]?.id || 'radisson-kandla') : activeHotel;  const [thresholdHotelId, setThresholdHotelId] = useState<string>(targetHotel);
  const [hotelThresholds, setHotelThresholds] = useState<HotelThreshold[]>([]);
  const [thresholdHotelInfo, setThresholdHotelInfo] = useState<{ name: string; state: string }>({ name: '', state: '' });
  const [showAddThreshold, setShowAddThreshold] = useState(false);
  const [newTKey, setNewTKey] = useState('');
  const [newTName, setNewTName] = useState('');
  const [newTVal, setNewTVal] = useState('');
  const [newTCat, setNewTCat] = useState('Operational Rules');
  const [newTDesc, setNewTDesc] = useState('');

  // Role contact inline edits
  const [roleContacts, setRoleContacts] = useState<Record<string, { user_name_default: string; mobile: string; email: string }>>({});

  const [runningAudit, setRunningAudit] = useState(false);
  const [runAuditMsg, setRunAuditMsg] = useState<{ text: string; isError: boolean } | null>(null);
  const [savingMsg, setSavingMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeRoleObj = roles.find((r) => r.role_key === activeRoleKey);

  useEffect(() => {
    setThresholdHotelId(targetHotel);
  }, [targetHotel]);

  useEffect(() => {
    setLocalAuditDate(auditDate <= todayIso ? auditDate : todayIso);
  }, [auditDate, todayIso]);

  useEffect(() => {
    const map: Record<string, { user_name_default: string; mobile: string; email: string }> = {};
    roles.forEach((r) => {
      map[r.role_key] = {
        user_name_default: r.user_name_default || '',
        mobile: r.mobile || '',
        email: r.email || ''
      };
    });
    setRoleContacts(map);
  }, [roles]);

  const loadData = () => {
    Promise.all([
      fetch(`/api/ingestion-files?hotel_id=${activeHotel}`).then((r) => r.json()),
      fetch('/api/email-ingestion-config').then((r) => r.json()),
      fetch(`/api/stakeholder-users?hotel_id=${userHotelFilter}`).then((r) => r.json())
    ])
      .then(([fData, eData, uData]) => {
        if (fData.files) setIngestedFiles(fData.files);
        if (eData.config) setEmailConfig(eData.config);
        if (uData.users) setStakeholders(uData.users);
      })
      .catch((err) => console.error('Error loading governance data:', err));
  };

  const loadHotelThresholds = (hid: string) => {
    fetch(`/api/hotel-thresholds?hotel_id=${encodeURIComponent(hid)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.thresholds) setHotelThresholds(data.thresholds);
        if (data.hotel) setThresholdHotelInfo({ name: data.hotel.name || hid, state: data.hotel.state || '' });
      })
      .catch((err) => console.error('Error loading hotel thresholds:', err));
  };

  useEffect(() => {
    loadData();
  }, [activeHotel, userHotelFilter]);

  useEffect(() => {
    if (thresholdHotelId) loadHotelThresholds(thresholdHotelId);
  }, [thresholdHotelId]);

  const flashMsg = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 4000);
    } else {
      setSavingMsg(msg);
      setTimeout(() => setSavingMsg(null), 3000);
    }
  };

  const handleToggleRoleRight = async (
    role: UserRoleConfig,
    field: 'can_view_all_hotels' | 'can_edit_skills' | 'can_approve_waivers' | 'can_execute_audit'
  ) => {
    const c = roleContacts[role.role_key];
    const payload = {
      role_key: role.role_key,
      can_view_all_hotels: field === 'can_view_all_hotels' ? (role.can_view_all_hotels ? 0 : 1) : role.can_view_all_hotels,
      can_edit_skills: field === 'can_edit_skills' ? (role.can_edit_skills ? 0 : 1) : role.can_edit_skills,
      can_approve_waivers: field === 'can_approve_waivers' ? (role.can_approve_waivers ? 0 : 1) : role.can_approve_waivers,
      can_execute_audit: field === 'can_execute_audit' ? (role.can_execute_audit ? 0 : 1) : role.can_execute_audit,
      user_name_default: c?.user_name_default ?? role.user_name_default,
      mobile: c?.mobile ?? role.mobile ?? '',
      email: c?.email ?? role.email ?? ''
    };
    const resp = await fetch('/api/update-role-rights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const res = await resp.json();
    if (resp.ok && res.success) {
      flashMsg(`Updated rights for ${role.role_title}`);
      onRolesUpdated();
    } else {
      flashMsg(res.error || 'Failed to update rights', true);
    }
  };

  const handleSaveRoleContact = async (role: UserRoleConfig) => {
    const c = roleContacts[role.role_key];
    const resp = await fetch('/api/update-role-rights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role_key: role.role_key,
        can_view_all_hotels: role.can_view_all_hotels,
        can_edit_skills: role.can_edit_skills,
        can_approve_waivers: role.can_approve_waivers,
        can_execute_audit: role.can_execute_audit,
        user_name_default: c?.user_name_default ?? role.user_name_default,
        mobile: c?.mobile ?? '',
        email: c?.email ?? ''
      })
    });
    const res = await resp.json();
    if (resp.ok && res.success) {
      flashMsg(`Saved contact info for ${role.role_title}`);
      onRolesUpdated();
    } else {
      flashMsg(res.error || 'Failed to save contact', true);
    }
  };

  const openAddUser = () => {
    setEditingUserId(null);
    setUUsername('');
    setUDisplayName('');
    setUPassword('Nile@2026');
    setURoleKey('hod');
    setUHotelScope(targetHotel);
    setUMobile('');
    setUEmail('');
    setUActive(true);
    setShowUserForm(true);
  };

  const openEditUser = (u: StakeholderUser) => {
    setEditingUserId(u.id);
    setUUsername(u.username);
    setUDisplayName(u.display_name);
    setUPassword('');
    setURoleKey(u.role_key);
    setUHotelScope(u.hotel_scope);
    setUMobile(u.mobile || '');
    setUEmail(u.email || '');
    setUActive(Boolean(u.is_active));
    setShowUserForm(true);
  };

  const handleSaveStakeholder = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/stakeholder-users/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editingUserId,
        username: uUsername,
        display_name: uDisplayName,
        password: uPassword,
        role_key: uRoleKey,
        hotel_scope: uHotelScope,
        mobile: uMobile,
        email: uEmail,
        is_active: uActive ? 1 : 0
      })
    });
    const res = await resp.json();
    if (resp.ok && res.success) {
      setShowUserForm(false);
      flashMsg(res.message);
      loadData();
    } else {
      flashMsg(res.error || 'Failed to save stakeholder user', true);
    }
  };

  const handleDeleteStakeholder = async (u: StakeholderUser) => {
    if (!window.confirm(`Remove user ${u.display_name} (${u.username})?`)) return;
    const resp = await fetch('/api/stakeholder-users/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: u.id })
    });
    const res = await resp.json();
    if (resp.ok && res.success) {
      flashMsg(res.message);
      loadData();
    } else {
      flashMsg(res.error || 'Delete failed', true);
    }
  };

  const handleSaveHotelThreshold = async (t: HotelThreshold) => {
    const resp = await fetch('/api/hotel-thresholds/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        hotel_id: thresholdHotelId,
        threshold_key: t.threshold_key,
        threshold_name: t.threshold_name,
        threshold_value: t.threshold_value,
        data_type: t.data_type,
        category: t.category,
        description: t.description || ''
      })
    });
    const res = await resp.json();
    if (resp.ok && res.success) {
      flashMsg(res.message);
      loadHotelThresholds(thresholdHotelId);
    } else {
      flashMsg(res.error || 'Failed to save threshold', true);
    }
  };

  const handleAddHotelThreshold = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = newTKey.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_') || newTName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const resp = await fetch('/api/hotel-thresholds/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        hotel_id: thresholdHotelId,
        threshold_key: cleanKey,
        threshold_name: newTName.trim(),
        threshold_value: newTVal.trim(),
        data_type: 'text',
        category: newTCat,
        description: newTDesc.trim()
      })
    });
    const res = await resp.json();
    if (resp.ok && res.success) {
      setShowAddThreshold(false);
      setNewTKey('');
      setNewTName('');
      setNewTVal('');
      setNewTDesc('');
      flashMsg(res.message);
      loadHotelThresholds(thresholdHotelId);
    } else {
      flashMsg(res.error || 'Failed to add threshold', true);
    }
  };

  const handleDeleteHotelThreshold = async (t: HotelThreshold) => {
    if (!window.confirm(`Delete threshold "${t.threshold_name}" for ${thresholdHotelInfo.name}?`)) return;
    const resp = await fetch('/api/hotel-thresholds/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: t.id })
    });
    const res = await resp.json();
    if (resp.ok && res.success) {
      flashMsg(res.message);
      loadHotelThresholds(thresholdHotelId);
    } else {
      flashMsg(res.error || 'Delete failed', true);
    }
  };

  const handleSaveEmailConfig = async () => {
    const resp = await fetch('/api/email-ingestion-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...emailConfig,
        user_name: activeRoleObj?.user_name_default || 'System Admin',
        user_role: activeRoleObj?.role_title || 'System Admin'
      })
    });
    const res = await resp.json();
    if (res.success) {
      flashMsg('Email-to-App ingestion configuration saved.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base lg:text-lg font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            Settings
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            4-Channel report ingestion, user rights, hotel thresholds, and More views (37 Skills, Activity Log, Risk Heatmap, Group Compare, Priority Queue)
          </p>
          {/* ── Ingestion Target: Hotel + Date Picker ── */}
          {subTab === 'ingestion' && (
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <div className="flex items-center gap-2 bg-slate-950 border border-amber-500/50 rounded-xl px-3 py-1.5 text-xs">
                <span className="text-amber-400 font-semibold">Audit Date:</span>
                <input
                  type="date"
                  aria-label="Settings Ingestion Audit Date"
                  max={todayIso}
                  value={effectiveAuditDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    if (val > todayIso) {
                      flashMsg(`Future audit date (${val}) is not allowed.`, true);
                      return;
                    }
                    setLocalAuditDate(val);
                    if (onAuditDateChange) onAuditDateChange(val);
                  }}
                  className="bg-transparent text-white font-mono focus:outline-none cursor-pointer"
                />
              </div>
              <span className="text-[11px] text-slate-500 font-mono">→ storage/{targetHotel}/{effectiveAuditDate}/raw_reports/</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => setSubTab('ingestion')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
              subTab === 'ingestion' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>4-Channel Ingestion</span>
          </button>
          {canManageAdmin && (
          <button
            onClick={() => setSubTab('rbac')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
              subTab === 'rbac' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Admin & User Rights</span>
          </button>
          )}
          {canEditThresholds && (
          <button
            onClick={() => setSubTab('thresholds')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
              subTab === 'thresholds' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Hotel-Wise Thresholds</span>
          </button>
          )}
          <button
            onClick={() => setSubTab('more')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
              subTab === 'more' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>More Views & Tools</span>
          </button>
        </div>
      </div>

      {savingMsg && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{savingMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-2.5 text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* SUB-TAB 1: 4-CHANNEL INGESTION & SERVER STORAGE */}
      {subTab === 'ingestion' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ReportUploadPanel
            hotelId={targetHotel}
            auditDate={effectiveAuditDate}
            todayIso={todayIso}
            uploadedBy={activeRoleObj?.user_name_default || 'Internal Auditor'}
            userRole={activeRoleObj?.role_title || 'Internal Auditor'}
            onUploadSuccess={() => loadData()}
            onSwitchAuditDate={(detectedDate) => {
              setLocalAuditDate(detectedDate);
              if (onAuditDateChange) onAuditDateChange(detectedDate);
            }}
          />

          {/* Channel 4: Email-to-App Config */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Mail className="w-4 h-4 text-sky-400" />
              Channel 4: Email-to-App Automated Ingestion
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="gov-imap-host" className="block text-slate-400 mb-1">IMAP Server Host</label>
                <input
                  id="gov-imap-host"
                  type="text"
                  value={emailConfig.imap_host}
                  onChange={(e) => setEmailConfig({ ...emailConfig, imap_host: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono"
                />
              </div>
              <div>
                <label htmlFor="gov-imap-port" className="block text-slate-400 mb-1">IMAP Port (SSL/TLS)</label>
                <input
                  id="gov-imap-port"
                  type="number"
                  value={emailConfig.imap_port}
                  onChange={(e) => setEmailConfig({ ...emailConfig, imap_port: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono"
                />
              </div>
            </div>

            <div className="text-xs">
              <label htmlFor="gov-inbox-email" className="block text-slate-400 mb-1">Dedicated Ingestion Inbox Address</label>
              <input
                id="gov-inbox-email"
                type="email"
                value={emailConfig.inbox_email}
                onChange={(e) => setEmailConfig({ ...emailConfig, inbox_email: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono"
              />
            </div>

            <div className="text-xs">
              <label htmlFor="gov-sender-whitelist" className="block text-slate-400 mb-1">Authorized Sender Whitelist (comma-separated)</label>
              <input
                id="gov-sender-whitelist"
                type="text"
                value={emailConfig.sender_whitelist}
                onChange={(e) => setEmailConfig({ ...emailConfig, sender_whitelist: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(emailConfig.enabled)}
                  onChange={(e) => setEmailConfig({ ...emailConfig, enabled: e.target.checked ? 1 : 0 })}
                />
                <span>Enable Automated Email Polling</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  onClick={async () => {
                    const resp = await fetch('/api/poll-email-inbox', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({})
                    });
                    const res = await resp.json();
                    flashMsg(res.success ? res.message : `Email Poll: ${res.error}`, !res.success);
                    if (res.success) loadData();
                  }}
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-semibold px-3 py-2 rounded-xl text-xs"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Poll Inbox Now</span>
                </button>
                <button
                  onClick={handleSaveEmailConfig}
                  className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Email Config</span>
                </button>
              </div>
            </div>
          </div>

          {/* Stored Ingestion Files Ledger */}
          <div className="lg:col-span-2 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Server Storage & Ingestion Queue Log ({ingestedFiles.length} files)
              </h3>
              <button
                disabled={runningAudit}
                onClick={async () => {
                  setRunningAudit(true);
                  setRunAuditMsg(null);
                  try {
                    const resp = await fetch('/api/run-audit', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        hotel_id: targetHotel,
                        date_start: effectiveAuditDate,
                        date_end: effectiveAuditDate,
                        mode: 'single',
                        scope_type: 'all'
                      })
                    });
                    const res = await resp.json();
                    const ok = resp.ok && res.success;
                    const msg = ok ? res.message : `Parser Error: ${res.error || `HTTP ${resp.status}`}`;
                    setRunAuditMsg({ text: msg, isError: !ok });
                    flashMsg(msg, !ok);
                    if (ok) {
                      loadData();
                      onAuditCompleted?.();
                    }
                  } catch (err) {
                    const msg = `Parser Error: ${err instanceof Error ? err.message : 'Network error'}`;
                    setRunAuditMsg({ text: msg, isError: true });
                    flashMsg(msg, true);
                  } finally {
                    setRunningAudit(false);
                  }
                }}
                className="px-3 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-50 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold flex items-center gap-1.5"
              >
                {runningAudit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {runningAudit ? 'Parsing & Running Audit...' : `Parse & Run Audit for ${targetHotel} (${effectiveAuditDate})`}
              </button>
            </div>
            {runAuditMsg && (
              <div className={`mx-4 mt-3 rounded-xl border p-3 text-xs font-mono ${runAuditMsg.isError ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'}`}>
                {runAuditMsg.text}
              </div>
            )}
            {ingestedFiles.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No files uploaded to server storage yet. Upload a report above to verify persistent storage.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] text-slate-400 uppercase">
                      <th className="py-2.5 px-4">Filename</th>
                      <th className="py-2.5 px-4">Hotel / Date</th>
                      <th className="py-2.5 px-4">Channel</th>
                      <th className="py-2.5 px-4">Size</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Uploaded By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {ingestedFiles.map((f) => (
                      <tr key={f.id} className="hover:bg-slate-800/40">
                        <td className="py-2.5 px-4 font-mono text-white font-semibold">{f.original_filename}</td>
                        <td className="py-2.5 px-4 text-slate-300 font-mono">{f.hotel_id} • {f.audit_date}</td>
                        <td className="py-2.5 px-4 uppercase text-[10px] font-bold text-sky-400">{f.channel}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-400">{(f.file_size_bytes / 1024).toFixed(1)} KB</td>
                        <td className="py-2.5 px-4 text-emerald-400 font-semibold">{f.status}</td>
                        <td className="py-2.5 px-4 text-slate-300">{f.uploaded_by}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: DETAILED ADMIN & USER RIGHTS CONTROL PANEL */}
      {subTab === 'rbac' && (
        <div className="space-y-6">
          {/* SECTION A: HOTEL-WISE STAKEHOLDER & HOD DIRECTORY (WITH MOBILE & EMAIL) */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-400" />
                  Hotel-Wise HOD & Stakeholder User Directory ({stakeholders.length})
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Assign exact HOD names, hotel property scope, login credentials, mobile numbers, and email addresses
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  aria-label="Filter Users by Hotel"
                  value={userHotelFilter}
                  onChange={(e) => setUserHotelFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-200 font-medium"
                >
                  <option value="all">All Properties</option>
                  {hotels.map((h) => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))}
                </select>
                {canManageAdmin && (
                  <button
                    onClick={openAddUser}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-all"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Stakeholder / HOD</span>
                  </button>
                )}
              </div>
            </div>

            {/* Add / Edit Stakeholder Form */}
            {showUserForm && canManageAdmin && (
              <form onSubmit={handleSaveStakeholder} className="p-5 bg-slate-950/80 border-b border-amber-500/30 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-400 uppercase tracking-wider">
                    {editingUserId ? 'Edit Stakeholder / HOD Account' : 'Create New Stakeholder / HOD Account'}
                  </span>
                  <button type="button" onClick={() => setShowUserForm(false)} className="text-slate-400 hover:text-white">
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Full Name / HOD Title *</label>
                    <input
                      type="text"
                      required
                      value={uDisplayName}
                      onChange={(e) => setUDisplayName(e.target.value)}
                      placeholder="e.g., Maulin Patel (FOM)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Login Username *</label>
                    <input
                      type="text"
                      required
                      disabled={Boolean(editingUserId)}
                      value={uUsername}
                      onChange={(e) => setUUsername(e.target.value)}
                      placeholder="e.g., fom_neemaya"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-mono disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">
                      {editingUserId ? 'Reset Password (optional)' : 'Password *'}
                    </label>
                    <input
                      type="password"
                      required={!editingUserId}
                      value={uPassword}
                      onChange={(e) => setUPassword(e.target.value)}
                      placeholder={editingUserId ? 'Leave blank to keep current' : 'Password'}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Role *</label>
                    <select
                      value={uRoleKey}
                      onChange={(e) => setURoleKey(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
                    >
                      {roles.map((r) => (
                        <option key={r.role_key} value={r.role_key}>{r.role_title}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Assigned Hotel *</label>
                    <select
                      value={uHotelScope}
                      onChange={(e) => setUHotelScope(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
                    >
                      <option value="all">All Nile Hotels (Corporate)</option>
                      {hotels.map((h) => (
                        <option key={h.id} value={h.id}>{h.name} ({h.state})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Mobile Number</label>
                    <input
                      type="text"
                      value={uMobile}
                      onChange={(e) => setUMobile(e.target.value)}
                      placeholder="+91-98765-00000"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Official Email</label>
                    <input
                      type="email"
                      value={uEmail}
                      onChange={(e) => setUEmail(e.target.value)}
                      placeholder="hod@nilehospitality.com"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-mono"
                    />
                  </div>
                  <div className="flex items-end justify-between gap-2 pb-1">
                    <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                      <input type="checkbox" checked={uActive} onChange={(e) => setUActive(e.target.checked)} />
                      <span>Active Account</span>
                    </label>
                    <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold">
                      {editingUserId ? 'Update User' : 'Create User'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase">
                    <th className="py-3 px-4">Stakeholder / HOD Name</th>
                    <th className="py-3 px-4">Role & Scope</th>
                    <th className="py-3 px-4">Assigned Hotel</th>
                    <th className="py-3 px-4">Mobile & Email</th>
                    <th className="py-3 px-4">Effective Rights</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {stakeholders.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="font-bold text-white flex items-center gap-2">
                          <span>{u.display_name}</span>
                          {!u.is_active && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">Inactive</span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">@{u.username}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-amber-300">{u.role_title || u.role_key}</div>
                        <div className="text-[10px] text-slate-400">{u.access_level || 'Property User'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[11px] text-slate-200">
                          <Building2 className="w-3 h-3 text-sky-400" />
                          {u.hotel_scope === 'all' ? 'All Nile Hotels' : (u.hotel_name || u.hotel_scope)}
                        </span>
                      </td>
                      <td className="py-3 px-4 space-y-0.5">
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-200">
                          <Phone className="w-3 h-3 text-emerald-400" />
                          <span>{u.mobile || '—'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-sky-300">
                          <AtSign className="w-3 h-3 text-sky-400" />
                          <span>{u.email || '—'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {u.can_view_all_hotels ? <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">All Hotels</span> : null}
                          {u.can_edit_skills ? <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30">Edit Skills</span> : null}
                          {u.can_approve_waivers ? <span className="px-1.5 py-0.5 rounded text-[10px] bg-sky-500/15 text-sky-300 border border-sky-500/30">Waivers</span> : null}
                          {u.can_execute_audit ? <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">Run Audit</span> : null}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {canManageAdmin && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => openEditUser(u)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-200 transition-colors"
                              title="Edit User"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteStakeholder(u)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500 hover:text-white text-rose-400 transition-colors"
                              title="Delete User"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION B: ROLE-LEVEL PERMISSIONS & DEFAULT CONTACT MATRIX */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">Stakeholder Role & User-Defined Rights Matrix</h3>
                <p className="text-xs text-slate-400">Toggle granular rights & default HOD contact details per role; changes persist immediately in SQLite</p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">Active Session Role:</span>
                <select
                  aria-label="Active Session Role"
                  value={activeRoleKey}
                  onChange={(e) => onActiveRoleChange(e.target.value)}
                  className="bg-slate-950 border border-amber-500/40 rounded-xl px-3 py-1.5 text-amber-400 font-semibold focus:outline-none"
                >
                  {roles.map((r) => (
                    <option key={r.role_key} value={r.role_key}>
                      {r.role_title} ({r.user_name_default})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase">
                    <th className="py-3 px-4">Stakeholder Role & Default Contact</th>
                    <th className="py-3 px-4">Access Scope</th>
                    <th className="py-3 px-4 text-center">All Hotels</th>
                    <th className="py-3 px-4 text-center">Edit Skills</th>
                    <th className="py-3 px-4 text-center">Approve Waivers</th>
                    <th className="py-3 px-4 text-center">Execute Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {roles.map((r) => {
                    const c = roleContacts[r.role_key] || { user_name_default: r.user_name_default, mobile: r.mobile || '', email: r.email || '' };
                    return (
                      <tr key={r.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4 space-y-1.5">
                          <div className="font-bold text-white">{r.role_title}</div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              value={c.user_name_default}
                              onChange={(e) => setRoleContacts((prev) => ({ ...prev, [r.role_key]: { ...c, user_name_default: e.target.value } }))}
                              placeholder="Default Name"
                              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-slate-200 w-36"
                            />
                            <input
                              type="text"
                              value={c.mobile}
                              onChange={(e) => setRoleContacts((prev) => ({ ...prev, [r.role_key]: { ...c, mobile: e.target.value } }))}
                              placeholder="Mobile"
                              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-200 w-32"
                            />
                            <input
                              type="email"
                              value={c.email}
                              onChange={(e) => setRoleContacts((prev) => ({ ...prev, [r.role_key]: { ...c, email: e.target.value } }))}
                              placeholder="Email"
                              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-200 w-44"
                            />
                            {canManageAdmin && (
                              <button
                                onClick={() => handleSaveRoleContact(r)}
                                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-amber-300 text-[10px] font-bold"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-300">{r.access_level}</td>
                        {(
                          [
                            'can_view_all_hotels',
                            'can_edit_skills',
                            'can_approve_waivers',
                            'can_execute_audit'
                          ] as const
                        ).map((field) => (
                          <td key={field} className="py-3 px-4 text-center">
                            <button
                              onClick={() => handleToggleRoleRight(r, field)}
                              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                                r[field]
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700'
                              }`}
                            >
                              {r[field] ? 'Allowed' : 'Restricted'}
                            </button>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: HOTEL-WISE & STATE-CALIBRATED THRESHOLDS */}
      {subTab === 'thresholds' && (
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                Hotel-Wise Tolerance & Statutory Thresholds
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure independent rules per hotel (even two hotels in the same state can have different thresholds). Rights-controlled.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5">
                <Building2 className="w-3.5 h-3.5 text-amber-400" />
                <select
                  aria-label="Select Property for Thresholds"
                  value={thresholdHotelId}
                  onChange={(e) => setThresholdHotelId(e.target.value)}
                  className="bg-transparent text-slate-100 font-semibold focus:outline-none"
                >
                  {hotels.map((h) => (
                    <option key={h.id} value={h.id} className="bg-slate-900">
                      {h.name} ({h.state})
                    </option>
                  ))}
                </select>
              </div>
              {thresholdHotelInfo.state && (
                <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 font-semibold">
                  State: {thresholdHotelInfo.state}
                </span>
              )}
              {canEditThresholds && (
                <button
                  onClick={() => setShowAddThreshold(!showAddThreshold)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Threshold</span>
                </button>
              )}
            </div>
          </div>

          {showAddThreshold && canEditThresholds && (
            <form onSubmit={handleAddHotelThreshold} className="rounded-xl bg-slate-950/80 border border-amber-500/40 p-4 space-y-3 text-xs">
              <div className="font-bold text-amber-400">
                Add New Threshold for {thresholdHotelInfo.name || thresholdHotelId}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={newTName}
                  onChange={(e) => setNewTName(e.target.value)}
                  placeholder="Threshold Name *"
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
                />
                <input
                  type="text"
                  value={newTKey}
                  onChange={(e) => setNewTKey(e.target.value)}
                  placeholder="Key (auto if blank)"
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-mono"
                />
                <input
                  type="text"
                  required
                  value={newTVal}
                  onChange={(e) => setNewTVal(e.target.value)}
                  placeholder="Value * (e.g., 150000 or 14:00)"
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-mono"
                />
                <select
                  value={newTCat}
                  onChange={(e) => setNewTCat(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
                >
                  <option value="Operational Rules">Operational Rules</option>
                  <option value="Financial Risk">Financial Risk</option>
                  <option value="Statutory Compliance">Statutory Compliance</option>
                  <option value="Statutory / Direct Tax">Statutory / Direct Tax</option>
                  <option value="State Regulation">State Regulation</option>
                </select>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newTDesc}
                  onChange={(e) => setNewTDesc(e.target.value)}
                  placeholder="Rule description / statutory reference..."
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold">
                  Save New Rule
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hotelThresholds.map((t) => (
              <div key={t.id} className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">{t.threshold_name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                      {t.category}
                    </span>
                    {canEditThresholds && (
                      <button
                        onClick={() => handleDeleteHotelThreshold(t)}
                        title="Delete threshold"
                        className="p-1 rounded-lg text-rose-400 hover:bg-rose-500/15"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">{t.description || `Key: ${t.threshold_key}`}</p>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    disabled={!canEditThresholds}
                    value={t.threshold_value}
                    onChange={(e) =>
                      setHotelThresholds((prev) =>
                        prev.map((item) =>
                          item.id === t.id ? { ...item, threshold_value: e.target.value } : item
                        )
                      )
                    }
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-100 font-mono disabled:opacity-60"
                  />
                  {canEditThresholds && (
                    <button
                      onClick={() => handleSaveHotelThreshold(t)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                    >
                      Save
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: MORE VIEWS & TOOLS (Moved inside Settings) */}
      {subTab === 'more' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 shadow-lg flex flex-wrap items-center gap-2 text-xs">
            {[
              { id: 'skills' as const, label: 'Master 37 Skills', icon: <BookOpen className="w-3.5 h-3.5" /> },
              { id: 'activity' as const, label: 'Activity Log', icon: <History className="w-3.5 h-3.5" /> },
              { id: 'risks' as const, label: 'Risk Heatmap', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
              { id: 'group' as const, label: 'Group Compare', icon: <Building2 className="w-3.5 h-3.5" /> },
              { id: 'signoff' as const, label: 'Priority Queue', icon: <CheckSquare className="w-3.5 h-3.5" /> },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setMoreTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
                  moreTab === item.id
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {moreTab === 'skills' && (
            <SkillsReference
              skills={skills}
              activeHotel={targetHotel}
              hotelName={hotels.find((h) => h.id === targetHotel)?.name || targetHotel}
              hotelState={hotels.find((h) => h.id === targetHotel)?.state || 'Gujarat'}
              canEditSkills={canEditSkills}
              onSkillUpdated={() => onSkillUpdated?.()}
            />
          )}

          {moreTab === 'activity' && <ActivityLogView activeHotel={activeHotel} />}

          {moreTab === 'risks' && (
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    Audit Risk Heatmap ({effectiveAuditDate})
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Live severity distribution across {observations.length} audit findings for {targetHotel}
                  </p>
                </div>
              </div>
              {observations.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                  No observations recorded for {effectiveAuditDate}. Select a completed audit date to inspect risk heatmap cells.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {observations.map((obs) => {
                    const rr = (obs.risk_rating || '').toUpperCase();
                    const tone =
                      rr.includes('HIGH') || rr.includes('CRITICAL')
                        ? 'border-rose-500/40 bg-rose-500/10'
                        : rr.includes('MEDIUM')
                          ? 'border-amber-500/40 bg-amber-500/10'
                          : 'border-emerald-500/30 bg-emerald-500/10';
                    return (
                      <button
                        key={obs.id}
                        type="button"
                        onClick={() => onSelectObservation?.(obs)}
                        className={`text-left p-3.5 rounded-xl border transition-all hover:scale-[1.01] ${tone}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-mono text-[11px] font-bold text-slate-300">#{obs.point_no}</span>
                          <StatusPill status={obs.resolution_status} riskRating={obs.risk_rating} className="text-[10px]" />
                        </div>
                        <div className="text-xs font-bold text-white line-clamp-1">{obs.parameter_name}</div>
                        <div className="text-[11px] text-slate-300 mt-1 line-clamp-2">{obs.discrepancy_summary}</div>
                        <div className="mt-2 text-xs font-mono font-bold text-amber-300">{obs.discrepancy_figure}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {moreTab === 'group' && (
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg overflow-hidden">
              {/* GROUP CONSOLIDATED HEADER */}
              <div className="p-5 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-amber-400" />
                    Group Head Office — Consolidated Property Comparison
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Side-by-side status distribution, variance, and audit state across all {groupProperties.length} Nile properties
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 font-mono">
                    <span className="w-1 h-1 rounded-full bg-emerald-400"></span> Compliant
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 font-mono">
                    <span className="w-1 h-1 rounded-full bg-rose-400"></span> Critical / High
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300 font-mono">
                    <span className="w-1 h-1 rounded-full bg-amber-400"></span> Pending / Review / Waived
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-800 text-[10px] text-slate-400 uppercase sticky top-0 z-10">
                      <th className="py-3 px-4 font-bold">Property</th>
                      <th className="py-3 px-4 font-bold text-right">Rooms</th>
                      <th className="py-3 px-4 font-bold text-right">Checks</th>
                      <th className="py-3 px-4 font-bold text-right">Critical / High</th>
                      <th className="py-3 px-4 font-bold text-right">Compliant</th>
                      <th className="py-3 px-4 font-bold text-right">Pending / Review</th>
                      <th className="py-3 px-4 font-bold text-right">Waived</th>
                      <th className="py-3 px-4 font-bold text-right">Total Variance</th>
                      <th className="py-3 px-4 font-bold text-right">Variance Rate</th>
                      <th className="py-3 px-4 font-bold">Last Audit</th>
                      <th className="py-3 px-4 font-bold text-right">Focus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {groupProperties.map((p) => {
                      const total = p.obs_count || 0;
                      const criticalHigh = p.critical_high_count || 0;
                      const compliant = p.compliant_count || 0;
                      const pendingReview = (p.pending_count || 0) + (p.review_count || 0);
                      const waived = p.waived_count || 0;
                      const variance = p.total_variance || 0;
                      const varianceRate = total > 0 ? ((variance / total) * 100).toFixed(1) : '0.0';
                      const consolidatedRate = Math.round((variance / Math.max(total, 1)) * 100) / 100;
                      const focus =
                        criticalHigh > 0
                          ? 'Immediate'
                          : pendingReview > 0
                            ? 'Monitor'
                            : total > 0 ? 'Stable' : 'No Data';
                      const focusClass =
                        focus === 'Immediate'
                          ? 'text-rose-400'
                          : focus === 'Monitor'
                            ? 'text-amber-400'
                            : 'text-emerald-400';
                      return (
                        <tr
                          key={p.hotel_id}
                          onClick={() => onSelectHotel?.(p.hotel_id)}
                          className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-4 font-bold text-white">{p.name}</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-300">{p.rooms_count}</td>
                          <td className="py-3 px-4 text-right font-mono text-white">{total}</td>
                          <td className={`py-3 px-4 text-right font-mono font-bold ${criticalHigh > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>{criticalHigh}</td>
                          <td className="py-3 px-4 text-right font-mono text-emerald-300">{compliant}</td>
                          <td className={`py-3 px-4 text-right font-mono ${pendingReview > 0 ? 'text-amber-400' : 'text-slate-400'}`}>{pendingReview}</td>
                          <td className="py-3 px-4 text-right font-mono text-purple-300">{waived}</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-amber-400">₹{variance.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-400">{varianceRate}%</td>
                          <td className="py-3 px-4 font-mono text-slate-300">{p.last_audit_date || '—'}</td>
                          <td className="py-3 px-4 text-right font-bold text-xs">{focus}</td>
                        </tr>
                      );
                    })}
                    {/* CONSOLIDATED TOTAL ROW */}
                    <tr className="bg-slate-950/90 border-t border-slate-700/60">
                      <td className="py-3 px-4 font-bold text-slate-400 uppercase tracking-wider text-[10px]">Group Total</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-400">
                        {groupProperties.reduce((s, p) => s + (p.rooms_count || 0), 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-white">
                        {groupProperties.reduce((s, p) => s + (p.obs_count || 0), 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-400">
                        {groupProperties.reduce((s, p) => s + (p.critical_high_count || 0), 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-300">
                        {groupProperties.reduce((s, p) => s + (p.compliant_count || 0), 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-amber-400">
                        {groupProperties.reduce((s, p) => s + ((p.pending_count || 0) + (p.review_count || 0)), 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-purple-300">
                        {groupProperties.reduce((s, p) => s + (p.waived_count || 0), 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-400">
                        ₹{groupProperties.reduce((s, p) => s + (p.total_variance || 0), 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-400">—</td>
                      <td className="py-3 px-4 font-mono text-slate-400">—</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-400">—</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* PROPERTY DETAIL LEGEND */}
              <div className="p-5 border-t border-slate-800/60 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {groupProperties.map((p) => (
                  <div key={p.hotel_id} className="rounded-xl bg-slate-950/60 border border-slate-800 p-3 hover:border-slate-600/50 transition-colors cursor-pointer" onClick={() => onSelectHotel?.(p.hotel_id)}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-white">{p.name}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${p.critical_high_count > 0 ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'}`}>
                        {p.critical_high_count > 0 ? 'ATTENTION' : 'OK'}
                      </span>
                    </div>
                    <div className="space-y-1 text-slate-300">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Checks</span>
                        <span className="font-mono">{p.obs_count}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Variance</span>
                        <span className="font-mono text-amber-400">₹{(p.total_variance || 0).toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Last Audit</span>
                        <span className="font-mono">{p.last_audit_date || '—'}</span>
                      </div>
                      {p.special_regulations && (
                        <div className="mt-1.5 pt-1.5 border-t border-slate-800/40">
                          <span className="block text-[9px] font-bold text-amber-400 uppercase mb-0.5">State Law</span>
                          <span className="text-slate-400 leading-tight">{p.special_regulations}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {moreTab === 'signoff' && (
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg overflow-hidden">
              <div className="p-5 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-amber-400" />
                  Priority Action & Sign-Off Queue ({effectiveAuditDate})
                </h3>
              </div>
              <div className="divide-y divide-slate-800/60">
                {observations.filter((o) => o.risk_rating !== 'COMPLIANT' && o.risk_rating !== 'LOW RISK').length === 0 ? (
                  <div className="p-8 text-center text-xs text-emerald-300">
                    All observations for {effectiveAuditDate} are Compliant / Verified OK.
                  </div>
                ) : (
                  observations
                    .filter((o) => o.risk_rating !== 'COMPLIANT' && o.risk_rating !== 'LOW RISK')
                    .map((obs) => (
                      <div
                        key={obs.id}
                        onClick={() => onSelectObservation?.(obs)}
                        className="p-4 hover:bg-slate-800/40 cursor-pointer flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-bold text-white">#{obs.point_no} — {obs.parameter_name}</div>
                          <div className="text-slate-400 mt-0.5">{obs.discrepancy_summary}</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-rose-300">{obs.discrepancy_figure}</span>
                          <StatusPill status={obs.resolution_status} riskRating={obs.risk_rating} />
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
