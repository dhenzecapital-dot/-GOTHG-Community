const ASSET_BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
    ? import.meta.env.BASE_URL
    : '/';

export type GalleryCategoryId =
  | 'all'
  | 'community-outreach'
  | 'livelihood-production'
  | 'training-education'
  | 'cooperative-activities'
  | 'community-gatherings';

export type AssignableGalleryCategoryId = Exclude<GalleryCategoryId, 'all'>;

export interface GalleryCategoryDefinition {
  id: GalleryCategoryId;
  label: string;
  description: string;
}

export interface CommunityGalleryPhoto {
  id: string;
  src: string;
  title: string;
  caption: string;
  alt: string;
  category: AssignableGalleryCategoryId;
  location?: string;
  year?: string;
  sourceType: 'historical-original';
  dbId?: number;
}

export interface ArchivalCollectionSpec {
  id: string;
  title: string;
  category: AssignableGalleryCategoryId;
  scope: string;
  suggestedFolder: string;
}

export const GALLERY_CATEGORIES: readonly GalleryCategoryDefinition[] = [
  {
    id: 'all',
    label: 'All Activities',
    description: 'Complete historical photographic archive across all GOTHG community initiatives.',
  },
  {
    id: 'community-outreach',
    label: 'Community Outreach',
    description: 'Community assistance, relief operations, distribution of goods, and charitable outreach.',
  },
  {
    id: 'livelihood-production',
    label: 'Livelihood & Production',
    description: 'Community livelihood initiatives, local production activities, equipment, products, and facilities.',
  },
  {
    id: 'training-education',
    label: 'Training & Education',
    description: 'Community training sessions, skills workshops, and educational programs.',
  },
  {
    id: 'cooperative-activities',
    label: 'Cooperative Activities',
    description: 'Cooperative meetings, organizational assemblies, and community governance activities.',
  },
  {
    id: 'community-gatherings',
    label: 'Community Gatherings',
    description: 'Historical fellowships, community assemblies, and shared church milestones.',
  },
] as const;

export const ARCHIVAL_COLLECTIONS: readonly ArchivalCollectionSpec[] = [
  {
    id: 'col-outreach-assistance',
    title: 'Community Assistance & Outreach Programs',
    category: 'community-outreach',
    scope: 'Original photographs documenting household outreach, neighborhood assistance, and community care visits.',
    suggestedFolder: 'public/gallery/community-outreach/',
  },
  {
    id: 'col-goods-distribution',
    title: 'Distribution of Goods & Charitable Activities',
    category: 'community-outreach',
    scope: 'Original photographs documenting organized packing, relief distribution, and charitable giving with families.',
    suggestedFolder: 'public/gallery/community-outreach/',
  },
  {
    id: 'col-livelihood-production',
    title: 'Community Livelihood & Production Activities',
    category: 'livelihood-production',
    scope: 'Original photographs documenting members engaged in community enterprise and hands-on livelihood production.',
    suggestedFolder: 'public/gallery/livelihood-production/',
  },
  {
    id: 'col-equipment-facilities',
    title: 'Production Equipment, Products & Facilities',
    category: 'livelihood-production',
    scope: 'Original photographs documenting community production equipment, finished community goods, and shared workspaces.',
    suggestedFolder: 'public/gallery/livelihood-production/',
  },
  {
    id: 'col-training-education',
    title: 'Community Training & Educational Programs',
    category: 'training-education',
    scope: 'Original photographs documenting workshops, seminars, skills formation, and community learning sessions.',
    suggestedFolder: 'public/gallery/training-education/',
  },
  {
    id: 'col-cooperative-meetings',
    title: 'Cooperative Meetings & Organizational Activities',
    category: 'cooperative-activities',
    scope: 'Original photographs documenting cooperative assemblies, leadership planning sessions, and organizational reviews.',
    suggestedFolder: 'public/gallery/cooperative-activities/',
  },
  {
    id: 'col-historical-gatherings',
    title: 'Historical Community Gatherings',
    category: 'community-gatherings',
    scope: 'Original photographs documenting church fellowships, milestones, and shared gatherings of the community.',
    suggestedFolder: 'public/gallery/community-gatherings/',
  },
] as const;

export function resolveGalleryAssetUrl(relativePath: string): string {
  if (/^https?:\/\//i.test(relativePath) || relativePath.startsWith('data:')) {
    return relativePath;
  }
  const clean = relativePath.replace(/^\/+/, '');
  return `${ASSET_BASE_URL}${clean}`;
}

export function getCategoryLabel(categoryId: GalleryCategoryId): string {
  return GALLERY_CATEGORIES.find((c) => c.id === categoryId)?.label ?? 'Community Archive';
}

export function isValidGalleryCategory(value: string | null): value is GalleryCategoryId {
  if (!value) return false;
  return GALLERY_CATEGORIES.some((c) => c.id === value);
}

/**
 * Primary historical documentary photograph manifest.
 *
 * AUTHENTICITY POLICY:
 * - Only original historical photographs (or conventionally restored versions that
 *   strictly preserve original faces, expressions, clothing, and body positions)
 *   may be registered here.
 * - Never substitute AI-generated images or unrelated stock photography.
 * - Place verified original files in `public/gallery/` and register their factual
 *   title, caption, accessible alt text, and category below.
 */
export const HISTORICAL_GALLERY_PHOTOS: readonly CommunityGalleryPhoto[] = [];
