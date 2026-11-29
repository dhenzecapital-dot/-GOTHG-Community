import { useEffect, useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  Cpu,
  Download,
  FileText,
  HandHeart,
  HeartHandshake,
  Leaf,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Radio,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  AI_AGENTS_CATALOG,
  AI_INNOVATION_MODULES,
  CORE_VALUES,
  OPENAI_ALIGNMENT_WORKSPACE,
  ORG_INFO,
  PROGRAM_DIVISIONS,
} from '../shared/constants';
import { DIVISION_VISUALS, ResilientPhoto, VISUAL_ASSETS } from '../lib/visualAssets';
import { EmblemImage, SanctuaryGardenIllustration } from '../components/BrandMark';
import { SanctuaryAtmosphere } from '../components/SanctuaryAtmosphere';
import { AiInnovationHub } from '../components/AiInnovationHub';
import { SdgProgramsPublic } from '../components/SdgProgramsPublic';
import { SustainableDevelopmentPage } from './SustainableDevelopmentPage';
import { CommunityGalleryPage } from './CommunityGalleryPage';
import {
  ARCHIVAL_COLLECTIONS,
  GALLERY_CATEGORIES,
  HISTORICAL_GALLERY_PHOTOS,
  getCategoryLabel,
  resolveGalleryAssetUrl,
} from '../shared/communityGallery';
import type { AuthUserSummary } from '../components/HeaderFooter';

interface PublicSummaryData {
  metrics: {
    registeredMembers: number;
    activeVolunteers: number;
    activePrograms: number;
    scheduledEvents: number;
    openCourses: number;
    activePartnerships: number;
    verifiedDonationsPhp: number;
    verifiedVolunteerHours: number;
  };
}

interface PublicPagesProps {
  path: string;
  onNavigate: (path: string) => void;
  user: AuthUserSummary | null;
  onOpenAuth: () => void;
}

const DIVISION_ICONS: Record<number, typeof BookOpen> = {
  1: HeartHandshake,
  2: Users,
  3: BookOpen,
  4: HandHeart,
  5: Radio,
  6: Leaf,
};

function PageHeaderBanner({
  eyebrow,
  title,
  subtitle,
  image,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  image?: { src: string; alt: string; caption?: string };
}) {
  return (
    <div className="glass-panel relative overflow-hidden rounded-2xl p-5 sm:p-8 lg:p-9">
      <div className="gold-hairline absolute inset-x-6 top-0 opacity-75 sm:inset-x-10" />
      <div className={image ? 'grid items-center gap-6 lg:grid-cols-12 lg:gap-7' : ''}>
        <div className={image ? 'min-w-0 lg:col-span-7' : 'min-w-0'}>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#0B6B2B]">{eyebrow}</p>
          <h1 className="mt-2 font-serif text-[clamp(1.6rem,5.2vw,2.35rem)] leading-[1.15] font-bold tracking-tight text-[#0C2D58]">
            {title}
          </h1>
          {subtitle && <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#0C2D58]/80 sm:text-base">{subtitle}</p>}
        </div>
        {image && (
          <div className="min-w-0 lg:col-span-5">
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#0C2D58]/5 shadow-md">
              <ResilientPhoto
                src={image.src}
                alt={image.alt}
                fallbackTitle={title}
                className="h-full w-full object-cover"
              />
              {image.caption && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C2D58]/85 via-[#0C2D58]/40 to-transparent px-3.5 py-2">
                  <p className="text-[11px] font-medium text-[#F9F5E6]">{image.caption}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function PublicPages({ path, onNavigate, user, onOpenAuth }: PublicPagesProps) {
  const prefersReducedMotion = useReducedMotion();
  const [summary, setSummary] = useState<PublicSummaryData | null>(null);
  const [programs, setPrograms] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [ministries, setMinistries] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [mediaAssets, setMediaAssets] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [partnerships, setPartnerships] = useState<any[]>([]);
  const [fundingData, setFundingData] = useState<{ opportunities: any[]; summary: any }>({
    opportunities: [],
    summary: { potential_php: 0, submitted_php: 0, approved_php: 0, received_php: 0 },
  });
  const [resources, setResources] = useState<any[]>([]);
  const [integrations, setIntegrations] = useState<any>(null);
  const [selectedDivFilter, setSelectedDivFilter] = useState<number>(0);
  const [selectedAiModule, setSelectedAiModule] = useState<string>('ALL');

  // Interactive public submission states
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Forms
  const [prayerForm, setPrayerForm] = useState({ name: '', email: '', category: 'Prayer Request', content: '' });
  const [assistForm, setAssistForm] = useState({ name: '', email: '', type: 'Community Assistance', details: '', consent: false });
  const [volForm, setVolForm] = useState({ fullName: '', email: '', phone: '', skills: '', availability: '', divisionId: 2, consent: false });
  const [donForm, setDonForm] = useState({ donorName: '', donorEmail: '', amountPhp: '', category: 'General Tithe & Offering', paymentMethod: 'Bank Transfer Reference', referenceCode: '', campaignId: '', isRestricted: false });
  const [contactForm, setContactForm] = useState({ fullName: '', email: '', subject: '', message: '' });
  const [dsrForm, setDsrForm] = useState({ requesterName: '', requesterEmail: '', requestType: 'Access Personal Data', details: '' });

  const loadPublicData = () => {
    apiFetch<PublicSummaryData>('/api/public/summary').then(setSummary).catch(() => {});
    apiFetch<{ programs: any[] }>('/api/public/programs').then((d) => setPrograms(d.programs)).catch(() => {});
    apiFetch<{ events: any[] }>('/api/public/events').then((d) => setEvents(d.events)).catch(() => {});
    apiFetch<{ courses: any[] }>('/api/public/courses').then((d) => setCourses(d.courses)).catch(() => {});
    apiFetch<{ ministries: any[] }>('/api/public/ministries').then((d) => setMinistries(d.ministries)).catch(() => {});
    apiFetch<{ announcements: any[]; mediaAssets: any[] }>('/api/public/announcements')
      .then((d) => {
        setAnnouncements(d.announcements);
        setMediaAssets(d.mediaAssets);
      })
      .catch(() => {});
    apiFetch<{ campaigns: any[] }>('/api/public/campaigns').then((d) => setCampaigns(d.campaigns)).catch(() => {});
    apiFetch<{ partnerships: any[] }>('/api/public/partnerships').then((d) => setPartnerships(d.partnerships)).catch(() => {});
    apiFetch<{ opportunities: any[]; summary: any }>('/api/public/funding').then(setFundingData).catch(() => {});
    apiFetch<{ resources: any[] }>('/api/public/resources').then((d) => setResources(d.resources)).catch(() => {});
    apiFetch('/api/system/integrations').then(setIntegrations).catch(() => {});
  };

  useEffect(() => {
    setFeedback(null);
    loadPublicData();
  }, [path]);

  const handleEventRegister = async (eventId: number) => {
    setFeedback(null);
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      await apiFetch(`/api/events/${eventId}/register`, {
        method: 'POST',
        body: JSON.stringify({ attendeeName: user.fullName, attendeeEmail: user.email }),
      });
      setFeedback({ type: 'success', text: 'Event registration confirmed in your Member Portal.' });
      loadPublicData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleCourseEnroll = async (courseId: number, scholarshipRequested = false) => {
    setFeedback(null);
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      await apiFetch(`/api/courses/${courseId}/enroll`, {
        method: 'POST',
        body: JSON.stringify({ scholarshipRequested }),
      });
      setFeedback({
        type: 'success',
        text: scholarshipRequested
          ? 'Enrolled in course with scholarship application submitted for review.'
          : 'Enrolled in course. View progress in your Member Portal.',
      });
      loadPublicData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleProgramRegister = async (programId: number) => {
    setFeedback(null);
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      await apiFetch(`/api/programs/${programId}/register`, { method: 'POST', body: JSON.stringify({}) });
      setFeedback({ type: 'success', text: 'Program participation registered.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleDownloadPublicResource = async (docId: number) => {
    try {
      const { signedUrl } = await apiFetch<{ signedUrl: string }>(`/api/documents/${docId}/sign`, { method: 'POST' });
      window.location.href = signedUrl;
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const submitPrayer = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiFetch('/api/prayer-requests', {
        method: 'POST',
        body: JSON.stringify({
          requesterName: prayerForm.name,
          requesterEmail: prayerForm.email,
          requestCategory: prayerForm.category,
          content: prayerForm.content,
        }),
      });
      setPrayerForm({ name: '', email: '', category: 'Prayer Request', content: '' });
      setFeedback({ type: 'success', text: 'Your confidential prayer / pastoral care request has been securely recorded.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const submitAssistance = async (e: FormEvent, divisionId: number) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiFetch('/api/assistance-requests', {
        method: 'POST',
        body: JSON.stringify({
          divisionId,
          requesterName: assistForm.name,
          requesterEmail: assistForm.email,
          requestType: assistForm.type,
          details: assistForm.details,
          consent: assistForm.consent,
        }),
      });
      setAssistForm({ name: '', email: '', type: 'Community Assistance', details: '', consent: false });
      setFeedback({ type: 'success', text: 'Your request has been logged privately for authorized coordinator review.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const submitVolunteer = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiFetch('/api/public/volunteer-register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: volForm.fullName,
          email: volForm.email,
          phone: volForm.phone,
          skills: volForm.skills,
          availability: volForm.availability,
          preferredDivisionId: volForm.divisionId,
          consent: volForm.consent,
        }),
      });
      setVolForm({ fullName: '', email: '', phone: '', skills: '', availability: '', divisionId: 2, consent: false });
      setFeedback({ type: 'success', text: 'Volunteer registration received. Thank you for serving with us.' });
      loadPublicData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const submitDonation = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/donations', {
        method: 'POST',
        body: JSON.stringify({
          donorName: donForm.donorName,
          donorEmail: donForm.donorEmail,
          amountPhp: Number(donForm.amountPhp),
          category: donForm.category,
          paymentMethod: donForm.paymentMethod,
          referenceCode: donForm.referenceCode,
          campaignId: donForm.campaignId ? Number(donForm.campaignId) : undefined,
          isRestricted: donForm.isRestricted,
        }),
      });
      setDonForm({ donorName: '', donorEmail: '', amountPhp: '', category: 'General Tithe & Offering', paymentMethod: 'Bank Transfer Reference', referenceCode: '', campaignId: '', isRestricted: false });
      setFeedback({ type: 'success', text: res.message });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const submitContact = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiFetch('/api/public/contact', { method: 'POST', body: JSON.stringify(contactForm) });
      setContactForm({ fullName: '', email: '', subject: '', message: '' });
      setFeedback({ type: 'success', text: 'Your inquiry has been recorded for our stewardship team.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const submitDsr = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiFetch('/api/public/privacy-request', { method: 'POST', body: JSON.stringify(dsrForm) });
      setDsrForm({ requesterName: '', requesterEmail: '', requestType: 'Access Personal Data', details: '' });
      setFeedback({ type: 'success', text: 'Data Subject Request logged under RA 10173 for Compliance Officer review.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const metrics = summary?.metrics || {
    registeredMembers: 0,
    activeVolunteers: 0,
    activePrograms: 0,
    scheduledEvents: 0,
    openCourses: 0,
    activePartnerships: 0,
    verifiedDonationsPhp: 0,
    verifiedVolunteerHours: 0,
  };

  const FeedbackBanner = feedback ? (
    <div
      className={`mx-auto mb-6 max-w-7xl rounded-xl border px-4 py-3 text-sm shadow-sm ${
        feedback.type === 'success'
          ? 'border-[#0B6B2B]/30 bg-[#0B6B2B]/10 text-[#0B6B2B]'
          : 'border-red-300 bg-red-50 text-red-800'
      }`}
    >
      {feedback.text}
    </div>
  ) : null;

  const revealProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 },
        transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
      };

  // ============================================================
  // /gallery & /community-gallery — HISTORICAL PHOTO ARCHIVE
  // ============================================================
  if (path === '/gallery' || path === '/community-gallery') {
    return <CommunityGalleryPage user={user} onNavigate={onNavigate} />;
  }

  // ============================================================
  // HOME PAGE (/) — FUTURISTIC BOTANICAL SANCTUARY EXPERIENCE
  // ============================================================
  if (path === '/') {
    return (
      <div className="space-y-12 pb-14 sm:space-y-16 sm:pb-16 lg:space-y-20 lg:pb-20">
        {/* 1. Responsive Sanctuary Hero Section */}
        <section className="sanctuary-hero-bg relative overflow-hidden border-b border-[#D4AF37]/30 py-6 sm:py-12 lg:py-20">
          <SanctuaryAtmosphere variant="hero" />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-3.5 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-stretch gap-6 md:gap-8 lg:grid-cols-12 lg:gap-10">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="glass-cream flex min-w-0 flex-col justify-between rounded-2xl p-5 sm:rounded-3xl sm:p-8 lg:col-span-7 lg:p-10"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold tracking-wide text-[#0B6B2B] sm:text-xs">
                    <span>{ORG_INFO.legalName}</span>
                    <span className="text-[#D4AF37]" aria-hidden="true">·</span>
                    <span className="text-[#0C2D58]/75">Reg. No. {ORG_INFO.regNumber}</span>
                    <span className="text-[#D4AF37]" aria-hidden="true">·</span>
                    <span className="text-[#0C2D58]/75">{ORG_INFO.purposeStatement}</span>
                  </div>

                  <h1 className="mt-3 font-serif text-[clamp(1.75rem,6.5vw,3.25rem)] leading-[1.12] font-bold tracking-tight text-[#0C2D58] sm:mt-4">
                    {ORG_INFO.operatingName}
                  </h1>

                  <p className="mt-3 font-serif text-[clamp(1.05rem,3.8vw,1.5rem)] italic text-[#0B6B2B] sm:mt-4">
                    {ORG_INFO.tagline}
                  </p>
                  <p className="mt-1 text-xs font-semibold tracking-wide text-[#B08D22] sm:text-sm">
                    {ORG_INFO.promise} · {ORG_INFO.platformName}
                  </p>

                  <div className="gold-hairline my-4 w-32 max-w-full opacity-75 sm:my-6 sm:w-48" />

                  <p className="max-w-2xl text-[15px] leading-relaxed text-[#0C2D58]/85 sm:text-base">
                    {ORG_INFO.mission}
                  </p>
                </div>

                {/* Primary Hero CTAs — Stacked full-width on narrow mobile, inline wrap on sm+ */}
                <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={() => onNavigate('/about')}
                    className="btn-gold-glow inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B6B2B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#074C1E] sm:w-auto"
                  >
                    Explore Our Community
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('/programs')}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#0C2D58]/25 bg-white/90 px-5 py-3 text-sm font-semibold text-[#0C2D58] transition-all hover:-translate-y-0.5 hover:border-[#D4AF37] hover:text-[#0B6B2B] sm:w-auto"
                  >
                    Discover Our Programs
                  </button>

                  <button
                    type="button"
                    onClick={() => (user ? onNavigate('/portal') : onOpenAuth())}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/65 bg-[#FCFBF5] px-5 py-3 text-sm font-semibold text-[#0C2D58] transition-all hover:-translate-y-0.5 hover:bg-[#D4AF37]/15 sm:w-auto"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-[#B08D22]" aria-hidden="true" />
                    {user ? 'Open Member Portal' : 'Become a Member'}
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-0 lg:col-span-5"
              >
                <SanctuaryGardenIllustration />
              </motion.div>
            </div>
          </div>
        </section>

        {FeedbackBanner && <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{FeedbackBanner}</div>}

        {/* 2 & 3. Organization Mission & Institutional Vision */}
        <motion.section {...revealProps} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
            <div className="glass-panel relative overflow-hidden rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-0.5 sm:p-8">
              <div className="gold-hairline absolute inset-x-8 top-0 opacity-65" />
              <p className="text-xs font-semibold tracking-widest uppercase text-[#B08D22]">01. Organizational Mission</p>
              <h2 className="mt-2 font-serif text-xl font-semibold text-[#0B6B2B] sm:text-2xl">Our Calling &amp; Purpose</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#0C2D58]/85 sm:mt-4 sm:text-base">{ORG_INFO.mission}</p>
              <button
                type="button"
                onClick={() => onNavigate('/about')}
                className="mt-5 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#0B6B2B] transition-colors hover:text-[#074C1E] sm:mt-6"
              >
                Read Full Organizational Profile
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>

            <div className="glass-panel relative overflow-hidden rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-0.5 sm:p-8">
              <div className="gold-hairline absolute inset-x-8 top-0 opacity-65" />
              <p className="text-xs font-semibold tracking-widest uppercase text-[#B08D22]">02. Institutional Vision</p>
              <h2 className="mt-2 font-serif text-xl font-semibold text-[#0C2D58] sm:text-2xl">A Compassionate Future</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#0C2D58]/85 sm:mt-4 sm:text-base">{ORG_INFO.vision}</p>
              <button
                type="button"
                onClick={() => onNavigate('/mission')}
                className="mt-5 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#0B6B2B] transition-colors hover:text-[#074C1E] sm:mt-6"
              >
                Explore Core Values &amp; Principles
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        </motion.section>

        {/* 4. Six Integrated Program Divisions */}
        <motion.section {...revealProps} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF37]/30 pb-5">
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase text-[#0B6B2B]">
                Interconnected Community Ecosystem
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-[#0C2D58] sm:text-4xl">
                Six Integrated Program Areas
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/programs')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B6B2B] hover:text-[#074C1E]"
            >
              View Directory ({programs.length} active programs)
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PROGRAM_DIVISIONS.map((div) => {
              const Icon = DIVISION_ICONS[div.id] || Leaf;
              const visual = DIVISION_VISUALS[div.id] || VISUAL_ASSETS.heroSanctuary;
              return (
                <div
                  key={div.id}
                  className="glass-panel group relative flex flex-col justify-between overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-[#D4AF37]/70"
                >
                  <div>
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#D4AF37]/25 bg-[#0C2D58]/5">
                      <ResilientPhoto
                        src={visual.src}
                        alt={visual.alt}
                        fallbackTitle={div.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C2D58]/65 via-transparent to-transparent"
                      />
                      <div className="absolute inset-x-4 bottom-3 flex items-center justify-between text-xs text-[#F9F5E6]">
                        <span className="font-mono font-medium tracking-wide text-[#F3E5AB]">
                          {div.code} · Division {div.id}
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0C2D58]/70 backdrop-blur-xs ring-1 ring-[#D4AF37]/50">
                          <Icon className="h-4 w-4 text-[#D4AF37]" />
                        </span>
                      </div>
                    </div>

                    <div className="p-6 pb-0">
                      <h3 className="font-serif text-xl font-semibold text-[#0C2D58]">{div.name}</h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#0C2D58]/80">{div.description}</p>
                    </div>
                  </div>

                  <div className="p-6 pt-5">
                    <div className="border-t border-[#D4AF37]/25 pt-4">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/${div.slug}`)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6B2B] transition-colors group-hover:text-[#074C1E]"
                      >
                        Open {div.shortName} Center
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* 5. Futuristic AI Innovation Network Hub */}
        <motion.div {...revealProps}>
          <AiInnovationHub user={user} onNavigate={onNavigate} onOpenAuth={onOpenAuth} />
        </motion.div>

        {/* 6. Community Development, Education & Upcoming Events */}
        <motion.section {...revealProps} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Education Opportunities */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between border-b border-[#D4AF37]/25 pb-3">
                <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Education &amp; Training</h2>
                <button type="button" onClick={() => onNavigate('/education')} className="text-xs font-semibold text-[#0B6B2B] hover:underline">
                  All Courses
                </button>
              </div>
              <div className="mt-4 space-y-4">
                {courses.length === 0 ? (
                  <p className="text-sm text-[#0C2D58]/70">No courses published yet. Education Coordinators can publish courses from the Portal.</p>
                ) : (
                  courses.slice(0, 3).map((c) => (
                    <div key={c.id} className="border-b border-[#0C2D58]/8 pb-3 last:border-b-0 last:pb-0">
                      <p className="font-mono text-[11px] text-[#B08D22]">{c.course_code} · {c.category}</p>
                      <p className="mt-1 font-medium text-[#0C2D58]">{c.title}</p>
                      <p className="mt-1 text-xs text-[#0C2D58]/75">{c.schedule}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Upcoming Events */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between border-b border-[#D4AF37]/25 pb-3">
                <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Upcoming Events</h2>
                <button type="button" onClick={() => onNavigate('/events')} className="text-xs font-semibold text-[#0B6B2B] hover:underline">
                  Full Calendar
                </button>
              </div>
              <div className="mt-4 space-y-4">
                {events.length === 0 ? (
                  <p className="text-sm text-[#0C2D58]/70">No upcoming events scheduled yet.</p>
                ) : (
                  events.slice(0, 3).map((ev) => (
                    <div key={ev.id} className="border-b border-[#0C2D58]/8 pb-3 last:border-b-0 last:pb-0">
                      <p className="font-mono text-[11px] text-[#0B6B2B]">{ev.event_date} · {ev.start_time}</p>
                      <p className="mt-1 font-medium text-[#0C2D58]">{ev.title}</p>
                      <p className="mt-1 text-xs text-[#0C2D58]/75">{ev.location}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* News & Announcements */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between border-b border-[#D4AF37]/25 pb-3">
                <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Approved Announcements</h2>
                <button type="button" onClick={() => onNavigate('/media')} className="text-xs font-semibold text-[#0B6B2B] hover:underline">
                  Media Center
                </button>
              </div>
              <div className="mt-4 space-y-4">
                {announcements.length === 0 ? (
                  <p className="text-sm text-[#0C2D58]/70">No approved public announcements yet.</p>
                ) : (
                  announcements.slice(0, 3).map((ann) => (
                    <div key={ann.id} className="border-b border-[#0C2D58]/8 pb-3 last:border-b-0 last:pb-0">
                      <p className="text-[11px] font-medium text-[#B08D22]">{ann.division_name}</p>
                      <p className="mt-1 font-medium text-[#0C2D58]">{ann.title}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-[#0C2D58]/75">{ann.body}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </motion.section>

        {/* 6B. Homepage Community Photo Gallery Section */}
        <motion.section {...revealProps} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#FCFBF5] p-5 sm:p-8 lg:p-10">
            <div className="flex flex-col gap-5 border-b border-[#0C2D58]/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 max-w-2xl">
                <p className="text-xs font-semibold tracking-wider text-[#0B6B2B]">
                  Historical Documentary Archive · {ORG_INFO.operatingName}
                </p>
                <h2 className="mt-2 font-serif text-[clamp(1.6rem,5vw,2.25rem)] font-semibold text-[#0C2D58]">
                  Our Community in Action
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#0C2D58]/80 sm:text-base">
                  Explore authentic photographs documenting our community livelihood initiatives, cooperative
                  meetings, training programs, charitable outreach, and historical gatherings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/gallery')}
                className="btn-gold-glow inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E] sm:w-auto sm:self-start lg:self-auto"
              >
                Open Community Gallery
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            {HISTORICAL_GALLERY_PHOTOS.length > 0 ? (
              <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {HISTORICAL_GALLERY_PHOTOS.slice(0, 3).map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => onNavigate(`/gallery?category=${photo.category}`)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-[#0C2D58]/12 bg-white text-left transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/60"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#0C2D58]/6">
                      <img
                        src={resolveGalleryAssetUrl(photo.src)}
                        alt={photo.alt}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-[center_20%] transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="p-4">
                      <p className="text-xs font-medium text-[#0B6B2B]">
                        {getCategoryLabel(photo.category)}
                      </p>
                      <p className="mt-1 font-serif text-base font-semibold text-[#0C2D58]">
                        {photo.title}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {GALLERY_CATEGORIES.filter((cat) => cat.id !== 'all').map((cat) => {
                  const collectionCount = ARCHIVAL_COLLECTIONS.filter((c) => c.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onNavigate(`/gallery?category=${cat.id}`)}
                      className="group flex flex-col justify-between rounded-xl border border-[#0C2D58]/12 bg-white p-5 text-left transition-colors hover:border-[#D4AF37]/70 hover:bg-[#F9F5E6]/50"
                    >
                      <div>
                        <p className="font-mono text-xs tabular-nums text-[#B08D22]">
                          {collectionCount} {collectionCount === 1 ? 'collection' : 'collections'}
                        </p>
                        <h3 className="mt-1.5 font-serif text-base font-semibold text-[#0C2D58] group-hover:text-[#0B6B2B]">
                          {cat.label}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#0C2D58]/75">
                          {cat.description}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0B6B2B]">
                        Browse category
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.section>

        {/* 7. Volunteer, Partnerships, Donations CTA */}
        <motion.section {...revealProps} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-5 sm:gap-6 md:grid-cols-3">
            <div className="glass-cream rounded-2xl p-5 transition-transform duration-300 hover:-translate-y-0.5 sm:p-7">
              <h3 className="font-serif text-xl font-semibold text-[#0B6B2B]">Serve as a Volunteer</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#0C2D58]/80">
                Share your skills across worship, community outreach, education, wellness, media, or sustainability.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/volunteer')}
                className="btn-gold-glow mt-5 min-h-10 w-full rounded-xl bg-[#0B6B2B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#074C1E] sm:w-auto"
              >
                Volunteer Registration
              </button>
            </div>

            <div className="glass-cream rounded-2xl p-5 transition-transform duration-300 hover:-translate-y-0.5 sm:p-7">
              <h3 className="font-serif text-xl font-semibold text-[#0C2D58]">Partnerships &amp; Funding</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#0C2D58]/80">
                Review our transparent funding pipeline, Memoranda of Agreement, and institutional partnerships.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/partnerships')}
                className="mt-5 min-h-10 w-full rounded-xl border border-[#0C2D58]/30 bg-white px-4 py-2.5 text-xs font-semibold text-[#0C2D58] transition-colors hover:border-[#D4AF37] hover:text-[#0B6B2B] sm:w-auto"
              >
                Partnerships &amp; Grants
              </button>
            </div>

            <div className="glass-panel rounded-2xl border-[#D4AF37]/45 p-5 transition-transform duration-300 hover:-translate-y-0.5 sm:p-7">
              <h3 className="font-serif text-xl font-semibold text-[#0B6B2B]">Stewardship &amp; Giving</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#0C2D58]/80">
                Every contribution is audited, verified with separation of duties, and issued an official receipt.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/donate')}
                className="mt-5 min-h-10 w-full rounded-xl bg-[#0C2D58] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#092040] sm:w-auto"
              >
                Donation Information
              </button>
            </div>
          </div>
        </motion.section>

        {/* 8. Contact Strip */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="glass-panel flex flex-col items-start justify-between gap-5 rounded-2xl p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="min-w-0">
              <h2 className="font-serif text-xl font-semibold text-[#0C2D58] sm:text-2xl">Connect With Our Community</h2>
              <p className="mt-1 text-sm text-[#0C2D58]/80">
                Have questions about worship, outreach programs, partnerships, or RA 10173 data privacy?
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="btn-gold-glow min-h-11 w-full shrink-0 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E] sm:w-auto"
            >
              Contact GOTHG Team
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================
  // /about — ORGANIZATIONAL PROFILE & BRAND ASSET STANDARDS
  // ============================================================
  if (path === '/about') {
    return (
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <PageHeaderBanner
          eyebrow={`Organizational Profile · ${ORG_INFO.platformName}`}
          title={ORG_INFO.legalName}
          subtitle={`Operating Name: ${ORG_INFO.operatingName} · Registration No. ${ORG_INFO.regNumber} · ${ORG_INFO.purposeStatement}`}
          image={VISUAL_ASSETS.heroSanctuary}
        />

        <div className="glass-panel rounded-2xl p-5 sm:p-8 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#0B6B2B] sm:text-2xl">Institutional Identity &amp; Governance</h2>
          <p className="leading-relaxed text-[#0C2D58]/85">{ORG_INFO.mission}</p>
          <p className="leading-relaxed text-[#0C2D58]/85">{ORG_INFO.vision}</p>
          <div className="grid gap-4 border-t border-[#D4AF37]/25 pt-5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-[#0B6B2B]">Contact Person</p>
              <p className="mt-1 inline-flex items-center gap-1.5 font-medium text-[#0C2D58]">
                <User className="h-3.5 w-3.5 text-[#0B6B2B] shrink-0" />
                {ORG_INFO.contactPerson}
              </p>
            </div>
            <div className="min-w-0 sm:col-span-2">
              <p className="font-semibold text-[#0B6B2B]">Office Address</p>
              <p className="mt-1 inline-flex items-start gap-1.5 text-[#0C2D58]">
                <MapPin className="h-3.5 w-3.5 text-[#B08D22] shrink-0 mt-0.5" />
                {ORG_INFO.officeAddress}
              </p>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-[#0B6B2B]">Mobile Phone</p>
              <a href={ORG_INFO.mobilePhoneTel} className="mt-1 inline-flex items-center gap-1.5 font-mono text-[#0C2D58] hover:text-[#0B6B2B]">
                <Phone className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
                {ORG_INFO.mobilePhone}
              </a>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-[#0B6B2B]">WhatsApp</p>
              <a href={ORG_INFO.whatsappUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1.5 font-mono text-[#0C2D58] hover:text-[#0B6B2B]">
                <MessageCircle className="h-3.5 w-3.5 text-[#43B649] shrink-0" />
                {ORG_INFO.whatsappNumber}
              </a>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-[#0B6B2B]">Official Email</p>
              <a href={ORG_INFO.emailMailto} className="mt-1 inline-flex items-center gap-1.5 text-[#0C2D58] hover:text-[#0B6B2B] break-all">
                <Mail className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
                {ORG_INFO.email}
              </a>
            </div>
          </div>
          <p className="border-t border-[#D4AF37]/25 pt-4 text-xs text-[#0C2D58]/70">{ORG_INFO.regulatoryNote}</p>
        </div>

        <div className="glass-panel rounded-2xl p-5 sm:p-8">
          <h2 className="font-serif text-xl font-semibold text-[#0C2D58] sm:text-2xl">Official Brand Emblem Applications</h2>
          <p className="mt-1 text-sm text-[#0C2D58]/75">
            Preserved without distortion, stretching, recoloring, or cropping across all media.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
            <div className="flex flex-col items-center rounded-xl border border-[#D4AF37]/25 bg-[#FCFBF5] p-4 sm:p-5 text-center">
              <EmblemImage sizeClass="h-14 w-14 sm:h-16 sm:w-16" variant="full" />
              <span className="mt-3 text-xs font-medium text-[#0C2D58]">Full Color Header</span>
            </div>
            <div className="flex flex-col items-center rounded-xl border border-[#D4AF37]/25 bg-[#FCFBF5] p-4 sm:p-5 text-center">
              <EmblemImage sizeClass="h-12 w-12" variant="compact" />
              <span className="mt-3 text-xs font-medium text-[#0C2D58]">Compact App Icon</span>
            </div>
            <div className="flex flex-col items-center rounded-xl border border-[#0C2D58]/15 bg-white p-4 sm:p-5 text-center">
              <EmblemImage sizeClass="h-14 w-14 sm:h-16 sm:w-16" variant="monochrome" />
              <span className="mt-3 text-xs font-medium text-[#0C2D58]">Monochrome Print</span>
            </div>
            <div className="flex flex-col items-center rounded-xl bg-[#0C2D58] p-4 sm:p-5 text-center ring-1 ring-[#D4AF37]/40">
              <EmblemImage sizeClass="h-14 w-14 sm:h-16 sm:w-16" variant="darkSurface" />
              <span className="mt-3 text-xs font-medium text-white">Dark Surface Variant</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // /mission — MISSION, VISION & CORE VALUES
  // ============================================================
  if (path === '/mission') {
    return (
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <PageHeaderBanner eyebrow="Identity & Purpose" title="Mission, Vision & Core Values" />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="glass-panel rounded-2xl p-5 sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-[#0B6B2B]">Mission</h2>
            <p className="mt-3 leading-relaxed text-[#0C2D58]/85">{ORG_INFO.mission}</p>
          </div>
          <div className="glass-panel rounded-2xl p-5 sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-[#0C2D58]">Vision</h2>
            <p className="mt-3 leading-relaxed text-[#0C2D58]/85">{ORG_INFO.vision}</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CORE_VALUES.map((val, idx) => (
            <div key={val.key} className="glass-panel rounded-2xl p-6">
              <p className="font-mono text-xs font-semibold text-[#B08D22]">0{idx + 1}. Core Value</p>
              <h3 className="mt-2 font-serif text-xl font-semibold text-[#0C2D58]">{val.title}</h3>
              <p className="mt-2 text-sm text-[#0C2D58]/80">{val.description}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ============================================================
  // /programs — SDG COMMUNITY DEVELOPMENT, AI INNOVATION & FUNDING
  // ============================================================
  if (path === '/programs') {
    return (
      <>
        {FeedbackBanner && <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">{FeedbackBanner}</div>}
        <SdgProgramsPublic
          programs={programs}
          fundingOpportunities={fundingData.opportunities}
          partnerships={partnerships}
          onParticipate={handleProgramRegister}
          onNavigate={onNavigate}
          selectedDivFilter={selectedDivFilter}
          setSelectedDivFilter={setSelectedDivFilter}
        />
      </>
    );
  }

  // ============================================================
  // /sustainability & /sustainable-development — SUSTAINABLE DEVELOPMENT & GLOBAL PARTNERSHIPS
  // ============================================================
  if (path === '/sustainability' || path === '/sustainable-development') {
    const div6Active = programs.filter((p) => Number(p.division_id) === 6 && !p.is_sdg_portfolio);
    return (
      <>
        {FeedbackBanner && <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">{FeedbackBanner}</div>}
        <SustainableDevelopmentPage
          user={user}
          activeDivisionPrograms={div6Active}
          onNavigate={onNavigate}
          onParticipate={handleProgramRegister}
        />
      </>
    );
  }

  // ============================================================
  // INDIVIDUAL DIVISION PAGES (/ministries, /community, /education, /social-services, /media)
  // ============================================================
  const matchedDivision = PROGRAM_DIVISIONS.find((d) => `/${d.slug}` === path);
  if (matchedDivision) {
    const divPrograms = programs.filter((p) => p.division_id === matchedDivision.id);
    const divVisual = DIVISION_VISUALS[matchedDivision.id] || VISUAL_ASSETS.heroSanctuary;
    return (
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        {FeedbackBanner}
        <div className="glass-panel relative overflow-hidden rounded-2xl p-5 sm:p-8 lg:p-9">
          <div className="gold-hairline absolute inset-x-10 top-0 opacity-75" />
          <div className="grid items-center gap-6 sm:gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <p className="font-mono text-xs font-semibold tracking-wider text-[#0B6B2B]">
                {matchedDivision.code} · Integrated Program Center
              </p>
              <h1 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.5rem)] leading-tight font-bold text-[#0C2D58]">
                {matchedDivision.name}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#0C2D58]/85">{matchedDivision.description}</p>
              <p className="mt-4 border-t border-[#D4AF37]/25 pt-3 text-xs font-medium text-[#0B6B2B]">
                Governance Safeguard: {matchedDivision.safeguardNote}
              </p>
            </div>
            <div className="min-w-0 lg:col-span-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#0C2D58]/5 shadow-md">
                <ResilientPhoto
                  src={divVisual.src}
                  alt={divVisual.alt}
                  fallbackTitle={matchedDivision.name}
                  priority
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C2D58]/85 via-[#0C2D58]/35 to-transparent px-4 py-2.5">
                  <p className="text-[11px] font-medium text-[#F9F5E6]">{divVisual.caption}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Division capabilities */}
        <div className="glass-panel rounded-2xl p-6 sm:p-8">
          <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Center Capabilities &amp; Workflows</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {matchedDivision.features.map((feat, i) => (
              <div key={feat} className="border-b border-[#0C2D58]/8 py-2 text-sm text-[#0C2D58]/85">
                <span className="mr-2 font-mono text-xs text-[#B08D22]">{String(i + 1).padStart(2, '0')}.</span>
                {feat}
              </div>
            ))}
          </div>
        </div>

        {/* Division-specific interactive forms & data */}
        {matchedDivision.id === 1 && (
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6 sm:p-7">
              <h2 className="font-serif text-2xl font-semibold text-[#0B6B2B]">Worship &amp; Discipleship Schedules</h2>
              <div className="mt-4 space-y-4">
                {ministries.length === 0 ? (
                  <p className="text-sm text-[#0C2D58]/70">No ministry schedules posted yet.</p>
                ) : (
                  ministries.map((m) => (
                    <div key={m.id} className="border-t border-[#D4AF37]/25 pt-3">
                      <p className="font-semibold text-[#0C2D58]">{m.name}</p>
                      <p className="text-xs text-[#0B6B2B]">{m.schedule} · {m.location}</p>
                      <p className="mt-1 text-sm text-[#0C2D58]/80">{m.description}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form onSubmit={submitPrayer} className="glass-panel rounded-2xl p-6 sm:p-7 space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#0C2D58]">Private Prayer &amp; Pastoral Care</h2>
              <p className="text-xs text-[#0C2D58]/70">
                Records submitted here are private and visible only to authorized pastoral care personnel.
              </p>
              <input
                type="text"
                required
                placeholder="Your Name"
                value={prayerForm.name}
                onChange={(e) => setPrayerForm({ ...prayerForm, name: e.target.value })}
                className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={prayerForm.email}
                onChange={(e) => setPrayerForm({ ...prayerForm, email: e.target.value })}
                className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
              <select
                value={prayerForm.category}
                onChange={(e) => setPrayerForm({ ...prayerForm, category: e.target.value })}
                className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              >
                <option value="Prayer Request">Prayer Request</option>
                <option value="Pastoral Care Visit">Pastoral Care / Visitation Request</option>
                <option value="Discipleship Inquiry">Discipleship &amp; Baptism Inquiry</option>
              </select>
              <textarea
                required
                rows={4}
                placeholder="Share your prayer need or pastoral care request..."
                value={prayerForm.content}
                onChange={(e) => setPrayerForm({ ...prayerForm, content: e.target.value })}
                className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
              <button type="submit" className="btn-gold-glow w-full sm:w-auto min-h-11 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E]">
                Submit Confidential Request
              </button>
            </form>
          </div>
        )}

        {(matchedDivision.id === 2 || matchedDivision.id === 4) && (
          <form
            onSubmit={(e) => submitAssistance(e, matchedDivision.id)}
            className="glass-panel rounded-2xl p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-serif text-2xl font-semibold text-[#0C2D58]">
              {matchedDivision.id === 4
                ? 'Family Wellness & Counseling Appointment Request'
                : 'Community Assistance & Livelihood Application'}
            </h2>
            {matchedDivision.id === 4 && (
              <p className="rounded-xl border border-[#D4AF37]/40 bg-[#F9F5E6] p-3.5 text-xs text-[#0C2D58]">
                Important Notice: Grace of the Holy Garden Social Services coordinates community care, elder support, and pastoral counseling referrals only. This platform does not provide licensed medical diagnosis or clinical treatment.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={assistForm.name}
                onChange={(e) => setAssistForm({ ...assistForm, name: e.target.value })}
                className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={assistForm.email}
                onChange={(e) => setAssistForm({ ...assistForm, email: e.target.value })}
                className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
            </div>
            <select
              value={assistForm.type}
              onChange={(e) => setAssistForm({ ...assistForm, type: e.target.value })}
              className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            >
              {matchedDivision.id === 4 ? (
                <>
                  <option value="Counseling Appointment Request">Counseling Appointment Request</option>
                  <option value="Elderly Care Initiative">Elderly Care Support</option>
                  <option value="Family Support Program">Family Support &amp; Referral</option>
                </>
              ) : (
                <>
                  <option value="Community Assistance">Community Relief &amp; Assistance</option>
                  <option value="Livelihood Development">Livelihood Program Application</option>
                  <option value="Needs Assessment">Community Needs Assessment</option>
                </>
              )}
            </select>
            <textarea
              required
              rows={3}
              placeholder="Describe how our team can support you or your household..."
              value={assistForm.details}
              onChange={(e) => setAssistForm({ ...assistForm, details: e.target.value })}
              className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            />
            <label className="flex items-start gap-2 text-xs text-[#0C2D58]/80">
              <input
                type="checkbox"
                checked={assistForm.consent}
                onChange={(e) => setAssistForm({ ...assistForm, consent: e.target.checked })}
                className="mt-0.5"
              />
              <span>I consent to confidential processing of this request under RA 10173 (Data Privacy Act of 2012).</span>
            </label>
            <button type="submit" className="btn-gold-glow w-full sm:w-auto min-h-11 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E]">
              Submit Confidential Application
            </button>
          </form>
        )}

        {matchedDivision.id === 3 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#0C2D58]">Open Courses &amp; Scholarships</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {courses.length === 0 ? (
                <p className="text-sm text-[#0C2D58]/70">No courses published yet.</p>
              ) : (
                courses.map((c) => (
                  <div key={c.id} className="glass-panel rounded-2xl p-6">
                    <p className="font-mono text-xs text-[#B08D22]">{c.course_code} · {c.category} · {c.enrolled_count} enrolled</p>
                    <h3 className="mt-2 font-serif text-xl font-semibold text-[#0C2D58]">{c.title}</h3>
                    <p className="mt-2 text-sm text-[#0C2D58]/80">{c.description}</p>
                    <p className="mt-2 text-xs text-[#0B6B2B]">Instructor: {c.instructor_name} · {c.schedule}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleCourseEnroll(c.id, false)}
                        className="btn-gold-glow rounded-xl bg-[#0B6B2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
                      >
                        Enroll in Course
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCourseEnroll(c.id, true)}
                        className="rounded-xl border border-[#0C2D58]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#0C2D58] hover:border-[#D4AF37]"
                      >
                        Apply with Scholarship
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {matchedDivision.id === 5 && (
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6">
              <h2 className="font-serif text-2xl font-semibold text-[#0C2D58]">Approved News &amp; Announcements</h2>
              <div className="mt-4 space-y-4">
                {announcements.length === 0 ? (
                  <p className="text-sm text-[#0C2D58]/70">No approved announcements published yet.</p>
                ) : (
                  announcements.map((a) => (
                    <div key={a.id} className="border-t border-[#D4AF37]/25 pt-3">
                      <p className="text-xs text-[#0B6B2B]">{a.published_at?.slice(0, 10)} · Human-Approved</p>
                      <h3 className="mt-1 font-semibold text-[#0C2D58]">{a.title}</h3>
                      <p className="mt-1 text-sm text-[#0C2D58]/80">{a.body}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-6">
              <h2 className="font-serif text-2xl font-semibold text-[#0C2D58]">Approved Media &amp; Impact Stories</h2>
              <div className="mt-4 space-y-4">
                {mediaAssets.length === 0 ? (
                  <p className="text-sm text-[#0C2D58]/70">No published media assets yet.</p>
                ) : (
                  mediaAssets.map((m) => (
                    <div key={m.id} className="border-t border-[#D4AF37]/25 pt-3">
                      <p className="text-xs text-[#B08D22]">{m.asset_type} · Approved</p>
                      <h3 className="mt-1 font-semibold text-[#0C2D58]">{m.title}</h3>
                      <p className="mt-1 text-sm text-[#0C2D58]/80">{m.summary}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Active Division Programs */}
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#0C2D58]">Active Division Programs</h2>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {divPrograms.length === 0 ? (
              <p className="text-sm text-[#0C2D58]/70">No active programs currently published for this division.</p>
            ) : (
              divPrograms.map((p) => (
                <div key={p.id} className="glass-panel rounded-2xl p-6">
                  <p className="font-mono text-xs text-[#B08D22]">{p.program_code} · {p.status}</p>
                  <h3 className="mt-1 font-serif text-xl font-semibold text-[#0C2D58]">{p.title}</h3>
                  <p className="mt-2 text-sm text-[#0C2D58]/80">{p.description}</p>
                  <button
                    type="button"
                    onClick={() => handleProgramRegister(p.id)}
                    className="btn-gold-glow mt-4 rounded-xl bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Register for Program
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // /events
  // ============================================================
  if (path === '/events') {
    return (
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        {FeedbackBanner}
        <PageHeaderBanner
          eyebrow="Calendar & Fellowship"
          title="Events & Activities"
          subtitle="Worship gatherings, outreach drives, training sessions, and community fellowship across GOTHG divisions."
          image={VISUAL_ASSETS.communityOutreach}
        />
        <div className="grid gap-6 md:grid-cols-2">
          {events.length === 0 ? (
            <div className="glass-panel col-span-full rounded-2xl p-8 text-center text-sm text-[#0C2D58]/75">
              No scheduled events found in the database yet.
            </div>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="glass-panel flex flex-col justify-between rounded-2xl p-6">
                <div>
                  <p className="font-mono text-xs text-[#0B6B2B]">
                    {ev.event_date} · {ev.start_time} · {ev.division_name}
                  </p>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-[#0C2D58]">{ev.title}</h3>
                  <p className="mt-2 text-sm text-[#0C2D58]/80">{ev.description}</p>
                  <p className="mt-3 text-xs text-[#0C2D58]/70">
                    Location: {ev.location} · Registered: {ev.registered_count}/{ev.capacity}
                  </p>
                </div>
                <div className="mt-5 border-t border-[#D4AF37]/25 pt-4">
                  <button
                    type="button"
                    onClick={() => handleEventRegister(ev.id)}
                    className="btn-gold-glow inline-flex items-center gap-2 rounded-xl bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Register to Attend
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ============================================================
  // /resources
  // ============================================================
  if (path === '/resources') {
    return (
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        {FeedbackBanner}
        <PageHeaderBanner
          eyebrow="Approved Public Library"
          title="Community Resources"
          subtitle="Only explicitly approved public documents are accessible here; private organizational records remain protected inside the authenticated vault."
        />
        <div className="glass-panel rounded-2xl divide-y divide-[#D4AF37]/20">
          {resources.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#0C2D58]/70">No public documents uploaded yet.</p>
          ) : (
            resources.map((doc) => (
              <div key={doc.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-[#0B6B2B]" />
                  <div>
                    <p className="font-medium text-[#0C2D58]">{doc.title}</p>
                    <p className="text-xs text-[#0C2D58]/60">
                      {doc.category} · v{doc.version} · {Math.round(doc.size_bytes / 1024)} KB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadPublicResource(doc.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B6B2B] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B6B2B] hover:bg-[#0B6B2B]/5"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ============================================================
  // /volunteer
  // ============================================================
  if (path === '/volunteer') {
    return (
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        {FeedbackBanner}
        <PageHeaderBanner
          eyebrow="Community Service"
          title="Volunteer Registration"
          subtitle="Serve with Grace of the Holy Garden Community across outreach, education, worship, wellness, media, and sustainability."
          image={VISUAL_ASSETS.communityOutreach}
        />
        <form onSubmit={submitVolunteer} className="glass-panel rounded-2xl p-5 sm:p-8 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={volForm.fullName}
              onChange={(e) => setVolForm({ ...volForm, fullName: e.target.value })}
              className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={volForm.email}
              onChange={(e) => setVolForm({ ...volForm, email: e.target.value })}
              className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Phone Number (optional)"
              value={volForm.phone}
              onChange={(e) => setVolForm({ ...volForm, phone: e.target.value })}
              className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            />
            <select
              value={volForm.divisionId}
              onChange={(e) => setVolForm({ ...volForm, divisionId: Number(e.target.value) })}
              className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            >
              {PROGRAM_DIVISIONS.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            placeholder="Skills & Interests (e.g., teaching, medical first aid, media, farming)"
            value={volForm.skills}
            onChange={(e) => setVolForm({ ...volForm, skills: e.target.value })}
            className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Availability (e.g., Weekends, Wednesday evenings)"
            value={volForm.availability}
            onChange={(e) => setVolForm({ ...volForm, availability: e.target.value })}
            className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
          />
          <label className="flex items-start gap-2 text-xs text-[#0C2D58]/80">
            <input
              type="checkbox"
              checked={volForm.consent}
              onChange={(e) => setVolForm({ ...volForm, consent: e.target.checked })}
              className="mt-0.5"
            />
            <span>I consent to GOTHG storing my volunteer profile in accordance with RA 10173.</span>
          </label>
          <button type="submit" className="btn-gold-glow w-full sm:w-auto min-h-11 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E]">
            Complete Volunteer Registration
          </button>
        </form>
      </div>
    );
  }

  // ============================================================
  // /donate
  // ============================================================
  if (path === '/donate') {
    return (
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        {FeedbackBanner}
        <PageHeaderBanner
          eyebrow="Financial Stewardship"
          title="Donation Information & Verification"
          subtitle={
            integrations?.payments?.status ||
            'Donations submitted via bank transfer reference remain Pending Verification until verified by an authorized Finance Officer.'
          }
          image={VISUAL_ASSETS.wellnessCenter}
        />

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-4 lg:col-span-5">
            <h2 className="font-serif text-2xl font-semibold text-[#0C2D58]">Active Stewardship Campaigns</h2>
            {campaigns.length === 0 ? (
              <div className="glass-panel rounded-2xl p-6 text-sm text-[#0C2D58]/70">
                No active campaigns configured yet.
              </div>
            ) : (
              campaigns.map((c) => (
                <div key={c.id} className="glass-panel rounded-2xl p-5">
                  <p className="text-xs text-[#B08D22]">
                    {c.category} · {c.is_restricted ? 'Restricted Fund' : 'Unrestricted'}
                  </p>
                  <h3 className="mt-1 font-serif text-lg font-semibold text-[#0C2D58]">{c.title}</h3>
                  <p className="mt-1 text-xs text-[#0C2D58]/80">{c.description}</p>
                  <p className="mt-3 font-mono text-xs text-[#0B6B2B] tabular-nums">
                    Verified Raised: ₱{Number(c.verified_raised_php).toLocaleString()} / Goal: ₱{Number(c.goal_amount_php).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={submitDonation} className="glass-panel min-w-0 rounded-2xl p-5 sm:p-8 space-y-4 lg:col-span-7">
            <h2 className="font-serif text-2xl font-semibold text-[#0B6B2B]">Record Donation / Bank Reference</h2>
            <p className="text-xs text-[#0C2D58]/75">
              For security, card numbers are never collected or stored on this platform. Enter your bank transfer or pledge reference for official Finance Officer verification and receipt issuance.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Donor Full Name"
                value={donForm.donorName}
                onChange={(e) => setDonForm({ ...donForm, donorName: e.target.value })}
                className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Donor Email (for receipt)"
                value={donForm.donorEmail}
                onChange={(e) => setDonForm({ ...donForm, donorEmail: e.target.value })}
                className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="number"
                required
                min={1}
                placeholder="Amount (PHP)"
                value={donForm.amountPhp}
                onChange={(e) => setDonForm({ ...donForm, amountPhp: e.target.value })}
                className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
              <select
                value={donForm.paymentMethod}
                onChange={(e) => setDonForm({ ...donForm, paymentMethod: e.target.value })}
                className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              >
                <option value="Bank Transfer Reference">Bank Transfer Reference</option>
                <option value="Check / Over-the-Counter">Check / In-Person Stewardship</option>
                <option value="Committed Pledge">Committed Pledge</option>
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Bank / Transfer Reference Code"
                value={donForm.referenceCode}
                onChange={(e) => setDonForm({ ...donForm, referenceCode: e.target.value })}
                className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm font-mono"
              />
              <select
                value={donForm.campaignId}
                onChange={(e) => setDonForm({ ...donForm, campaignId: e.target.value })}
                className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              >
                <option value="">General Fund (No Specific Campaign)</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#0C2D58]/80">
              <input
                type="checkbox"
                checked={donForm.isRestricted}
                onChange={(e) => setDonForm({ ...donForm, isRestricted: e.target.checked })}
              />
              <span>Designate as a Restricted Donation for the selected campaign/category.</span>
            </label>
            <button type="submit" className="btn-gold-glow w-full sm:w-auto min-h-11 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E]">
              Submit Reference for Verification
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================
  // /partnerships & /funding
  // ============================================================
  if (path === '/partnerships' || path === '/funding') {
    const fSum = fundingData.summary;
    return (
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <PageHeaderBanner
          eyebrow="Transparency & Collaboration"
          title={path === '/funding' ? 'Funding Opportunities & Grant Pipeline' : 'Strategic Partnerships'}
          subtitle="GOTHG strictly separates potential grant opportunities, submitted proposals, approved awards, and verified funds received. No external grant or partner support is claimed as approved without written evidence."
          image={VISUAL_ASSETS.sustainableSolar}
        />

        <div className="glass-panel grid grid-cols-1 gap-4 rounded-2xl p-5 min-[380px]:grid-cols-2 sm:grid-cols-4 sm:p-6">
          <div className="min-w-0">
            <p className="text-xs text-[#0C2D58]/65">Potential Identified</p>
            <p className="mt-1 break-words font-mono text-lg font-semibold text-[#0C2D58] tabular-nums sm:text-xl">₱{Number(fSum.potential_php).toLocaleString()}</p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#0C2D58]/65">Submitted / Under Review</p>
            <p className="mt-1 break-words font-mono text-lg font-semibold text-[#B08D22] tabular-nums sm:text-xl">₱{Number(fSum.submitted_php).toLocaleString()}</p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#0C2D58]/65">Approved Funding</p>
            <p className="mt-1 break-words font-mono text-lg font-semibold text-[#0B6B2B] tabular-nums sm:text-xl">₱{Number(fSum.approved_php).toLocaleString()}</p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#0C2D58]/65">Verified Funds Received</p>
            <p className="mt-1 break-words font-mono text-lg font-semibold text-[#0B6B2B] tabular-nums sm:text-xl">₱{Number(fSum.received_php).toLocaleString()}</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:gap-8">
          <div className="glass-panel min-w-0 rounded-2xl p-5 sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Tracked Funding Opportunities</h2>
            <div className="mt-4 space-y-3">
              {fundingData.opportunities.length === 0 ? (
                <p className="text-sm text-[#0C2D58]/70">No funding opportunities logged yet.</p>
              ) : (
                fundingData.opportunities.map((o) => (
                  <div key={o.id} className="border-t border-[#D4AF37]/25 pt-3">
                    <p className="text-xs text-[#B08D22]">{o.funder_name} · {o.status}</p>
                    <p className="font-medium text-[#0C2D58]">{o.title}</p>
                    <p className="font-mono text-xs text-[#0B6B2B] tabular-nums">Potential: ₱{Number(o.potential_amount_php).toLocaleString()}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="glass-panel min-w-0 rounded-2xl p-5 sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Active Partner Organizations</h2>
            <div className="mt-4 space-y-3">
              {partnerships.length === 0 ? (
                <p className="text-sm text-[#0C2D58]/70">No active Memoranda of Agreement recorded yet.</p>
              ) : (
                partnerships.map((p) => (
                  <div key={p.id} className="border-t border-[#D4AF37]/25 pt-3">
                    <p className="text-xs text-[#B08D22]">{p.partner_type} · MOA: {p.moa_status}</p>
                    <p className="font-medium text-[#0C2D58]">{p.organization_name}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // /impact
  // ============================================================
  if (path === '/impact') {
    return (
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 sm:p-8 lg:p-9">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#0B6B2B]">
              {ORG_INFO.legalName} · Reg. No. {ORG_INFO.regNumber}
            </p>
            <h1 className="mt-2 font-serif text-[clamp(1.75rem,5.5vw,2.5rem)] font-bold text-[#0C2D58]">Community Impact Report</h1>
            <p className="mt-1 text-sm text-[#0C2D58]/75">
              DBA: {ORG_INFO.operatingName} · Verified database records with zero fabricated estimates.
            </p>
            <p className="mt-1 break-words text-xs text-[#0C2D58]/65">
              Contact Person: {ORG_INFO.contactPerson} · {ORG_INFO.officeAddress} · {ORG_INFO.mobilePhone} · {ORG_INFO.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-10 rounded-xl border border-[#0C2D58]/25 bg-white px-4 py-2 text-xs font-semibold text-[#0C2D58] hover:border-[#D4AF37] no-print"
          >
            Print / Save PDF
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {[
            { label: 'Active Members', value: metrics.registeredMembers },
            { label: 'Active Volunteers', value: metrics.activeVolunteers },
            { label: 'Verified Volunteer Hours', value: metrics.verifiedVolunteerHours },
            { label: 'Active Programs', value: metrics.activePrograms },
            { label: 'Scheduled Events', value: metrics.scheduledEvents },
            { label: 'Open Courses', value: metrics.openCourses },
            { label: 'Active Partnerships', value: metrics.activePartnerships },
            { label: 'Verified Donations (PHP)', value: `₱${Number(metrics.verifiedDonationsPhp).toLocaleString()}` },
          ].map((item) => (
            <div key={item.label} className="glass-panel min-w-0 rounded-2xl p-4 sm:p-5">
              <p className="text-xs text-[#0C2D58]/70">{item.label}</p>
              <p className="mt-2 break-words font-mono text-lg font-semibold text-[#0B6B2B] tabular-nums sm:text-2xl">{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ============================================================
  // /ai-network — GOTHG AI INNOVATION NETWORK & 18 SPECIALIZED AGENTS
  // ============================================================
  if (path === '/ai-network') {
    const filteredAgents =
      selectedAiModule === 'ALL'
        ? AI_AGENTS_CATALOG
        : AI_AGENTS_CATALOG.filter((a) => a.assistantGroup === selectedAiModule);

    return (
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <div className="glass-navy relative overflow-hidden rounded-3xl p-5 text-[#F9F5E6] sm:p-8 lg:p-10">
          <div className="gold-hairline absolute inset-x-10 top-0 opacity-80" />
          <div className="grid items-center gap-6 sm:gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-[#D4AF37]">
                {ORG_INFO.legalName} · Reg. No. {ORG_INFO.regNumber}
              </p>
              <h1 className="mt-2 font-serif text-[clamp(1.7rem,5.5vw,2.5rem)] leading-tight font-bold text-white">
                {ORG_INFO.aiInitiativeName}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#F9F5E6]/85 sm:text-base">
                An internal technology and AI innovation initiative of <strong>{ORG_INFO.legalName}</strong> (DBA:{' '}
                {ORG_INFO.operatingName}) supporting our six community development divisions under mandatory human oversight
                and Philippine RA 10173 data privacy protections.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={() => (user ? onNavigate('/portal') : onOpenAuth())}
                  className="btn-gold-glow inline-flex w-full sm:w-auto min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#074C1E]"
                >
                  <Bot className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                  <span>{user ? 'Open AI Orchestrator Console' : 'Sign In to Invoke Authorized Agents'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy')}
                  className="w-full sm:w-auto min-h-11 rounded-xl border border-[#D4AF37]/45 bg-white/10 px-4 py-2.5 text-center text-xs font-semibold text-[#F9F5E6] hover:bg-white/20"
                >
                  RA 10173 AI Privacy Safeguards
                </button>
              </div>
            </div>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:col-span-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#0C2D58]/40">
                <ResilientPhoto
                  src={VISUAL_ASSETS.educationAcademy.src}
                  alt={VISUAL_ASSETS.educationAcademy.alt}
                  fallbackTitle="GOTHG AI Academy"
                  priority
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C2D58]/85 to-transparent px-3 py-2">
                  <p className="text-[11px] font-medium text-[#F9F5E6]">GOTHG AI Academy</p>
                </div>
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#0C2D58]/40">
                <ResilientPhoto
                  src={VISUAL_ASSETS.sustainableSolar.src}
                  alt={VISUAL_ASSETS.sustainableSolar.alt}
                  fallbackTitle="Sustainable Innovation"
                  priority
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C2D58]/85 to-transparent px-3 py-2">
                  <p className="text-[11px] font-medium text-[#F9F5E6]">Community Impact Alignment</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Six AI Innovation Modules */}
        <section className="space-y-5">
          <div className="border-b border-[#D4AF37]/30 pb-3">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#0B6B2B]">Part 8 · Six Core Centers</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0C2D58] sm:text-3xl">
              Six AI Innovation Modules
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {AI_INNOVATION_MODULES.map((mod, idx) => (
              <div key={mod.id} className="glass-panel flex flex-col justify-between rounded-2xl p-6">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#B08D22]">
                    <span className="font-mono font-semibold">Module 0{idx + 1}</span>
                    <Cpu className="h-4 w-4 text-[#0B6B2B]" />
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-[#0C2D58]">{mod.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#0C2D58]/80">{mod.description}</p>
                </div>
                <ul className="mt-4 space-y-1 border-t border-[#D4AF37]/20 pt-3 text-xs text-[#0C2D58]/75">
                  {mod.capabilities.map((cap) => (
                    <li key={cap} className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0B6B2B]" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* 18-Agent Directory with Module Filter */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF37]/30 pb-3">
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase text-[#0B6B2B]">
                Part 9 · Role-Scoped Governance
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0C2D58] sm:text-3xl">
                18 Specialized AI Agents ({filteredAgents.length})
              </h2>
            </div>
            <p className="text-xs text-[#0C2D58]/75">
              All external actions, public content, grants, and financial notes require authorized human review.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedAiModule('ALL')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                selectedAiModule === 'ALL'
                  ? 'bg-[#0B6B2B] text-white ring-1 ring-[#D4AF37]/60'
                  : 'border border-[#0C2D58]/15 bg-white/85 text-[#0C2D58] hover:border-[#D4AF37]'
              }`}
            >
              All 18 Agents
            </button>
            {AI_INNOVATION_MODULES.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => setSelectedAiModule(mod.name)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  selectedAiModule === mod.name
                    ? 'bg-[#0B6B2B] text-white ring-1 ring-[#D4AF37]/60'
                    : 'border border-[#0C2D58]/15 bg-white/85 text-[#0C2D58] hover:border-[#D4AF37]'
                }`}
              >
                {mod.shortTitle}
              </button>
            ))}
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredAgents.map((agent) => (
              <div key={agent.agentCode} className="glass-panel flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#B08D22]">
                      {agent.agentCode} · Division {agent.divisionId}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#0B6B2B]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {agent.requiresHumanApproval ? 'Human Gate' : 'Advisory'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-[#0C2D58]">{agent.name}</h3>
                  <p className="mt-0.5 text-[11px] font-medium text-[#0B6B2B]">{agent.assistantGroup}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#0C2D58]/80">{agent.description}</p>
                </div>
                <div className="mt-4 space-y-1.5 border-t border-[#D4AF37]/20 pt-3 text-[11px] text-[#0C2D58]/70">
                  <p>
                    <strong className="text-[#0C2D58]">Boundary:</strong> {agent.operationalBoundaries}
                  </p>
                  <p className="font-mono text-[10px] text-[#0C2D58]/60">
                    Sources: {agent.approvedDataSources.join(', ')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* OpenAI & Technology Partnership Alignment Workspace */}
        <section className="glass-panel rounded-2xl p-5 sm:p-8 space-y-5">
          <div className="border-b border-[#D4AF37]/30 pb-4">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#B08D22]">
              Part 11 · Prospective Partnership Preparation Workspace
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0C2D58]">
              OpenAI &amp; Technology Partnership Alignment Readiness
            </h2>
            <p className="mt-2 rounded-xl border border-[#D4AF37]/45 bg-[#FCFBF5] p-3.5 text-xs leading-relaxed text-[#0C2D58]">
              <strong>Transparency Notice:</strong> {OPENAI_ALIGNMENT_WORKSPACE.notice}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {OPENAI_ALIGNMENT_WORKSPACE.sections.map((sec) => (
              <div key={sec.code} className="rounded-xl border border-[#0C2D58]/10 bg-white/80 p-4">
                <p className="font-mono text-[11px] font-semibold text-[#0B6B2B]">{sec.code}</p>
                <p className="mt-1 font-serif text-sm font-semibold text-[#0C2D58]">{sec.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#0C2D58]/75">{sec.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // ============================================================
  // /contact
  // ============================================================
  if (path === '/contact') {
    return (
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        {FeedbackBanner}
        <PageHeaderBanner
          eyebrow="Get in Touch"
          title="Contact Information"
          subtitle={`${ORG_INFO.legalName} · DBA ${ORG_INFO.operatingName} · Reg. No. ${ORG_INFO.regNumber}`}
        />

        <div className="grid gap-5 md:grid-cols-2">
          <div className="glass-panel flex items-start gap-4 rounded-2xl p-6">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B6B2B]/10 ring-1 ring-[#D4AF37]/40">
              <User className="h-5 w-5 text-[#0B6B2B]" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B08D22]">Contact Person</p>
              <p className="mt-1 font-serif text-lg font-semibold text-[#0C2D58]">{ORG_INFO.contactPerson}</p>
              <p className="mt-1 text-xs text-[#0C2D58]/70">Official Representative · {ORG_INFO.legalName}</p>
            </div>
          </div>

          <div className="glass-panel flex items-start gap-4 rounded-2xl p-6">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0C2D58]/10 ring-1 ring-[#D4AF37]/40">
              <MapPin className="h-5 w-5 text-[#0C2D58]" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B08D22]">Office Address</p>
              <p className="mt-1 text-sm font-semibold leading-relaxed text-[#0C2D58]">{ORG_INFO.officeAddress}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <a
            href={ORG_INFO.mobilePhoneTel}
            className="glass-panel group flex flex-col justify-between rounded-2xl p-6 transition-all hover:-translate-y-0.5 hover:border-[#D4AF37]"
          >
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B6B2B]/10 ring-1 ring-[#D4AF37]/40">
                <Phone className="h-5 w-5 text-[#0B6B2B]" />
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#B08D22]">Mobile Phone</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#0C2D58]">{ORG_INFO.mobilePhone}</p>
            </div>
            <span className="mt-4 text-xs font-semibold text-[#0B6B2B] group-hover:underline">Call Official Number →</span>
          </a>

          <a
            href={ORG_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-panel group flex flex-col justify-between rounded-2xl p-6 transition-all hover:-translate-y-0.5 hover:border-[#43B649]"
          >
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#43B649]/15 ring-1 ring-[#43B649]/40">
                <MessageCircle className="h-5 w-5 text-[#0B6B2B]" />
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#0B6B2B]">WhatsApp</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#0C2D58]">{ORG_INFO.whatsappNumber}</p>
            </div>
            <span className="mt-4 text-xs font-semibold text-[#0B6B2B] group-hover:underline">Chat on WhatsApp →</span>
          </a>

          <a
            href={ORG_INFO.emailMailto}
            className="glass-panel group flex flex-col justify-between rounded-2xl p-6 transition-all hover:-translate-y-0.5 hover:border-[#D4AF37]"
          >
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0C2D58]/10 ring-1 ring-[#D4AF37]/40">
                <Mail className="h-5 w-5 text-[#0C2D58]" />
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#B08D22]">Official Email</p>
              <p className="mt-1 text-sm font-semibold text-[#0C2D58] break-all">{ORG_INFO.email}</p>
            </div>
            <span className="mt-4 text-xs font-semibold text-[#0B6B2B] group-hover:underline">Send Email →</span>
          </a>
        </div>

        <form onSubmit={submitContact} className="glass-panel rounded-2xl p-5 sm:p-8 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-[#0C2D58]">Send a Direct Message</h2>
          <p className="text-xs text-[#0C2D58]/75">
            Inquiries submitted here are recorded for {ORG_INFO.legalName} · Attn: {ORG_INFO.contactPerson} ({ORG_INFO.email}).
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={contactForm.fullName}
              onChange={(e) => setContactForm({ ...contactForm, fullName: e.target.value })}
              className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={contactForm.email}
              onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Subject"
            value={contactForm.subject}
            onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
            className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
          />
          <textarea
            required
            rows={4}
            placeholder="Your message..."
            value={contactForm.message}
            onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
            className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
          />
          <button type="submit" className="btn-gold-glow w-full sm:w-auto min-h-11 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E]">
            Send Message
          </button>
        </form>
      </div>
    );
  }

  // ============================================================
  // /privacy (RA 10173)
  // ============================================================
  if (path === '/privacy') {
    return (
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        {FeedbackBanner}
        <PageHeaderBanner
          eyebrow="Philippine Data Privacy Act of 2012 (RA 10173)"
          title="Privacy Notice & Data Subject Rights"
        />
        <div className="glass-panel rounded-2xl p-5 sm:p-8 space-y-4 text-sm leading-relaxed text-[#0C2D58]/85">
          <p>
            <strong>{ORG_INFO.legalName}</strong> (operating as {ORG_INFO.operatingName}) processes personal information strictly for legitimate ministry, community outreach, educational, social service, and stewardship purposes in compliance with Republic Act No. 10173 and National Privacy Commission issuances.
          </p>
          <p>
            <strong>Data Minimization &amp; Access Controls:</strong> Sensitive pastoral care, counseling, and beneficiary assistance records are restricted by server-side role-based access control and logged in immutable audit trails.
          </p>
          <p>
            <strong>Your Rights:</strong> Under RA 10173, you have the right to be informed, access, object, rectify, erase/block, and request data portability. Official inquiries may be addressed to {ORG_INFO.legalName} (Contact Person: {ORG_INFO.contactPerson}) at {ORG_INFO.officeAddress}, via {ORG_INFO.email}, or {ORG_INFO.mobilePhone}.
          </p>
        </div>

        <form onSubmit={submitDsr} className="glass-panel rounded-2xl p-5 sm:p-8 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 shrink-0 text-[#0B6B2B]" />
            <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Submit a Data Subject Request (RA 10173)</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={dsrForm.requesterName}
              onChange={(e) => setDsrForm({ ...dsrForm, requesterName: e.target.value })}
              className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={dsrForm.requesterEmail}
              onChange={(e) => setDsrForm({ ...dsrForm, requesterEmail: e.target.value })}
              className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            />
          </div>
          <select
            value={dsrForm.requestType}
            onChange={(e) => setDsrForm({ ...dsrForm, requestType: e.target.value })}
            className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
          >
            <option value="Access Personal Data">Right to Access Personal Data</option>
            <option value="Rectify Personal Data">Right to Rectification / Correction</option>
            <option value="Erasure / Blocking">Right to Erasure or Blocking</option>
            <option value="Withdraw Consent">Withdraw Processing Consent</option>
          </select>
          <textarea
            required
            rows={3}
            placeholder="Specify your request details..."
            value={dsrForm.details}
            onChange={(e) => setDsrForm({ ...dsrForm, details: e.target.value })}
            className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
          />
          <button type="submit" className="btn-gold-glow w-full sm:w-auto min-h-11 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E]">
            Submit RA 10173 Request
          </button>
        </form>
      </div>
    );
  }

  // ============================================================
  // /terms
  // ============================================================
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <PageHeaderBanner eyebrow="Governance & Usage Policy" title="Terms and Conditions" />
      <div className="glass-panel rounded-2xl p-5 sm:p-8 space-y-4 text-sm leading-relaxed text-[#0C2D58]/85">
        <p>
          By accessing the digital ecosystem of <strong>{ORG_INFO.legalName}</strong> (DBA: {ORG_INFO.operatingName}, Reg. No. {ORG_INFO.regNumber}), you agree to uphold integrity, respect community confidentiality, and use portal services solely for authorized ministry, educational, volunteer, and stewardship activities.
        </p>
        <p>
          <strong>AI Assistance &amp; Human Oversight:</strong> Any automated drafts or recommendations generated by the GOTHG AI Innovation Network serve strictly as advisory support for authorized personnel and require human review before consequential action or public publication.
        </p>
        <p>
          <strong>Non-Medical Wellness Disclaimer:</strong> Social Services &amp; Wellness coordination does not constitute licensed medical diagnosis or clinical treatment.
        </p>
        <p className="border-t border-[#D4AF37]/25 pt-4 text-xs text-[#0C2D58]/65">{ORG_INFO.regulatoryNote}</p>
      </div>
    </div>
  );
}
