import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  FileText,
  Calculator,
  Scale,
  Code2,
  AlertCircle,
  Edit3,
  Save,
  Plus,
  Trash2,
  Building2
} from 'lucide-react';
import { SkillReference } from '../types';

interface SkillsReferenceProps {
  skills: SkillReference[];
  activeHotel?: string;
  hotelName?: string;
  hotelState?: string;
  canEditSkills?: boolean;
  onSkillUpdated?: () => void;
}

export const SkillsReference: React.FC<SkillsReferenceProps> = ({
  skills,
  activeHotel = 'radisson-kandla',
  hotelName = 'Radisson Blu Resort & Spa Kandla',
  hotelState = 'Gujarat',
  canEditSkills = false,
  onSkillUpdated
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [expandedId, setExpandedId] = useState<number | null>(1);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [editModuleName, setEditModuleName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editReportRef, setEditReportRef] = useState('');
  const [editCodes, setEditCodes] = useState('');
  const [editProtocol, setEditProtocol] = useState('');
  const [editFormula, setEditFormula] = useState('');
  const [editMandate, setEditMandate] = useState('');
  const [savingSkill, setSavingSkill] = useState(false);

  // Add new skill form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newModuleName, setNewModuleName] = useState('');
  const [newCategory, setNewCategory] = useState('PART 1');
  const [newDepartment, setNewDepartment] = useState('Front Office');
  const [newReportRef, setNewReportRef] = useState('PMS Daily Report');
  const [newCodes, setNewCodes] = useState('');
  const [newProtocol, setNewProtocol] = useState('');
  const [newFormula, setNewFormula] = useState('');
  const [newMandate, setNewMandate] = useState('ICAI / USALI & Property SOP');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const startEdit = (s: SkillReference) => {
    setEditingId(s.id);
    setEditModuleName(s.module_name);
    setEditCategory(s.category);
    setEditDepartment(s.department);
    setEditReportRef(s.primary_report_ref);
    setEditCodes(s.pms_pos_codes);
    setEditProtocol(s.audit_protocol);
    setEditFormula(s.calculation_formula);
    setEditMandate(s.statutory_mandate);
  };

  const handleSaveSkill = async (s: SkillReference) => {
    setSavingSkill(true);
    try {
      const resp = await fetch('/api/update-skill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: s.id,
          module_name: editModuleName,
          category: editCategory,
          department: editDepartment,
          primary_report_ref: editReportRef,
          pms_pos_codes: editCodes,
          audit_protocol: editProtocol,
          calculation_formula: editFormula,
          statutory_mandate: editMandate,
          default_status: s.default_status
        })
      });
      const res = await resp.json();
      if (resp.ok && res.success) {
        setEditingId(null);
        setFeedbackMsg(`Updated #${s.check_no} for ${hotelName}`);
        setTimeout(() => setFeedbackMsg(null), 3000);
        onSkillUpdated?.();
      } else {
        setFeedbackMsg(res.error || 'Failed to update skill');
      }
    } finally {
      setSavingSkill(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModuleName.trim()) return;
    setSavingSkill(true);
    try {
      const resp = await fetch('/api/add-skill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotel_id: activeHotel,
          module_name: newModuleName.trim(),
          category: newCategory.trim() || 'PART 1',
          department: newDepartment.trim() || 'Front Office',
          primary_report_ref: newReportRef.trim() || 'PMS Daily Report',
          pms_pos_codes: newCodes.trim() || 'Custom Trx',
          audit_protocol: newProtocol.trim() || '1. Verify source report.\n2. Cross-check against PMS postings.',
          calculation_formula: newFormula.trim() || 'Variance = Expected - Actual',
          statutory_mandate: newMandate.trim() || 'Property SOP'
        })
      });
      const res = await resp.json();
      if (resp.ok && res.success) {
        setShowAddForm(false);
        setNewModuleName('');
        setNewCodes('');
        setNewProtocol('');
        setNewFormula('');
        setFeedbackMsg(res.message || 'Skill added');
        setTimeout(() => setFeedbackMsg(null), 3000);
        onSkillUpdated?.();
      } else {
        setFeedbackMsg(res.error || 'Failed to add skill');
      }
    } finally {
      setSavingSkill(false);
    }
  };

  const handleDeleteSkill = async (s: SkillReference) => {
    if (!window.confirm(`Delete audit skill #${s.check_no} (${s.module_name}) for ${hotelName}?`)) return;
    const resp = await fetch('/api/delete-skill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: s.id })
    });
    const res = await resp.json();
    if (resp.ok && res.success) {
      setFeedbackMsg(`Deleted #${s.check_no} (${s.module_name}) from ${hotelName}`);
      setTimeout(() => setFeedbackMsg(null), 3000);
      onSkillUpdated?.();
    } else {
      setFeedbackMsg(res.error || 'Delete failed');
    }
  };

  // Categories extraction
  const categories = useMemo(() => {
    const set = new Set<string>();
    skills.forEach(s => set.add(s.category));
    return Array.from(set);
  }, [skills]);

  // Filter skills
  const filteredSkills = useMemo(() => {
    return skills.filter(s => {
      const matchesSearch =
        s.module_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.audit_protocol.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.pms_pos_codes.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.primary_report_ref.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCat = selectedCategory === 'ALL' || s.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [skills, searchQuery, selectedCategory]);

  const toggleExpand = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="space-y-5">
      {/* HEADER & FILTER BAR */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base lg:text-lg font-bold text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-400" />
                Master {skills.length} Audit Skills & Standards Encyclopedia
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                <Building2 className="w-3 h-3" />
                {hotelName} • {hotelState}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Hotel-specific & state-calibrated ICAI Technical Guide & USALI 11th/12th Edition SOPs (Editable, Addable & Deletable per Property)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search module name, Trx code or formula..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none transition-colors"
              />
            </div>

            {canEditSkills && (
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Audit Skill</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-800">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedCategory === 'ALL'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            All {skills.length} Parameters
          </button>
          {categories.map((cat, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat.split(':')[0]} ({skills.filter(s => s.category === cat).length})
            </button>
          ))}
        </div>
      </div>

      {feedbackMsg && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-300 font-medium">
          {feedbackMsg}
        </div>
      )}

      {/* ADD NEW HOTEL-SPECIFIC SKILL FORM */}
      {showAddForm && canEditSkills && (
        <form onSubmit={handleAddSkill} className="rounded-2xl bg-slate-900 border border-amber-500/40 p-5 shadow-xl space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-amber-400">
              Add New Property-Specific Audit Skill ({hotelName} • {hotelState})
            </h3>
            <button type="button" onClick={() => setShowAddForm(false)} className="text-slate-400 hover:text-white">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Module / Check Name *</label>
              <input
                type="text"
                required
                value={newModuleName}
                onChange={(e) => setNewModuleName(e.target.value)}
                placeholder="e.g., Uttarakhand Excise Liquor Reconciliation"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Department</label>
              <input
                type="text"
                value={newDepartment}
                onChange={(e) => setNewDepartment(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Category</label>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Primary Report Reference</label>
              <input
                type="text"
                value={newReportRef}
                onChange={(e) => setNewReportRef(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">PMS / POS Trx Codes</label>
              <input
                type="text"
                value={newCodes}
                onChange={(e) => setNewCodes(e.target.value)}
                placeholder="e.g., Trx 2010, POS Bar"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Statutory / State Mandate</label>
              <input
                type="text"
                value={newMandate}
                onChange={(e) => setNewMandate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Step-by-Step Audit Protocol</label>
              <textarea
                rows={3}
                value={newProtocol}
                onChange={(e) => setNewProtocol(e.target.value)}
                placeholder="1. Extract daily report..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 font-mono text-[11px] text-slate-100"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Calculation & Assertion Formula</label>
              <textarea
                rows={3}
                value={newFormula}
                onChange={(e) => setNewFormula(e.target.value)}
                placeholder="Expected - Actual == 0"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 font-mono text-[11px] text-amber-300"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddForm(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={savingSkill} className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold">
              {savingSkill ? 'Creating...' : 'Create Skill for This Hotel'}
            </button>
          </div>
        </form>
      )}

      {/* SKILLS ACCORDION CARDS */}
      <div className="space-y-3.5">
        {filteredSkills.map((skill) => {
          const isExpanded = expandedId === skill.id;

          return (
            <div
              key={skill.id}
              className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                isExpanded
                  ? 'bg-slate-900 border-amber-500/40 shadow-xl'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Card Header */}
              <div
                onClick={() => toggleExpand(skill.id)}
                className="p-4 cursor-pointer flex items-center justify-between gap-4 select-none"
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                    #{skill.check_no < 10 ? `0${skill.check_no}` : skill.check_no}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white truncate">
                        {skill.module_name}
                      </h3>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800 shrink-0">
                        {skill.category.split(':')[0]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {skill.department} • Ref: {skill.primary_report_ref.split('&')[0]}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline-block text-[11px] font-mono text-slate-400 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                    {skill.pms_pos_codes.split('|')[1]?.trim() || skill.pms_pos_codes.slice(0, 25)}
                  </span>
                  {canEditSkills && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSkill(skill);
                      }}
                      title="Delete this hotel-specific skill"
                      aria-label={`Delete ${skill.module_name}`}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    aria-label={isExpanded ? `Collapse ${skill.module_name}` : `Expand ${skill.module_name}`}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Card Body */}
              {isExpanded && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-800/80 space-y-4 text-xs text-slate-300">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                        <FileText className="w-3 h-3 text-sky-400" /> Primary Report Reference:
                      </span>
                      <p className="mt-1 font-mono text-slate-200">{skill.primary_report_ref}</p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                        <Code2 className="w-3 h-3 text-amber-400" /> PMS / POS Source & Trx Codes:
                      </span>
                      <p className="mt-1 font-mono text-slate-200">{skill.pms_pos_codes}</p>
                    </div>
                  </div>

                  {/* Step-by-Step Protocol */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        Step-by-Step Audit Execution Protocol:
                      </h4>
                      {canEditSkills && editingId !== skill.id && (
                        <button
                          onClick={() => startEdit(skill)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-semibold"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit Hotel Skill</span>
                        </button>
                      )}
                    </div>
                    {editingId === skill.id ? (
                      <div className="space-y-3 bg-slate-950/90 p-4 rounded-xl border border-amber-500/40">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={editModuleName}
                            onChange={(e) => setEditModuleName(e.target.value)}
                            placeholder="Module Name"
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white font-semibold"
                          />
                          <input
                            type="text"
                            value={editDepartment}
                            onChange={(e) => setEditDepartment(e.target.value)}
                            placeholder="Department"
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200"
                          />
                          <input
                            type="text"
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            placeholder="Category"
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={editReportRef}
                            onChange={(e) => setEditReportRef(e.target.value)}
                            placeholder="Primary Report Ref"
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-[11px] text-slate-200"
                          />
                          <input
                            type="text"
                            value={editCodes}
                            onChange={(e) => setEditCodes(e.target.value)}
                            placeholder="PMS / POS Trx Codes"
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-[11px] text-slate-200"
                          />
                        </div>
                        <textarea
                          rows={4}
                          value={editProtocol}
                          onChange={(e) => setEditProtocol(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono text-[11px] text-slate-200"
                        />
                        <input
                          type="text"
                          value={editFormula}
                          onChange={(e) => setEditFormula(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-[11px] text-amber-300"
                        />
                        <input
                          type="text"
                          value={editMandate}
                          onChange={(e) => setEditMandate(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200"
                        />
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleSaveSkill(skill)}
                            disabled={savingSkill}
                            className="flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs"
                          >
                            <Save className="w-3 h-3" />
                            <span>{savingSkill ? 'Saving...' : 'Save Skill'}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800/80 font-mono text-[11px] leading-relaxed text-slate-300 whitespace-pre-line">
                        {skill.audit_protocol}
                      </div>
                    )}
                  </div>

                  {/* Mathematical Formula */}
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5 mb-2">
                      <Calculator className="w-3.5 h-3.5 text-amber-400" />
                      Mathematical Calculation & Reconciled Assertion:
                    </h4>
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 font-mono text-[11px] text-amber-300 whitespace-pre-line">
                      {skill.calculation_formula}
                    </div>
                  </div>

                  {/* Statutory Mandate & Scope Limitation */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800/60">
                      <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mb-1">
                        <Scale className="w-3 h-3 text-emerald-400" /> Statutory & Industry Mandate:
                      </span>
                      <p className="text-slate-300 text-[11px]">{skill.statutory_mandate}</p>
                    </div>
                    <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800/60">
                      <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mb-1">
                        <AlertCircle className="w-3 h-3 text-rose-400" /> Evidence Lineage & Scope Limitation:
                      </span>
                      <p className="text-slate-300 text-[11px]">{skill.pbc_handling}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
