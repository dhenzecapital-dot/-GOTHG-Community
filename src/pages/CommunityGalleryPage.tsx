import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Expand, FolderOpen, ShieldCheck, Upload } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ORG_INFO } from '../shared/constants';
import {
  ARCHIVAL_COLLECTIONS,
  GALLERY_CATEGORIES,
  HISTORICAL_GALLERY_PHOTOS,
  getCategoryLabel,
  isValidGalleryCategory,
  resolveGalleryAssetUrl,
  type AssignableGalleryCategoryId,
  type CommunityGalleryPhoto,
  type GalleryCategoryId,
} from '../shared/communityGallery';
import { GalleryLightbox } from '../components/GalleryLightbox';
import type { AuthUserSummary } from '../components/HeaderFooter';

interface CommunityGalleryPageProps {
  user: AuthUserSummary | null;
  onNavigate: (path: string) => void;
}

interface GalleryCardProps {
  photo: CommunityGalleryPhoto;
  onOpen: () => void;
}

function GalleryPhotoCard({ photo, onOpen }: GalleryCardProps) {
  const [failed, setFailed] = useState(false);

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#0C2D58]/12 bg-[#FCFBF5] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/60">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View full-size photograph: ${photo.title}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#0C2D58]/6 text-left focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
      >
        {failed ? (
          <div
            role="img"
            aria-label={photo.alt}
            className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0C2D58] to-[#0B6B2B] p-6 text-center text-[#F9F5E6]"
          >
            <Camera className="h-6 w-6 text-[#D4AF37]" aria-hidden="true" />
            <p className="mt-2 font-serif text-sm font-semibold">{photo.title}</p>
            <p className="mt-1 text-xs text-[#F9F5E6]/75">Archival image unavailable</p>
          </div>
        ) : (
          <img
            src={photo.src}
            alt={photo.alt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover object-[center_20%] transition-transform duration-300 group-hover:scale-[1.02]"
          />
        )}

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0C2D58]/80 text-[#F9F5E6] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        >
          <Expand className="h-4 w-4 text-[#D4AF37]" />
        </span>
      </button>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B6B2B]">
            <span className="font-medium">{getCategoryLabel(photo.category)}</span>
            {photo.year && (
              <>
                <span aria-hidden="true" className="text-[#0C2D58]/35">·</span>
                <span className="font-mono tabular-nums text-[#0C2D58]/70">{photo.year}</span>
              </>
            )}
            {photo.location && (
              <>
                <span aria-hidden="true" className="text-[#0C2D58]/35">·</span>
                <span className="text-[#0C2D58]/70">{photo.location}</span>
              </>
            )}
          </div>

          <h2 className="mt-2 font-serif text-lg font-semibold leading-snug text-[#0C2D58]">
            <button
              type="button"
              onClick={onOpen}
              className="text-left transition-colors hover:text-[#0B6B2B]"
            >
              {photo.title}
            </button>
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-[#0C2D58]/80">
            {photo.caption}
          </p>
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

export function CommunityGalleryPage({ user, onNavigate }: CommunityGalleryPageProps) {
  const [activeCategory, setActiveCategory] = useState<GalleryCategoryId>(readInitialCategory);
  const [serverPhotos, setServerPhotos] = useState<CommunityGalleryPhoto[]>([]);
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
          setServerPhotos(
            res.photos.map((p) => ({
              ...p,
              src: resolveGalleryAssetUrl(p.src),
            })),
          );
        }
      })
      .catch(() => {
        // Static GitHub Pages deployments do not run the Express API; keep static manifest cleanly.
      });
  };

  useEffect(() => {
    loadServerPhotos();
  }, []);

  const allPhotos = useMemo(() => {
    const staticResolved = HISTORICAL_GALLERY_PHOTOS.map((p) => ({
      ...p,
      src: resolveGalleryAssetUrl(p.src),
    }));
    const seen = new Set(staticResolved.map((p) => p.id));
    const merged = [...staticResolved];
    for (const item of serverPhotos) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [serverPhotos]);

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'all') return allPhotos;
    return allPhotos.filter((photo) => photo.category === activeCategory);
  }, [activeCategory, allPhotos]);

  const filteredCollections = useMemo(() => {
    if (activeCategory === 'all') return ARCHIVAL_COLLECTIONS;
    return ARCHIVAL_COLLECTIONS.filter((col) => col.category === activeCategory);
  }, [activeCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<GalleryCategoryId, number> = {
      all: allPhotos.length,
      'community-outreach': 0,
      'livelihood-production': 0,
      'training-education': 0,
      'cooperative-activities': 0,
      'community-gatherings': 0,
    };
    for (const photo of allPhotos) {
      counts[photo.category] = (counts[photo.category] ?? 0) + 1;
    }
    return counts;
  }, [allPhotos]);

  const handleSelectCategory = (category: GalleryCategoryId) => {
    setActiveCategory(category);
    setLightboxIndex(null);

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (category === 'all') {
        url.searchParams.delete('category');
      } else {
        url.searchParams.set('category', category);
      }
      window.history.replaceState({}, '', `${url.pathname}${url.search}`);
    }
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
              {ORG_INFO.legalName} · Historical Documentary Archive
            </p>
            <h1 className="mt-2 font-serif text-[clamp(1.85rem,6vw,3rem)] leading-[1.12] font-bold tracking-tight text-[#0C2D58]">
              Our Community in Action
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#0C2D58]/80 sm:mt-4 sm:text-base">
              A historical record of the people, livelihood initiatives, cooperative work, educational sessions,
              and charitable outreach of {ORG_INFO.operatingName}. Every photograph published in this archive
              preserves the original documentary record of our community without artificial alteration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#0C2D58]/75">
            <span className="font-mono tabular-nums font-medium text-[#0C2D58]">
              {allPhotos.length} {allPhotos.length === 1 ? 'photograph' : 'photographs'} archived
            </span>
            <span aria-hidden="true" className="text-[#D4AF37]">·</span>
            <span>5 documentary categories</span>
            {canManageArchive && (
              <button
                type="button"
                onClick={() => setShowUploadPanel((v) => !v)}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#074C1E] whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {showUploadPanel ? 'Hide Archive Upload' : 'Add Original Photo'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Optional Authorized Admin Upload Drawer */}
      {canManageArchive && showUploadPanel && (
        <section
          aria-label="Upload original historical photograph"
          className="mt-8 rounded-xl border border-[#D4AF37]/40 bg-[#FCFBF5] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0C2D58]/10 pb-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">
                Archive an Original Historical Photograph
              </h2>
              <p className="mt-1 text-xs text-[#0C2D58]/75">
                Files are stored unmodified in <span className="font-mono">public/gallery/</span> to preserve authentic faces and documentary details.
              </p>
            </div>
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

            <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-1">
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
                {uploading ? 'Saving Original...' : 'Save to Gallery Archive'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Working Category Filter Bar */}
      <section aria-label="Filter gallery by category" className="mt-8">
        <div
          role="group"
          aria-label="Gallery category filters"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-[#0C2D58]/10 bg-[#FCFBF5] p-2"
        >
          {GALLERY_CATEGORIES.map((category) => {
            const isActive = activeCategory === category.id;
            const count = categoryCounts[category.id];
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectCategory(category.id)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:gap-2 sm:px-4 sm:text-sm ${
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

        {activeCategoryMeta && (
          <p className="mt-3 text-sm text-[#0C2D58]/75">
            {activeCategoryMeta.description}
          </p>
        )}
      </section>

      {/* Gallery Grid or Authentic Missing-Asset Notice */}
      <section aria-live="polite" className="mt-8">
        {filteredPhotos.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPhotos.map((photo, index) => (
              <GalleryPhotoCard
                key={photo.id}
                photo={photo}
                onOpen={() => setLightboxIndex(index)}
              />
            ))}
          </div>
        ) : allPhotos.length > 0 ? (
          <div className="rounded-xl border border-[#0C2D58]/12 bg-[#FCFBF5] p-10 text-center">
            <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">
              No photographs in {getCategoryLabel(activeCategory)} yet
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-[#0C2D58]/75">
              Original historical photographs for this category have not been added to the archive yet.
            </p>
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-[#0B6B2B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
            >
              View All Activities
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Authentic Historical Preservation Notice */}
            <div className="rounded-xl border border-[#D4AF37]/45 bg-[#FCFBF5] p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B6B2B]/10 text-[#0B6B2B]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif text-xl font-semibold text-[#0C2D58] sm:text-2xl">
                    Historical Photographs Ready for Archival Upload
                  </h2>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#0C2D58]/80">
                    To protect the integrity of real people and documented community history, this gallery
                    displays only original historical photographs (or conventionally restored originals that
                    preserve every person&apos;s identity) and never substitutes AI-generated illustrations.
                    The original photograph files have not yet been uploaded to this repository.
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-[#0C2D58]/75">
                    To publish them, upload the original image files into{' '}
                    <span className="font-mono text-[#0B6B2B]">public/gallery/</span> and register their
                    verified captions in{' '}
                    <span className="font-mono text-[#0B6B2B]">src/shared/communityGallery.ts</span>, or sign
                    in as an authorized administrator to add them directly.
                  </p>
                </div>
              </div>
            </div>

            {/* Filtered Documentary Collection Index */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#0C2D58]/10 pb-3">
                <h3 className="font-serif text-xl font-semibold text-[#0C2D58]">
                  Documented Collections Awaiting Original Files
                </h3>
                <span className="font-mono text-xs tabular-nums text-[#0C2D58]/65">
                  Showing {filteredCollections.length} of {ARCHIVAL_COLLECTIONS.length} collections
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCollections.map((collection) => (
                  <div
                    key={collection.id}
                    className="flex flex-col justify-between rounded-xl border border-[#0C2D58]/12 bg-[#FCFBF5] p-6"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#0B6B2B]">
                        <span className="font-medium">{getCategoryLabel(collection.category)}</span>
                        <span aria-hidden="true" className="text-[#0C2D58]/35">·</span>
                        <span className="text-[#B08D22]">Awaiting original upload</span>
                      </div>
                      <h4 className="mt-2 font-serif text-lg font-semibold text-[#0C2D58]">
                        {collection.title}
                      </h4>
                      <p className="mt-2 text-sm leading-relaxed text-[#0C2D58]/80">
                        {collection.scope}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 border-t border-[#0C2D58]/10 pt-3 text-xs text-[#0C2D58]/65">
                      <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#0B6B2B]" aria-hidden="true" />
                      <span className="truncate font-mono">{collection.suggestedFolder}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Related Community Links */}
      <section className="mt-14 border-t border-[#D4AF37]/30 pt-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-[#0C2D58]/80">
            Have original historical photographs of {ORG_INFO.operatingName} to contribute to the archive?
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="min-h-10 rounded-lg bg-[#0B6B2B] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#074C1E]"
            >
              Submit Archival Photographs
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/programs')}
              className="min-h-10 rounded-lg border border-[#0C2D58]/20 bg-[#FCFBF5] px-5 py-2 text-xs font-semibold text-[#0C2D58] transition-colors hover:border-[#D4AF37] hover:text-[#0B6B2B]"
            >
              Explore Our Six Program Divisions
            </button>
          </div>
        </div>
      </section>

      {/* Full-Size Lightbox */}
      {lightboxIndex !== null && filteredPhotos[lightboxIndex] && (
        <GalleryLightbox
          photos={filteredPhotos}
          activeIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigateIndex={(nextIndex) => setLightboxIndex(nextIndex)}
        />
      )}
    </div>
  );
}
