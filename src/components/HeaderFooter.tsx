import { useEffect, useState } from 'react';
import { Mail, MapPin, Menu, MessageCircle, Phone, User, X } from 'lucide-react';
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

  const primaryNav = [
    { path: '/about', label: 'About' },
    { path: '/programs', label: 'Programs' },
    { path: '/gallery', label: 'Community Gallery' },
    { path: '/ai-network', label: 'AI Network' },
    { path: '/events', label: 'Events' },
    { path: '/donate', label: 'Give' },
  ];

  const handleLink = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 no-print ${
        scrolled
          ? 'border-b border-[#D4AF37]/30 bg-[#FCFBF5]/95 shadow-[0_8px_32px_-16px_rgba(12,45,88,0.16)] backdrop-blur-lg'
          : 'border-b border-[#0C2D58]/10 bg-[#FCFBF5]/88 backdrop-blur-md'
      }`}
    >
      {/* Institutional Identity & Official Contact Strip */}
      <div className="border-b border-[#D4AF37]/20 bg-[#0C2D58] text-[11px] text-[#F9F5E6]/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-1.5 sm:px-6 lg:px-8">
          <span className="font-medium tracking-wide">
            <span className="text-[#D4AF37]">{ORG_INFO.legalName}</span> · {ORG_INFO.platformName} · Reg. No. {ORG_INFO.regNumber}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={ORG_INFO.mobilePhoneTel}
              className="inline-flex items-center gap-1 transition-colors hover:text-[#D4AF37]"
            >
              <Phone className="h-3 w-3 text-[#D4AF37]" />
              <span className="font-mono">{ORG_INFO.mobilePhone}</span>
            </a>
            <a
              href={ORG_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-[#43B649]"
            >
              <MessageCircle className="h-3 w-3 text-[#43B649]" />
              <span>WhatsApp</span>
            </a>
            <a
              href={ORG_INFO.emailMailto}
              className="hidden sm:inline-flex items-center gap-1 transition-colors hover:text-[#D4AF37]"
            >
              <Mail className="h-3 w-3 text-[#D4AF37]" />
              <span>{ORG_INFO.email}</span>
            </a>
          </div>
        </div>
      </div>

      <div
        className={`mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 transition-all duration-300 sm:px-6 lg:px-8 ${
          scrolled ? 'py-2.5' : 'py-3.5'
        }`}
      >
        {/* Zone 1: Single-line Brand Wordmark + Official Emblem */}
        <button
          type="button"
          onClick={() => handleLink('/')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 group"
        >
          <EmblemImage sizeClass={scrolled ? 'h-9 w-9' : 'h-10 w-10'} variant="compact" />
          <span className="font-serif text-lg font-bold tracking-tight text-[#0B6B2B] whitespace-nowrap transition-colors group-hover:text-[#074C1E]">
            Grace of the Holy Garden
          </span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#0C2D58]/80">
          {primaryNav.map((item) => {
            const active =
              currentPath === item.path ||
              (item.path === '/gallery' && currentPath === '/community-gallery');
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

        {/* Zone 3: 1 primary CTA action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => handleLink('/portal')}
              className="btn-gold-glow whitespace-nowrap shrink-0 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
            >
              Portal · {user.fullName.split(' ')[0]}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="btn-gold-glow whitespace-nowrap shrink-0 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
            >
              Member Portal
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4AF37]/35 bg-white/80 text-[#0C2D58] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#D4AF37]/25 bg-[#FCFBF5]/95 px-4 py-4 backdrop-blur-lg lg:hidden">
          <div className="grid grid-cols-2 gap-2 text-sm">
            {[
              { path: '/', label: 'Home' },
              { path: '/about', label: 'About' },
              { path: '/mission', label: 'Mission & Vision' },
              { path: '/programs', label: 'All Programs' },
              { path: '/ministries', label: 'Ministries' },
              { path: '/community', label: 'Community' },
              { path: '/education', label: 'Education' },
              { path: '/social-services', label: 'Social Services' },
              { path: '/media', label: 'Media' },
              { path: '/sustainability', label: 'Sustainability' },
              { path: '/gallery', label: 'Community Gallery' },
              { path: '/ai-network', label: 'AI Innovation Network' },
              { path: '/events', label: 'Events' },
              { path: '/resources', label: 'Resources' },
              { path: '/volunteer', label: 'Volunteer' },
              { path: '/donate', label: 'Donate' },
              { path: '/partnerships', label: 'Partnerships' },
              { path: '/funding', label: 'Funding' },
              { path: '/impact', label: 'Impact' },
              { path: '/contact', label: 'Contact' },
              { path: '/privacy', label: 'Privacy Policy' },
              { path: '/terms', label: 'Terms' },
            ].map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLink(item.path)}
                className={`rounded-md px-3 py-2 text-left transition-colors ${
                  currentPath === item.path
                    ? 'bg-[#0B6B2B]/10 font-semibold text-[#0B6B2B] ring-1 ring-[#D4AF37]/35'
                    : 'text-[#0C2D58] hover:bg-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="mt-4 border-t border-[#D4AF37]/25 pt-3 text-xs text-[#0C2D58]/80 space-y-1.5">
            <p className="flex items-center gap-1.5 font-medium text-[#0C2D58]">
              <User className="h-3.5 w-3.5 text-[#0B6B2B] shrink-0" />
              <span>Contact Person: {ORG_INFO.contactPerson}</span>
            </p>
            <p className="flex items-start gap-1.5 text-[#0C2D58]/80">
              <MapPin className="h-3.5 w-3.5 text-[#B08D22] shrink-0 mt-0.5" />
              <span>{ORG_INFO.officeAddress}</span>
            </p>
            <a href={ORG_INFO.emailMailto} className="flex items-center gap-1.5 font-medium text-[#0B6B2B]">
              <Mail className="h-3.5 w-3.5 shrink-0" />
              {ORG_INFO.email}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <footer className="relative overflow-hidden border-t border-[#D4AF37]/40 bg-[#0C2D58] text-[#F9F5E6] no-print">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(ellipse 60% 70% at 15% 15%, rgba(11,107,43,0.45) 0%, transparent 68%), radial-gradient(ellipse 45% 60% at 88% 85%, rgba(212,175,55,0.14) 0%, transparent 70%)',
        }}
      />
      <div className="gold-hairline relative z-10 opacity-75" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center gap-3.5">
              <EmblemImage sizeClass="h-14 w-14" variant="darkSurface" />
              <div>
                <p className="font-serif text-base font-semibold text-white">{ORG_INFO.legalName}</p>
                <p className="text-xs font-medium text-[#D4AF37]">Reg. No. {ORG_INFO.regNumber}</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#F9F5E6]/80">
              {ORG_INFO.platformName} · DBA: {ORG_INFO.operatingName}. {ORG_INFO.tagline} — {ORG_INFO.promise}. {ORG_INFO.purposeStatement}.
            </p>
            <div className="space-y-2 border-t border-white/15 pt-3 text-xs">
              <p className="flex items-center gap-2 text-[#F9F5E6]/90">
                <User className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
                <span>Contact Person: <strong className="text-white">{ORG_INFO.contactPerson}</strong></span>
              </p>
              <p className="flex items-start gap-2 text-[#F9F5E6]/85 leading-relaxed">
                <MapPin className="h-3.5 w-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>{ORG_INFO.officeAddress}</span>
              </p>
              <a
                href={ORG_INFO.mobilePhoneTel}
                className="flex items-center gap-2 text-[#F9F5E6]/90 transition-colors hover:text-[#D4AF37]"
              >
                <Phone className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
                <span className="font-mono">{ORG_INFO.mobilePhone}</span>
              </a>
              <a
                href={ORG_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[#F9F5E6]/90 transition-colors hover:text-[#43B649]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#43B649] shrink-0" />
                <span>WhatsApp: {ORG_INFO.whatsappNumber}</span>
              </a>
              <a
                href={ORG_INFO.emailMailto}
                className="flex items-center gap-2 text-[#F9F5E6]/90 transition-colors hover:text-[#D4AF37] break-all"
              >
                <Mail className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
                <span>{ORG_INFO.email}</span>
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-serif text-sm font-semibold text-[#D4AF37]">Organization</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#F9F5E6]/85">
              <li><button type="button" onClick={() => onNavigate('/about')} className="transition-colors hover:text-[#D4AF37]">Organizational Profile</button></li>
              <li><button type="button" onClick={() => onNavigate('/mission')} className="transition-colors hover:text-[#D4AF37]">Mission &amp; Vision</button></li>
              <li><button type="button" onClick={() => onNavigate('/programs')} className="transition-colors hover:text-[#D4AF37]">Six Program Divisions</button></li>
              <li><button type="button" onClick={() => onNavigate('/gallery')} className="transition-colors hover:text-[#D4AF37]">Community Gallery</button></li>
              <li><button type="button" onClick={() => onNavigate('/ai-network')} className="transition-colors hover:text-[#D4AF37]">{ORG_INFO.aiInitiativeName}</button></li>
              <li><button type="button" onClick={() => onNavigate('/events')} className="transition-colors hover:text-[#D4AF37]">Events &amp; Activities</button></li>
              <li><button type="button" onClick={() => onNavigate('/resources')} className="transition-colors hover:text-[#D4AF37]">Community Resources</button></li>
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-sm font-semibold text-[#D4AF37]">Program Centers</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#F9F5E6]/85">
              <li><button type="button" onClick={() => onNavigate('/ministries')} className="transition-colors hover:text-[#D4AF37]">Faith &amp; Worship Ministry</button></li>
              <li><button type="button" onClick={() => onNavigate('/community')} className="transition-colors hover:text-[#D4AF37]">Community Outreach</button></li>
              <li><button type="button" onClick={() => onNavigate('/education')} className="transition-colors hover:text-[#D4AF37]">Education &amp; Training</button></li>
              <li><button type="button" onClick={() => onNavigate('/social-services')} className="transition-colors hover:text-[#D4AF37]">Social Services &amp; Wellness</button></li>
              <li><button type="button" onClick={() => onNavigate('/media')} className="transition-colors hover:text-[#D4AF37]">Media &amp; Communications</button></li>
              <li><button type="button" onClick={() => onNavigate('/sustainability')} className="transition-colors hover:text-[#D4AF37]">Sustainable Development</button></li>
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-sm font-semibold text-[#D4AF37]">Stewardship &amp; Legal</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#F9F5E6]/85">
              <li><button type="button" onClick={() => onNavigate('/volunteer')} className="transition-colors hover:text-[#D4AF37]">Volunteer Registration</button></li>
              <li><button type="button" onClick={() => onNavigate('/donate')} className="transition-colors hover:text-[#D4AF37]">Donation Stewardship</button></li>
              <li><button type="button" onClick={() => onNavigate('/partnerships')} className="transition-colors hover:text-[#D4AF37]">Strategic Partnerships</button></li>
              <li><button type="button" onClick={() => onNavigate('/funding')} className="transition-colors hover:text-[#D4AF37]">Funding Opportunities</button></li>
              <li><button type="button" onClick={() => onNavigate('/impact')} className="transition-colors hover:text-[#D4AF37]">Community Impact Reports</button></li>
              <li><button type="button" onClick={() => onNavigate('/contact')} className="transition-colors hover:text-[#D4AF37]">Contact Us</button></li>
              <li><button type="button" onClick={() => onNavigate('/privacy')} className="transition-colors hover:text-[#D4AF37]">Privacy Policy (RA 10173)</button></li>
              <li><button type="button" onClick={() => onNavigate('/terms')} className="transition-colors hover:text-[#D4AF37]">Terms &amp; Conditions</button></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-6 text-xs leading-relaxed text-[#F9F5E6]/75">
          <p>{ORG_INFO.regulatoryNote}</p>
          <p className="mt-2 text-[#F9F5E6]/90">
            © {new Date().getFullYear()} {ORG_INFO.legalName} · DBA {ORG_INFO.operatingName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
