import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Filter,
  Globe2,
  Handshake,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ResilientPhoto } from '../lib/visualAssets';
import { ProgramCardVisual, SUSTAINABLE_HERO_IMAGE } from '../lib/sustainableVisuals';
import { ORG_INFO, PROGRAM_DIVISIONS } from '../shared/constants';
import { SDG_GOALS } from '../shared/sdgCatalog';
import {
  PARTNERSHIP_CATEGORIES,
  PARTNERSHIP_OPPORTUNITY_CARDS,
  SUSTAINABLE_COMMITMENTS,
} from '../shared/sustainablePortfolio';
import type { AuthUserSummary } from '../components/HeaderFooter';

interface SustainableDevelopmentPageProps {
  user: AuthUserSummary | null;
  activeDivisionPrograms: any[];
  onNavigate: (path: string) => void;
  onParticipate: (programId: number) => void;
}

function parseJsonList<T = string>(raw: unknown, fallback: T[] = []): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function SustainableDevelopmentPage({
  user,
  activeDivisionPrograms,
  onNavigate,
  onParticipate,
}: SustainableDevelopmentPageProps) {
  const division6 = PROGRAM_DIVISIONS[5];
  const [portfolio, setPortfolio] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingTemplatesCount, setPendingTemplatesCount] = useState<number>(54);

  // Search & 5 filter criteria
  const [searchQuery, setSearchQuery] = useState('');
  const [sdgFilter, setSdgFilter] = useState<number>(0);
  const [sectorFilter, setSectorFilter] = useState<string>('ALL');
  const [themeFilter, setThemeFilter] = useState<string>('ALL');
  const [beneficiaryFilter, setBeneficiaryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [showAdditional, setShowAdditional] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState<any | null>(null);

  // Partnership inquiry form
  const [inquiryForm, setInquiryForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    organization: '',
    category: 'Grant Funding',
    subject: 'Development Partnership Inquiry',
    message: '',
  });
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquiryFeedback, setInquiryFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ programs: any[]; pendingReviewTemplates?: number }>('/api/public/sustainable-portfolio')
      .then((res) => {
        setPortfolio(res.programs || []);
        if (typeof res.pendingReviewTemplates === 'number') {
          setPendingTemplatesCount(res.pendingReviewTemplates);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filterOptions = useMemo(() => {
    const sectors = new Set<string>();
    const themes = new Set<string>();
    const statuses = new Set<string>();
    const beneficiaryGroups = [
      'Smallholder farmers',
      'Students & Youth',
      'Women',
      'Senior citizens',
      'Persons with disabilities',
      'Underserved households',
      'Community organizations & Volunteers',
    ];

    for (const p of portfolio) {
      if (p.sector_category) sectors.add(String(p.sector_category));
      if (p.status) statuses.add(String(p.status));
      for (const th of parseJsonList<string>(p.potential_funding_themes, [])) {
        if (th) themes.add(th);
      }
    }
    return {
      sectors: Array.from(sectors).sort(),
      themes: Array.from(themes).sort(),
      statuses: Array.from(statuses).sort(),
      beneficiaryGroups,
    };
  }, [portfolio]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      sdgFilter !== 0 ||
      sectorFilter !== 'ALL' ||
      themeFilter !== 'ALL' ||
      beneficiaryFilter !== 'ALL' ||
      statusFilter !== 'ALL',
  );

  const filteredPortfolio = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return portfolio.filter((p) => {
      const sdgs = parseJsonList<number>(p.sdg_numbers_json, [Number(p.primary_sdg || 1)]);
      const themes = parseJsonList<string>(p.potential_funding_themes, []);
      const activities = parseJsonList<string>(p.proposed_activities, []);

      if (sdgFilter !== 0 && Number(p.primary_sdg) !== sdgFilter && !sdgs.includes(sdgFilter)) {
        return false;
      }
      if (sectorFilter !== 'ALL' && String(p.sector_category || '') !== sectorFilter) {
        return false;
      }
      if (themeFilter !== 'ALL' && !themes.some((t) => t.toLowerCase() === themeFilter.toLowerCase())) {
        return false;
      }
      if (beneficiaryFilter !== 'ALL') {
        const ben = String(p.target_beneficiaries || '').toLowerCase();
        const key = beneficiaryFilter.toLowerCase();
        if (
          key === 'students & youth'
            ? !ben.includes('student') && !ben.includes('youth') && !ben.includes('children')
            : key === 'community organizations & volunteers'
              ? !ben.includes('organization') && !ben.includes('volunteer') && !ben.includes('coordinator')
              : !ben.includes(key.replace('underserved ', '').split(' ')[0])
        ) {
          return false;
        }
      }
      if (statusFilter !== 'ALL' && String(p.status || '') !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = [
          p.program_code,
          p.title,
          p.description,
          p.sector_category,
          p.target_beneficiaries,
          p.development_problem,
          p.proposed_solution,
          ...themes,
          ...activities,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [portfolio, searchQuery, sdgFilter, sectorFilter, themeFilter, beneficiaryFilter, statusFilter]);

  const coreCommunityPrograms = useMemo(
    () => filteredPortfolio.filter((p) => !p.is_ai_innovation && !p.is_additional_initiative),
    [filteredPortfolio],
  );
  const aiPrograms = useMemo(
    () => filteredPortfolio.filter((p) => Boolean(p.is_ai_innovation) && !p.is_additional_initiative),
    [filteredPortfolio],
  );
  const additionalInitiatives = useMemo(
    () => filteredPortfolio.filter((p) => Boolean(p.is_additional_initiative)),
    [filteredPortfolio],
  );

  const sdgMatchCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const goal of SDG_GOALS) counts[goal.sdgNumber] = 0;
    for (const p of portfolio) {
      const nums = new Set<number>([
        Number(p.primary_sdg || 1),
        ...parseJsonList<number>(p.sdg_numbers_json, []),
      ]);
      for (const n of nums) {
        if (counts[n] !== undefined) counts[n] += 1;
      }
    }
    return counts;
  }, [portfolio]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setSdgFilter(0);
    setSectorFilter('ALL');
    setThemeFilter('ALL');
    setBeneficiaryFilter('ALL');
    setStatusFilter('ALL');
  };

  const scrollToElement = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectSdg = (sdgNumber: number) => {
    setSdgFilter((prev) => (prev === sdgNumber ? 0 : sdgNumber));
    scrollToElement('sdg-program-portfolio');
  };

  const handleInquireAboutProgram = (prog: any) => {
    setInquiryForm((prev) => ({
      ...prev,
      subject: `Development Partnership Inquiry: ${prog.program_code} — ${prog.title}`,
      message: `We are writing to explore grant, technical, or partnership collaboration for ${prog.program_code} (${prog.title}).`,
    }));
    setSelectedProgram(null);
    scrollToElement('partnership-inquiry');
  };

  const submitPartnershipInquiry = async (e: FormEvent) => {
    e.preventDefault();
    setInquirySubmitting(true);
    setInquiryFeedback(null);
    try {
      const fullSubject = inquiryForm.organization.trim()
        ? `${inquiryForm.subject} [${inquiryForm.category} · ${inquiryForm.organization.trim()}]`
        : `${inquiryForm.subject} [${inquiryForm.category}]`;

      await apiFetch('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({
          fullName: inquiryForm.fullName.trim(),
          email: inquiryForm.email.trim(),
          subject: fullSubject,
          message: inquiryForm.message.trim(),
        }),
      });
      setInquiryFeedback({
        type: 'success',
        text: 'Thank you. Your partnership inquiry has been recorded for review by the GOTHG Program Development & Partnerships Office.',
      });
      setInquiryForm((prev) => ({
        ...prev,
        organization: '',
        message: '',
      }));
    } catch (err: any) {
      setInquiryFeedback({ type: 'error', text: err.message || 'Unable to submit partnership inquiry.' });
    } finally {
      setInquirySubmitting(false);
    }
  };

  const renderProgramCard = (p: any, darkSurface = false) => {
    const sdgNums = parseJsonList<number>(p.sdg_numbers_json, [Number(p.primary_sdg || 1)]);
    const themes = parseJsonList<string>(p.potential_funding_themes, []);
    const objectives =
      p.objectivesList && p.objectivesList.length > 0
        ? p.objectivesList.map((o: any) => o.statement)
        : String(p.objectives || '')
            .split(';')
            .map((s) => s.trim())
            .filter(Boolean);
    const activities = parseJsonList<string>(p.proposed_activities, []);

    return (
      <article
        key={p.id}
        className={`group flex flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${
          darkSurface
            ? 'border-[#D4AF37]/30 bg-[#0A2549]/90 text-[#F9F5E6] hover:border-[#D4AF37]/70'
            : 'glass-panel border-[#0C2D58]/12 hover:border-[#D4AF37]/70'
        }`}
      >
        <div>
          <ProgramCardVisual program={p} />

          <div className="p-6 space-y-4">
            {/* SDG Alignment + Status Strip (Unboxed Editorial Hierarchy) */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <div className="flex flex-wrap items-center gap-1.5">
                {sdgNums.slice(0, 5).map((n) => {
                  const goal = SDG_GOALS.find((g) => g.sdgNumber === n);
                  return (
                    <span
                      key={n}
                      className="inline-flex items-center gap-1 font-semibold"
                      style={{ color: darkSurface ? '#F3E5AB' : goal?.colorHex || '#0B6B2B' }}
                    >
                      <span
                        className="inline-block h-2 w-2 rounded-xs"
                        style={{ backgroundColor: goal?.colorHex || '#0B6B2B' }}
                      />
                      SDG {String(n).padStart(2, '0')}
                    </span>
                  );
                })}
              </div>
              <span className={darkSurface ? 'text-[#43B649]' : 'text-[#0B6B2B]'}>{p.status}</span>
            </div>

            <div>
              <h3
                className={`font-serif text-xl font-bold leading-snug ${
                  darkSurface ? 'text-white' : 'text-[#0C2D58]'
                }`}
              >
                {p.title}
              </h3>
              <p className={`mt-2 text-sm leading-relaxed ${darkSurface ? 'text-[#F9F5E6]/82' : 'text-[#0C2D58]/80'}`}>
                {p.description}
              </p>
            </div>

            {/* Key Objectives or AI Key Activities */}
            {p.is_ai_innovation && activities.length > 0 ? (
              <div className={`border-t pt-3 text-xs ${darkSurface ? 'border-[#D4AF37]/20' : 'border-[#0C2D58]/10'}`}>
                <p className={`font-semibold ${darkSurface ? 'text-[#D4AF37]' : 'text-[#0B6B2B]'}`}>
                  Key Activities
                </p>
                <ul className={`mt-1.5 space-y-1 ${darkSurface ? 'text-[#F9F5E6]/85' : 'text-[#0C2D58]/80'}`}>
                  {activities.slice(0, 4).map((act) => (
                    <li key={act} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#43B649]" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              objectives.length > 0 && (
                <div className={`border-t pt-3 text-xs ${darkSurface ? 'border-[#D4AF37]/20' : 'border-[#0C2D58]/10'}`}>
                  <p className={`font-semibold ${darkSurface ? 'text-[#D4AF37]' : 'text-[#0B6B2B]'}`}>
                    Key Objectives
                  </p>
                  <ul className={`mt-1.5 space-y-1 ${darkSurface ? 'text-[#F9F5E6]/85' : 'text-[#0C2D58]/80'}`}>
                    {objectives.slice(0, 3).map((obj: string) => (
                      <li key={obj} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B6B2B]" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            )}

            <div className={`space-y-1.5 text-xs ${darkSurface ? 'text-[#F9F5E6]/75' : 'text-[#0C2D58]/75'}`}>
              <p>
                <strong className={darkSurface ? 'text-white' : 'text-[#0C2D58]'}>Target Beneficiaries:</strong>{' '}
                {p.target_beneficiaries}
              </p>
              {themes.length > 0 && (
                <p>
                  <strong className={darkSurface ? 'text-white' : 'text-[#0C2D58]'}>Funding Themes:</strong>{' '}
                  {themes.join(' · ')}
                </p>
              )}
            </div>
          </div>
        </div>

        <div
          className={`flex items-center justify-between gap-3 border-t px-6 py-4 ${
            darkSurface ? 'border-[#D4AF37]/25 bg-[#081D3B]/60' : 'border-[#D4AF37]/25 bg-[#FCFBF5]/70'
          }`}
        >
          <span className={`font-mono text-[11px] ${darkSurface ? 'text-[#F3E5AB]' : 'text-[#0C2D58]/65'}`}>
            {p.program_code}
          </span>
          <button
            type="button"
            onClick={() => setSelectedProgram(p)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              darkSurface
                ? 'bg-[#0B6B2B] text-white hover:bg-[#43B649]'
                : 'btn-gold-glow bg-[#0B6B2B] text-white hover:bg-[#074C1E]'
            }`}
          >
            View Program
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#0C2D58]/70">
        <button type="button" onClick={() => onNavigate('/')} className="hover:text-[#0B6B2B] hover:underline">
          Home
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => onNavigate('/programs')} className="hover:text-[#0B6B2B] hover:underline">
          Programs
        </button>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-[#0B6B2B]">Sustainable Development &amp; Global Partnerships</span>
      </nav>

      {/* 1. HERO SECTION */}
      <section className="glass-panel relative overflow-hidden rounded-3xl p-5 sm:p-10 lg:p-12">
        <div className="gold-hairline absolute inset-x-10 top-0 opacity-80" />
        <div className="grid items-center gap-7 sm:gap-10 lg:grid-cols-12">
          <div className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-7">
            <p className="font-mono text-[11px] sm:text-xs font-semibold tracking-widest uppercase text-[#0B6B2B]">
              GLOBAL DEVELOPMENT INITIATIVES · {ORG_INFO.legalName} · REG. NO. {ORG_INFO.regNumber}
            </p>
            <h1 className="font-serif text-[clamp(1.75rem,6vw,3rem)] leading-[1.12] font-bold tracking-tight text-[#0C2D58]">
              Sustainable Development &amp; Global Partnerships
            </h1>
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#B08D22]">
              {ORG_INFO.operatingName} · {ORG_INFO.tagline} · {ORG_INFO.promise}
            </p>
            <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#0C2D58]/85">
              GOTHG Church Incorporated advances community-centered sustainable development rooted in faith, compassion,
              human dignity, and responsible innovation. Aligned with the United Nations 17 Sustainable Development
              Goals and our six integrated program divisions, these initiatives invite donors, foundations, government
              agencies, and technical collaborators to build resilient, thriving communities together.
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
              <button
                type="button"
                onClick={() => scrollToElement('sdg-program-portfolio')}
                className="btn-gold-glow inline-flex w-full sm:w-auto min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0B6B2B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#074C1E]"
              >
                <span>Explore Our Programs</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => scrollToElement('partnership-inquiry')}
                className="inline-flex w-full sm:w-auto min-h-11 items-center justify-center gap-2 rounded-xl border border-[#0C2D58]/25 bg-white px-5 py-3 text-center text-sm font-semibold text-[#0C2D58] transition-colors hover:border-[#D4AF37] hover:text-[#0B6B2B]"
              >
                <Handshake className="h-4 w-4 shrink-0 text-[#B08D22]" />
                <span>Become a Development Partner</span>
              </button>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-[#0C2D58]/5 shadow-lg">
              <ResilientPhoto
                src={SUSTAINABLE_HERO_IMAGE.src}
                alt={SUSTAINABLE_HERO_IMAGE.alt}
                fallbackTitle="Sustainable Development & Global Partnerships"
                priority
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C2D58]/85 via-[#0C2D58]/35 to-transparent px-4 py-3">
                <p className="text-[11px] font-medium text-[#F9F5E6]">{SUSTAINABLE_HERO_IMAGE.caption}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. OUR COMMITMENT TO SUSTAINABLE DEVELOPMENT + INTERACTIVE 17-SDG GRID */}
      <section className="space-y-8">
        <div className="glass-panel rounded-3xl p-5 sm:p-10 space-y-6">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#B08D22]">
              Institutional Mandate &amp; Accountability
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#0C2D58] sm:text-3xl">
              Our Commitment to Sustainable Development
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#0C2D58]/80">
              Every initiative below reflects a proposed or active scoping program designed for transparent governance,
              RA 10173 privacy protection, and independent verification before claiming measurable outcomes.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SUSTAINABLE_COMMITMENTS.map((item) => (
              <div
                key={item}
                className="flex items-start gap-2.5 rounded-xl border border-[#0C2D58]/10 bg-[#FCFBF5] p-4 text-xs leading-relaxed text-[#0C2D58]/85"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6B2B]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Clickable 17-SDG Matrix */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase text-[#0B6B2B]">
                United Nations 2030 Agenda Alignment
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0C2D58]">
                Click Any Sustainable Development Goal (SDG 1–17) to Filter Initiatives
              </h2>
            </div>
            {sdgFilter !== 0 && (
              <button
                type="button"
                onClick={() => setSdgFilter(0)}
                className="text-xs font-semibold text-[#0B6B2B] hover:underline whitespace-nowrap shrink-0"
              >
                Show All 17 Goals
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-9">
            <button
              type="button"
              onClick={() => setSdgFilter(0)}
              className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-colors ${
                sdgFilter === 0
                  ? 'border-[#0B6B2B] bg-[#0B6B2B] text-white'
                  : 'border-[#0C2D58]/12 bg-white text-[#0C2D58] hover:border-[#D4AF37]'
              }`}
            >
              <span className="font-mono text-xs font-bold">ALL SDGs</span>
              <span className="mt-1 text-xs font-medium leading-tight">All 17 Goals</span>
              <span
                className={`mt-2 font-mono text-[11px] tabular-nums ${
                  sdgFilter === 0 ? 'text-white/85' : 'text-[#0C2D58]/60'
                }`}
              >
                {portfolio.length} programs
              </span>
            </button>

            {SDG_GOALS.map((goal) => {
              const active = sdgFilter === goal.sdgNumber;
              const matchCount = sdgMatchCounts[goal.sdgNumber] || 0;
              return (
                <button
                  key={goal.sdgNumber}
                  type="button"
                  onClick={() => handleSelectSdg(goal.sdgNumber)}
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
                  <span
                    className="mt-0.5 font-mono text-[11px] font-bold"
                    style={!active ? { color: goal.colorHex } : undefined}
                  >
                    SDG {String(goal.sdgNumber).padStart(2, '0')}
                  </span>
                  <span className="mt-1 line-clamp-2 text-[11px] font-semibold leading-snug">{goal.shortName}</span>
                  <span
                    className={`mt-2 font-mono text-[11px] tabular-nums ${
                      active ? 'text-white/80' : 'text-[#0C2D58]/60'
                    }`}
                  >
                    {matchCount} aligned
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. MULTI-FILTER & SEARCH CONTROLS */}
      <section id="sdg-program-portfolio" className="scroll-mt-24 space-y-6">
        <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-[#0B6B2B]" />
              <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">
                Search &amp; Filter Development Programs
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-[#0B6B2B] tabular-nums">
                Showing {filteredPortfolio.length} of {portfolio.length} Initiatives
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#0C2D58] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#0C2D58]/45" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search development programs..."
                aria-label="Search development programs"
                className="w-full rounded-lg border border-[#0C2D58]/20 bg-white py-2 pr-3 pl-9 text-xs text-[#0C2D58] focus:border-[#0B6B2B] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by SDG number"
              value={sdgFilter}
              onChange={(e) => setSdgFilter(Number(e.target.value))}
              className="rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-xs text-[#0C2D58]"
            >
              <option value={0}>All SDG Numbers (1–17)</option>
              {SDG_GOALS.map((g) => (
                <option key={g.sdgNumber} value={g.sdgNumber}>
                  SDG {String(g.sdgNumber).padStart(2, '0')} — {g.shortName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by development sector"
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-xs text-[#0C2D58]"
            >
              <option value="ALL">All Development Sectors</option>
              {filterOptions.sectors.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by funding theme"
              value={themeFilter}
              onChange={(e) => setThemeFilter(e.target.value)}
              className="rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-xs text-[#0C2D58]"
            >
              <option value="ALL">All Funding Themes</option>
              {filterOptions.themes.map((th) => (
                <option key={th} value={th}>
                  {th}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-1">
              <select
                aria-label="Filter by target beneficiary"
                value={beneficiaryFilter}
                onChange={(e) => setBeneficiaryFilter(e.target.value)}
                className="w-full min-w-0 rounded-lg border border-[#0C2D58]/20 bg-white px-2 py-2 text-xs text-[#0C2D58]"
              >
                <option value="ALL">All Beneficiaries</option>
                {filterOptions.beneficiaryGroups.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by program status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full min-w-0 rounded-lg border border-[#0C2D58]/20 bg-white px-2 py-2 text-xs text-[#0C2D58]"
              >
                <option value="ALL">All Statuses</option>
                {filterOptions.statuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {!loading && filteredPortfolio.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
            <p className="font-serif text-xl font-semibold text-[#0C2D58]">
              No programs match your selected filters. Please adjust your search or explore all development initiatives.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="btn-gold-glow rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#074C1E]"
            >
              Explore All Development Initiatives
            </button>
          </div>
        ) : (
          <div className="space-y-14">
            {/* 4. MAIN COMMUNITY DEVELOPMENT PROGRAMS (01–08) */}
            {coreCommunityPrograms.length > 0 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF37]/30 pb-3">
                  <div>
                    <p className="text-xs font-semibold tracking-widest uppercase text-[#0B6B2B]">
                      Core Community Development Portfolio
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-bold text-[#0C2D58] sm:text-3xl">
                      Sustainable Community Development Programs ({coreCommunityPrograms.length})
                    </h2>
                  </div>
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {coreCommunityPrograms.map((p) => renderProgramCard(p, false))}
                </div>
              </div>
            )}

            {/* 5. AI DEVELOPMENT PROGRAMS SECTION (09–12) */}
            {aiPrograms.length > 0 && (
              <div className="glass-navy relative overflow-hidden rounded-3xl p-5 sm:p-10 space-y-6 sm:space-y-8">
                <div className="gold-hairline absolute inset-x-10 top-0 opacity-80" />
                <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#D4AF37]/30 pb-6">
                  <div className="min-w-0 max-w-3xl">
                    <p className="font-mono text-xs font-semibold tracking-widest uppercase text-[#D4AF37]">
                      Initiative of {ORG_INFO.legalName} ({ORG_INFO.regNumber})
                    </p>
                    <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
                      GOTHG AI Innovation &amp; Development Network
                    </h2>
                    <p className="mt-1 font-serif text-lg italic text-[#F3E5AB]">
                      Responsible Artificial Intelligence for Sustainable Communities
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[#F9F5E6]/82">
                      An institutional initiative of {ORG_INFO.legalName} dedicated to accessible AI literacy, ethical
                      research, climate &amp; agricultural decision support, and human-governed workflow automation under
                      Philippine RA 10173 privacy safeguards.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/ai-network')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#43B649] whitespace-nowrap shrink-0"
                  >
                    <Bot className="h-4 w-4" />
                    Inspect 18-Agent Governance Hub
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  {aiPrograms.map((p) => renderProgramCard(p, true))}
                </div>
              </div>
            )}

            {/* 6. EXPANDABLE MORE DEVELOPMENT INITIATIVES (A1–A8) */}
            {additionalInitiatives.length > 0 && (
              <div className="space-y-5">
                <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
                  <div>
                    <p className="text-xs font-semibold tracking-widest uppercase text-[#B08D22]">
                      Expanded Sector Portfolio ({additionalInitiatives.length} Initiatives)
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-bold text-[#0C2D58]">
                      More Development Initiatives
                    </h2>
                    <p className="mt-1 text-sm text-[#0C2D58]/75">
                      Housing &amp; accessibility, WASH, child protection, women’s leadership, peacebuilding, heritage,
                      M&amp;E research, and volunteer coalition programs.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAdditional((v) => !v)}
                    aria-expanded={showAdditional || hasActiveFilters}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#0C2D58]/25 bg-white px-4 py-2.5 text-xs font-semibold text-[#0C2D58] hover:border-[#D4AF37] hover:text-[#0B6B2B] whitespace-nowrap shrink-0"
                  >
                    {showAdditional || hasActiveFilters ? (
                      <>
                        Collapse Additional Initiatives
                        <ChevronUp className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        Explore {additionalInitiatives.length} More Development Initiatives
                        <ChevronDown className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>

                {(showAdditional || hasActiveFilters) && (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {additionalInitiatives.map((p) => renderProgramCard(p, false))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 7. GLOBAL FUNDING & STRATEGIC PARTNERSHIPS SECTION */}
      <section className="space-y-10">
        <div className="glass-panel rounded-3xl p-7 sm:p-10 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#D4AF37]/30 pb-6">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#0B6B2B]">
                Institutional Collaboration &amp; Resource Stewardship
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-[#0C2D58]">
                Global Funding &amp; Strategic Partnerships
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#0C2D58]/80">
                {ORG_INFO.legalName} welcomes transparent, MoA-governed collaboration across public, philanthropic,
                academic, and corporate social responsibility channels. Prospective funding programs listed across our
                registry undergo formal verification prior to proposal submission.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => scrollToElement('partnership-inquiry')}
                className="btn-gold-glow inline-flex items-center gap-2 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#074C1E] whitespace-nowrap shrink-0"
              >
                Explore Partnership Opportunities
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/funding')}
                className="rounded-xl border border-[#0C2D58]/25 bg-white px-4 py-2.5 text-xs font-semibold text-[#0C2D58] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
              >
                Prospective Funding Calls
              </button>
            </div>
          </div>

          {/* 11 Partner Categories */}
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
              Partner Organizations &amp; Collaboration Ecosystem
            </h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {PARTNERSHIP_CATEGORIES.map((cat, idx) => (
                <div
                  key={cat}
                  className="flex items-center gap-2.5 rounded-xl border border-[#0C2D58]/10 bg-[#FCFBF5] px-4 py-2.5 text-xs font-medium text-[#0C2D58]"
                >
                  <span className="font-mono text-[11px] font-semibold text-[#B08D22] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{cat}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 6 Partnership Opportunity Cards */}
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Partnership Opportunity Tracks</h3>
            <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {PARTNERSHIP_OPPORTUNITY_CARDS.map((card) => (
                <div
                  key={card.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/35 bg-white p-6"
                >
                  <div>
                    <Globe2 className="h-5 w-5 text-[#0B6B2B]" />
                    <h4 className="mt-3 font-serif text-lg font-bold text-[#0C2D58]">{card.title}</h4>
                    <p className="mt-2 text-xs leading-relaxed text-[#0C2D58]/80">{card.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setInquiryForm((prev) => ({
                        ...prev,
                        category: card.title,
                        subject: `Development Partnership Inquiry — ${card.title}`,
                      }));
                      scrollToElement('partnership-inquiry');
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6B2B] hover:underline"
                  >
                    Discuss {card.title}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Partnership Inquiry Form */}
        <form
          id="partnership-inquiry"
          onSubmit={submitPartnershipInquiry}
          className="glass-panel scroll-mt-24 rounded-3xl p-7 sm:p-10 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0C2D58]/10 pb-4">
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase text-[#0B6B2B]">
                Direct Institutional Desk
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#0C2D58]">
                Development Partnership Inquiry Form
              </h2>
              <p className="mt-1 text-xs text-[#0C2D58]/75">
                Inquiries are logged securely for the {ORG_INFO.legalName} Partnerships &amp; Development Committee.
              </p>
            </div>
            <div className="text-right text-xs text-[#0C2D58]/75 space-y-1">
              <p className="font-semibold text-[#0C2D58]">Contact Person: {ORG_INFO.contactPerson}</p>
              <p className="font-semibold text-[#0C2D58]">{ORG_INFO.email}</p>
              <p className="font-mono">{ORG_INFO.mobilePhone}</p>
              <p className="text-[11px]">{ORG_INFO.officeAddress}</p>
            </div>
          </div>

          {inquiryFeedback && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-medium ${
                inquiryFeedback.type === 'success'
                  ? 'border-[#0B6B2B]/30 bg-[#0B6B2B]/10 text-[#0B6B2B]'
                  : 'border-red-300 bg-red-50 text-red-800'
              }`}
            >
              {inquiryFeedback.text}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div>
              <label className="font-semibold text-[#0C2D58]">Full Name / Representative *</label>
              <input
                type="text"
                required
                value={inquiryForm.fullName}
                onChange={(e) => setInquiryForm({ ...inquiryForm, fullName: e.target.value })}
                placeholder="Your full name"
                className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-[#0C2D58]">Official Email *</label>
              <input
                type="email"
                required
                value={inquiryForm.email}
                onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })}
                placeholder="name@organization.org"
                className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-[#0C2D58]">Organization / Agency</label>
              <input
                type="text"
                value={inquiryForm.organization}
                onChange={(e) => setInquiryForm({ ...inquiryForm, organization: e.target.value })}
                placeholder="Foundation, LGU, University, CSR..."
                className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-[#0C2D58]">Collaboration Track</label>
              <select
                value={inquiryForm.category}
                onChange={(e) => setInquiryForm({ ...inquiryForm, category: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm"
              >
                {PARTNERSHIP_OPPORTUNITY_CARDS.map((c) => (
                  <option key={c.id} value={c.title}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 text-xs">
            <div>
              <label className="font-semibold text-[#0C2D58]">Subject *</label>
              <input
                type="text"
                required
                value={inquiryForm.subject}
                onChange={(e) => setInquiryForm({ ...inquiryForm, subject: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-[#0C2D58]">Proposal or Collaboration Notes *</label>
              <textarea
                rows={4}
                required
                value={inquiryForm.message}
                onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                placeholder="Share your target SDG focus, community geography, grant scope, or technical collaboration interest..."
                className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-[11px] text-[#0C2D58]/65">
              Protected under RA 10173 (Philippine Data Privacy Act). {pendingTemplatesCount} additional SDG blueprints
              remain in internal review.
            </p>
            <button
              type="submit"
              disabled={inquirySubmitting}
              className="btn-gold-glow rounded-xl bg-[#0B6B2B] px-6 py-3 text-xs font-semibold text-white hover:bg-[#074C1E] disabled:opacity-60"
            >
              {inquirySubmitting ? 'Submitting Inquiry...' : 'Submit Partnership Inquiry'}
            </button>
          </div>
        </form>
      </section>

      {/* 8. DIVISION 6 GOVERNANCE & ACTIVE OPERATIONAL PROGRAMS */}
      <section className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0C2D58]/10 pb-4">
          <div>
            <p className="font-mono text-xs font-semibold text-[#0B6B2B]">
              {division6.code} · {division6.name}
            </p>
            <h2 className="mt-1 font-serif text-xl font-semibold text-[#0C2D58]">
              Division Capabilities &amp; Approved Operational Programs
            </h2>
          </div>
          <span className="text-xs text-[#0C2D58]/70">{division6.safeguardNote}</span>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {division6.features.map((feat, i) => (
            <div key={feat} className="border-b border-[#0C2D58]/8 py-2 text-xs text-[#0C2D58]/85">
              <span className="mr-2 font-mono text-[#B08D22]">{String(i + 1).padStart(2, '0')}.</span>
              {feat}
            </div>
          ))}
        </div>

        {activeDivisionPrograms.length > 0 && (
          <div className="border-t border-[#0C2D58]/10 pt-5">
            <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
              Active Approved Division 6 Operational Programs
            </h3>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {activeDivisionPrograms.map((dp) => (
                <div key={dp.id} className="rounded-xl border border-[#0C2D58]/12 bg-white p-5">
                  <p className="font-mono text-xs text-[#B08D22]">
                    {dp.program_code} · {dp.status}
                  </p>
                  <p className="mt-1 font-serif text-lg font-semibold text-[#0C2D58]">{dp.title}</p>
                  <p className="mt-1 text-xs text-[#0C2D58]/80">{dp.description}</p>
                  <button
                    type="button"
                    onClick={() => onParticipate(dp.id)}
                    className="mt-3 rounded-lg bg-[#0B6B2B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#074C1E]"
                  >
                    Participate in Program
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 9. 15-SECTION PROGRAM DETAIL MODAL */}
      {selectedProgram && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sdg-program-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D58]/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#D4AF37]/45 bg-white shadow-2xl">
            <div className="relative">
              <ProgramCardVisual program={selectedProgram} aspectClass="aspect-[21/9]" priority />
              <button
                type="button"
                onClick={() => setSelectedProgram(null)}
                aria-label="Close program detail view"
                className="absolute top-4 right-4 rounded-lg bg-white/95 p-2 text-[#0C2D58] shadow-md hover:bg-[#F9F5E6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6 text-xs text-[#0C2D58]/85">
              {/* Header */}
              <div className="border-b border-[#0C2D58]/10 pb-4">
                <p className="font-mono text-xs font-semibold text-[#0B6B2B]">
                  {selectedProgram.program_code} · {selectedProgram.sector_category} · {selectedProgram.division_name}
                </p>
                <h2 id="sdg-program-modal-title" className="mt-1 font-serif text-2xl font-bold text-[#0C2D58] sm:text-3xl">
                  {selectedProgram.title}
                </h2>
                <p className="mt-1 font-semibold text-[#B08D22]">Status: {selectedProgram.status}</p>
              </div>

              {/* 15 Required Sections */}
              <div className="grid gap-5 sm:grid-cols-2">
                {/* 1. Program Overview */}
                <div className="sm:col-span-2 rounded-xl border border-[#0C2D58]/10 bg-[#FCFBF5] p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">1. Program Overview</h3>
                  <p className="mt-1.5 text-sm leading-relaxed">{selectedProgram.description}</p>
                </div>

                {/* 2. Development Problem */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">2. Development Problem</h3>
                  <p className="mt-1.5 leading-relaxed">
                    {selectedProgram.development_problem || selectedProgram.community_needs || 'Community needs baseline documented during local scoping.'}
                  </p>
                </div>

                {/* 3. Proposed Solution */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">3. Proposed Solution</h3>
                  <p className="mt-1.5 leading-relaxed">
                    {selectedProgram.proposed_solution || selectedProgram.executive_summary}
                  </p>
                </div>

                {/* 4. Objectives */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">4. Objectives</h3>
                  <ul className="mt-1.5 space-y-1">
                    {(selectedProgram.objectivesList?.length
                      ? selectedProgram.objectivesList.map((o: any) => o.statement)
                      : String(selectedProgram.objectives || '')
                          .split(';')
                          .map((s) => s.trim())
                          .filter(Boolean)
                    ).map((obj: string) => (
                      <li key={obj} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B6B2B]" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 5. Target Beneficiaries */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">5. Target Beneficiaries</h3>
                  <p className="mt-1.5 leading-relaxed">{selectedProgram.target_beneficiaries}</p>
                </div>

                {/* 6. Program Activities */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">6. Program Activities</h3>
                  <ul className="mt-1.5 space-y-1">
                    {parseJsonList<string>(selectedProgram.proposed_activities, []).map((act) => (
                      <li key={act} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B6B2B]" />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 7. SDG Alignment */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">7. SDG Alignment</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {parseJsonList<number>(selectedProgram.sdg_numbers_json, []).map((n) => {
                      const g = SDG_GOALS.find((x) => x.sdgNumber === n);
                      return (
                        <span
                          key={n}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#0C2D58]/15 px-2 py-1 font-mono text-[11px] font-semibold"
                        >
                          <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: g?.colorHex || '#0B6B2B' }} />
                          SDG {String(n).padStart(2, '0')}: {g?.shortName}
                        </span>
                      );
                    })}
                  </div>
                  {parseJsonList<string>(selectedProgram.sdg_targets_json, []).length > 0 && (
                    <p className="mt-2 text-[11px] text-[#0C2D58]/70">
                      Targets: {parseJsonList<string>(selectedProgram.sdg_targets_json, []).join(' · ')}
                    </p>
                  )}
                </div>

                {/* 8. Expected Outcomes */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">8. Expected Outcomes</h3>
                  <p className="mt-1.5 leading-relaxed">{selectedProgram.expected_outcomes}</p>
                </div>

                {/* 9. Monitoring and Evaluation */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">9. Monitoring and Evaluation</h3>
                  <p className="mt-1.5 leading-relaxed">{selectedProgram.me_framework}</p>
                  {selectedProgram.indicatorsList?.length > 0 && (
                    <div className="mt-2 space-y-1 border-t border-[#0C2D58]/10 pt-2">
                      {selectedProgram.indicatorsList.map((ind: any) => (
                        <p key={ind.id} className="text-[11px]">
                          <strong>{ind.indicator_name}</strong> — Verified: <span className="font-mono tabular-nums">{ind.verified_value}</span> ({ind.verification_status})
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {/* 10. Potential Funding Themes */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">10. Potential Funding Themes</h3>
                  <p className="mt-1.5 leading-relaxed">
                    {parseJsonList<string>(selectedProgram.potential_funding_themes, []).join(' · ')}
                  </p>
                </div>

                {/* 11. Partnership Opportunities */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">11. Partnership Opportunities</h3>
                  <ul className="mt-1.5 space-y-1">
                    {parseJsonList<string>(selectedProgram.partnership_opportunities, []).map((pt) => (
                      <li key={pt}>· {pt}</li>
                    ))}
                  </ul>
                </div>

                {/* 12. Project Timeline */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">12. Project Timeline &amp; Location</h3>
                  <p className="mt-1.5 flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B6B2B]" />
                    <span>{selectedProgram.project_location || selectedProgram.geographic_coverage}</span>
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#0B6B2B]">
                    Duration: {selectedProgram.project_duration || selectedProgram.implementation_timeline}
                  </p>
                </div>

                {/* 13. Indicative Budget */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">13. Indicative Budget</h3>
                  <p className="mt-1.5 font-mono tabular-nums">
                    {Number(selectedProgram.estimated_budget_php || 0) > 0
                      ? `₱${Number(selectedProgram.estimated_budget_php).toLocaleString()} PHP (Indicative)`
                      : selectedProgram.indicative_budget_label || 'Pending formal grant scoping (PHP)'}
                  </p>
                </div>

                {/* 14. Project Readiness */}
                <div className="rounded-xl border border-[#0C2D58]/10 p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">14. Project Readiness</h3>
                  <p className="mt-1.5 font-semibold text-[#0B6B2B]">
                    {selectedProgram.project_readiness || 'Concept & Scoping Stage'}
                  </p>
                </div>

                {/* 15. Contact Information */}
                <div className="rounded-xl border border-[#D4AF37]/35 bg-[#FCFBF5] p-4">
                  <h3 className="font-serif text-sm font-bold text-[#0C2D58]">15. Contact Information</h3>
                  <p className="mt-1 font-semibold">
                    {ORG_INFO.legalName} ({ORG_INFO.operatingName})
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#0C2D58]">
                    Contact Person: {ORG_INFO.contactPerson}
                  </p>
                  <p className="mt-0.5 text-xs text-[#0C2D58]/80">
                    {ORG_INFO.officeAddress}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#B08D22]" />
                    <span>{ORG_INFO.email}</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 font-mono">
                    <Phone className="h-3.5 w-3.5 text-[#0B6B2B]" />
                    <span>{ORG_INFO.mobilePhone} (Mobile &amp; WhatsApp)</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-[#0B6B2B]/25 bg-[#0B6B2B]/5 p-3 text-xs text-[#0B6B2B]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  Managed under {ORG_INFO.legalName} (Reg. No. {ORG_INFO.regNumber}) transparency &amp; RA 10173 privacy
                  governance.
                </span>
              </div>

              {/* Modal Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0C2D58]/10 pt-4">
                <div>
                  {user?.permissions.includes('programs.create') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProgram(null);
                        onNavigate('/portal');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#0C2D58]/20 px-3.5 py-2 text-xs font-semibold text-[#0C2D58] hover:bg-[#F9F5E6]"
                    >
                      <Cpu className="h-3.5 w-3.5" />
                      Edit in Admin Portal
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedProgram(null)}
                    className="rounded-lg border border-[#0C2D58]/20 px-4 py-2 text-xs font-semibold text-[#0C2D58]"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInquireAboutProgram(selectedProgram)}
                    className="rounded-lg border border-[#D4AF37] bg-[#FCFBF5] px-4 py-2 text-xs font-semibold text-[#0C2D58] hover:bg-[#D4AF37]/15"
                  >
                    Inquire About Partnership
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const pid = selectedProgram.id;
                      setSelectedProgram(null);
                      onParticipate(pid);
                    }}
                    className="btn-gold-glow rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
                  >
                    Participate / Volunteer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
