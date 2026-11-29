import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  getCategoryLabel,
  type CommunityGalleryPhoto,
} from '../shared/communityGallery';

interface GalleryLightboxProps {
  photos: CommunityGalleryPhoto[];
  activeIndex: number;
  onClose: () => void;
  onNavigateIndex: (nextIndex: number) => void;
}

export function GalleryLightbox({
  photos,
  activeIndex,
  onClose,
  onNavigateIndex,
}: GalleryLightboxProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [imageError, setImageError] = useState(false);

  const photo = photos[activeIndex];
  const hasMultiple = photos.length > 1;

  const goPrev = () => {
    if (!hasMultiple) return;
    onNavigateIndex((activeIndex - 1 + photos.length) % photos.length);
  };

  const goNext = () => {
    if (!hasMultiple) return;
    onNavigateIndex((activeIndex + 1) % photos.length);
  };

  useEffect(() => {
    setImageError(false);
  }, [photo?.src]);

  // Lock background scroll while lightbox is open and restore focus on unmount
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  // Keyboard navigation: Escape, ArrowLeft, ArrowRight
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowLeft' && hasMultiple) {
        event.preventDefault();
        onNavigateIndex((activeIndex - 1 + photos.length) % photos.length);
      } else if (event.key === 'ArrowRight' && hasMultiple) {
        event.preventDefault();
        onNavigateIndex((activeIndex + 1) % photos.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, hasMultiple, onClose, onNavigateIndex, photos.length]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1 || !hasMultiple) {
      touchStartRef.current = null;
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  if (!photo) return null;

  const isHistoricalOriginal = photo.sourceType === 'historical-original';
  const imageTypeDisclosure =
    photo.imageType ||
    (isHistoricalOriginal ? 'Original historical photograph' : 'AI-generated illustrative image');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photograph viewer: ${photo.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#0C2D58]/95 backdrop-blur-md"
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between gap-3 border-b border-[#D4AF37]/25 px-4 py-3 sm:px-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#F9F5E6]/90">
          <span className="font-mono tabular-nums text-[#D4AF37]">
            {activeIndex + 1} / {photos.length}
          </span>
          <span aria-hidden="true" className="text-[#F9F5E6]/40">·</span>
          <span className="truncate font-medium">{getCategoryLabel(photo.category)}</span>
          <span aria-hidden="true" className="hidden text-[#F9F5E6]/40 sm:inline">·</span>
          <span
            className={`hidden text-[11px] sm:inline ${
              isHistoricalOriginal ? 'text-[#43B649]' : 'text-[#F3E5AB]'
            }`}
          >
            {imageTypeDisclosure}
          </span>
          {photo.year && (
            <>
              <span aria-hidden="true" className="hidden text-[#F9F5E6]/40 md:inline">·</span>
              <span className="hidden font-mono tabular-nums text-[#F9F5E6]/75 md:inline">{photo.year}</span>
            </>
          )}
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close photograph viewer"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/40 bg-[#0C2D58] text-[#F9F5E6] transition-colors hover:border-[#D4AF37] hover:bg-[#0B6B2B]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Center Stage — Preserves Original Aspect Ratio Without Cropping */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-3 py-3 sm:px-16 sm:py-4">
        {hasMultiple && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous photograph"
            className="absolute left-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#D4AF37]/40 bg-[#0C2D58]/85 text-[#F9F5E6] transition-colors hover:border-[#D4AF37] hover:bg-[#0B6B2B] sm:left-5 sm:h-12 sm:w-12"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <figure
          className="flex max-h-full max-w-full flex-col items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          {imageError ? (
            <div
              role="img"
              aria-label={photo.alt}
              className="flex h-64 w-full max-w-lg flex-col items-center justify-center rounded-xl border border-[#D4AF37]/35 bg-[#074C1E]/40 p-8 text-center text-[#F9F5E6]"
            >
              <p className="font-serif text-lg font-semibold text-[#D4AF37]">{photo.title}</p>
              <p className="mt-2 text-xs text-[#F9F5E6]/80">
                Photograph file could not be loaded from the repository.
              </p>
            </div>
          ) : (
            <img
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              referrerPolicy="no-referrer"
              decoding="async"
              onError={() => setImageError(true)}
              className="max-h-[65vh] w-auto max-w-full rounded-lg border border-[#D4AF37]/30 bg-black/30 object-contain shadow-2xl sm:max-h-[72vh]"
            />
          )}
        </figure>

        {hasMultiple && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next photograph"
            className="absolute right-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#D4AF37]/40 bg-[#0C2D58]/85 text-[#F9F5E6] transition-colors hover:border-[#D4AF37] hover:bg-[#0B6B2B] sm:right-5 sm:h-12 sm:w-12"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {/* Caption Bar */}
      <div
        className="border-t border-[#D4AF37]/25 bg-[#092040]/95 px-4 py-3.5 sm:px-8 sm:py-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto flex max-w-4xl flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="font-serif text-base font-semibold text-white sm:text-lg">
                {photo.title}
              </h2>
              <span
                className={`text-[11px] font-medium sm:hidden ${
                  isHistoricalOriginal ? 'text-[#43B649]' : 'text-[#F3E5AB]'
                }`}
              >
                ({imageTypeDisclosure})
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#F9F5E6]/85 sm:text-sm">
              {photo.caption}
            </p>
          </div>
          {photo.location && (
            <p className="shrink-0 text-xs text-[#D4AF37]">{photo.location}</p>
          )}
        </div>
        {hasMultiple && (
          <p className="mx-auto mt-2 max-w-4xl text-[11px] text-[#F9F5E6]/55">
            Use arrow keys or swipe left and right to browse photographs. Press Escape to close.
          </p>
        )}
      </div>
    </div>
  );
}
