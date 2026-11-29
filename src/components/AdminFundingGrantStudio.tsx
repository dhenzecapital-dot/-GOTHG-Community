import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Filter,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { OPENAI_ALIGNMENT_WORKSPACE, PROGRAM_DIVISIONS } from '../shared/constants';
import { FUNDING_PIPELINE_STAGES, GRANT_DOCUMENT_TYPES, SDG_GOALS } from '../shared/sdgCatalog';

interface AdminFundingGrantStudioProps {
  programs: any[];
  fundingData: {
    opportunities?: any[];
    applications?: any[];
    partnerships?: any[];
    grantDocuments?: any[];
  };
  aiProviderStatus?: any;
  hasPerm: (key: string) => boolean;
  onRefresh: () => void;
  onAlert: (alert: { type: 'success' | 'error'; text: string } | null) => void;
}

type StudioSubTab = 'directory' | 'matching' | 'pipeline' | 'grants' | 'partners';

export function AdminFundingGrantStudio({
  programs,
  fundingData,
  aiProviderStatus,
  hasPerm,
  onRefresh,
  onAlert,
}: AdminFundingGrantStudioProps) {
  const [subTab, setSubTab] = useState<StudioSubTab>('directory');

  // Directory filters & new opportunity form
  const [dirSearch, setDirSearch] = useState('');
  const [dirCatFilter, setDirCatFilter] = useState('ALL');
  const [showAddOpp, setShowAddOpp] = useState(false);
  const [oppForm, setOppForm] = useState({
    title: '',
    officialProgramName: '',
    funderName: '',
    sourceUrl: '',
    fundingCategory: 'Institutional Grant',
    divisionId: 2,
    geographicEligibility: 'Philippines',
    eligibleApplicantTypes: 'Non-stock Non-profit / FBO / NGO',
    potentialAmountPhp: '250000',
    fundingRangeText: 'Subject to Official Call Guidelines',
    deadline: '',
    sdgNumbers: [1, 2, 4] as number[],
    eligibilityNotes: '',
  });

  // Matching engine state
  const [matchProgId, setMatchProgId] = useState<number>(0);
  const [matchOppId, setMatchOppId] = useState<number>(0);
  const [matches, setMatches] = useState<any[]>([]);
  const [matchLoading, setMatchLoading] = useState(false);

  // Pipeline inline state
  const [appEdits, setAppEdits] = useState<Record<number, { pipelineStage: string; approvedAmountPhp: string; receivedAmountPhp: string; deliverableNotes: string }>>({});

  // Grant studio state
  const [grantForm, setGrantForm] = useState({
    docType: GRANT_DOCUMENT_TYPES[0] as string,
    programId: programs[0]?.id ? Number(programs[0].id) : 0,
    opportunityId: 0,
    additionalNotes: '',
  });
  const [draftingTemplate, setDraftingTemplate] = useState(false);
  const [draftingAi, setDraftingAi] = useState(false);
  const [activeDocId, setActiveDocId] = useState<number | null>(null);
  const [docTitleEdit, setDocTitleEdit] = useState('');
  const [docBodyEdit, setDocBodyEdit] = useState('');
  const [docReviewNotes, setDocReviewNotes] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Strategic partner form
  const [partnerForm, setPartnerForm] = useState({
    organizationName: '',
    partnerType: 'NGO / Community',
    contactPerson: '',
    contactEmail: '',
    divisionId: 2,
    notes: '',
  });

  const opportunities = fundingData.opportunities || [];
  const applications = fundingData.applications || [];
  const partnerships = fundingData.partnerships || [];
  const grantDocuments = fundingData.grantDocuments || [];

  const categories = useMemo(() => {
    const set = new Set<string>();
    opportunities.forEach((o: any) => {
      if (o.funding_category) set.add(String(o.funding_category));
    });
    return ['ALL', ...Array.from(set)];
  }, [opportunities]);

  const filteredOpportunities = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return opportunities.filter((o: any) => {
      if (dirCatFilter !== 'ALL' && o.funding_category !== dirCatFilter) return false;
      if (q) {
        const hay = `${o.title} ${o.official_program_name || ''} ${o.funder_name} ${o.funding_category || ''} ${o.eligibility_notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [opportunities, dirSearch, dirCatFilter]);

  const loadMatches = async (progId = matchProgId, oppId = matchOppId) => {
    setMatchLoading(true);
    try {
      const qs = new URLSearchParams();
      if (progId > 0) qs.set('programId', String(progId));
      if (oppId > 0) qs.set('opportunityId', String(oppId));
      qs.set('limit', '40');
      const res = await apiFetch<{ matches: any[] }>(`/api/funding/matches?${qs.toString()}`);
      setMatches(res.matches || []);
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    } finally {
      setMatchLoading(false);
    }
  };

  useEffect(() => {
    if (subTab === 'matching' && matches.length === 0) {
      loadMatches(matchProgId, matchOppId);
    }
  }, [subTab]);

  useEffect(() => {
    if (programs.length > 0 && grantForm.programId === 0) {
      setGrantForm((prev) => ({ ...prev, programId: Number(programs[0].id) }));
    }
  }, [programs]);

  const selectDocumentForEdit = (doc: any) => {
    setActiveDocId(doc.id);
    setDocTitleEdit(doc.title || '');
    setDocBodyEdit(doc.content_markdown || '');
    setDocReviewNotes(doc.review_notes || '');
  };

  const handleAddOpportunity = async (e: FormEvent) => {
    e.preventDefault();
    onAlert(null);
    try {
      await apiFetch('/api/funding/opportunities', {
        method: 'POST',
        body: JSON.stringify({
          ...oppForm,
          potentialAmountPhp: Number(oppForm.potentialAmountPhp || 0),
        }),
      });
      setOppForm({
        title: '',
        officialProgramName: '',
        funderName: '',
        sourceUrl: '',
        fundingCategory: 'Institutional Grant',
        divisionId: 2,
        geographicEligibility: 'Philippines',
        eligibleApplicantTypes: 'Non-stock Non-profit / FBO / NGO',
        potentialAmountPhp: '250000',
        fundingRangeText: 'Subject to Official Call Guidelines',
        deadline: '',
        sdgNumbers: [1, 2, 4],
        eligibilityNotes: '',
      });
      setShowAddOpp(false);
      onAlert({ type: 'success', text: 'Prospective funding opportunity logged for verification.' });
      onRefresh();
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    }
  };

  const handleVerifyOpportunity = async (oppId: number, status: 'Potential Match' | 'Requires Further Verification') => {
    onAlert(null);
    try {
      await apiFetch(`/api/funding/opportunities/${oppId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          eligibilityAssessment: status,
          sourceReliability:
            status === 'Potential Match'
              ? 'Official Portal Listed — Call Details Require Verification'
              : 'Unverified — Requires Official Confirmation',
          verificationDate: new Date().toISOString().slice(0, 10),
        }),
      });
      onAlert({ type: 'success', text: `Opportunity #${oppId} updated to "${status}".` });
      onRefresh();
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    }
  };

  const handleCreateApplicationFromMatch = async (match: any) => {
    onAlert(null);
    try {
      await apiFetch('/api/funding/applications', {
        method: 'POST',
        body: JSON.stringify({
          opportunityId: match.opportunityId,
          programId: match.programId,
          requestedAmountPhp: match.potentialAmountPhp || 150000,
          pipelineStage: '2. Eligibility analysis',
          deliverableNotes: `Criteria alignment score: ${match.score}/100 (${match.eligibilityStatus}). Pending director verification before proposal submission.`,
        }),
      });
      onAlert({ type: 'success', text: `Created funding pipeline entry for "${match.programTitle}" x "${match.opportunityTitle}".` });
      onRefresh();
      setSubTab('pipeline');
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    }
  };

  const handleDraftTemplate = async () => {
    onAlert(null);
    setDraftingTemplate(true);
    try {
      const res = await apiFetch<any>('/api/grant-documents/draft-template', {
        method: 'POST',
        body: JSON.stringify({
          docType: grantForm.docType,
          programId: grantForm.programId || undefined,
          opportunityId: grantForm.opportunityId || undefined,
          additionalNotes: grantForm.additionalNotes,
        }),
      });
      onAlert({ type: 'success', text: `Assembled verified DB outline "${res.title}" (Draft status).` });
      onRefresh();
      setActiveDocId(res.id);
      setDocTitleEdit(res.title);
      setDocBodyEdit(res.contentMarkdown);
      setDocReviewNotes('');
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    } finally {
      setDraftingTemplate(false);
    }
  };

  const handleGenerateAi = async () => {
    onAlert(null);
    setDraftingAi(true);
    try {
      const res = await apiFetch<any>('/api/grant-documents/generate-ai', {
        method: 'POST',
        body: JSON.stringify({
          docType: grantForm.docType,
          programId: grantForm.programId || undefined,
          opportunityId: grantForm.opportunityId || undefined,
          additionalNotes: grantForm.additionalNotes,
        }),
      });
      onAlert({ type: 'success', text: `AI draft "${res.title}" generated in Draft status. Review every [VERIFICATION REQUIRED] item.` });
      onRefresh();
      setActiveDocId(res.id);
      setDocTitleEdit(res.title);
      setDocBodyEdit(res.contentMarkdown);
      setDocReviewNotes('');
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    } finally {
      setDraftingAi(false);
    }
  };

  const handleUpdateGrantDoc = async (docId: number, verificationStatus?: string) => {
    onAlert(null);
    try {
      await apiFetch(`/api/grant-documents/${docId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: docTitleEdit,
          contentMarkdown: docBodyEdit,
          reviewNotes: docReviewNotes,
          verificationStatus,
        }),
      });
      onAlert({ type: 'success', text: verificationStatus ? `Document marked "${verificationStatus}".` : 'Draft edits saved.' });
      onRefresh();
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    }
  };

  const handleCopyMarkdown = (id: number, content: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(content).catch(() => {});
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownloadMarkdown = (title: string, content: string) => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canApproveFundingFinance = hasPerm('finance.verify');
  const canApproveGrantDoc = hasPerm('programs.approve');

  return (
    <div className="space-y-6">
      {/* Studio Header & Sub-Navigation */}
      <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0C2D58]/10 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6B2B]">
              Funding, Grants &amp; Strategic Partnerships
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#0C2D58]">
              Funding Intelligence, 13-Stage Pipeline &amp; Grant Studio
            </h2>
            <p className="mt-1 text-xs text-[#0C2D58]/75">
              Prospective funding calls are cataloged strictly for institutional review; compatibility scores reflect explainable criteria overlap only and never represent award probability or confirmed funding.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 text-right font-mono text-xs tabular-nums">
            <div>
              <p className="text-[#0C2D58]/60">Cataloged Calls</p>
              <p className="text-base font-semibold text-[#0C2D58]">{opportunities.length}</p>
            </div>
            <div>
              <p className="text-[#0C2D58]/60">Pipeline Apps</p>
              <p className="text-base font-semibold text-[#0B6B2B]">{applications.length}</p>
            </div>
            <div>
              <p className="text-[#0C2D58]/60">Grant Docs</p>
              <p className="text-base font-semibold text-[#B08D22]">{grantDocuments.length}</p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { id: 'directory', label: `Funding Directory (${opportunities.length})` },
              { id: 'matching', label: 'Explainable Matching (0–100)' },
              { id: 'pipeline', label: `13-Stage Pipeline (${applications.length})` },
              { id: 'grants', label: `Grant Proposal Studio (${grantDocuments.length})` },
              { id: 'partners', label: `Partners & Tech Alignment (${partnerships.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                subTab === t.id
                  ? 'bg-[#0B6B2B] text-white'
                  : 'border border-[#0C2D58]/15 bg-[#FCFBF5] text-[#0C2D58] hover:bg-[#F9F5E6]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. DIRECTORY */}
      {subTab === 'directory' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0C2D58]/12 bg-white p-4">
            <div className="flex w-full min-w-0 flex-1 flex-wrap items-center gap-3">
              <div className="relative w-full min-w-0 flex-1 sm:min-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#0C2D58]/45" />
                <input
                  type="text"
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                  placeholder="Search funder, call title, eligibility..."
                  className="w-full rounded-lg border border-[#0C2D58]/20 py-2 pl-9 pr-3 text-sm"
                />
              </div>
              <select
                value={dirCatFilter}
                onChange={(e) => setDirCatFilter(e.target.value)}
                className="w-full sm:w-auto rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'ALL' ? 'All Categories' : c}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowAddOpp((v) => !v)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
            >
              <Plus className="h-3.5 w-3.5" />
              {showAddOpp ? 'Close Form' : 'Log Funding Call'}
            </button>
          </div>

          {showAddOpp && (
            <form onSubmit={handleAddOpportunity} className="rounded-xl border border-[#0C2D58]/15 bg-white p-6 space-y-4">
              <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
                Log New Prospective Funding Opportunity
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Short Opportunity Title"
                  value={oppForm.title}
                  onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Official Program Name (if different)"
                  value={oppForm.officialProgramName}
                  onChange={(e) => setOppForm({ ...oppForm, officialProgramName: e.target.value })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Funder / Granting Institution"
                  value={oppForm.funderName}
                  onChange={(e) => setOppForm({ ...oppForm, funderName: e.target.value })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                />
                <input
                  type="url"
                  placeholder="Official Portal URL (https://...)"
                  value={oppForm.sourceUrl}
                  onChange={(e) => setOppForm({ ...oppForm, sourceUrl: e.target.value })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                />
                <select
                  value={oppForm.fundingCategory}
                  onChange={(e) => setOppForm({ ...oppForm, fundingCategory: e.target.value })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                >
                  <option value="Institutional Grant">Institutional Grant</option>
                  <option value="International Aid / SDG">International Aid / SDG</option>
                  <option value="Philippine Government / LGU">Philippine Government / LGU</option>
                  <option value="AI & Technology Philanthropy">AI &amp; Technology Philanthropy</option>
                  <option value="Climate & Sustainability">Climate &amp; Sustainability</option>
                  <option value="CSR & Foundation">CSR &amp; Foundation</option>
                </select>
                <select
                  value={oppForm.divisionId}
                  onChange={(e) => setOppForm({ ...oppForm, divisionId: Number(e.target.value) })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                >
                  {PROGRAM_DIVISIONS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code}: {d.shortName}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  placeholder="Indicative Ceiling (PHP)"
                  value={oppForm.potentialAmountPhp}
                  onChange={(e) => setOppForm({ ...oppForm, potentialAmountPhp: e.target.value })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 font-mono text-sm tabular-nums"
                />
                <input
                  type="text"
                  placeholder="Deadline / Cycle (e.g., Rolling or YYYY-MM-DD)"
                  value={oppForm.deadline}
                  onChange={(e) => setOppForm({ ...oppForm, deadline: e.target.value })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                />
              </div>
              <textarea
                required
                rows={2}
                placeholder="Eligibility Notes, Applicant Restrictions & Verification Requirements"
                value={oppForm.eligibilityNotes}
                onChange={(e) => setOppForm({ ...oppForm, eligibilityNotes: e.target.value })}
                className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
              >
                Save Opportunity Record
              </button>
            </form>
          )}

          <div className="space-y-3">
            {filteredOpportunities.map((o: any) => {
              let sdgs: number[] = [];
              try {
                sdgs = JSON.parse(o.sdg_numbers_json || '[]');
              } catch {
                sdgs = [];
              }
              return (
                <div key={o.id} className="rounded-xl border border-[#0C2D58]/12 bg-white p-5 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#0B6B2B]">
                        {o.funding_category || 'Institutional Grant'} · {o.funder_name} · Verified: {o.verification_date || 'Pending'}
                      </p>
                      <h3 className="mt-0.5 font-serif text-lg font-semibold text-[#0C2D58]">
                        {o.official_program_name || o.title}
                      </h3>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums">
                      <p className="font-semibold text-[#0C2D58]">
                        Est. Ceiling: ₱{Number(o.potential_amount_php || 0).toLocaleString()}
                      </p>
                      <p className="text-[#B08D22]">{o.eligibility_assessment || o.status}</p>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#0C2D58]/80">{o.eligibility_notes}</p>

                  <div className="grid gap-2 border-t border-[#0C2D58]/10 pt-2.5 text-xs text-[#0C2D58]/75 sm:grid-cols-3">
                    <div>
                      <span className="font-semibold text-[#0C2D58]">Geography:</span> {o.geographic_eligibility || 'Philippines'}
                    </div>
                    <div>
                      <span className="font-semibold text-[#0C2D58]">Applicant Types:</span> {o.eligible_applicant_types || 'Non-profit / FBO'}
                    </div>
                    <div>
                      <span className="font-semibold text-[#0C2D58]">SDG Scope:</span>{' '}
                      {sdgs.length > 0 ? sdgs.map((n) => `SDG-${String(n).padStart(2, '0')}`).join(', ') : 'Cross-SDG'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                    <span className="text-[#0C2D58]/70">
                      Reliability: <strong className="text-[#0C2D58]">{o.source_reliability || 'Requires Verification'}</strong>
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {o.source_url && (
                        <a
                          href={o.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-[#0C2D58]/20 px-2.5 py-1 font-semibold text-[#0C2D58] hover:bg-[#F9F5E6]"
                        >
                          <ExternalLink className="h-3 w-3" /> Official Portal
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleVerifyOpportunity(o.id, 'Potential Match')}
                        className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-[#0B6B2B]/40 px-2.5 py-1 font-semibold text-[#0B6B2B] hover:bg-[#0B6B2B]/10"
                      >
                        <CheckCircle2 className="h-3 w-3" /> Mark Portal Checked
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMatchOppId(Number(o.id));
                          setSubTab('matching');
                          loadMatches(matchProgId, Number(o.id));
                        }}
                        className="whitespace-nowrap shrink-0 rounded-md bg-[#0C2D58] px-2.5 py-1 font-semibold text-white hover:bg-[#081F3E]"
                      >
                        Match Programs
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. EXPLAINABLE MATCHING ENGINE */}
      {subTab === 'matching' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
                  Explainable Criteria Compatibility Engine (0–100)
                </h3>
                <p className="text-xs text-[#0C2D58]/75">
                  Weighted breakdown: SDG Overlap (35) · Division Fit (15) · Budget Fit (15) · Geography (15) · Entity Fit (10) · Governance Readiness (10).
                </p>
              </div>
              <button
                type="button"
                onClick={() => loadMatches(matchProgId, matchOppId)}
                disabled={matchLoading}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white"
              >
                <Filter className="h-3.5 w-3.5" />
                {matchLoading ? 'Evaluating...' : 'Run Compatibility Matrix'}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={matchProgId}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMatchProgId(val);
                  loadMatches(val, matchOppId);
                }}
                className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
              >
                <option value={0}>All Programs &amp; SDG Templates ({programs.length})</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.program_code} · {p.title}
                  </option>
                ))}
              </select>
              <select
                value={matchOppId}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMatchOppId(val);
                  loadMatches(matchProgId, val);
                }}
                className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
              >
                <option value={0}>All Cataloged Opportunities ({opportunities.length})</option>
                {opportunities.map((o: any) => (
                  <option key={o.id} value={o.id}>
                    {o.funder_name} — {o.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {matches.length === 0 ? (
              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 text-sm text-[#0C2D58]/70">
                {matchLoading ? 'Calculating criteria compatibility...' : 'No matches found for the current filter.'}
              </div>
            ) : (
              matches.map((m, idx) => (
                <div key={`${m.programId}-${m.opportunityId}-${idx}`} className="rounded-xl border border-[#0C2D58]/12 bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#0B6B2B]">
                        {m.programCode} · SDG-{String(m.primarySdg).padStart(2, '0')} · {m.programStatus}
                      </p>
                      <h4 className="font-serif text-base font-bold text-[#0C2D58]">
                        {m.programTitle} <span className="font-sans font-normal text-[#0C2D58]/60">→</span> {m.opportunityTitle}
                      </h4>
                      <p className="text-xs text-[#0C2D58]/70">
                        Funder: {m.funderName} · {m.fundingCategory} · Est. Ceiling: ₱{Number(m.potentialAmountPhp || 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-2xl font-bold text-[#0B6B2B] tabular-nums">
                        {m.score}
                        <span className="text-sm font-normal text-[#0C2D58]/60">/100</span>
                      </p>
                      <p className="text-xs font-semibold text-[#0C2D58]">{m.eligibilityStatus}</p>
                    </div>
                  </div>

                  {/* Breakdown Grid */}
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#FCFBF5] p-3 font-mono text-[11px] tabular-nums sm:grid-cols-6">
                    <div>
                      <span className="text-[#0C2D58]/60">SDG</span>{' '}
                      <strong className="text-[#0C2D58]">{m.breakdown?.sdgPoints ?? 0}/35</strong>
                    </div>
                    <div>
                      <span className="text-[#0C2D58]/60">Div</span>{' '}
                      <strong className="text-[#0C2D58]">{m.breakdown?.divisionPoints ?? 0}/15</strong>
                    </div>
                    <div>
                      <span className="text-[#0C2D58]/60">Budget</span>{' '}
                      <strong className="text-[#0C2D58]">{m.breakdown?.budgetPoints ?? 0}/15</strong>
                    </div>
                    <div>
                      <span className="text-[#0C2D58]/60">Geo</span>{' '}
                      <strong className="text-[#0C2D58]">{m.breakdown?.geoPoints ?? 0}/15</strong>
                    </div>
                    <div>
                      <span className="text-[#0C2D58]/60">Entity</span>{' '}
                      <strong className="text-[#0C2D58]">{m.breakdown?.entityPoints ?? 0}/10</strong>
                    </div>
                    <div>
                      <span className="text-[#0C2D58]/60">Ready</span>{' '}
                      <strong className="text-[#0C2D58]">{m.breakdown?.readinessPoints ?? 0}/10</strong>
                    </div>
                  </div>

                  <div className="grid gap-3 text-xs sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-[#0B6B2B]">Alignment Strengths</p>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[#0C2D58]/80">
                        {(m.pros || []).map((pro: string, i: number) => (
                          <li key={i}>{pro}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-[#B08D22]">Verification Gaps &amp; Prerequisites</p>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[#0C2D58]/80">
                        {(m.gaps || []).map((gap: string, i: number) => (
                          <li key={i}>{gap}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0C2D58]/10 pt-3">
                    <p className="text-[11px] text-[#0C2D58]/65">{m.disclaimer}</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleCreateApplicationFromMatch(m)}
                        className="whitespace-nowrap shrink-0 rounded-lg border border-[#0B6B2B] px-3 py-1.5 text-xs font-semibold text-[#0B6B2B] hover:bg-[#0B6B2B]/10"
                      >
                        Create Application
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGrantForm((prev) => ({
                            ...prev,
                            programId: m.programId,
                            opportunityId: m.opportunityId,
                          }));
                          setSubTab('grants');
                        }}
                        className="whitespace-nowrap shrink-0 rounded-lg bg-[#0C2D58] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#081F3E]"
                      >
                        Draft Grant Proposal
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 3. 13-STAGE FUNDING PIPELINE */}
      {subTab === 'pipeline' && (
        <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
              13-Stage Funding Application Pipeline
            </h3>
            <p className="text-xs text-[#0C2D58]/70">
              Financial stages (Approved, MOA, Fund Disbursement) require Finance Officer, Executive Director, or Super Admin authorization.
            </p>
          </div>

          {applications.length === 0 ? (
            <p className="py-4 text-sm text-[#0C2D58]/70">
              No funding applications created yet. Use the Explainable Matching tab to initiate an application from a vetted program-funder match.
            </p>
          ) : (
            <div className="divide-y divide-[#0C2D58]/10">
              {applications.map((app: any) => {
                const edit = appEdits[app.id] || {
                  pipelineStage: app.pipeline_stage || FUNDING_PIPELINE_STAGES[1],
                  approvedAmountPhp: String(app.approved_amount_php ?? 0),
                  receivedAmountPhp: String(app.received_amount_php ?? 0),
                  deliverableNotes: app.deliverable_notes || '',
                };
                return (
                  <div key={app.id} className="space-y-3 py-4 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#0B6B2B]">
                          APP #{app.id} · {app.program_code || 'GENERAL'} · Score:{' '}
                          <span className="font-mono tabular-nums">{app.eligibility_score ?? 0}/100</span> ({app.eligibility_status || 'Unverified'})
                        </p>
                        <p className="text-sm font-semibold text-[#0C2D58]">
                          {app.program_title || 'General Institutional Application'} → {app.opportunity_title}
                        </p>
                        <p className="text-[#0C2D58]/70">
                          Funder: {app.funder_name} · Requested: ₱{Number(app.requested_amount_php || 0).toLocaleString()}
                        </p>
                      </div>
                      <span className="font-semibold text-[#0C2D58]">{app.pipeline_stage || app.stage}</span>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-4">
                      <select
                        value={edit.pipelineStage}
                        onChange={(e) =>
                          setAppEdits({
                            ...appEdits,
                            [app.id]: { ...edit, pipelineStage: e.target.value },
                          })
                        }
                        className="rounded-lg border border-[#0C2D58]/20 px-2.5 py-1.5 text-xs sm:col-span-2"
                      >
                        {FUNDING_PIPELINE_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        disabled={!canApproveFundingFinance}
                        placeholder="Approved PHP"
                        title={canApproveFundingFinance ? 'Approved Grant Amount (PHP)' : 'Requires Finance/Executive Role'}
                        value={edit.approvedAmountPhp}
                        onChange={(e) =>
                          setAppEdits({
                            ...appEdits,
                            [app.id]: { ...edit, approvedAmountPhp: e.target.value },
                          })
                        }
                        className="rounded-lg border border-[#0C2D58]/20 px-2.5 py-1.5 font-mono text-xs tabular-nums disabled:bg-gray-100"
                      />
                      <input
                        type="number"
                        disabled={!canApproveFundingFinance}
                        placeholder="Received PHP"
                        title={canApproveFundingFinance ? 'Disbursed / Received Amount (PHP)' : 'Requires Finance/Executive Role'}
                        value={edit.receivedAmountPhp}
                        onChange={(e) =>
                          setAppEdits({
                            ...appEdits,
                            [app.id]: { ...edit, receivedAmountPhp: e.target.value },
                          })
                        }
                        className="rounded-lg border border-[#0C2D58]/20 px-2.5 py-1.5 font-mono text-xs tabular-nums disabled:bg-gray-100"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Deliverables / Compliance Notes"
                        value={edit.deliverableNotes}
                        onChange={(e) =>
                          setAppEdits({
                            ...appEdits,
                            [app.id]: { ...edit, deliverableNotes: e.target.value },
                          })
                        }
                        className="w-full min-w-0 flex-1 sm:min-w-[220px] rounded-lg border border-[#0C2D58]/20 px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          onAlert(null);
                          try {
                            await apiFetch(`/api/funding/applications/${app.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({
                                pipelineStage: edit.pipelineStage,
                                approvedAmountPhp: canApproveFundingFinance ? Number(edit.approvedAmountPhp || 0) : undefined,
                                receivedAmountPhp: canApproveFundingFinance ? Number(edit.receivedAmountPhp || 0) : undefined,
                                deliverableNotes: edit.deliverableNotes,
                              }),
                            });
                            onAlert({ type: 'success', text: `Updated application #${app.id} to "${edit.pipelineStage}".` });
                            onRefresh();
                          } catch (err: any) {
                            onAlert({ type: 'error', text: err.message });
                          }
                        }}
                        className="whitespace-nowrap shrink-0 rounded-lg bg-[#0B6B2B] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Save Stage Update
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. GRANT PROPOSAL GENERATOR & DOCUMENT WORKFLOW */}
      {subTab === 'grants' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
                  Grant Proposal &amp; Partnership Document Studio (15 Templates)
                </h3>
                <p className="text-xs text-[#0C2D58]/75">
                  Assembles documents strictly from verified database records, explicitly marking unconfirmed figures with <code>[VERIFICATION REQUIRED]</code>. All outputs begin in <strong>Draft</strong> status.
                </p>
              </div>
              <span className="text-xs font-mono text-[#0C2D58]/70">
                AI Key: {aiProviderStatus?.anyProviderConfigured ? `${aiProviderStatus.activeProvider} configured` : 'Not configured (DB Outline ready)'}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#0C2D58]">Document Type (15 Types)</label>
                <select
                  value={grantForm.docType}
                  onChange={(e) => setGrantForm({ ...grantForm, docType: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                >
                  {GRANT_DOCUMENT_TYPES.map((dt) => (
                    <option key={dt} value={dt}>
                      {dt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0C2D58]">Target Program</label>
                <select
                  value={grantForm.programId}
                  onChange={(e) => setGrantForm({ ...grantForm, programId: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                >
                  <option value={0}>General Organizational Profile</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.program_code} · {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0C2D58]">Target Funding Opportunity</label>
                <select
                  value={grantForm.opportunityId}
                  onChange={(e) => setGrantForm({ ...grantForm, opportunityId: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                >
                  <option value={0}>None / General Call</option>
                  {opportunities.map((o: any) => (
                    <option key={o.id} value={o.id}>
                      {o.funder_name} — {o.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <textarea
              rows={2}
              placeholder="Optional human context or funder-specific instructions (never invent unverified figures)..."
              value={grantForm.additionalNotes}
              onChange={(e) => setGrantForm({ ...grantForm, additionalNotes: e.target.value })}
              className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
            />

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={draftingTemplate}
                onClick={handleDraftTemplate}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E] disabled:opacity-60"
              >
                <FileText className="h-3.5 w-3.5" />
                {draftingTemplate ? 'Assembling...' : 'Assemble Verified DB Outline'}
              </button>
              <button
                type="button"
                disabled={draftingAi}
                onClick={handleGenerateAi}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#0C2D58] bg-white px-4 py-2 text-xs font-semibold text-[#0C2D58] hover:bg-[#F9F5E6] disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {draftingAi ? 'Generating AI Draft...' : 'Generate AI Draft (Server-Side)'}
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Document List */}
            <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-5 lg:col-span-5 space-y-3">
              <h4 className="font-serif text-base font-semibold text-[#0C2D58]">
                Saved Grant Documents ({grantDocuments.length})
              </h4>
              {grantDocuments.length === 0 ? (
                <p className="text-xs text-[#0C2D58]/70">No grant documents generated yet.</p>
              ) : (
                <div className="max-h-[480px] divide-y divide-[#0C2D58]/10 overflow-y-auto">
                  {grantDocuments.map((doc: any) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => selectDocumentForEdit(doc)}
                      className={`w-full py-3 text-left transition-colors ${
                        activeDocId === doc.id ? 'bg-[#F9F5E6] px-2 rounded-lg' : 'hover:bg-[#FCFBF5]'
                      }`}
                    >
                      <p className="text-[11px] font-semibold text-[#0B6B2B]">
                        {doc.doc_type} · {doc.verification_status} {doc.generated_by_ai ? '· AI Draft' : '· DB Outline'}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#0C2D58]">{doc.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#0C2D58]/65">
                        {doc.program_title || 'General'} · {doc.author_name || 'Staff'}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Markdown Editor & Human Approval */}
            <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-5 lg:col-span-7 space-y-3">
              {!activeDocId ? (
                <p className="py-10 text-center text-sm text-[#0C2D58]/65">
                  Generate a new document above or select a saved draft on the left to review, edit, export, or approve.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-serif text-base font-semibold text-[#0C2D58]">
                      Document Review &amp; Verification Editor (#{activeDocId})
                    </h4>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyMarkdown(activeDocId, docBodyEdit)}
                        className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-[#0C2D58]/20 px-2.5 py-1 text-xs font-semibold text-[#0C2D58]"
                      >
                        {copiedId === activeDocId ? <ClipboardCheck className="h-3.5 w-3.5 text-[#0B6B2B]" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedId === activeDocId ? 'Copied' : 'Copy MD'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadMarkdown(docTitleEdit, docBodyEdit)}
                        className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-[#0B6B2B] px-2.5 py-1 text-xs font-semibold text-[#0B6B2B]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download .md
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={docTitleEdit}
                    onChange={(e) => setDocTitleEdit(e.target.value)}
                    className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm font-semibold"
                  />
                  <textarea
                    rows={14}
                    value={docBodyEdit}
                    onChange={(e) => setDocBodyEdit(e.target.value)}
                    className="w-full rounded-lg border border-[#0C2D58]/20 p-3 font-mono text-xs leading-relaxed text-[#0C2D58]"
                  />
                  <input
                    type="text"
                    placeholder="Human Review / Verification Notes"
                    value={docReviewNotes}
                    onChange={(e) => setDocReviewNotes(e.target.value)}
                    className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-1.5 text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateGrantDoc(activeDocId)}
                      className="rounded-lg bg-[#0C2D58] px-3.5 py-1.5 text-xs font-semibold text-white"
                    >
                      Save Edits
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateGrantDoc(activeDocId, 'Reviewed')}
                      className="rounded-lg border border-[#0B6B2B] px-3.5 py-1.5 text-xs font-semibold text-[#0B6B2B]"
                    >
                      Mark Human Reviewed
                    </button>
                    {canApproveGrantDoc && (
                      <button
                        type="button"
                        onClick={() => handleUpdateGrantDoc(activeDocId, 'Approved')}
                        className="rounded-lg bg-[#0B6B2B] px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        Approve for Submission
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. STRATEGIC PARTNERS & OPENAI ALIGNMENT */}
      {subTab === 'partners' && (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                onAlert(null);
                try {
                  await apiFetch('/api/partnerships', { method: 'POST', body: JSON.stringify(partnerForm) });
                  setPartnerForm({
                    organizationName: '',
                    partnerType: 'NGO / Community',
                    contactPerson: '',
                    contactEmail: '',
                    divisionId: 2,
                    notes: '',
                  });
                  onAlert({ type: 'success', text: 'Partner organization added to due diligence directory.' });
                  onRefresh();
                } catch (err: any) {
                  onAlert({ type: 'error', text: err.message });
                }
              }}
              className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-3"
            >
              <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Register Strategic Partner</h3>
              <input
                type="text"
                required
                placeholder="Organization Name"
                value={partnerForm.organizationName}
                onChange={(e) => setPartnerForm({ ...partnerForm, organizationName: e.target.value })}
                className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Partner Type (NGO, Academic, LGU, Faith Network)"
                value={partnerForm.partnerType}
                onChange={(e) => setPartnerForm({ ...partnerForm, partnerType: e.target.value })}
                className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Contact Person"
                value={partnerForm.contactPerson}
                onChange={(e) => setPartnerForm({ ...partnerForm, contactPerson: e.target.value })}
                className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Contact Email"
                value={partnerForm.contactEmail}
                onChange={(e) => setPartnerForm({ ...partnerForm, contactEmail: e.target.value })}
                className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-lg bg-[#0C2D58] px-4 py-2 text-xs font-semibold text-white">
                Add Partner Record
              </button>
            </form>

            <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
              <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
                Partner Due Diligence Directory ({partnerships.length})
              </h3>
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                {partnerships.length === 0 ? (
                  <p className="text-xs text-[#0C2D58]/70">No strategic partner records logged yet.</p>
                ) : (
                  partnerships.map((p: any) => (
                    <div key={p.id} className="rounded-lg border border-[#0C2D58]/10 p-3 text-xs">
                      <p className="font-semibold text-[#0C2D58]">{p.organization_name}</p>
                      <p className="text-[#0C2D58]/70">
                        {p.partner_type} · Due Diligence: {p.due_diligence_status} · MOA: {p.moa_status}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#D4AF37]/45 bg-[#FCFBF5] p-6 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B08D22]">
                Prospective Technology Partnership Preparation (Unapproved / Pre-Submission)
              </p>
              <h3 className="mt-1 font-serif text-xl font-semibold text-[#0C2D58]">
                OpenAI &amp; Technology Partnership Alignment Workspace
              </h3>
              <p className="mt-2 rounded-lg border border-[#0C2D58]/15 bg-white p-3 text-xs text-[#0C2D58]/85">
                <strong>Compliance Notice:</strong> {OPENAI_ALIGNMENT_WORKSPACE.notice}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {OPENAI_ALIGNMENT_WORKSPACE.sections.map((sec) => (
                <div key={sec.code} className="rounded-lg border border-[#0C2D58]/10 bg-white p-3 text-xs">
                  <p className="font-mono font-semibold text-[#0B6B2B]">
                    {sec.code} · {sec.title}
                  </p>
                  <p className="mt-1 text-[#0C2D58]/75">{sec.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
