import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ExternalLink,
  Filter,
  Globe2,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ORG_INFO, PROGRAM_DIVISIONS } from '../shared/constants';
import { AI_DEVELOPMENT_PROGRAM_CATEGORIES, SDG_GOALS } from '../shared/sdgCatalog';

interface SdgProgramsPublicProps {
  programs: any[];
  fundingOpportunities: any[];
  partnerships: any[];
  onParticipate: (programId: number) => void;
  onNavigate: (path: string) => void;
  selectedDivFilter: number;
  setSelectedDivFilter: (id: number) => void;
}

const SECTORS = [
  'ALL',
  'Faith & Ministry',
  'Community Development',
  'Education',
  'Healthcare & Wellness',
  'Livelihood & Enterprise',
  'Environment & Energy',
  'Media & Governance',
  'AI & Digital Innovation',
];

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

export function SdgProgramsPublic({
  programs,
  fundingOpportunities,
  partnerships,
  onParticipate,
  onNavigate,
  selectedDivFilter,
  setSelectedDivFilter,
}: SdgProgramsPublicProps) {
  const [sdgStats, setSdgStats] = useState<any[]>([]);
  const [selectedSdg, setSelectedSdg] = useState<number>(0);
  const [selectedSector, setSelectedSector] = useState<string>('ALL');
  const [aiOnly, setAiOnly] = useState<boolean>(false);
  const [fundingOnly, setFundingOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [pendingTemplatesCount, setPendingTemplatesCount] = useState<number>(54);
  const [detailProgram, setDetailProgram] = useState<any | null>(null);
  const [detailExtras, setDetailExtras] = useState<{ objectives: any[]; indicators: any[] }>({
    objectives: [],
    indicators: [],
  });
  const [fundingSearch, setFundingSearch] = useState<string>('');
  const [fundingCatFilter, setFundingCatFilter] = useState<string>('ALL');

  useEffect(() => {
    apiFetch<{ sdgs: any[] }>('/api/public/sdgs')
      .then((d) => setSdgStats(d.sdgs || []))
      .catch(() => {});
    apiFetch<{ programs: any[]; pendingReviewTemplates?: number }>('/api/public/programs')
      .then((d) => {
        if (typeof d.pendingReviewTemplates === 'number') {
          setPendingTemplatesCount(d.pendingReviewTemplates);
        }
      })
      .catch(() => {});
  }, []);

  const openLearnMore = async (prog: any) => {
    setDetailProgram(prog);
    setDetailExtras({ objectives: [], indicators: [] });
    try {
      const res = await apiFetch<{ program: any; objectives: any[]; indicators: any[] }>(
        `/api/public/programs/${prog.id}`,
      );
      setDetailProgram(res.program || prog);
      setDetailExtras({ objectives: res.objectives || [], indicators: res.indicators || [] });
    } catch {
      // keep summary fields already loaded
    }
  };

  const filteredPrograms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return programs.filter((p) => {
      if (selectedDivFilter !== 0 && Number(p.division_id) !== selectedDivFilter) return false;
      if (selectedSdg !== 0) {
        const nums = parseJsonArray<number>(p.sdg_numbers_json, []);
        if (Number(p.primary_sdg) !== selectedSdg && !nums.includes(selectedSdg)) return false;
      }
      if (selectedSector !== 'ALL' && p.sector_category !== selectedSector) return false;
      if (aiOnly && !p.is_ai_innovation) return false;
      if (fundingOnly) {
        const fs = String(p.proposed_funding_sources || p.funding_source || '').toLowerCase();
        if (!fs || fs === 'general stewardship') return false;
      }
      if (q) {
        const hay = `${p.title} ${p.program_code} ${p.description} ${p.executive_summary || ''} ${p.target_beneficiaries} ${p.ai_category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [programs, selectedDivFilter, selectedSdg, selectedSector, aiOnly, fundingOnly, searchQuery]);

  const approvedAiPrograms = useMemo(
    () => programs.filter((p) => Boolean(p.is_ai_innovation)),
    [programs],
  );

  const fundingCategories = useMemo(() => {
    const set = new Set<string>(['ALL']);
    for (const o of fundingOpportunities) {
      if (o.funding_category) set.add(String(o.funding_category));
    }
    return Array.from(set);
  }, [fundingOpportunities]);

  const filteredOpportunities = useMemo(() => {
    const q = fundingSearch.trim().toLowerCase();
    return fundingOpportunities.filter((o) => {
      if (fundingCatFilter !== 'ALL' && o.funding_category !== fundingCatFilter) return false;
      if (q) {
        const hay = `${o.title} ${o.funder_name} ${o.official_program_name || ''} ${o.funding_category || ''} ${o.eligibility_notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [fundingOpportunities, fundingSearch, fundingCatFilter]);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      {/* 1. Hero Section */}
      <section className="glass-panel relative overflow-hidden rounded-2xl p-5 sm:p-8 lg:p-10">
        <div className="gold-hairline absolute inset-x-10 top-0 opacity-75" />
        <div className="grid items-end gap-6 sm:gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <p className="text-[11px] sm:text-xs font-semibold tracking-widest uppercase text-[#0B6B2B]">
              {ORG_INFO.legalName} · Reg. No. {ORG_INFO.regNumber} · {ORG_INFO.tagline}
            </p>
            <h1 className="mt-2 font-serif text-[clamp(1.75rem,6vw,3rem)] leading-[1.12] font-bold tracking-tight text-[#0C2D58]">
              Sustainable Community Development Programs
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#0C2D58]/85 sm:text-base">
              {ORG_INFO.promise}. Explore verified community initiatives aligned with the{' '}
              <strong>United Nations 17 Sustainable Development Goals (SDGs)</strong>, Philippine national priorities,
              and our six integrated ministry and development divisions.
            </p>
          </div>
          <div className="min-w-0 lg:col-span-4 space-y-3">
            <div className="rounded-xl border border-[#D4AF37]/40 bg-[#FCFBF5] p-4 text-xs text-[#0C2D58]/85">
              <p className="font-semibold text-[#0B6B2B]">Governance &amp; Transparency Standard</p>
              <p className="mt-1 leading-relaxed">
                Only Director-approved and published programs appear in the public catalog below ({programs.length}{' '}
                published · {pendingTemplatesCount} SDG program blueprints currently in internal review).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/sustainability')}
              className="btn-gold-glow flex w-full items-center justify-between gap-2 rounded-xl bg-[#0B6B2B] px-4 py-3 text-left text-xs font-semibold text-white hover:bg-[#074C1E]"
            >
              <span>Explore Sustainable Development &amp; Global Partnerships (20 Initiatives)</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. 17-SDG Interactive Framework Filter Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-[#B08D22]">
              UN 2030 Agenda Alignment
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0C2D58]">
              Filter by Sustainable Development Goal (SDG 1–17)
            </h2>
          </div>
          {selectedSdg !== 0 && (
            <button
              type="button"
              onClick={() => setSelectedSdg(0)}
              className="text-xs font-semibold text-[#0B6B2B] hover:underline whitespace-nowrap shrink-0"
            >
              Clear SDG Filter (Show All 17 Goals)
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-9">
          <button
            type="button"
            onClick={() => setSelectedSdg(0)}
            className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-colors ${
              selectedSdg === 0
                ? 'border-[#0B6B2B] bg-[#0B6B2B] text-white'
                : 'border-[#0C2D58]/12 bg-white text-[#0C2D58] hover:border-[#D4AF37]'
            }`}
          >
            <span className="font-mono text-xs font-semibold">ALL SDGs</span>
            <span className="mt-1 text-xs font-medium leading-tight">All 17 Goals</span>
            <span className={`mt-2 font-mono text-[11px] tabular-nums ${selectedSdg === 0 ? 'text-white/85' : 'text-[#0C2D58]/60'}`}>
              {programs.length} live
            </span>
          </button>

          {SDG_GOALS.map((goal) => {
            const stat = sdgStats.find((s) => s.sdgNumber === goal.sdgNumber || s.sdg_number === goal.sdgNumber);
            const liveCount = stat ? Number(stat.publicProgramsCount || 0) : 0;
            const active = selectedSdg === goal.sdgNumber;
            return (
              <button
                key={goal.sdgNumber}
                type="button"
                onClick={() => setSelectedSdg(active ? 0 : goal.sdgNumber)}
                className={`relative flex flex-col justify-between overflow-hidden rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-[#0C2D58] bg-[#0C2D58] text-white'
                    : 'border-[#0C2D58]/12 bg-white text-[#0C2D58] hover:border-[#D4AF37]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ backgroundColor: goal.colorHex }}
                />
                <span className="mt-0.5 font-mono text-[11px] font-bold" style={!active ? { color: goal.colorHex } : undefined}>
                  SDG {String(goal.sdgNumber).padStart(2, '0')}
                </span>
                <span className="mt-1 line-clamp-2 text-[11px] font-semibold leading-snug">{goal.shortName}</span>
                <span className={`mt-2 font-mono text-[11px] tabular-nums ${active ? 'text-white/80' : 'text-[#0C2D58]/60'}`}>
                  {liveCount} live
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Multi-Filters Bar (Divisions, Sectors, AI Innovation, Funding-Supported, Search) */}
      <section className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0C2D58]">
            <Filter className="h-4 w-4 text-[#0B6B2B]" />
            <span>Program Directory Filters</span>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#0C2D58]/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search programs, SDGs, keywords..."
              className="w-full rounded-lg border border-[#0C2D58]/20 bg-white py-2 pr-3 pl-9 text-xs text-[#0C2D58] focus:border-[#0B6B2B] focus:outline-none"
            />
          </div>
        </div>

        {/* Divisions */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDivFilter(0)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedDivFilter === 0
                ? 'bg-[#0B6B2B] text-white'
                : 'border border-[#0C2D58]/15 bg-white text-[#0C2D58] hover:border-[#D4AF37]'
            }`}
          >
            All Divisions
          </button>
          {PROGRAM_DIVISIONS.map((div) => (
            <button
              key={div.id}
              type="button"
              onClick={() => setSelectedDivFilter(div.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedDivFilter === div.id
                  ? 'bg-[#0B6B2B] text-white'
                  : 'border border-[#0C2D58]/15 bg-white text-[#0C2D58] hover:border-[#D4AF37]'
              }`}
            >
              {div.shortName}
            </button>
          ))}
        </div>

        {/* Sector & Feature Toggles */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 border-t border-[#0C2D58]/10 pt-3">
          <select
            aria-label="Filter by sector"
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            className="w-full sm:w-auto rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-xs font-medium text-[#0C2D58]"
          >
            {SECTORS.map((sec) => (
              <option key={sec} value={sec}>
                {sec === 'ALL' ? 'All Sectors' : sec}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setAiOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              aiOnly
                ? 'bg-[#0C2D58] text-[#F9F5E6]'
                : 'border border-[#0C2D58]/20 bg-white text-[#0C2D58] hover:border-[#D4AF37]'
            }`}
          >
            <Bot className="h-3.5 w-3.5 shrink-0" />
            <span>AI Innovation Network</span>
          </button>

          <button
            type="button"
            onClick={() => setFundingOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              fundingOnly
                ? 'bg-[#B08D22] text-white'
                : 'border border-[#0C2D58]/20 bg-white text-[#0C2D58] hover:border-[#D4AF37]'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5 shrink-0" />
            <span>Grant &amp; Partner Funded</span>
          </button>
        </div>
      </section>

      {/* 4. Approved Public Programs Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-[#0C2D58]">
            Approved Community Programs ({filteredPrograms.length})
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredPrograms.length === 0 ? (
            <div className="glass-panel col-span-full rounded-2xl p-8 text-center space-y-3">
              <p className="font-serif text-xl font-semibold text-[#0C2D58]">
                No Published Programs Match This Filter Yet
              </p>
              <p className="mx-auto max-w-2xl text-sm text-[#0C2D58]/75">
                GOTHG Church Incorporated maintains a strict human-review gate: {pendingTemplatesCount} SDG program
                blueprints (spanning all 17 SDGs and 6 Divisions) are cataloged internally and await Division Director
                &amp; Executive authorization before public activation.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDivFilter(0);
                    setSelectedSdg(0);
                    setSelectedSector('ALL');
                    setAiOnly(false);
                    setFundingOnly(false);
                    setSearchQuery('');
                  }}
                  className="rounded-lg border border-[#0C2D58]/20 bg-white px-4 py-2 text-xs font-semibold text-[#0C2D58]"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/events')}
                  className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white"
                >
                  View Upcoming Community Events
                </button>
              </div>
            </div>
          ) : (
            filteredPrograms.map((p) => {
              const sdg = SDG_GOALS.find((g) => g.sdgNumber === Number(p.primary_sdg || 1));
              return (
                <article
                  key={p.id}
                  className="glass-panel relative flex flex-col justify-between overflow-hidden rounded-2xl p-6"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-1"
                    style={{ backgroundColor: sdg?.colorHex || '#0B6B2B' }}
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#0C2D58]/65">
                      <span className="font-mono font-semibold" style={{ color: sdg?.colorHex || '#0B6B2B' }}>
                        SDG {String(p.primary_sdg || 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{p.program_code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.status}</span>
                    </div>

                    <h3 className="mt-2 font-serif text-xl font-semibold text-[#0C2D58]">{p.title}</h3>
                    <p className="mt-1 text-xs font-medium text-[#0B6B2B]">{p.division_name}</p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#0C2D58]/80">
                      {p.executive_summary || p.description}
                    </p>

                    <div className="mt-3 space-y-1 border-t border-[#0C2D58]/10 pt-3 text-xs text-[#0C2D58]/70">
                      <p>
                        <strong>Beneficiaries:</strong> {p.target_beneficiaries}
                      </p>
                      {p.is_ai_innovation ? (
                        <p className="font-medium text-[#0C2D58]">
                          AI Track: {p.ai_category || 'GOTHG AI Innovation Network'}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#D4AF37]/25 pt-4">
                    <button
                      type="button"
                      onClick={() => openLearnMore(p)}
                      className="text-xs font-semibold text-[#0C2D58] hover:text-[#0B6B2B] whitespace-nowrap shrink-0"
                    >
                      Learn More
                    </button>
                    <button
                      type="button"
                      onClick={() => onParticipate(p.id)}
                      className="btn-gold-glow rounded-lg bg-[#0B6B2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#074C1E] whitespace-nowrap shrink-0"
                    >
                      Participate
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* 5. Dedicated Section: AI Innovation and Community Technology Programs */}
      <section className="glass-navy relative overflow-hidden rounded-3xl p-5 text-[#F9F5E6] sm:p-10">
        <div className="gold-hairline absolute inset-x-10 top-0 opacity-80" />
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF37]/30 pb-5">
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold tracking-widest uppercase text-[#D4AF37]">
              {ORG_INFO.aiInitiativeName} · 18 Specialized Development Categories
            </p>
            <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
              AI Innovation and Community Technology Programs
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-[#F9F5E6]/80">
              Ethical, human-centered AI education, applied research, civic tools, and cybersecurity initiatives built
              strictly under Philippine RA 10173 privacy safeguards and mandatory human approval.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/ai-network')}
            className="inline-flex w-full sm:w-auto min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#43B649]"
          >
            <span>Explore 18 AI Agents &amp; Hub</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </div>

        <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {AI_DEVELOPMENT_PROGRAM_CATEGORIES.map((cat, idx) => (
            <div
              key={cat}
              className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/20 bg-[#0C2D58]/50 px-3.5 py-2.5 text-xs"
            >
              <span className="font-mono text-[#D4AF37] tabular-nums">{String(idx + 1).padStart(2, '0')}.</span>
              <span className="text-[#F9F5E6]/90">{cat}</span>
            </div>
          ))}
        </div>

        {approvedAiPrograms.length > 0 && (
          <div className="mt-6 border-t border-[#D4AF37]/25 pt-5">
            <h3 className="font-serif text-lg font-semibold text-[#F3E5AB]">
              Published AI Innovation Programs ({approvedAiPrograms.length})
            </h3>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {approvedAiPrograms.map((ap) => (
                <div key={ap.id} className="rounded-xl border border-[#D4AF37]/30 bg-white/5 p-4 text-xs">
                  <p className="font-mono text-[#D4AF37]">
                    {ap.program_code} · {ap.ai_category || 'AI Innovation'}
                  </p>
                  <p className="mt-1 font-serif text-base font-semibold text-white">{ap.title}</p>
                  <p className="mt-1 text-[#F9F5E6]/80">{ap.executive_summary || ap.description}</p>
                  <button
                    type="button"
                    onClick={() => openLearnMore(ap)}
                    className="mt-3 font-semibold text-[#D4AF37] hover:underline"
                  >
                    Inspect Program Details
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 6. Dedicated Section: Strategic Partnerships and Funding Opportunities */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF37]/30 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-[#0B6B2B]">
              Prospective Grants, Institutional Calls &amp; Partnerships
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#0C2D58]">
              Strategic Partnerships and Funding Opportunities
            </h2>
            <p className="mt-1 max-w-3xl text-xs text-[#0C2D58]/75">
              Listings below distinguish prospective institutional opportunities requiring official portal verification from
              confirmed partnerships. GOTHG never claims external grants or partner support as approved until written
              agreements are executed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/funding')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6B2B] hover:underline whitespace-nowrap shrink-0"
          >
            Full Funding Transparency Page
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#0C2D58]/45" />
            <input
              type="text"
              value={fundingSearch}
              onChange={(e) => setFundingSearch(e.target.value)}
              placeholder="Search funders (DOST, UN, ADB, Google.org...)"
              className="w-full rounded-lg border border-[#0C2D58]/20 bg-white py-2 pr-3 pl-9 text-xs text-[#0C2D58]"
            />
          </div>
          <select
            aria-label="Filter funding category"
            value={fundingCatFilter}
            onChange={(e) => setFundingCatFilter(e.target.value)}
            className="w-full sm:w-auto rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-xs text-[#0C2D58]"
          >
            {fundingCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'ALL' ? 'All Funding Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOpportunities.slice(0, 9).map((opp) => (
            <div key={opp.id} className="glass-panel flex flex-col justify-between rounded-2xl p-5 text-xs">
              <div>
                <p className="font-mono text-[11px] text-[#B08D22]">
                  {opp.funding_category || 'Institutional Grant'} · {opp.eligibility_assessment || 'Requires Verification'}
                </p>
                <h3 className="mt-1.5 font-serif text-base font-semibold text-[#0C2D58]">{opp.title}</h3>
                <p className="mt-1 font-medium text-[#0B6B2B]">{opp.funder_name}</p>
                <p className="mt-2 line-clamp-3 text-[#0C2D58]/80">{opp.eligibility_notes}</p>
              </div>
              <div className="mt-4 space-y-1 border-t border-[#0C2D58]/10 pt-3 text-[11px] text-[#0C2D58]/70">
                <p>
                  <strong>Status:</strong> {opp.source_reliability || 'Requires Official Confirmation'}
                </p>
                <p className="font-mono tabular-nums">
                  Indicative Ceiling: ₱{Number(opp.potential_amount_php || 0).toLocaleString()} · Deadline:{' '}
                  {opp.deadline || 'Rolling / TBA'}
                </p>
                {opp.source_url && (
                  <a
                    href={opp.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 pt-1 font-semibold text-[#0B6B2B] hover:underline"
                  >
                    Official Portal <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        {partnerships.length > 0 && (
          <div className="glass-panel rounded-2xl p-6">
            <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
              Verified Active Partner Agreements ({partnerships.length})
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {partnerships.map((pt) => (
                <div key={pt.id} className="border-t border-[#0C2D58]/10 pt-2.5 text-xs">
                  <p className="font-semibold text-[#0C2D58]">{pt.organization_name}</p>
                  <p className="text-[#0C2D58]/70">
                    {pt.partner_type} · MOA: {pt.moa_status}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Learn More Program Detail Modal */}
      {detailProgram && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D58]/55 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D4AF37]/40 bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#0C2D58]/10 pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-[#0B6B2B]">
                  {detailProgram.program_code} · SDG {String(detailProgram.primary_sdg || 1).padStart(2, '0')} ·{' '}
                  {detailProgram.division_name}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-[#0C2D58]">{detailProgram.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailProgram(null)}
                aria-label="Close program details"
                className="rounded-lg border border-[#0C2D58]/15 p-2 text-[#0C2D58] hover:bg-[#F9F5E6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm text-[#0C2D58]/85">
              <p className="leading-relaxed">{detailProgram.description}</p>
              <div className="grid gap-3 rounded-xl border border-[#0C2D58]/10 bg-[#FCFBF5] p-4 text-xs sm:grid-cols-2">
                <p>
                  <strong>Geographic Coverage:</strong> {detailProgram.geographic_coverage || 'Local Community'}
                </p>
                <p>
                  <strong>Target Beneficiaries:</strong> {detailProgram.target_beneficiaries}
                </p>
                <p>
                  <strong>Implementation Timeline:</strong> {detailProgram.implementation_timeline || '12 Months'}
                </p>
                <p>
                  <strong>Lead Coordinator:</strong> {detailProgram.coordinator_name}
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#0C2D58]">Objectives</h3>
                <p className="mt-1 text-xs leading-relaxed">{detailProgram.objectives}</p>
              </div>
              {detailProgram.expected_outcomes && (
                <div>
                  <h3 className="font-semibold text-[#0C2D58]">Expected Outcomes</h3>
                  <p className="mt-1 text-xs leading-relaxed">{detailProgram.expected_outcomes}</p>
                </div>
              )}
              {detailExtras.indicators.length > 0 && (
                <div>
                  <h3 className="font-semibold text-[#0C2D58]">Impact Indicators (Planned vs Verified)</h3>
                  <div className="mt-2 space-y-1.5 text-xs">
                    {detailExtras.indicators.map((ind) => (
                      <div key={ind.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#0C2D58]/10 pt-1.5">
                        <span>{ind.indicator_name}</span>
                        <span className="font-mono tabular-nums text-[#0B6B2B]">
                          Planned: {ind.planned_target} · Reported: {ind.reported_value} · Verified: {ind.verified_value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex items-center gap-2 rounded-lg border border-[#0B6B2B]/20 bg-[#0B6B2B]/5 p-3 text-xs text-[#0B6B2B]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Approved for public participation under GOTHG governance safeguards.</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#0C2D58]/10 pt-4">
              <button
                type="button"
                onClick={() => setDetailProgram(null)}
                className="rounded-lg border border-[#0C2D58]/20 px-4 py-2 text-xs font-semibold text-[#0C2D58]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = detailProgram.id;
                  setDetailProgram(null);
                  onParticipate(id);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Participate in Program
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
