// City photographs — the "archive of the city" layer.
//
// The game never copies a photograph into its own tree: it reads the published
// location database of WARSAW MAP (`warsaw-map/data/locations.json`) and joins
// it by the anchor id stored on every atlas place. If a place has no photograph
// in the archive, nothing is shown — a fictional street gets no invented photo.

// Resolved against this module (cinematic/js/engines/), so the game and the map stay in
// step no matter which page imports the engine.
export const CITY_SOURCE = new URL('../../../warsaw-map/data/locations.json', import.meta.url).href;

export function normalizeCity(payload) {
  const locations = payload?.locations || [];
  return locations.map(place => ({
    id: place.id,
    name: place.name_pl || place.id,
    nameEn: place.name || '',
    district: place.district || '',
    precision: place.precision || '',
    address: place.address_pl || '',
    lat: Number(place.lat),
    lng: Number(place.lng),
    // The city database stores paths relative to warsaw-map/ ("../assets/…"), and
    // older drops stored the published absolute URL instead. Both describe the
    // same file: keep only the repo-relative part and let the caller resolve it
    // against the site root (`media.asset`), so the codex and the atlas agree on
    // one shape no matter which shape the database was saved in. Any other
    // absolute URL is left alone and passes through `media.asset` untouched.
    image: (place.image || '')
      .replace(/^\.\.\//, '')
      .replace(/^https?:\/\/adrianmikigo-cloud\.github\.io\/04\//, ''),
    summary: place.summary_pl || '',
  })).filter(place => place.id);
}

export function cityPlace(places, id) {
  if (!places || !id) return null;
  return places.find(place => place.id === id) || null;
}

// The photograph for a story place, or null when the archive has none.
export function photoFor(place, places) {
  const entry = cityPlace(places, place?.map?.id);
  return entry && entry.image ? entry : null;
}

export function photoCaption(entry) {
  if (!entry) return '';
  return [entry.name, entry.district].filter(Boolean).join(' · ');
}

export function coordinates(entry) {
  if (!entry || !Number.isFinite(entry.lat) || !Number.isFinite(entry.lng)) return '';
  return `${entry.lat.toFixed(5)}, ${entry.lng.toFixed(5)}`;
}

export function cityHref(id) {
  return `../warsaw-map/?place=${encodeURIComponent(id)}`;
}

// The gallery reads `#loc=<id>` and filters itself to that place.
export function galleryHref(id) {
  return `../warsaw-map/gallery.html#loc=${encodeURIComponent(id)}`;
}
