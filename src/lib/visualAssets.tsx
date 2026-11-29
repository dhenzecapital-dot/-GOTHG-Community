import { useState } from 'react';
import heroSanctuaryImg from '../assets/images/hero_sanctuary_clean_1795920621730.jpg';
import communityOutreachImg from '../assets/images/community_outreach_fellowship_1795917454563.jpg';
import educationAcademyImg from '../assets/images/education_ai_academy_1795917454680.jpg';
import wellnessCenterImg from '../assets/images/wellness_family_center_1795917455484.jpg';
import mediaStudioImg from '../assets/images/media_broadcast_studio_1795917456373.jpg';
import sustainableSolarImg from '../assets/images/sustainable_garden_solar_1795917456181.jpg';

export const VISUAL_ASSETS = {
  heroSanctuary: {
    src: heroSanctuaryImg,
    alt: 'Grace of the Holy Garden modern timber-and-glass church sanctuary surrounded by tropical botanical gardens at sunrise',
    caption: 'Faith & Worship Sanctuary Courtyard · GOTHG Church Incorporated',
  },
  communityOutreach: {
    src: communityOutreachImg,
    alt: 'GOTHG community volunteers organizing food and livelihood baskets with local families in a sunlit pavilion',
    caption: 'Community Outreach & Livelihood Stewardship',
  },
  educationAcademy: {
    src: educationAcademyImg,
    alt: 'Students and adult learners collaborating at computer workstations inside the bright Education and AI Academy center',
    caption: 'Education, Digital Literacy & GOTHG AI Academy',
  },
  wellnessCenter: {
    src: wellnessCenterImg,
    alt: 'Warm sunlit community family care and elderly fellowship lounge opening onto a garden patio',
    caption: 'Community Care, Family Support & Elder Fellowship Space',
  },
  mediaStudio: {
    src: mediaStudioImg,
    alt: 'Modern faith-based digital broadcast and community storytelling studio',
    caption: 'Media, Communications & Social Impact Studio',
  },
  sustainableSolar: {
    src: sustainableSolarImg,
    alt: 'Sustainable community greenhouse, raised organic garden beds, and solar-powered community pavilion at golden hour',
    caption: 'Sustainable Development, Clean Energy & Urban Agriculture',
  },
} as const;

export const DIVISION_VISUALS: Record<number, { src: string; alt: string; caption: string }> = {
  1: VISUAL_ASSETS.heroSanctuary,
  2: VISUAL_ASSETS.communityOutreach,
  3: VISUAL_ASSETS.educationAcademy,
  4: VISUAL_ASSETS.wellnessCenter,
  5: VISUAL_ASSETS.mediaStudio,
  6: VISUAL_ASSETS.sustainableSolar,
};

export function ResilientPhoto({
  src,
  alt,
  className = 'h-full w-full object-cover',
  fallbackTitle = 'Grace of the Holy Garden Community',
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B6B2B] via-[#0C2D58] to-[#074C1E] p-6 text-center text-[#F9F5E6] ${className}`}
      >
        <div className="h-10 w-10 rounded-full border border-[#D4AF37]/60 bg-white/10 flex items-center justify-center mb-2">
          <span className="font-serif text-sm font-bold text-[#D4AF37]">G</span>
        </div>
        <p className="font-serif text-sm font-semibold">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
