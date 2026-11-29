import { ResilientPhoto } from './visualAssets';
import { SDG_GOALS } from '../shared/sdgCatalog';

import heroCommunityImg from '../assets/images/sdg_hero_philippines_community_1795919439167.jpg';
import foodSecurityImg from '../assets/images/sustainable_garden_solar_1795917456181.jpg';
import renewableSolarImg from '../assets/images/sdg_renewable_solar_community_1795919439863.jpg';
import educationWorkforceImg from '../assets/images/education_ai_academy_1795917454680.jpg';
import communityWellnessImg from '../assets/images/wellness_family_center_1795917455484.jpg';
import climateResilienceImg from '../assets/images/sdg_climate_disaster_resilience_1795919439820.jpg';
import environmentalConservationImg from '../assets/images/sdg_environmental_conservation_1795919441687.jpg';
import livelihoodEnterpriseImg from '../assets/images/community_outreach_fellowship_1795917454563.jpg';
import digitalInclusionImg from '../assets/images/media_broadcast_studio_1795917456373.jpg';
import aiResearchLabImg from '../assets/images/sdg_ai_research_lab_1795919441521.jpg';
import aiClimateAgritechImg from '../assets/images/sdg_ai_climate_agritech_1795919442216.jpg';

export const SUSTAINABLE_HERO_IMAGE = {
  src: heroCommunityImg,
  alt: 'Sustainable Philippine community campus with solar-equipped architecture, urban community gardens, clean pathways, and engaged community members',
  caption: 'Grace of the Holy Garden Community · Sustainable Development & Global Partnerships',
};

const PROGRAM_PHOTO_MAP: Record<string, { src: string; alt: string }> = {
  'DEV-01': {
    src: foodSecurityImg,
    alt: 'Community greenhouse and raised organic garden beds producing nutritious local harvests',
  },
  'DEV-02': {
    src: renewableSolarImg,
    alt: 'Solar panels installed on a Philippine community learning and clean-energy micro-hub',
  },
  'DEV-03': {
    src: educationWorkforceImg,
    alt: 'Students and adult learners building digital and vocational workforce skills',
  },
  'DEV-04': {
    src: communityWellnessImg,
    alt: 'Welcoming community health, family care, and senior citizen wellness center',
  },
  'DEV-05': {
    src: climateResilienceImg,
    alt: 'Community disaster preparedness coordination and climate-resilient relief hub',
  },
  'DEV-06': {
    src: environmentalConservationImg,
    alt: 'Native tree nursery, watershed conservation, and community circular composting stewardship',
  },
  'DEV-07': {
    src: livelihoodEnterpriseImg,
    alt: 'Community cooperative members and microentrepreneurs collaborating on inclusive livelihoods',
  },
  'DEV-08': {
    src: digitalInclusionImg,
    alt: 'Community digital access studio and guided online technology center',
  },
  'DEV-09': {
    src: aiResearchLabImg,
    alt: 'Researchers evaluating responsible, human-centered AI prototypes inside the GOTHG Innovation Lab',
  },
  'DEV-12': {
    src: aiClimateAgritechImg,
    alt: 'Agronomists using environmental monitoring sensors and AI decision-support insights on a sustainable farm',
  },
};

function renderEditorialSvgArtwork(programCode: string, sdgColor: string) {
  switch (programCode) {
    case 'DEV-10': // AI Academy & Workforce Skills
      return (
        <svg viewBox="0 0 400 225" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="dev10bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0C2D58" />
              <stop offset="100%" stopColor="#08203F" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#dev10bg)" />
          <g stroke="#D4AF37" strokeOpacity="0.22" strokeWidth="1">
            <line x1="0" y1="56" x2="400" y2="56" />
            <line x1="0" y1="112" x2="400" y2="112" />
            <line x1="0" y1="168" x2="400" y2="168" />
            <line x1="100" y1="0" x2="100" y2="225" />
            <line x1="200" y1="0" x2="200" y2="225" />
            <line x1="300" y1="0" x2="300" y2="225" />
          </g>
          <rect x="44" y="42" width="160" height="122" rx="8" fill="#071B36" stroke="#D4AF37" strokeOpacity="0.6" />
          <rect x="60" y="58" width="90" height="8" rx="3" fill="#43B649" />
          <rect x="60" y="76" width="126" height="6" rx="3" fill="#F9F5E6" fillOpacity="0.55" />
          <rect x="60" y="90" width="110" height="6" rx="3" fill="#F9F5E6" fillOpacity="0.38" />
          <rect x="60" y="104" width="118" height="6" rx="3" fill="#D4AF37" fillOpacity="0.7" />
          <rect x="60" y="128" width="54" height="18" rx="4" fill="#0B6B2B" stroke="#43B649" strokeWidth="0.8" />
          <circle cx="290" cy="108" r="54" fill="none" stroke="#D4AF37" strokeOpacity="0.5" strokeWidth="1.5" />
          <circle cx="290" cy="108" r="34" fill="#0B6B2B" fillOpacity="0.45" stroke="#43B649" strokeWidth="1.5" />
          <path d="M274 108 L286 120 L310 94" fill="none" stroke="#F9F5E6" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'DEV-11': // AI Workforce & Community Service Automation
      return (
        <svg viewBox="0 0 400 225" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="dev11bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#092447" />
              <stop offset="100%" stopColor="#0B4624" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#dev11bg)" />
          <g stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1.5" fill="none">
            <path d="M78 112 C125 62, 165 62, 200 112" />
            <path d="M78 112 C125 162, 165 162, 200 112" />
            <path d="M200 112 L318 72" />
            <path d="M200 112 L318 112" />
            <path d="M200 112 L318 152" />
          </g>
          <circle cx="78" cy="112" r="24" fill="#0C2D58" stroke="#D4AF37" strokeWidth="1.5" />
          <circle cx="200" cy="112" r="32" fill="#0B6B2B" stroke="#D4AF37" strokeWidth="2" />
          <circle cx="318" cy="72" r="16" fill="#0C2D58" stroke="#43B649" strokeWidth="1.5" />
          <circle cx="318" cy="112" r="16" fill="#0C2D58" stroke="#D4AF37" strokeWidth="1.5" />
          <circle cx="318" cy="152" r="16" fill="#0C2D58" stroke="#43B649" strokeWidth="1.5" />
          <path d="M189 112 L197 120 L213 103" fill="none" stroke="#F9F5E6" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    default: // Architectural editorial motif for A1–A8 and newly created custom initiatives
      return (
        <svg viewBox="0 0 400 225" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`bg-${programCode}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FCFBF5" />
              <stop offset="55%" stopColor="#F4EED9" />
              <stop offset="100%" stopColor="#EAE3C8" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill={`url(#bg-${programCode})`} />
          <rect x="0" y="0" width="400" height="6" fill={sdgColor} />
          <g stroke="#0C2D58" strokeOpacity="0.08" strokeWidth="1">
            <circle cx="315" cy="112" r="88" fill="none" />
            <circle cx="315" cy="112" r="56" fill="none" />
            <circle cx="315" cy="112" r="26" fill={sdgColor} fillOpacity="0.14" stroke={sdgColor} strokeOpacity="0.45" />
            <line x1="28" y1="168" x2="372" y2="168" stroke="#D4AF37" strokeOpacity="0.45" />
          </g>
          <rect x="28" y="34" width="48" height="4" rx="2" fill="#0B6B2B" />
          <rect x="28" y="46" width="96" height="4" rx="2" fill="#D4AF37" />
        </svg>
      );
  }
}

export function ProgramCardVisual({
  program,
  aspectClass = 'aspect-video',
  priority = false,
}: {
  program: {
    program_code?: string;
    program_number?: string;
    title: string;
    image_url?: string | null;
    primary_sdg?: number;
    sector_category?: string;
    is_ai_innovation?: number | boolean;
  };
  aspectClass?: string;
  priority?: boolean;
}) {
  const code = String(program.program_code || '').trim();
  const customUrl = String(program.image_url || '').trim();
  const mappedPhoto = PROGRAM_PHOTO_MAP[code];
  const sdg = SDG_GOALS.find((g) => g.sdgNumber === Number(program.primary_sdg || 1));
  const sdgColor = sdg?.colorHex || '#0B6B2B';
  const badgeNum = program.program_number || code.replace('DEV-', '');

  if (customUrl) {
    return (
      <div className={`relative ${aspectClass} w-full overflow-hidden bg-[#0C2D58]/5`}>
        <ResilientPhoto
          src={customUrl}
          alt={program.title}
          fallbackTitle={program.title}
          priority={priority}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1"
          style={{ backgroundColor: sdgColor }}
        />
      </div>
    );
  }

  if (mappedPhoto) {
    return (
      <div className={`relative ${aspectClass} w-full overflow-hidden bg-[#0C2D58]/5`}>
        <ResilientPhoto
          src={mappedPhoto.src}
          alt={mappedPhoto.alt}
          fallbackTitle={program.title}
          priority={priority}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1"
          style={{ backgroundColor: sdgColor }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C2D58]/70 via-[#0C2D58]/20 to-transparent px-4 py-2.5 flex items-center justify-between text-[11px] text-[#F9F5E6]">
          <span className="font-mono font-semibold tracking-wider text-[#F3E5AB]">
            PROGRAM {badgeNum}
          </span>
          <span className="truncate max-w-[65%] text-[#F9F5E6]/90">{program.sector_category}</span>
        </div>
      </div>
    );
  }

  const isDarkSvg = code === 'DEV-10' || code === 'DEV-11';
  return (
    <div className={`relative ${aspectClass} w-full overflow-hidden`}>
      {renderEditorialSvgArtwork(code, sdgColor)}
      <div
        className={`absolute inset-0 flex flex-col justify-between p-4 ${
          isDarkSvg ? 'text-[#F9F5E6]' : 'text-[#0C2D58]'
        }`}
      >
        <div className="flex items-center justify-between text-[11px] font-mono font-semibold">
          <span style={{ color: isDarkSvg ? '#D4AF37' : sdgColor }}>
            {code} · INITIATIVE {badgeNum}
          </span>
          <span className={isDarkSvg ? 'text-[#43B649]' : 'text-[#0B6B2B]'}>
            SDG {String(program.primary_sdg || 1).padStart(2, '0')}
          </span>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest opacity-70">
            {program.is_ai_innovation ? 'GOTHG AI Innovation Network' : 'GOTHG Church Incorporated'}
          </p>
          <p className="mt-0.5 line-clamp-2 font-serif text-base font-bold leading-snug">
            {program.title}
          </p>
        </div>
      </div>
    </div>
  );
}
