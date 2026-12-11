// Resolves which copy of each gallery photo to show:
//   1. the downloaded original in public/media/orig/ (real photo, same origin),
//   2. otherwise the band's own CDN URL (real photo, remote),
//   3. otherwise one of the real photographs bundled in public/media/real/.
//
// Every layer is a genuine photograph of the band — nothing here is generated.
import { GALLERY } from './data';
import { GALLERY_ORIGINALS } from 'virtual:gallery-originals';

/** Real, unedited band photographs shipped with the build. */
export const LOCAL_PHOTOS = [
  'media/real/live-green-room.jpg', // 1500×1000 — green stage light, three singers
  'media/real/live-lineup.jpg',     // 1200×800  — the full frontline at the mics
  'media/hero-real.jpg',            // 2400×1600 — four voices, two horns
  'media/real/live-spotlight.jpg',  // 1280×720  — spotlight on the lead vocal
  'media/real/live-crowd.jpg',      // 485×485   — from the crowd, purple wash
  'media/live-01.jpg',              // 1200×800  — the band on the big stage
  'media/live-02.jpg',              // 400×400   — outdoor stage, full band
  'media/live-03.jpg',              // 400×400   — club show, red and blue
];

export type GalleryPhoto = (typeof GALLERY)[number] & {
  local: string | null;
  fallback: string;
};

export const GALLERY_PHOTOS: GalleryPhoto[] = GALLERY.map((item, index) => {
  const index_ = String(index + 1).padStart(2, '0');
  const match = GALLERY_ORIGINALS.find((file) => file.startsWith(`photo-${index_}`));
  return {
    ...item,
    local: match ? `media/orig/${match}` : null,
    fallback: LOCAL_PHOTOS[index % LOCAL_PHOTOS.length],
  };
});

/** First source that should be requested in the browser. */
export const photoSrc = (photo: GalleryPhoto) => photo.local ?? photo.remote ?? photo.fallback;

/**
 * Progressive error handling for an <img>: local original → band CDN → bundled
 * real photograph. `stage` is tracked on the element to avoid loops.
 */
export function handlePhotoError(
  event: React.SyntheticEvent<HTMLImageElement>,
  photo: GalleryPhoto,
) {
  const img = event.currentTarget;
  const stage = img.dataset.stage ?? 'local';
  if (stage === 'local' && photo.local && photo.remote) {
    img.dataset.stage = 'remote';
    img.src = photo.remote;
    return;
  }
  if (stage !== 'fallback') {
    img.dataset.stage = 'fallback';
    img.src = photo.fallback;
  }
}

/** Uses the first downloaded original as the hero background when available. */
export const HERO_PHOTO =
  GALLERY_ORIGINALS.length > 0
    ? `media/orig/${GALLERY_ORIGINALS[0]}`
    : 'media/hero-real.jpg';
