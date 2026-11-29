import { ORG_INFO } from '../shared/constants';
import { ResilientPhoto, VISUAL_ASSETS } from '../lib/visualAssets';

export function EmblemImage({
  sizeClass = 'h-10 w-10',
  variant = 'full',
}: {
  sizeClass?: string;
  variant?: 'full' | 'compact' | 'monochrome' | 'darkSurface';
}) {
  const containerClasses =
    variant === 'darkSurface'
      ? 'rounded-full bg-white p-1 ring-1 ring-[#D4AF37]/75 shadow-[0_0_18px_rgba(212,175,55,0.25)]'
      : variant === 'monochrome'
        ? 'rounded-full bg-white p-0.5 print-monochrome grayscale contrast-125'
        : 'rounded-full bg-white/95 p-0.5 ring-1 ring-[#D4AF37]/55 shadow-[0_4px_14px_rgba(11,107,43,0.12)]';

  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${containerClasses}`}>
      <img
        src={ORG_INFO.emblemPath}
        alt={`${ORG_INFO.legalName} Official Circular Emblem`}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-contain`}
      />
    </span>
  );
}

export function SanctuaryGardenIllustration() {
  return (
    <div className="glass-panel relative flex h-full min-h-[400px] w-full flex-col justify-between overflow-hidden rounded-3xl p-4 sm:p-5">
      <div className="gold-hairline absolute inset-x-8 top-0 opacity-75" />

      {/* Photorealistic Sanctuary Hero Framing */}
      <div className="relative flex-1 overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#0C2D58]">
        <ResilientPhoto
          src={VISUAL_ASSETS.heroSanctuary.src}
          alt={VISUAL_ASSETS.heroSanctuary.alt}
          fallbackTitle={ORG_INFO.operatingName}
          priority
          className="h-full min-h-[270px] w-full object-cover transition-transform duration-700 hover:scale-[1.02]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C2D58]/88 via-[#0C2D58]/22 to-transparent"
        />

        <div className="absolute inset-x-0 bottom-0 p-5 text-[#F9F5E6]">
          <p className="text-[11px] font-semibold tracking-wider uppercase text-[#D4AF37]">
            {ORG_INFO.platformName}
          </p>
          <p className="mt-1 font-serif text-lg font-semibold text-white">
            {ORG_INFO.purposeStatement}
          </p>
          <p className="mt-1 text-xs text-[#F9F5E6]/85">
            Faith &amp; Worship Sanctuary · Six Integrated Divisions · {ORG_INFO.aiInitiativeName}
          </p>
        </div>
      </div>

      {/* Institutional Seal Footer */}
      <div className="relative z-10 mt-4 flex items-center justify-between gap-4 border-t border-[#D4AF37]/25 px-1 pt-3.5">
        <div className="flex items-center gap-3">
          <EmblemImage sizeClass="h-11 w-11" />
          <div>
            <p className="font-serif text-sm font-semibold text-[#0B6B2B]">{ORG_INFO.legalName}</p>
            <p className="text-xs text-[#0C2D58]/75">DBA: {ORG_INFO.operatingName} · CN201503453</p>
          </div>
        </div>
        <span className="hidden sm:inline text-xs font-semibold text-[#B08D22] whitespace-nowrap">
          6 Integrated Divisions
        </span>
      </div>
    </div>
  );
}
