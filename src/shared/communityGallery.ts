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

export type GalleryImageSourceType = 'historical-original' | 'illustrative-ai';

export interface GalleryCategoryDefinition {
  id: GalleryCategoryId;
  label: string;
  description: string;
}

export interface CommunityGalleryPhoto {
  id: string;
  collectionId?: string;
  src: string;
  title: string;
  caption: string;
  alt: string;
  category: AssignableGalleryCategoryId;
  location?: string;
  year?: string;
  sourceType: GalleryImageSourceType;
  imageType: 'Original historical photograph' | 'AI-generated illustrative image';
  width?: number;
  height?: number;
  dbId?: number;
}

export interface CommunityGalleryCollection {
  id: string;
  title: string;
  category: AssignableGalleryCategoryId;
  description: string;
  scope: string;
  coverImage: string;
  suggestedFolder: string;
  imageType: 'AI-generated illustrative image' | 'Original historical photograph';
  images: readonly CommunityGalleryPhoto[];
}

export const GALLERY_CATEGORIES: readonly GalleryCategoryDefinition[] = [
  {
    id: 'all',
    label: 'All Activities',
    description: 'Complete community photo gallery across all seven GOTHG program collections.',
  },
  {
    id: 'community-outreach',
    label: 'Community Outreach',
    description: 'Household assistance visits, relief distribution, and charitable outreach in Philippine barangays.',
  },
  {
    id: 'livelihood-production',
    label: 'Livelihood & Production',
    description: 'Cooperative livelihood enterprise, agricultural stewardship, production equipment, and shared workspaces.',
  },
  {
    id: 'training-education',
    label: 'Training & Education',
    description: 'Adult skills workshops, community seminars, and practical livelihood education sessions.',
  },
  {
    id: 'cooperative-activities',
    label: 'Cooperative Activities',
    description: 'Cooperative planning meetings, organizational discussions, and participatory community governance.',
  },
  {
    id: 'community-gatherings',
    label: 'Community Gatherings',
    description: 'Church fellowship meals, family milestones, and shared community celebrations.',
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
  return GALLERY_CATEGORIES.find((c) => c.id === categoryId)?.label ?? 'Community Gallery';
}

export function isValidGalleryCategory(value: string | null): value is GalleryCategoryId {
  if (!value) return false;
  return GALLERY_CATEGORIES.some((c) => c.id === value);
}

/**
 * Centralized gallery collections representing GOTHG's 7 core community activities.
 *
 * TRANSPARENCY POLICY:
 * - Every generated image below is explicitly labeled as "AI-generated illustrative image"
 *   (sourceType: 'illustrative-ai') and represents GOTHG's programs illustratively.
 * - Authentic historical photographs are kept strictly separate in HISTORICAL_GALLERY_PHOTOS
 *   and the authenticated admin upload store (/api/public/gallery), allowing administrators
 *   to supplement or replace illustrative photos with verified originals without overwriting
 *   historical records.
 */
export const COMMUNITY_GALLERY_COLLECTIONS: readonly CommunityGalleryCollection[] = [
  {
    id: 'community-outreach',
    title: 'Community Assistance & Outreach Programs',
    category: 'community-outreach',
    description: 'Volunteers visiting barangay households, assisting elderly residents, and organizing neighborhood relief readiness.',
    scope: 'Documenting household outreach, neighborhood assistance, elderly care visits, and community humanitarian preparedness.',
    coverImage: 'gallery/community-outreach/outreach-01.webp',
    suggestedFolder: 'public/gallery/community-outreach/',
    imageType: 'AI-generated illustrative image',
    images: [
      {
        id: 'outreach-01',
        collectionId: 'community-outreach',
        src: 'gallery/community-outreach/outreach-01.webp',
        title: 'Neighborhood Household Visit & Elder Assistance',
        caption: 'Community volunteers visiting a residential barangay neighborhood to deliver household supplies to an elderly resident and her family.',
        alt: 'Filipino community volunteers in navy polo shirts handing a woven bayong bag of essential household provisions to a smiling elderly woman and family outside a modest neighborhood home.',
        category: 'community-outreach',
        location: 'Philippine Barangay Neighborhood',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1200,
        height: 896,
      },
      {
        id: 'outreach-02',
        collectionId: 'community-outreach',
        src: 'gallery/community-outreach/outreach-02.webp',
        title: 'Community Emergency Preparedness Kit Assembly',
        caption: 'Volunteers assembling household emergency kits, flashlights, and basic provisions inside a local barangay outreach hall.',
        alt: 'Filipino volunteers wearing face masks working along wooden tables inside a timber-and-concrete barangay hall to pack blue emergency kits and canned goods.',
        category: 'community-outreach',
        location: 'Barangay Outreach Hall',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1400,
        height: 764,
      },
    ],
  },
  {
    id: 'charitable-activities',
    title: 'Distribution of Goods & Charitable Activities',
    category: 'community-outreach',
    description: 'Organized packing of rice, fresh produce, and charitable relief goods distributed with dignity to local families.',
    scope: 'Documenting organized relief packing, food pack distribution, and charitable giving with community families.',
    coverImage: 'gallery/charitable-activities/charity-01.webp',
    suggestedFolder: 'public/gallery/charitable-activities/',
    imageType: 'AI-generated illustrative image',
    images: [
      {
        id: 'charity-01',
        collectionId: 'charitable-activities',
        src: 'gallery/charitable-activities/charity-01.webp',
        title: 'Barangay Covered Court Relief Distribution',
        caption: 'Volunteers organizing rice packs and pantry staples at a community covered court for distribution to local families and elders.',
        alt: 'Filipino volunteers standing behind tables stacked with rice sacks and canned goods in a barangay covered court while handing a food relief pack to an elderly resident.',
        category: 'community-outreach',
        location: 'Barangay Covered Court',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1200,
        height: 896,
      },
      {
        id: 'charity-02',
        collectionId: 'charitable-activities',
        src: 'gallery/charitable-activities/charity-02.webp',
        title: 'Bayanihan Fresh Produce & Family Food Baskets',
        caption: 'Community volunteers preparing woven baskets filled with fresh vegetables, fruit, rice, and pantry staples for neighborhood households.',
        alt: 'Filipino volunteers in dark green polo shirts distributing woven baskets filled with fresh vegetables, bananas, and rice to a mother and young child under a wooden community pavilion.',
        category: 'community-outreach',
        location: 'Community Bayanihan Pavilion',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1200,
        height: 896,
      },
    ],
  },
  {
    id: 'livelihood-production',
    title: 'Community Livelihood & Production Activities',
    category: 'livelihood-production',
    description: 'Cooperative members collaborating on small-scale food packaging, organic farming, and community nursery livelihoods.',
    scope: 'Documenting members engaged in cooperative enterprise, small-scale livelihood production, and sustainable community agriculture.',
    coverImage: 'gallery/livelihood-production/livelihood-01.webp',
    suggestedFolder: 'public/gallery/livelihood-production/',
    imageType: 'AI-generated illustrative image',
    images: [
      {
        id: 'livelihood-01',
        collectionId: 'livelihood-production',
        src: 'gallery/livelihood-production/livelihood-01.webp',
        title: 'Cooperative Livelihood Packaging & Weighing',
        caption: 'Filipino cooperative members weighing, heat-sealing, and boxing locally produced dried food goods in a shared livelihood workshop.',
        alt: 'Six Filipino cooperative members wearing aprons and blue hairnets collaborating around a stainless-steel worktable to weigh, heat-seal, and pack clear pouches into cardboard boxes.',
        category: 'livelihood-production',
        location: 'Cooperative Livelihood Workshop',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1200,
        height: 896,
      },
      {
        id: 'livelihood-02',
        collectionId: 'livelihood-production',
        src: 'gallery/livelihood-production/livelihood-02.webp',
        title: 'Community Organic Garden & Agritech Stewardship',
        caption: 'A community livelihood specialist monitoring organic leafy vegetable beds and soil conditions at a rural community farm.',
        alt: 'Filipino woman in a sun hat and olive shirt checking a rugged tablet beside raised bamboo vegetable beds with tropical Philippine mountains in the background.',
        category: 'livelihood-production',
        location: 'Community Agricultural Plot',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1400,
        height: 764,
      },
      {
        id: 'livelihood-03',
        collectionId: 'livelihood-production',
        src: 'gallery/livelihood-production/livelihood-03.webp',
        title: 'Community Seedling Nursery & Watershed Livelihood',
        caption: 'Local families and volunteers tending native tree seedlings at a bamboo community nursery alongside a neighborhood watershed.',
        alt: 'Filipino community members tending potted tree seedlings under a bamboo nursery shelter beside a tropical river and hillside greenery.',
        category: 'livelihood-production',
        location: 'Community Nursery & Watershed',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1400,
        height: 764,
      },
    ],
  },
  {
    id: 'production-equipment',
    title: 'Production Equipment, Products & Facilities',
    category: 'livelihood-production',
    description: 'Small-scale community manufacturing facilities, processing tools, organized product shelving, and clean-energy infrastructure.',
    scope: 'Documenting community production equipment, finished goods storage, clean-energy facilities, and shared workspaces.',
    coverImage: 'gallery/production-equipment/equipment-01.webp',
    suggestedFolder: 'public/gallery/production-equipment/',
    imageType: 'AI-generated illustrative image',
    images: [
      {
        id: 'equipment-01',
        collectionId: 'production-equipment',
        src: 'gallery/production-equipment/equipment-01.webp',
        title: 'Small-Scale Processing Room & Heat-Sealing Equipment',
        caption: 'Cooperative workers operating a tabletop impulse sealer and digital weighing scale beside organized shelves of finished community products.',
        alt: 'Two Filipino cooperative workers in blue shirts, dark aprons, and hairnets operating a heat-sealer and digital scale on a stainless table in front of metal racks filled with blue storage crates.',
        category: 'livelihood-production',
        location: 'Community Processing Facility',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1200,
        height: 896,
      },
      {
        id: 'equipment-02',
        collectionId: 'production-equipment',
        src: 'gallery/production-equipment/equipment-02.webp',
        title: 'Solar-Powered Community Facility & Micro-Hub',
        caption: 'A clean-energy community pavilion outfitted with rooftop solar panels to support reliable power for local operations and learning.',
        alt: 'Timber-and-concrete Philippine community pavilion fitted with rooftop solar panels and clean-energy battery enclosures surrounded by neighborhood homes and tropical greenery.',
        category: 'livelihood-production',
        location: 'Community Clean-Energy Micro-Hub',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1400,
        height: 764,
      },
    ],
  },
  {
    id: 'training-education',
    title: 'Community Training & Educational Programs',
    category: 'training-education',
    description: 'Practical workshops, digital literacy training, and community skills formation led by local facilitators.',
    scope: 'Documenting workshops, seminars, skills formation, and community learning sessions for adults and youth.',
    coverImage: 'gallery/training-education/training-01.webp',
    suggestedFolder: 'public/gallery/training-education/',
    imageType: 'AI-generated illustrative image',
    images: [
      {
        id: 'training-01',
        collectionId: 'training-education',
        src: 'gallery/training-education/training-01.webp',
        title: 'Community Digital Skills & Applied Learning Session',
        caption: 'A local facilitator walking Filipino adult learners through practical computer tools and community project planning during a skills workshop.',
        alt: 'Filipino trainer pointing to a monitor while four Filipino adult participants take notes and collaborate around laptops on a wooden table in a bright training room.',
        category: 'training-education',
        location: 'Community Learning & Training Room',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1400,
        height: 764,
      },
    ],
  },
  {
    id: 'cooperative-activities',
    title: 'Cooperative Meetings & Organizational Activities',
    category: 'cooperative-activities',
    description: 'Cooperative assemblies, financial ledger reviews, and participatory organizational planning by community leaders.',
    scope: 'Documenting cooperative assemblies, leadership planning sessions, and organizational reviews in local meeting halls.',
    coverImage: 'gallery/cooperative-activities/cooperative-01.webp',
    suggestedFolder: 'public/gallery/cooperative-activities/',
    imageType: 'AI-generated illustrative image',
    images: [
      {
        id: 'cooperative-01',
        collectionId: 'cooperative-activities',
        src: 'gallery/cooperative-activities/cooperative-01.webp',
        title: 'Cooperative Leadership & Planning Assembly',
        caption: 'Community leaders and cooperative members reviewing handwritten ledgers and discussing livelihood plans inside a barangay meeting room.',
        alt: 'Ten Filipino cooperative members seated on plastic monobloc chairs around wooden tables with notebooks and yellow folders while a senior woman leader speaks inside a daylight-lit barangay hall.',
        category: 'cooperative-activities',
        location: 'Barangay Cooperative Meeting Hall',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1200,
        height: 896,
      },
    ],
  },
  {
    id: 'community-gatherings',
    title: 'Historical Community Gatherings',
    category: 'community-gatherings',
    description: 'Church fellowships, shared traditional Filipino meals, and multi-generational community celebrations.',
    scope: 'Documenting church fellowships, community milestones, and multi-generational gatherings across our congregation.',
    coverImage: 'gallery/community-gatherings/gathering-01.webp',
    suggestedFolder: 'public/gallery/community-gatherings/',
    imageType: 'AI-generated illustrative image',
    images: [
      {
        id: 'gathering-01',
        collectionId: 'community-gatherings',
        src: 'gallery/community-gatherings/gathering-01.webp',
        title: 'Church Fellowship Hall Shared Community Meal',
        caption: 'Filipino families, elders, youth, and community leaders sharing traditional dishes together inside a sunlit fellowship hall opening to a garden.',
        alt: 'Multi-generational Filipino families and elders smiling and sharing rice, pancit, and local dishes along a wooden table inside a bright Philippine church fellowship hall opening onto a tropical courtyard.',
        category: 'community-gatherings',
        location: 'Church Fellowship Hall',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1200,
        height: 896,
      },
      {
        id: 'gathering-02',
        collectionId: 'community-gatherings',
        src: 'gallery/community-gatherings/gathering-02.webp',
        title: 'Community Garden Courtyard & Weekend Fellowship',
        caption: 'Families, children, and elders walking together and tending shared garden beds outside the community fellowship center at golden hour.',
        alt: 'Filipino families, children, and elders walking along garden pathways and tending vegetable plots outside a timber-and-concrete Philippine community hall at sunset.',
        category: 'community-gatherings',
        location: 'Community Garden & Fellowship Grounds',
        sourceType: 'illustrative-ai',
        imageType: 'AI-generated illustrative image',
        width: 1400,
        height: 764,
      },
    ],
  },
] as const;

/**
 * Backwards-compatible alias for components referencing ARCHIVAL_COLLECTIONS.
 */
export const ARCHIVAL_COLLECTIONS = COMMUNITY_GALLERY_COLLECTIONS;

/**
 * Flattened list of all illustrative gallery photographs across the 7 collections.
 */
export const ILLUSTRATIVE_GALLERY_PHOTOS: readonly CommunityGalleryPhoto[] =
  COMMUNITY_GALLERY_COLLECTIONS.flatMap((collection) => collection.images);

/**
 * Primary historical documentary photograph manifest (strictly separated from illustrative images).
 *
 * AUTHENTICITY POLICY:
 * - Only original historical photographs (or conventionally restored versions that
 *   strictly preserve original faces, expressions, clothing, and body positions)
 *   may be registered here or uploaded via the authenticated Admin Archive Uploader.
 * - Never place AI-generated images in HISTORICAL_GALLERY_PHOTOS.
 */
export const HISTORICAL_GALLERY_PHOTOS: readonly CommunityGalleryPhoto[] = [];

export function isValidGalleryCollectionId(value: string | null): boolean {
  if (!value) return false;
  return COMMUNITY_GALLERY_COLLECTIONS.some((c) => c.id === value);
}
