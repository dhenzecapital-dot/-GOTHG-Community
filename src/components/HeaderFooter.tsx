import { useEffect, useState } from 'react';
import { ArrowRight, Mail, MapPin, Menu, MessageCircle, Phone, User, X } from 'lucide-react';
import { ORG_INFO } from '../shared/constants';
import { EmblemImage } from './BrandMark';

export interface AuthUserSummary {
  id: number;
  email: string;
  fullName: string;
  emailVerified: boolean;
  mfaEnabled: boolean;
  roles: string[];
  permissions: string[];
}

interface TopBarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  user: AuthUserSummary | null;
  onOpenAuth: () => void;
}

export function TopBar({ currentPath, onNavigate, user, onOpenAuth }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu with Escape key for keyboard accessibility
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const primaryNav = [
    { path: '/about', label: 'About' },
    { path: '/programs', label: 'Programs' },
    { path: '/gallery', label: 'Community Gallery' },
    { path: '/ai-network', label: 'AI Network' },
    { path: '/events', label: 'Events' },
    { path: '/donate', label: 'Give' },
  ];

  const secondaryMobileLinks = [
    { path: '/', label: 'Home' },
    { path: '/mission', label: 'Mission & Vision' },
    { path: '/ministries', label: 'Ministries' },
    { path: '/community', label: 'Community Outreach' },
    { path: '/education', label: 'Education & Training' },
    { path: '/social-services', label: 'Social Services' },
    { path: '/media', label: 'Media Center' },
    { path: '/sustainability', label: 'Sustainability' },
    { path: '/resources', label: 'Resources' },
    { path: '/volunteer', label: 'Volunteer' },
    { path: '/partnerships', label: 'Partnerships' },
    { path: '/funding', label: 'Funding' },
    { path: '/impact', label: 'Impact Report' },
    { path: '/contact', label: 'Contact Us' },
    { path: '/privacy', label: 'Privacy Policy' },
    { path: '/terms', label: 'Terms' },
  ];

  const handleLink = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  const handlePortalAction = () => {
    setMobileOpen(false);
    if (user) {
      onNavigate('/portal');
    } else {
      onOpenAuth();
    }
  };

  const isNavActive = (itemPath: string) =>
    currentPath === itemPath || (itemPath === '/gallery' && currentPath === '/community-gallery');

  return (
    <header
      className={`sticky top-0 z-40 w-full max-w-full transition-all duration-300 no-print ${
        scrolled
          ? 'border-b border-[#D4AF37]/30 bg-[#FCFBF5]/95 shadow-[0_8px_32px_-16px_rgba(12,45,88,0.16)] backdrop-blur-lg'
          : 'border-b border-[#0C2D58]/10 bg-[#FCFBF5]/90 backdrop-blur-md'
      }`}
    >
      {/* Institutional Identity & Official Contact Strip — Compact on Mobile, Full Horizontal on Desktop */}
      <div className="border-b border-[#D4AF37]/20 bg-[#0C2D58] text-[11px] leading-snug text-[#F9F5E6]/90">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-3 py-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-6 sm:px-6 lg:px-8">
          <p className="min-w-0 font-medium tracking-wide">
            <span className="text-[#D4AF37]">{ORG_INFO.legalName}</span>
            <span className="hidden md:inline"> · {ORG_INFO.platformName}</span>
            <span className="text-[#F9F5E6]/80"> · Reg. No. {ORG_INFO.regNumber}</span>
          </p>

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px]">
            <a
              href={ORG_INFO.mobilePhoneTel}
              className="inline-flex items-center gap-1 transition-colors hover:text-[#D4AF37]"
            >
              <Phone className="h-3 w-3 shrink-0 text-[#D4AF37]" aria-hidden="true" />
              <span className="font-mono">{ORG_INFO.mobilePhone}</span>
            </a>
            <a
              href={ORG_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-[#43B649]"
            >
              <MessageCircle className="h-3 w-3 shrink-0 text-[#43B649]" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
            <a
              href={ORG_INFO.emailMailto}
              className="hidden md:inline-flex items-center gap-1 transition-colors hover:text-[#D4AF37]"
            >
              <Mail className="h-3 w-3 shrink-0 text-[#D4AF37]" aria-hidden="true" />
              <span>{ORG_INFO.email}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div
        className={`mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-3 transition-all duration-300 sm:gap-4 sm:px-6 lg:gap-6 lg:px-8 ${
          scrolled ? 'py-2 sm:py-2.5' : 'py-2.5 sm:py-3.5'
        }`}
      >
        {/* Zone 1: Brand Wordmark + Official Emblem (Flex-safe on 320px+) */}
        <button
          type="button"
          onClick={() => handleLink('/')}
          className="group flex min-w-0 flex-1 items-center gap-2 text-left sm:gap-3 lg:flex-none"
        >
          <EmblemImage
            sizeClass={scrolled ? 'h-8 w-8 sm:h-9 sm:w-9' : 'h-8 w-8 sm:h-10 sm:w-10'}
            variant="compact"
          />
          <span className="min-w-0 truncate font-serif text-[15px] font-bold tracking-tight text-[#0B6B2B] transition-colors group-hover:text-[#074C1E] sm:text-lg">
            Grace of the Holy Garden
          </span>
        </button>

        {/* Zone 2: Desktop Single-Line Navigation Links */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-[#0C2D58]/80"
        >
          {primaryNav.map((item) => {
            const active = isNavActive(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLink(item.path)}
                className={`relative whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                  active ? 'font-semibold text-[#0B6B2B]' : 'hover:text-[#0B6B2B]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full transition-all duration-200 ${
                    active ? 'bg-[#D4AF37] opacity-100' : 'bg-[#0B6B2B] opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Portal CTA (Tablet/Desktop) + Mobile Hamburger Button */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handlePortalAction}
            className="btn-gold-glow hidden sm:inline-flex min-h-10 items-center justify-center whitespace-nowrap shrink-0 rounded-lg bg-[#0B6B2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#074C1E] lg:px-4"
          >
            {user ? `Portal · ${user.fullName.split(' ')[0]}` : 'Member Portal'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/40 bg-white/90 text-[#0C2D58] transition-colors hover:border-[#0B6B2B] hover:text-[#0B6B2B] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Responsive Vertical Mobile & Tablet Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-navigation-drawer"
          aria-label="Mobile Navigation"
          className="max-h-[calc(100vh-5.5rem)] overflow-y-auto border-t border-[#D4AF37]/30 bg-[#FCFBF5]/98 px-4 py-4 shadow-lg backdrop-blur-lg lg:hidden"
        >
          {/* Prominent Member Portal CTA inside mobile menu */}
          <button
            type="button"
            onClick={handlePortalAction}
            className="btn-gold-glow flex min-h-11 w-full items-center justify-between rounded-xl bg-[#0B6B2B] px-4 py-3 text-sm font-semibold text-white hover:bg-[#074C1E]"
          >
            <span>{user ? `Open Member Portal · ${user.fullName.split(' ')[0]}` : 'Member Portal · Sign In / Register'}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>

          {/* Primary Vertical Links (About, Programs, Community Gallery, AI Network, Events, Give) */}
          <div className="mt-4 space-y-1 border-b border-[#D4AF37]/25 pb-4">
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#B08D22]">
              Primary Navigation
            </p>
            {primaryNav.map((item) => {
              const active = isNavActive(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleLink(item.path)}
                  className={`flex min-h-11 w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#0B6B2B]/10 font-semibold text-[#0B6B2B] ring-1 ring-[#D4AF37]/40'
                      : 'text-[#0C2D58] hover:bg-white'
                  }`}
                >
                  <span>{item.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-50" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {/* Complete Site Directory */}
          <div className="mt-4">
            <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#0C2D58]/60">
              All Pages &amp; Ministry Centers
            </p>
            <div className="grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-2">
              {secondaryMobileLinks.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleLink(item.path)}
                  className={`min-h-10 rounded-lg px-3 py-2 text-left transition-colors ${
                    currentPath === item.path
                      ? 'bg-[#0B6B2B]/10 font-semibold text-[#0B6B2B] ring-1 ring-[#D4AF37]/35'
                      : 'text-[#0C2D58]/90 hover:bg-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Official Contact Summary */}
          <div className="mt-4 space-y-2 border-t border-[#D4AF37]/25 pt-4 text-xs text-[#0C2D58]/80">
            <p className="flex items-center gap-2 font-medium text-[#0C2D58]">
              <User className="h-3.5 w-3.5 shrink-0 text-[#0B6B2B]" aria-hidden="true" />
              <span>Contact Person: {ORG_INFO.contactPerson}</span>
            </p>
            <p className="flex items-start gap-2 text-[#0C2D58]/80">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B08D22]" aria-hidden="true" />
              <span>{ORG_INFO.officeAddress}</span>
            </p>
            <a
              href={ORG_INFO.emailMailto}
              className="flex items-center gap-2 break-all font-medium text-[#0B6B2B]"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{ORG_INFO.email}</span>
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}

export function Footer({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <footer className="relative w-full max-w-full overflow-hidden border-t border-[#D4AF37]/40 bg-[#0C2D58] text-[#F9F5E6] no-print">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(ellipse 60% 70% at 15% 15%, rgba(11,107,43,0.45) 0%, transparent 68%), radial-gradient(ellipse 45% 60% at 88% 85%, rgba(212,175,55,0.14) 0%, transparent 70%)',
        }}
      />
      <div className="gold-hairline relative z-10 opacity-75" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          <div className="min-w-0 space-y-4 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3.5">
              <EmblemImage sizeClass="h-12 w-12 sm:h-14 sm:w-14" variant="darkSurface" />
              <div className="min-w-0">
                <p className="font-serif text-base font-semibold text-white">{ORG_INFO.legalName}</p>
                <p className="text-xs font-medium text-[#D4AF37]">Reg. No. {ORG_INFO.regNumber}</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#F9F5E6]/80">
              {ORG_INFO.platformName} · DBA: {ORG_INFO.operatingName}. {ORG_INFO.tagline} — {ORG_INFO.promise}. {ORG_INFO.purposeStatement}.
            </p>
            <div className="space-y-2 border-t border-white/15 pt-3 text-xs">
              <p className="flex items-center gap-2 text-[#F9F5E6]/90">
                <User className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                <span>Contact Person: <strong className="text-white">{ORG_INFO.contactPerson}</strong></span>
              </p>
              <p className="flex items-start gap-2 leading-relaxed text-[#F9F5E6]/85">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                <span>{ORG_INFO.officeAddress}</span>
              </p>
              <a
                href={ORG_INFO.mobilePhoneTel}
                className="flex items-center gap-2 text-[#F9F5E6]/90 transition-colors hover:text-[#D4AF37]"
              >
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                <span className="font-mono">{ORG_INFO.mobilePhone}</span>
              </a>
              <a
                href={ORG_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[#F9F5E6]/90 transition-colors hover:text-[#43B649]"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#43B649]" aria-hidden="true" />
                <span>WhatsApp: {ORG_INFO.whatsappNumber}</span>
              </a>
              <a
                href={ORG_INFO.emailMailto}
                className="flex items-center gap-2 break-all text-[#F9F5E6]/90 transition-colors hover:text-[#D4AF37]"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                <span>{ORG_INFO.email}</span>
              </a>
            </div>
          </div>

          <div className="min-w-0">
            <h3 className="font-serif text-sm font-semibold text-[#D4AF37]">Organization</h3>
            <ul className="mt-3 space-y-2.5 text-xs text-[#F9F5E6]/85">
              <li><button type="button" onClick={() => onNavigate('/about')} className="text-left transition-colors hover:text-[#D4AF37]">Organizational Profile</button></li>
              <li><button type="button" onClick={() => onNavigate('/mission')} className="text-left transition-colors hover:text-[#D4AF37]">Mission &amp; Vision</button></li>
              <li><button type="button" onClick={() => onNavigate('/programs')} className="text-left transition-colors hover:text-[#D4AF37]">Six Program Divisions</button></li>
              <li><button type="button" onClick={() => onNavigate('/gallery')} className="text-left transition-colors hover:text-[#D4AF37]">Community Gallery</button></li>
              <li><button type="button" onClick={() => onNavigate('/ai-network')} className="text-left transition-colors hover:text-[#D4AF37]">{ORG_INFO.aiInitiativeName}</button></li>
              <li><button type="button" onClick={() => onNavigate('/events')} className="text-left transition-colors hover:text-[#D4AF37]">Events &amp; Activities</button></li>
              <li><button type="button" onClick={() => onNavigate('/resources')} className="text-left transition-colors hover:text-[#D4AF37]">Community Resources</button></li>
            </ul>
          </div>

          <div className="min-w-0">
            <h3 className="font-serif text-sm font-semibold text-[#D4AF37]">Program Centers</h3>
            <ul className="mt-3 space-y-2.5 text-xs text-[#F9F5E6]/85">
              <li><button type="button" onClick={() => onNavigate('/ministries')} className="text-left transition-colors hover:text-[#D4AF37]">Faith &amp; Worship Ministry</button></li>
              <li><button type="button" onClick={() => onNavigate('/community')} className="text-left transition-colors hover:text-[#D4AF37]">Community Outreach</button></li>
              <li><button type="button" onClick={() => onNavigate('/education')} className="text-left transition-colors hover:text-[#D4AF37]">Education &amp; Training</button></li>
              <li><button type="button" onClick={() => onNavigate('/social-services')} className="text-left transition-colors hover:text-[#D4AF37]">Social Services &amp; Wellness</button></li>
              <li><button type="button" onClick={() => onNavigate('/media')} className="text-left transition-colors hover:text-[#D4AF37]">Media &amp; Communications</button></li>
              <li><button type="button" onClick={() => onNavigate('/sustainability')} className="text-left transition-colors hover:text-[#D4AF37]">Sustainable Development</button></li>
            </ul>
          </div>

          <div className="min-w-0">
            <h3 className="font-serif text-sm font-semibold text-[#D4AF37]">Stewardship &amp; Legal</h3>
            <ul className="mt-3 space-y-2.5 text-xs text-[#F9F5E6]/85">
              <li><button type="button" onClick={() => onNavigate('/volunteer')} className="text-left transition-colors hover:text-[#D4AF37]">Volunteer Registration</button></li>
              <li><button type="button" onClick={() => onNavigate('/donate')} className="text-left transition-colors hover:text-[#D4AF37]">Donation Stewardship</button></li>
              <li><button type="button" onClick={() => onNavigate('/partnerships')} className="text-left transition-colors hover:text-[#D4AF37]">Strategic Partnerships</button></li>
              <li><button type="button" onClick={() => onNavigate('/funding')} className="text-left transition-colors hover:text-[#D4AF37]">Funding Opportunities</button></li>
              <li><button type="button" onClick={() => onNavigate('/impact')} className="text-left transition-colors hover:text-[#D4AF37]">Community Impact Reports</button></li>
              <li><button type="button" onClick={() => onNavigate('/contact')} className="text-left transition-colors hover:text-[#D4AF37]">Contact Us</button></li>
              <li><button type="button" onClick={() => onNavigate('/privacy')} className="text-left transition-colors hover:text-[#D4AF37]">Privacy Policy (RA 10173)</button></li>
              <li><button type="button" onClick={() => onNavigate('/terms')} className="text-left transition-colors hover:text-[#D4AF37]">Terms &amp; Conditions</button></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-white/15 pt-6 text-xs leading-relaxed text-[#F9F5E6]/75 sm:mt-10">
          <p>{ORG_INFO.regulatoryNote}</p>
          <p className="mt-2 text-[#F9F5E6]/90">
            © {new Date().getFullYear()} {ORG_INFO.legalName} · DBA {ORG_INFO.operatingName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
