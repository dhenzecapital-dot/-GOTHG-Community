import { useState } from 'react';
import { ORG_INFO } from '../shared/constants';
import { ResilientPhoto, VISUAL_ASSETS } from '../lib/visualAssets';

export function EmblemImage({
  sizeClass = 'h-10 w-10',
  variant = 'full',
}: {
  sizeClass?: string;
  variant?: 'full' | 'compact' | 'monochrome' | 'darkSurface';
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const containerClasses =
    variant === 'darkSurface'
      ? 'rounded-full bg-white p-1 ring-1 ring-[#D4AF37]/75 shadow-[0_0_18px_rgba(212,175,55,0.25)]'
      : variant === 'monochrome'
        ? 'rounded-full bg-white p-0.5 print-monochrome grayscale contrast-125'
        : 'rounded-full bg-white/95 p-0.5 ring-1 ring-[#D4AF37]/55 shadow-[0_4px_14px_rgba(11,107,43,0.12)]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${containerClasses}`}
      role="img"
      aria-label={`${ORG_INFO.legalName} official emblem`}
    >
      {!imageFailed ? (
        <img
          src={ORG_INFO.emblemPath}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className={`${sizeClass} rounded-full object-contain`}
        />
      ) : (
        <svg viewBox="0 0 100 100" aria-hidden="true" className={`${sizeClass} rounded-full`}>
          <circle cx="50" cy="50" r="48" fill="#F9F5E6" stroke="#D4AF37" strokeWidth="3" />
          <circle cx="50" cy="50" r="41" fill="none" stroke="#0B6B2B" strokeWidth="1.8" />
          <path d="M25 48 C33 34 42 31 50 38 C58 31 67 34 75 48 C65 45 58 47 50 56 C42 47 35 45 25 48Z" fill="#43B649" />
          <path d="M50 38 C48 48 47 55 50 63 C53 55 52 48 50 38Z" fill="#D4AF37" />
          <text x="50" y="72" textAnchor="middle" fontSize="17" fontWeight="700" fontFamily="Georgia, serif" fill="#0C2D58">GOTHG</text>
          <text x="50" y="81" textAnchor="middle" fontSize="5.5" letterSpacing="0.7" fontFamily="Arial, sans-serif" fill="#0B6B2B">HOLY GARDEN</text>
        </svg>
      )}
    </span>
  );
}

export function SanctuaryGardenIllustration() {
  return (
    <div className="glass-panel relative flex h-full min-h-[280px] w-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-3.5 sm:min-h-[360px] sm:rounded-3xl sm:p-5 lg:min-h-[400px]">
      <div className="gold-hairline absolute inset-x-6 top-0 opacity-75 sm:inset-x-8" />

      {/* Photorealistic Sanctuary Hero Framing */}
      <div className="relative flex-1 overflow-hidden rounded-xl border border-[#D4AF37]/30 bg-[#0C2D58] sm:rounded-2xl">
        <ResilientPhoto
          src={VISUAL_ASSETS.heroSanctuary.src}
          alt={VISUAL_ASSETS.heroSanctuary.alt}
          fallbackTitle={ORG_INFO.operatingName}
          priority
          className="h-full min-h-[210px] w-full object-cover transition-transform duration-700 hover:scale-[1.02] sm:min-h-[260px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C2D58]/90 via-[#0C2D58]/25 to-transparent"
        />

        <div className="absolute inset-x-0 bottom-0 p-4 text-[#F9F5E6] sm:p-5">
          <p className="text-[11px] font-semibold tracking-wider uppercase text-[#D4AF37]">
            {ORG_INFO.platformName}
          </p>
          <p className="mt-1 font-serif text-base font-semibold text-white sm:text-lg">
            {ORG_INFO.purposeStatement}
          </p>
          <p className="mt-1 text-xs leading-snug text-[#F9F5E6]/85">
            Faith &amp; Worship Sanctuary · Six Integrated Divisions · {ORG_INFO.aiInitiativeName}
          </p>
        </div>
      </div>

      {/* Institutional Seal Footer */}
      <div className="relative z-10 mt-3.5 flex items-center justify-between gap-3 border-t border-[#D4AF37]/25 px-1 pt-3 sm:mt-4 sm:gap-4 sm:pt-3.5">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <EmblemImage sizeClass="h-9 w-9 sm:h-11 sm:w-11" />
          <div className="min-w-0">
            <p className="font-serif text-xs font-semibold text-[#0B6B2B] sm:text-sm">{ORG_INFO.legalName}</p>
            <p className="text-[11px] leading-snug text-[#0C2D58]/75 sm:text-xs">
              DBA: {ORG_INFO.operatingName} · CN201503453
            </p>
          </div>
        </div>
        <span className="hidden sm:inline shrink-0 text-xs font-semibold text-[#B08D22] whitespace-nowrap">
          6 Integrated Divisions
        </span>
      </div>
    </div>
  );
}
