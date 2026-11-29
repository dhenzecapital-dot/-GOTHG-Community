import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Expand,
  Grid2x2,
  Images,
  Info,
  Upload,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ORG_INFO } from '../shared/constants';
import {
  COMMUNITY_GALLERY_COLLECTIONS,
  GALLERY_CATEGORIES,
  HISTORICAL_GALLERY_PHOTOS,
  getCategoryLabel,
  isValidGalleryCategory,
  isValidGalleryCollectionId,
  resolveGalleryAssetUrl,
  type AssignableGalleryCategoryId,
  type CommunityGalleryCollection,
  type CommunityGalleryPhoto,
  type GalleryCategoryId,
} from '../shared/communityGallery';
import { GalleryLightbox } from '../components/GalleryLightbox';
import type { AuthUserSummary } from '../components/HeaderFooter';

interface CommunityGalleryPageProps {
  user: AuthUserSummary | null;
  onNavigate: (path: string) => void;
}

interface ResolvedCollection extends CommunityGalleryCollection {
  resolvedCover: string;
  resolvedImages: CommunityGalleryPhoto[];
  hasHistoricalOriginals: boolean;
}

function GalleryPhotoCard({
  photo,
  onOpen,
}: {
  photo: CommunityGalleryPhoto;
  onOpen: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const isHistoricalOriginal = photo.sourceType === 'historical-original';

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#0C2D58]/12 bg-[#FCFBF5] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/65">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View full-size photograph: ${photo.title}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#0C2D58]/8 text-left focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
      >
        {!loaded && !failed && (
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#F9F5E6] via-[#0C2D58]/8 to-[#F9F5E6]"
          />
        )}

        {failed ? (
          <div
            role="img"
            aria-label={photo.alt}
            className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0C2D58] to-[#0B6B2B] p-6 text-center text-[#F9F5E6]"
          >
            <Camera className="h-6 w-6 text-[#D4AF37]" aria-hidden="true" />
            <p className="mt-2 font-serif text-sm font-semibold">{photo.title}</p>
            <p className="mt-1 text-xs text-[#F9F5E6]/75">Photograph temporarily unavailable</p>
          </div>
        ) : (
          <img
            src={photo.src}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover object-[center_20%] transition-all duration-300 group-hover:scale-[1.03] ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0C2D58]/85 text-[#F9F5E6] opacity-90 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100"
        >
          <Expand className="h-4 w-4 text-[#D4AF37]" />
        </span>
      </button>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <span className="font-medium text-[#0B6B2B]">{getCategoryLabel(photo.category)}</span>
            <span aria-hidden="true" className="text-[#0C2D58]/30">·</span>
            <span
              className={
                isHistoricalOriginal ? 'font-medium text-[#0B6B2B]' : 'text-[#8C6D14]'
              }
            >
              {isHistoricalOriginal
                ? 'Original Historical Photograph'
                : 'Illustrative Community Photograph'}
            </span>
          </div>

          <h3 className="mt-2 font-serif text-base font-semibold leading-snug text-[#0C2D58] sm:text-lg">
            <button
              type="button"
              onClick={onOpen}
              className="text-left transition-colors hover:text-[#0B6B2B]"
            >
              {photo.title}
            </button>
          </h3>

          <p className="mt-1.5 text-xs leading-relaxed text-[#0C2D58]/80 sm:text-sm">
            {photo.caption}
          </p>
        </div>

        {(photo.location || photo.year) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-[#0C2D58]/10 pt-2.5 text-[11px] text-[#0C2D58]/65">
            {photo.location && <span>{photo.location}</span>}
            {photo.location && photo.year && <span aria-hidden="true">·</span>}
            {photo.year && <span className="font-mono tabular-nums">{photo.year}</span>}
          </div>
        )}
      </div>
    </article>
  );
}

function CollectionCard({
  collection,
  onOpenCollection,
}: {
  collection: ResolvedCollection;
  onOpenCollection: (collectionId: string) => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const photoCount = collection.resolvedImages.length;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#0C2D58]/12 bg-[#FCFBF5] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/70 hover:shadow-md">
      {/* Representative Cover Photograph */}
      <button
        type="button"
        onClick={() => onOpenCollection(collection.id)}
        aria-label={`Open ${collection.title} gallery`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#0C2D58]/8 text-left focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
      >
        {!loaded && !failed && (
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#F9F5E6] via-[#0C2D58]/8 to-[#F9F5E6]"
          />
        )}

        {failed ? (
          <div
            role="img"
            aria-label={collection.title}
            className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0C2D58] to-[#0B6B2B] p-6 text-center text-[#F9F5E6]"
          >
            <Camera className="h-7 w-7 text-[#D4AF37]" aria-hidden="true" />
            <p className="mt-2 font-serif text-sm font-semibold">{collection.title}</p>
          </div>
        ) : (
          <img
            src={collection.resolvedCover}
            alt={collection.resolvedImages[0]?.alt || collection.title}
            width={collection.resolvedImages[0]?.width || 1200}
            height={collection.resolvedImages[0]?.height || 896}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover object-[center_20%] transition-all duration-300 group-hover:scale-[1.03] ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C2D58]/85 via-[#0C2D58]/30 to-transparent px-4 pt-8 pb-3">
          <div className="flex items-center justify-between gap-2 text-xs text-[#F9F5E6]">
            <span className="font-mono tabular-nums font-medium text-[#D4AF37]">
              {photoCount} {photoCount === 1 ? 'photograph' : 'photographs'}
            </span>
            <span className="truncate text-[11px] text-[#F9F5E6]/90">
              {collection.hasHistoricalOriginals
                ? 'Includes original archive'
                : 'Illustrative Community Photograph'}
            </span>
          </div>
        </div>
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-xs font-medium text-[#0B6B2B]">
            {getCategoryLabel(collection.category)}
          </p>
          <h2 className="mt-1.5 font-serif text-lg font-semibold leading-snug text-[#0C2D58] sm:text-xl">
            <button
              type="button"
              onClick={() => onOpenCollection(collection.id)}
              className="text-left transition-colors hover:text-[#0B6B2B]"
            >
              {collection.title}
            </button>
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#0C2D58]/80">
            {collection.description}
          </p>
        </div>

        <div className="mt-4 space-y-3 border-t border-[#0C2D58]/10 pt-4">
          {/* Secondary Thumbnail Strip when multiple photos exist */}
          {collection.resolvedImages.length > 1 && (
            <div className="flex items-center gap-2">
              {collection.resolvedImages.slice(0, 4).map((thumb) => (
                <button
                  key={thumb.id}
                  type="button"
                  onClick={() => onOpenCollection(collection.id)}
                  aria-label={`Preview ${thumb.title}`}
                  className="relative h-10 w-14 shrink-0 overflow-hidden rounded-md border border-[#0C2D58]/15 bg-[#0C2D58]/5 transition-transform hover:scale-105 hover:border-[#D4AF37]"
                >
                  <img
                    src={thumb.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenCollection(collection.id)}
            className="inline-flex min-h-10 w-full items-center justify-between gap-2 rounded-lg bg-[#0C2D58] px-4 py-2 text-xs font-semibold text-[#F9F5E6] transition-colors hover:bg-[#0B6B2B]"
          >
            <span>View Gallery ({photoCount})</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#D4AF37] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

const readInitialCategory = (): GalleryCategoryId => {
  if (typeof window === 'undefined') return 'all';
  const param = new URLSearchParams(window.location.search).get('category');
  return isValidGalleryCategory(param) ? param : 'all';
};

const readInitialCollection = (): string | null => {
  if (typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('collection');
  return isValidGalleryCollectionId(param) ? param : null;
};

export function CommunityGalleryPage({ user, onNavigate }: CommunityGalleryPageProps) {
  const [activeCategory, setActiveCategory] = useState<GalleryCategoryId>(readInitialCategory);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(readInitialCollection);
  const [viewMode, setViewMode] = useState<'collections' | 'all-photos'>('collections');
  const [serverHistoricalPhotos, setServerHistoricalPhotos] = useState<CommunityGalleryPhoto[]>([]);
  const [lightboxPhotos, setLightboxPhotos] = useState<CommunityGalleryPhoto[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const [uploadForm, setUploadForm] = useState<{
    title: string;
    caption: string;
    alt: string;
    category: AssignableGalleryCategoryId;
    year: string;
    location: string;
    fileName: string;
    mimeType: string;
    base64Data: string;
  }>({
    title: '',
    caption: '',
    alt: '',
    category: 'community-outreach',
    year: '',
    location: '',
    fileName: '',
    mimeType: '',
    base64Data: '',
  });

  const canManageArchive = Boolean(
    user &&
      (user.roles.includes('super_administrator') ||
        user.permissions.includes('media.publish.approve') ||
        user.permissions.includes('admin.portal.view')),
  );

  const loadServerPhotos = () => {
    apiFetch<{ photos: CommunityGalleryPhoto[] }>('/api/public/gallery')
      .then((res) => {
        if (Array.isArray(res.photos)) {
          setServerHistoricalPhotos(
            res.photos.map((p) => ({
              ...p,
              src: resolveGalleryAssetUrl(p.src),
              sourceType: 'historical-original',
              imageType: 'Original historical photograph',
            })),
          );
        }
      })
      .catch(() => {
        // Static GitHub Pages deployments do not run the Express API; keep static collections cleanly.
      });
  };

  useEffect(() => {
    loadServerPhotos();
  }, []);

  // Merge original historical photos (static manifest + admin uploads) cleanly separated from illustrative photos
  const historicalOriginals = useMemo(() => {
    const staticOriginals = HISTORICAL_GALLERY_PHOTOS.map((p) => ({
      ...p,
      src: resolveGalleryAssetUrl(p.src),
      sourceType: 'historical-original' as const,
      imageType: 'Original historical photograph' as const,
    }));
    const seen = new Set(staticOriginals.map((p) => p.id));
    const merged: CommunityGalleryPhoto[] = [...staticOriginals];
    for (const item of serverHistoricalPhotos) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [serverHistoricalPhotos]);

  // Resolve all 7 gallery collections with base-path-safe URLs and any matching uploaded historical originals
  const resolvedCollections: ResolvedCollection[] = useMemo(() => {
    return COMMUNITY_GALLERY_COLLECTIONS.map((col) => {
      const illustrative = col.images.map((img) => ({
        ...img,
        src: resolveGalleryAssetUrl(img.src),
      }));
      const matchingOriginals = historicalOriginals.filter(
        (orig) =>
          orig.collectionId === col.id ||
          (!orig.collectionId && orig.category === col.category && col.id === orig.category),
      );
      const combined = [...matchingOriginals, ...illustrative];
      const cover = combined[0]?.src || resolveGalleryAssetUrl(col.coverImage);
      return {
        ...col,
        resolvedCover: cover,
        resolvedImages: combined,
        hasHistoricalOriginals: matchingOriginals.length > 0,
      };
    });
  }, [historicalOriginals]);

  // Flattened unique photographs across all collections + any uncategorized historical originals
  const allGalleryPhotos = useMemo(() => {
    const seen = new Set<string>();
    const list: CommunityGalleryPhoto[] = [];
    for (const orig of historicalOriginals) {
      if (!seen.has(orig.id)) {
        seen.add(orig.id);
        list.push(orig);
      }
    }
    for (const col of resolvedCollections) {
      for (const img of col.resolvedImages) {
        if (!seen.has(img.id)) {
          seen.add(img.id);
          list.push(img);
        }
      }
    }
    return list;
  }, [historicalOriginals, resolvedCollections]);

  const filteredCollections = useMemo(() => {
    if (activeCategory === 'all') return resolvedCollections;
    return resolvedCollections.filter((col) => col.category === activeCategory);
  }, [activeCategory, resolvedCollections]);

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'all') return allGalleryPhotos;
    return allGalleryPhotos.filter((photo) => photo.category === activeCategory);
  }, [activeCategory, allGalleryPhotos]);

  const activeCollection = useMemo(() => {
    if (!activeCollectionId) return null;
    return resolvedCollections.find((col) => col.id === activeCollectionId) ?? null;
  }, [activeCollectionId, resolvedCollections]);

  const categoryPhotoCounts = useMemo(() => {
    const counts: Record<GalleryCategoryId, number> = {
      all: allGalleryPhotos.length,
      'community-outreach': 0,
      'livelihood-production': 0,
      'training-education': 0,
      'cooperative-activities': 0,
      'community-gatherings': 0,
    };
    for (const photo of allGalleryPhotos) {
      counts[photo.category] = (counts[photo.category] ?? 0) + 1;
    }
    return counts;
  }, [allGalleryPhotos]);

  const syncUrlParams = (category: GalleryCategoryId, collectionId: string | null) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (category === 'all') {
      url.searchParams.delete('category');
    } else {
      url.searchParams.set('category', category);
    }
    if (!collectionId) {
      url.searchParams.delete('collection');
    } else {
      url.searchParams.set('collection', collectionId);
    }
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);
  };

  const handleSelectCategory = (category: GalleryCategoryId) => {
    setActiveCategory(category);
    setActiveCollectionId(null);
    setLightboxIndex(null);
    syncUrlParams(category, null);
  };

  const handleOpenCollection = (collectionId: string) => {
    setActiveCollectionId(collectionId);
    setLightboxIndex(null);
    syncUrlParams(activeCategory, collectionId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCloseCollection = () => {
    setActiveCollectionId(null);
    setLightboxIndex(null);
    syncUrlParams(activeCategory, null);
  };

  const openLightbox = (photosList: CommunityGalleryPhoto[], index: number) => {
    setLightboxPhotos(photosList);
    setLightboxIndex(index);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadStatus({ type: 'error', text: 'Please select an original JPEG, PNG, or WebP photograph.' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadStatus({ type: 'error', text: 'Maximum file size is 10 MB per photograph.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setUploadForm((prev) => ({
        ...prev,
        fileName: file.name,
        mimeType: file.type,
        base64Data: base64,
      }));
      setUploadStatus(null);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!uploadForm.base64Data) {
      setUploadStatus({ type: 'error', text: 'Select an original photograph file before uploading.' });
      return;
    }
    setUploading(true);
    setUploadStatus(null);
    try {
      await apiFetch('/api/gallery/upload', {
        method: 'POST',
        body: JSON.stringify({
          title: uploadForm.title.trim(),
          caption: uploadForm.caption.trim(),
          alt: uploadForm.alt.trim() || uploadForm.caption.trim(),
          category: uploadForm.category,
          year: uploadForm.year.trim() || undefined,
          location: uploadForm.location.trim() || undefined,
          fileName: uploadForm.fileName,
          mimeType: uploadForm.mimeType,
          base64Data: uploadForm.base64Data,
        }),
      });
      setUploadForm({
        title: '',
        caption: '',
        alt: '',
        category: 'community-outreach',
        year: '',
        location: '',
        fileName: '',
        mimeType: '',
        base64Data: '',
      });
      setUploadStatus({
        type: 'success',
        text: 'Original historical photograph preserved and added to the Community Gallery.',
      });
      loadServerPhotos();
    } catch (err: any) {
      setUploadStatus({
        type: 'error',
        text: err?.message || 'Unable to upload photograph.',
      });
    } finally {
      setUploading(false);
    }
  };

  const activeCategoryMeta = GALLERY_CATEGORIES.find((c) => c.id === activeCategory);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Editorial Header */}
      <section className="border-b border-[#D4AF37]/35 pb-6 sm:pb-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 max-w-3xl">
            <p className="text-xs font-semibold tracking-wider text-[#0B6B2B]">
              {ORG_INFO.legalName} · Community Photo Gallery
            </p>
            <h1 className="mt-2 font-serif text-[clamp(1.85rem,6vw,3rem)] leading-[1.12] font-bold tracking-tight text-[#0C2D58]">
              Our Community in Action
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#0C2D58]/80 sm:mt-4 sm:text-base">
              Explore {ORG_INFO.operatingName}&apos;s seven community gallery collections covering barangay
              assistance, charitable relief distribution, cooperative livelihood production, facilities,
              skills training, organizational assemblies, and community fellowships.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#0C2D58]/75 sm:gap-4">
            <span className="font-mono tabular-nums font-medium text-[#0C2D58]">
              {resolvedCollections.length} collections
            </span>
            <span aria-hidden="true" className="text-[#D4AF37]">·</span>
            <span className="font-mono tabular-nums font-medium text-[#0C2D58]">
              {allGalleryPhotos.length} photographs
            </span>
            {canManageArchive && (
              <button
                type="button"
                onClick={() => setShowUploadPanel((v) => !v)}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#074C1E]"
              >
                <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{showUploadPanel ? 'Hide Archive Upload' : 'Add Historical Original'}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Transparency Disclosure Notice */}
      <section
        aria-label="Gallery photographic disclosure"
        className="mt-6 flex items-start gap-3 rounded-xl border border-[#D4AF37]/40 bg-[#FCFBF5] px-4 py-3.5 text-xs leading-relaxed text-[#0C2D58]/85 sm:px-5"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B08D22]" aria-hidden="true" />
        <p className="min-w-0">
          <strong className="font-semibold text-[#0C2D58]">Photographic Transparency Notice:</strong>{' '}
          Photographs marked <em>Illustrative Community Photograph</em> (AI-generated illustrative image)
          visually represent {ORG_INFO.operatingName}&apos;s programs and Filipino community initiatives. They
          are kept strictly separate from original historical photographs, which authorized administrators may
          upload at any time to replace or supplement illustrative visuals.
        </p>
      </section>

      {/* Optional Authorized Admin Upload Drawer */}
      {canManageArchive && showUploadPanel && (
        <section
          aria-label="Upload original historical photograph"
          className="mt-6 rounded-xl border border-[#D4AF37]/45 bg-[#FCFBF5] p-5 sm:p-6"
        >
          <div className="border-b border-[#0C2D58]/10 pb-4">
            <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">
              Upload an Original Historical Photograph
            </h2>
            <p className="mt-1 text-xs text-[#0C2D58]/75">
              Original files are stored unmodified in <span className="font-mono">public/gallery/</span> and
              prioritized ahead of illustrative community photographs without overwriting existing records.
            </p>
          </div>

          {uploadStatus && (
            <div
              role="status"
              className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
                uploadStatus.type === 'success'
                  ? 'border-[#0B6B2B]/30 bg-[#0B6B2B]/10 text-[#0B6B2B]'
                  : 'border-red-300 bg-red-50 text-red-800'
              }`}
            >
              {uploadStatus.text}
            </div>
          )}

          <form onSubmit={handleUploadSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="gallery-file" className="block text-xs font-semibold text-[#0C2D58]">
                Original Photograph File (JPEG, PNG, or WebP · Max 10 MB)
              </label>
              <input
                id="gallery-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="mt-1.5 block w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm text-[#0C2D58]"
              />
            </div>

            <div>
              <label htmlFor="gallery-title" className="block text-xs font-semibold text-[#0C2D58]">
                Photograph Title
              </label>
              <input
                id="gallery-title"
                type="text"
                required
                placeholder="e.g., Community Cooperative Assembly"
                value={uploadForm.title}
                onChange={(e) => setUploadForm((prev) => ({ ...prev, title: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm text-[#0C2D58]"
              />
            </div>

            <div>
              <label htmlFor="gallery-category" className="block text-xs font-semibold text-[#0C2D58]">
                Category
              </label>
              <select
                id="gallery-category"
                value={uploadForm.category}
                onChange={(e) =>
                  setUploadForm((prev) => ({
                    ...prev,
                    category: e.target.value as AssignableGalleryCategoryId,
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm text-[#0C2D58]"
              >
                {GALLERY_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="gallery-year" className="block text-xs font-semibold text-[#0C2D58]">
                Year or Period (Optional)
              </label>
              <input
                id="gallery-year"
                type="text"
                placeholder="e.g., 2018"
                value={uploadForm.year}
                onChange={(e) => setUploadForm((prev) => ({ ...prev, year: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm text-[#0C2D58]"
              />
            </div>

            <div>
              <label htmlFor="gallery-location" className="block text-xs font-semibold text-[#0C2D58]">
                Location (Optional)
              </label>
              <input
                id="gallery-location"
                type="text"
                placeholder="e.g., Rodriguez, Rizal"
                value={uploadForm.location}
                onChange={(e) => setUploadForm((prev) => ({ ...prev, location: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm text-[#0C2D58]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="gallery-caption" className="block text-xs font-semibold text-[#0C2D58]">
                Factual Historical Caption
              </label>
              <textarea
                id="gallery-caption"
                required
                rows={2}
                placeholder="Describe the documented activity accurately without inventing details."
                value={uploadForm.caption}
                onChange={(e) => setUploadForm((prev) => ({ ...prev, caption: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm text-[#0C2D58]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="gallery-alt" className="block text-xs font-semibold text-[#0C2D58]">
                Accessible Alt Text (Optional — defaults to caption)
              </label>
              <input
                id="gallery-alt"
                type="text"
                placeholder="Concise visual description for screen readers"
                value={uploadForm.alt}
                onChange={(e) => setUploadForm((prev) => ({ ...prev, alt: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3.5 py-2.5 text-sm text-[#0C2D58]"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowUploadPanel(false)}
                className="min-h-10 rounded-lg border border-[#0C2D58]/20 bg-white px-4 py-2 text-xs font-semibold text-[#0C2D58] hover:border-[#0C2D58]/40"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="min-h-10 rounded-lg bg-[#0B6B2B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#074C1E] disabled:opacity-60"
              >
                {uploading ? 'Saving Original...' : 'Save Original Photograph'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* DEDICATED COLLECTION GALLERY VIEW */}
      {activeCollection ? (
        <section aria-live="polite" className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0C2D58]/10 pb-5">
            <div className="min-w-0 space-y-2">
              <button
                type="button"
                onClick={handleCloseCollection}
                className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[#0B6B2B] hover:underline"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Back to All 7 Gallery Collections</span>
              </button>
              <p className="text-xs font-medium text-[#8C6D14]">
                {getCategoryLabel(activeCollection.category)} · {activeCollection.imageType}
              </p>
              <h2 className="font-serif text-[clamp(1.5rem,5vw,2.25rem)] leading-tight font-bold text-[#0C2D58]">
                {activeCollection.title}
              </h2>
              <p className="max-w-3xl text-sm leading-relaxed text-[#0C2D58]/80">
                {activeCollection.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#0C2D58]/70">
              <span className="font-mono tabular-nums font-semibold text-[#0C2D58]">
                {activeCollection.resolvedImages.length}{' '}
                {activeCollection.resolvedImages.length === 1 ? 'photograph' : 'photographs'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Click any photograph to open full-screen viewer</span>
            </div>
          </div>

          {/* Collection Photo Grid */}
          <div className="grid grid-cols-1 gap-5 min-[440px]:grid-cols-2 lg:grid-cols-3">
            {activeCollection.resolvedImages.map((photo, index) => (
              <GalleryPhotoCard
                key={photo.id}
                photo={photo}
                onOpen={() => openLightbox(activeCollection.resolvedImages, index)}
              />
            ))}
          </div>

          {/* Quick Jump to Other Collections */}
          <div className="border-t border-[#D4AF37]/30 pt-8">
            <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
              Explore Other Community Collections
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {resolvedCollections
                .filter((col) => col.id !== activeCollection.id)
                .map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => handleOpenCollection(col.id)}
                    className="flex items-center gap-3 rounded-xl border border-[#0C2D58]/12 bg-[#FCFBF5] p-3 text-left transition-colors hover:border-[#D4AF37] hover:bg-white"
                  >
                    <img
                      src={col.resolvedCover}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-14 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-serif text-sm font-semibold text-[#0C2D58]">
                        {col.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#0B6B2B]">
                        {col.resolvedImages.length}{' '}
                        {col.resolvedImages.length === 1 ? 'photo' : 'photos'}
                      </p>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Working Category Filter Bar + View Switcher */}
          <section aria-label="Filter gallery by category" className="mt-7 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="group"
                aria-label="Gallery category filters"
                className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#0C2D58]/10 bg-[#FCFBF5] p-1.5 sm:gap-2 sm:p-2"
              >
                {GALLERY_CATEGORIES.map((category) => {
                  const isActive = activeCategory === category.id;
                  const count = categoryPhotoCounts[category.id];
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSelectCategory(category.id)}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm ${
                        isActive
                          ? 'bg-[#0C2D58] text-[#F9F5E6]'
                          : 'text-[#0C2D58]/80 hover:bg-[#F9F5E6] hover:text-[#0B6B2B]'
                      }`}
                    >
                      <span>{category.label}</span>
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          isActive ? 'text-[#D4AF37]' : 'text-[#0C2D58]/50'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label="Gallery layout view"
                className="inline-flex self-start rounded-xl border border-[#0C2D58]/12 bg-[#FCFBF5] p-1"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === 'collections'}
                  onClick={() => setViewMode('collections')}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === 'collections'
                      ? 'bg-[#0B6B2B] text-white'
                      : 'text-[#0C2D58]/80 hover:text-[#0C2D58]'
                  }`}
                >
                  <Grid2x2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Collections ({filteredCollections.length})</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'all-photos'}
                  onClick={() => setViewMode('all-photos')}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === 'all-photos'
                      ? 'bg-[#0B6B2B] text-white'
                      : 'text-[#0C2D58]/80 hover:text-[#0C2D58]'
                  }`}
                >
                  <Images className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>All Photos ({filteredPhotos.length})</span>
                </button>
              </div>
            </div>

            {activeCategoryMeta && (
              <p className="text-sm text-[#0C2D58]/75">{activeCategoryMeta.description}</p>
            )}
          </section>

          {/* Collections Grid or All Photographs Grid */}
          <section aria-live="polite" className="mt-7">
            {viewMode === 'collections' ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCollections.map((collection) => (
                  <CollectionCard
                    key={collection.id}
                    collection={collection}
                    onOpenCollection={handleOpenCollection}
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 min-[440px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredPhotos.map((photo, index) => (
                  <GalleryPhotoCard
                    key={photo.id}
                    photo={photo}
                    onOpen={() => openLightbox(filteredPhotos, index)}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Related Community Links */}
      <section className="mt-14 border-t border-[#D4AF37]/30 pt-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p className="text-sm text-[#0C2D58]/80">
            Have authentic historical photographs of {ORG_INFO.operatingName} to contribute to our permanent archive?
          </p>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="min-h-10 w-full rounded-lg bg-[#0B6B2B] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#074C1E] sm:w-auto"
            >
              Submit Historical Photographs
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/programs')}
              className="min-h-10 w-full rounded-lg border border-[#0C2D58]/20 bg-[#FCFBF5] px-5 py-2 text-xs font-semibold text-[#0C2D58] transition-colors hover:border-[#D4AF37] hover:text-[#0B6B2B] sm:w-auto"
            >
              Explore Our Six Program Divisions
            </button>
          </div>
        </div>
      </section>

      {/* Full-Size Lightbox */}
      {lightboxIndex !== null && lightboxPhotos[lightboxIndex] && (
        <GalleryLightbox
          photos={lightboxPhotos}
          activeIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigateIndex={(nextIndex) => setLightboxIndex(nextIndex)}
        />
      )}
    </div>
  );
}
