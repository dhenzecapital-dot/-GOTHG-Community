# GOTHG Community Gallery Assets

This directory stores optimized WebP photographs for the 7 GOTHG Community Gallery collections.

## Folder Structure

- `community-outreach/` — Collection 1: Community Assistance & Outreach Programs (`outreach-01.webp`, `outreach-02.webp`, ...)
- `charitable-activities/` — Collection 2: Distribution of Goods & Charitable Activities (`charity-01.webp`, `charity-02.webp`, ...)
- `livelihood-production/` — Collection 3: Community Livelihood & Production Activities (`livelihood-01.webp`, `livelihood-02.webp`, `livelihood-03.webp`, ...)
- `production-equipment/` — Collection 4: Production Equipment, Products & Facilities (`equipment-01.webp`, `equipment-02.webp`, ...)
- `training-education/` — Collection 5: Community Training & Educational Programs (`training-01.webp`, ...)
- `cooperative-activities/` — Collection 6: Cooperative Meetings & Organizational Activities (`cooperative-01.webp`, ...)
- `community-gatherings/` — Collection 7: Historical Community Gatherings (`gathering-01.webp`, `gathering-02.webp`, ...)

## Illustrative vs. Historical Originals Policy

- Illustrative photographs generated to represent GOTHG's Filipino community programs are explicitly registered in `COMMUNITY_GALLERY_COLLECTIONS` inside `src/shared/communityGallery.ts` with `sourceType: 'illustrative-ai'` and `imageType: 'AI-generated illustrative image'`.
- Authentic historical photographs of real GOTHG members and past events are kept strictly separate in `HISTORICAL_GALLERY_PHOTOS` (and via the authenticated Administrator Archive Uploader at `/api/gallery/upload`) and are never altered by generative AI.
