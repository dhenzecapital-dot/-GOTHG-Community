import { useMemo, useState, type FormEvent } from 'react';
import {
  Bot,
  CheckCircle2,
  Copy,
  Edit3,
  FolderKanban,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { PROGRAM_DIVISIONS } from '../shared/constants';
import { AI_DEVELOPMENT_PROGRAM_CATEGORIES, SDG_GOALS } from '../shared/sdgCatalog';

interface AdminSdgWorkspaceProps {
  programs: any[];
  hasPerm: (key: string) => boolean;
  onRefresh: () => void;
  onAlert: (alert: { type: 'success' | 'error'; text: string } | null) => void;
  onOpenProjectBoard: (programId: number) => void;
}

const SECTORS = [
  'Faith & Ministry',
  'Community Development',
  'Education',
  'Healthcare & Wellness',
  'Livelihood & Enterprise',
  'Environment & Energy',
  'Media & Governance',
  'AI & Digital Innovation',
] as const;

const EMPTY_FORM = {
  id: 0,
  title: '',
  divisionId: 2,
  secondaryDivisions: [] as number[],
  primarySdg: 1,
  sdgNumbers: [1] as number[],
  sdgTargets: '',
  sectorCategory: 'Community Development',
  isAiInnovation: false,
  aiCategory: '',
  executiveSummary: '',
  description: '',
  objectives: '',
  targetBeneficiaries: '',
  geographicCoverage: 'Local Community & Philippine Chapters',
  communityNeeds: '',
  potentialPartners: '',
  estimatedBudgetPhp: '150000',
  proposedFundingSources: 'General Stewardship',
  implementationTimeline: '12 Months',
  expectedOutputs: '',
  expectedOutcomes: '',
  impactIndicators: '',
  meFramework: '',
  sustainabilityStrategy: '',
  riskAssessment: '',
  requiredApprovals: 'Division Director, Program Director, Executive Director',
  fundingEligibilityStatus: 'Eligibility Pending Review',
  imageUrl: '',
  projectLocation: 'Philippine Community Chapters (Site Scoping Pending)',
  projectDuration: '12–24 Months (Indicative)',
  indicativeBudgetLabel: 'Pending formal grant scoping (PHP)',
  projectReadiness: 'Concept & Scoping Stage',
  developmentProblem: '',
  proposedSolution: '',
  proposedActivities: '',
  potentialFundingThemes: '',
  partnershipOpportunities: '',
  isSdgPortfolio: false,
  isAdditionalInitiative: false,
};

function parseJsonArray<T>(raw: unknown, fallback: T[] = []): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function AdminSdgWorkspace({
  programs,
  hasPerm,
  onRefresh,
  onAlert,
  onOpenProjectBoard,
}: AdminSdgWorkspaceProps) {
  const [search, setSearch] = useState('');
  const [sdgFilter, setSdgFilter] = useState<number>(0);
  const [divFilter, setDivFilter] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [aiOnly, setAiOnly] = useState<boolean>(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return programs.filter((p) => {
      if (sdgFilter !== 0) {
        const nums = parseJsonArray<number>(p.sdg_numbers_json, []);
        if (Number(p.primary_sdg) !== sdgFilter && !nums.includes(sdgFilter)) return false;
      }
      if (divFilter !== 0 && Number(p.division_id) !== divFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (aiOnly && !p.is_ai_innovation) return false;
      if (q) {
        const hay = `${p.program_code} ${p.title} ${p.description} ${p.ai_category || ''} ${p.sector_category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [programs, search, sdgFilter, divFilter, statusFilter, aiOnly]);

  const counts = useMemo(() => {
    const templates = programs.filter((p) => p.is_template === 1 || p.status === 'Template (Pending Review)').length;
    const published = programs.filter((p) => p.is_public === 1 && (p.is_sdg_portfolio === 1 || ['Approved', 'Active', 'Completed'].includes(p.status))).length;
    const aiTracks = programs.filter((p) => Boolean(p.is_ai_innovation)).length;
    return { total: programs.length, templates, published, aiTracks };
  }, [programs]);

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (p: any) => {
    setForm({
      id: p.id,
      title: p.title || '',
      divisionId: Number(p.division_id || 2),
      secondaryDivisions: parseJsonArray<number>(p.secondary_divisions_json, []),
      primarySdg: Number(p.primary_sdg || 1),
      sdgNumbers: parseJsonArray<number>(p.sdg_numbers_json, [Number(p.primary_sdg || 1)]),
      sdgTargets: parseJsonArray<string>(p.sdg_targets_json, []).join('\n'),
      sectorCategory: p.sector_category || 'Community Development',
      isAiInnovation: Boolean(p.is_ai_innovation),
      aiCategory: p.ai_category || '',
      executiveSummary: p.executive_summary || '',
      description: p.description || '',
      objectives: p.objectives || '',
      targetBeneficiaries: p.target_beneficiaries || '',
      geographicCoverage: p.geographic_coverage || 'Local Community & Philippine Chapters',
      communityNeeds: p.community_needs || '',
      potentialPartners: p.potential_partners || '',
      estimatedBudgetPhp: String(p.estimated_budget_php ?? p.budget_php ?? 0),
      proposedFundingSources: p.proposed_funding_sources || p.funding_source || '',
      implementationTimeline: p.implementation_timeline || '12 Months',
      expectedOutputs: p.expected_outputs || '',
      expectedOutcomes: p.expected_outcomes || '',
      impactIndicators: p.impact_indicators || p.performance_indicator || '',
      meFramework: p.me_framework || '',
      sustainabilityStrategy: p.sustainability_strategy || '',
      riskAssessment: p.risk_assessment || '',
      requiredApprovals: p.required_approvals || 'Division Director, Program Director, Executive Director',
      fundingEligibilityStatus: p.funding_eligibility_status || 'Eligibility Pending Review',
      imageUrl: p.image_url || '',
      projectLocation: p.project_location || p.geographic_coverage || '',
      projectDuration: p.project_duration || p.implementation_timeline || '',
      indicativeBudgetLabel: p.indicative_budget_label || 'Pending formal grant scoping (PHP)',
      projectReadiness: p.project_readiness || 'Concept & Scoping Stage',
      developmentProblem: p.development_problem || p.community_needs || '',
      proposedSolution: p.proposed_solution || '',
      proposedActivities: parseJsonArray<string>(p.proposed_activities, []).join('\n'),
      potentialFundingThemes: parseJsonArray<string>(p.potential_funding_themes, []).join(', '),
      partnershipOpportunities: parseJsonArray<string>(p.partnership_opportunities, []).join('\n'),
      isSdgPortfolio: Boolean(p.is_sdg_portfolio),
      isAdditionalInitiative: Boolean(p.is_additional_initiative),
    });
    setModalOpen(true);
  };

  const handleImageFileUpload = async (file: File) => {
    if (!form.id) return;
    setUploadingImg(true);
    onAlert(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{ imageUrl: string }>(`/api/programs/${form.id}/image`, {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          base64Content: dataUrl,
        }),
      });
      setForm((prev) => ({ ...prev, imageUrl: res.imageUrl }));
      onAlert({ type: 'success', text: 'Program cover image uploaded successfully.' });
      onRefresh();
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProgram = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    onAlert(null);
    try {
      const payload = {
        ...form,
        estimatedBudgetPhp: Number(form.estimatedBudgetPhp || 0),
        budgetPhp: Number(form.estimatedBudgetPhp || 0),
        sdgTargets: form.sdgTargets
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        sdgNumbers: Array.from(new Set([form.primarySdg, ...form.sdgNumbers])),
      };
      if (form.id) {
        await apiFetch(`/api/programs/${form.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        onAlert({ type: 'success', text: 'Program updated with all 24 SDG governance fields.' });
      } else {
        await apiFetch('/api/programs', { method: 'POST', body: JSON.stringify(payload) });
        onAlert({ type: 'success', text: 'New SDG program created in Pending Approval status (not public until approved).' });
      }
      setModalOpen(false);
      onRefresh();
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (p: any) => {
    onAlert(null);
    try {
      const res = await apiFetch<{ programCode: string }>(`/api/programs/${p.id}/duplicate`, { method: 'POST' });
      onAlert({ type: 'success', text: `Duplicated as editable Draft operational program (${res.programCode}).` });
      onRefresh();
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    }
  };

  const handleStatusChange = async (p: any, status: string, isPublic?: boolean) => {
    onAlert(null);
    try {
      await apiFetch(`/api/programs/${p.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, isPublic }),
      });
      onAlert({
        type: 'success',
        text: isPublic
          ? `"${p.title}" approved and published to the public /programs catalog.`
          : `"${p.title}" status updated to ${status}.`,
      });
      onRefresh();
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary Strip */}
      <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6B2B]">
              17 UN SDGs · 6 Divisions · 24-Field Governance Schema
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0C2D58]">
              SDG Program &amp; AI Innovation Catalog
            </h2>
          </div>
          {hasPerm('programs.create') && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Create 24-Field SDG Program
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-[#0C2D58]/10 pt-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-[#0C2D58]/65">Total Catalog Records</p>
            <p className="font-mono text-xl font-semibold text-[#0C2D58] tabular-nums">{counts.total}</p>
          </div>
          <div>
            <p className="text-xs text-[#0C2D58]/65">Editable SDG Templates</p>
            <p className="font-mono text-xl font-semibold text-[#B08D22] tabular-nums">{counts.templates}</p>
          </div>
          <div>
            <p className="text-xs text-[#0C2D58]/65">Approved Public Programs</p>
            <p className="font-mono text-xl font-semibold text-[#0B6B2B] tabular-nums">{counts.published}</p>
          </div>
          <div>
            <p className="text-xs text-[#0C2D58]/65">AI Innovation Tracks</p>
            <p className="font-mono text-xl font-semibold text-[#0C2D58] tabular-nums">{counts.aiTracks}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full min-w-0 flex-1 sm:min-w-[200px]">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#0C2D58]/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by code, title, SDG, AI track..."
            className="w-full rounded-lg border border-[#0C2D58]/20 py-1.5 pr-3 pl-9 text-xs"
          />
        </div>
        <select
          value={sdgFilter}
          onChange={(e) => setSdgFilter(Number(e.target.value))}
          className="w-full sm:w-auto rounded-lg border border-[#0C2D58]/20 px-2.5 py-1.5 text-xs"
        >
          <option value={0}>All 17 SDGs</option>
          {SDG_GOALS.map((g) => (
            <option key={g.sdgNumber} value={g.sdgNumber}>
              SDG {String(g.sdgNumber).padStart(2, '0')}: {g.shortName}
            </option>
          ))}
        </select>
        <select
          value={divFilter}
          onChange={(e) => setDivFilter(Number(e.target.value))}
          className="w-full sm:w-auto rounded-lg border border-[#0C2D58]/20 px-2.5 py-1.5 text-xs"
        >
          <option value={0}>All 6 Divisions</option>
          {PROGRAM_DIVISIONS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.code}: {d.shortName}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-auto rounded-lg border border-[#0C2D58]/20 px-2.5 py-1.5 text-xs"
        >
          <option value="ALL">All Statuses</option>
          <option value="Proposed / Open for Partnership">Proposed / Open for Partnership</option>
          <option value="Proposed / Active Scoping">Proposed / Active Scoping</option>
          <option value="Proposed Institutional Initiative">Proposed Institutional Initiative</option>
          <option value="Pilot Governance Framework Active">Pilot Governance Framework Active</option>
          <option value="Exploratory / Partnership Seeking">Exploratory / Partnership Seeking</option>
          <option value="Operational Core Capability">Operational Core Capability</option>
          <option value="Active Onboarding Infrastructure">Active Onboarding Infrastructure</option>
          <option value="Template (Pending Review)">Template (Pending Review)</option>
          <option value="Draft">Draft</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="Approved">Approved</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
          <option value="Archived">Archived</option>
        </select>
        <button
          type="button"
          onClick={() => setAiOnly((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
            aiOnly ? 'bg-[#0C2D58] text-white' : 'border border-[#0C2D58]/20 text-[#0C2D58]'
          }`}
        >
          <Bot className="h-3.5 w-3.5" />
          AI Only
        </button>
      </div>

      {/* Program Table */}
      <div className="rounded-xl border border-[#0C2D58]/12 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#0C2D58]/12 bg-[#FCFBF5] text-[#0C2D58]/70">
              <tr>
                <th className="px-4 py-3 font-semibold">Code &amp; SDG</th>
                <th className="px-4 py-3 font-semibold">Program Title &amp; Division</th>
                <th className="px-4 py-3 font-semibold text-right">Est. Budget</th>
                <th className="px-4 py-3 font-semibold">Status &amp; Visibility</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0C2D58]/10">
              {filtered.map((p) => {
                const sdg = SDG_GOALS.find((g) => g.sdgNumber === Number(p.primary_sdg || 1));
                return (
                  <tr key={p.id} className="hover:bg-[#FCFBF5]/70">
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      <span className="font-mono font-semibold text-[#0C2D58]">{p.program_code}</span>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-xs"
                          style={{ backgroundColor: sdg?.colorHex || '#0B6B2B' }}
                        />
                        <span className="font-mono text-[11px] text-[#0C2D58]/75">
                          SDG {String(p.primary_sdg || 1).padStart(2, '0')}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top max-w-md">
                      <p className="font-semibold text-[#0C2D58]">{p.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#0C2D58]/70">
                        {p.division_name} · {p.sector_category || 'General'}
                        {p.is_ai_innovation ? ` · AI: ${p.ai_category || 'Innovation Track'}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top text-right font-mono tabular-nums whitespace-nowrap text-[#0C2D58]">
                      ₱{Number(p.estimated_budget_php || p.budget_php || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      <p className="font-semibold text-[#0C2D58]">{p.status}</p>
                      <p className={`mt-0.5 text-[11px] ${p.is_public ? 'text-[#0B6B2B] font-semibold' : 'text-[#0C2D58]/55'}`}>
                        {p.is_public
                          ? p.is_sdg_portfolio
                            ? 'Published on /sustainability'
                            : 'Published on /programs'
                          : 'Internal Only (Unpublished)'}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenProjectBoard(p.id)}
                          title="Manage Kanban, Gantt, Budget & Indicators"
                          className="inline-flex items-center gap-1 rounded-md border border-[#0C2D58]/20 px-2 py-1 text-[11px] font-medium text-[#0C2D58] hover:bg-[#F9F5E6]"
                        >
                          <FolderKanban className="h-3 w-3" />
                          Board
                        </button>
                        {hasPerm('programs.create') && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#0C2D58]/20 px-2 py-1 text-[11px] font-medium text-[#0C2D58] hover:bg-[#F9F5E6]"
                            >
                              <Edit3 className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicate(p)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#0C2D58]/20 px-2 py-1 text-[11px] font-medium text-[#0C2D58] hover:bg-[#F9F5E6]"
                            >
                              <Copy className="h-3 w-3" />
                              Copy
                            </button>
                          </>
                        )}
                        {hasPerm('programs.approve') && !p.is_public && (
                          <button
                            type="button"
                            onClick={() =>
                              handleStatusChange(
                                p,
                                p.is_sdg_portfolio && p.status !== 'Archived' ? p.status : 'Active',
                                true,
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-[#0B6B2B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#074C1E]"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {p.is_sdg_portfolio ? 'Publish' : 'Approve & Publish'}
                          </button>
                        )}
                        {hasPerm('programs.approve') && p.is_public === 1 && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(p, p.is_sdg_portfolio ? p.status : 'Archived', false)}
                            className="rounded-md border border-red-200 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                          >
                            {p.is_sdg_portfolio ? 'Unpublish' : 'Archive'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 24-Field Create / Edit Modal */}
      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D58]/55 p-4">
          <form
            onSubmit={handleSaveProgram}
            className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#D4AF37]/40 bg-white p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#0C2D58]/10 pb-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-[#0C2D58]">
                  {form.id ? 'Edit 24-Field SDG Program' : 'Create 24-Field SDG Program'}
                </h3>
                <p className="text-xs text-[#0C2D58]/65">
                  New or edited programs remain unpublished until explicitly approved by an authorized Director.
                </p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border p-1.5 text-[#0C2D58]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-semibold text-[#0C2D58]">Program Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Primary Division *</label>
                <select
                  value={form.divisionId}
                  onChange={(e) => setForm({ ...form, divisionId: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2"
                >
                  {PROGRAM_DIVISIONS.map((d) => (
                    <option key={d.id} value={d.id}>{d.code}: {d.shortName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Primary SDG *</label>
                <select
                  value={form.primarySdg}
                  onChange={(e) => setForm({ ...form, primarySdg: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2"
                >
                  {SDG_GOALS.map((g) => (
                    <option key={g.sdgNumber} value={g.sdgNumber}>SDG {g.sdgNumber}: {g.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Sector Category</label>
                <select
                  value={form.sectorCategory}
                  onChange={(e) => setForm({ ...form, sectorCategory: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2"
                >
                  {SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Estimated Budget (PHP)</label>
                <input
                  type="number"
                  value={form.estimatedBudgetPhp}
                  onChange={(e) => setForm({ ...form, estimatedBudgetPhp: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#0C2D58]/10 bg-[#FCFBF5] p-3 text-xs">
              <label className="flex items-center gap-2 font-semibold text-[#0C2D58]">
                <input
                  type="checkbox"
                  checked={form.isAiInnovation}
                  onChange={(e) => setForm({ ...form, isAiInnovation: e.target.checked })}
                />
                <span>GOTHG AI Innovation Network Track</span>
              </label>
              {form.isAiInnovation && (
                <select
                  value={form.aiCategory}
                  onChange={(e) => setForm({ ...form, aiCategory: e.target.value })}
                  className="w-full min-w-0 flex-1 sm:min-w-[220px] rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-1.5"
                >
                  <option value="">Select AI Development Category...</option>
                  {AI_DEVELOPMENT_PROGRAM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div>
                <label className="font-semibold text-[#0C2D58]">Executive Summary</label>
                <textarea rows={2} value={form.executiveSummary} onChange={(e) => setForm({ ...form, executiveSummary: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Program Description *</label>
                <textarea required rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Objectives *</label>
                <textarea required rows={2} value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Target Beneficiaries *</label>
                <textarea required rows={2} value={form.targetBeneficiaries} onChange={(e) => setForm({ ...form, targetBeneficiaries: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Geographic Coverage</label>
                <input type="text" value={form.geographicCoverage} onChange={(e) => setForm({ ...form, geographicCoverage: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Community Needs Addressed</label>
                <input type="text" value={form.communityNeeds} onChange={(e) => setForm({ ...form, communityNeeds: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">SDG Targets (one per line)</label>
                <textarea rows={2} value={form.sdgTargets} onChange={(e) => setForm({ ...form, sdgTargets: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Potential Partners (Prospective)</label>
                <input type="text" value={form.potentialPartners} onChange={(e) => setForm({ ...form, potentialPartners: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Proposed Funding Sources</label>
                <input type="text" value={form.proposedFundingSources} onChange={(e) => setForm({ ...form, proposedFundingSources: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Implementation Timeline</label>
                <input type="text" value={form.implementationTimeline} onChange={(e) => setForm({ ...form, implementationTimeline: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Expected Outputs</label>
                <input type="text" value={form.expectedOutputs} onChange={(e) => setForm({ ...form, expectedOutputs: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Expected Outcomes</label>
                <input type="text" value={form.expectedOutcomes} onChange={(e) => setForm({ ...form, expectedOutcomes: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Impact Indicators</label>
                <input type="text" value={form.impactIndicators} onChange={(e) => setForm({ ...form, impactIndicators: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Monitoring &amp; Evaluation Framework</label>
                <input type="text" value={form.meFramework} onChange={(e) => setForm({ ...form, meFramework: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Sustainability Strategy</label>
                <input type="text" value={form.sustainabilityStrategy} onChange={(e) => setForm({ ...form, sustainabilityStrategy: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Risk &amp; Safeguard Assessment</label>
                <input type="text" value={form.riskAssessment} onChange={(e) => setForm({ ...form, riskAssessment: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Required Approvals</label>
                <input type="text" value={form.requiredApprovals} onChange={(e) => setForm({ ...form, requiredApprovals: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2" />
              </div>
              <div>
                <label className="font-semibold text-[#0C2D58]">Funding Eligibility Status</label>
                <select
                  value={form.fundingEligibilityStatus}
                  onChange={(e) => setForm({ ...form, fundingEligibilityStatus: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2"
                >
                  <option value="Eligibility Pending Review">Eligibility Pending Review</option>
                  <option value="Requires Verification">Requires Verification</option>
                  <option value="Prepared for Application">Prepared for Application</option>
                  <option value="Open for Institutional & Grant Partnerships">Open for Institutional &amp; Grant Partnerships</option>
                </select>
              </div>
            </div>

            {/* Sustainable Development Portfolio & Cover Image Controls */}
            <div className="rounded-xl border border-[#D4AF37]/35 bg-[#FCFBF5] p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-semibold text-[#0C2D58]">
                  Sustainable Development Portfolio &amp; Media Controls (/sustainability)
                </p>
                <label className="flex items-center gap-2 font-medium text-[#0C2D58]">
                  <input
                    type="checkbox"
                    checked={form.isSdgPortfolio}
                    onChange={(e) => setForm({ ...form, isSdgPortfolio: e.target.checked })}
                  />
                  <span>Include in /sustainability Portfolio</span>
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-[#0C2D58]">Program Cover Image URL</label>
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="/api/public/program-images/... or https://..."
                    className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2"
                  />
                </div>
                {form.id > 0 && (
                  <div>
                    <label className="font-semibold text-[#0C2D58]">Upload Custom Program Photo (PNG/JPG/WebP, max 5MB)</label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingImg}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageFileUpload(file);
                      }}
                      className="mt-1 block w-full text-xs text-[#0C2D58] file:mr-3 file:rounded-md file:border-0 file:bg-[#0B6B2B] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                    />
                  </div>
                )}
                <div>
                  <label className="font-semibold text-[#0C2D58]">Development Problem</label>
                  <textarea rows={2} value={form.developmentProblem} onChange={(e) => setForm({ ...form, developmentProblem: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2" />
                </div>
                <div>
                  <label className="font-semibold text-[#0C2D58]">Proposed Solution</label>
                  <textarea rows={2} value={form.proposedSolution} onChange={(e) => setForm({ ...form, proposedSolution: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2" />
                </div>
                <div>
                  <label className="font-semibold text-[#0C2D58]">Proposed Activities (one per line)</label>
                  <textarea rows={2} value={form.proposedActivities} onChange={(e) => setForm({ ...form, proposedActivities: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2" />
                </div>
                <div>
                  <label className="font-semibold text-[#0C2D58]">Partnership Opportunities (one per line)</label>
                  <textarea rows={2} value={form.partnershipOpportunities} onChange={(e) => setForm({ ...form, partnershipOpportunities: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2" />
                </div>
                <div>
                  <label className="font-semibold text-[#0C2D58]">Funding Themes (comma-separated)</label>
                  <input type="text" value={form.potentialFundingThemes} onChange={(e) => setForm({ ...form, potentialFundingThemes: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2" />
                </div>
                <div>
                  <label className="font-semibold text-[#0C2D58]">Project Location &amp; Duration</label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <input type="text" value={form.projectLocation} onChange={(e) => setForm({ ...form, projectLocation: e.target.value })} placeholder="Location" className="w-full rounded-lg border border-[#0C2D58]/20 bg-white px-2.5 py-2" />
                    <input type="text" value={form.projectDuration} onChange={(e) => setForm({ ...form, projectDuration: e.target.value })} placeholder="Duration" className="w-full rounded-lg border border-[#0C2D58]/20 bg-white px-2.5 py-2" />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-[#0C2D58]">Indicative Budget Label</label>
                  <input type="text" value={form.indicativeBudgetLabel} onChange={(e) => setForm({ ...form, indicativeBudgetLabel: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2" />
                </div>
                <div>
                  <label className="font-semibold text-[#0C2D58]">Project Readiness</label>
                  <input type="text" value={form.projectReadiness} onChange={(e) => setForm({ ...form, projectReadiness: e.target.value })} className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2" />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#0C2D58]/10 pt-4">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border px-4 py-2 text-xs font-semibold text-[#0C2D58]">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="rounded-lg bg-[#0B6B2B] px-5 py-2 text-xs font-semibold text-white">
                {saving ? 'Saving...' : 'Save Program'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
