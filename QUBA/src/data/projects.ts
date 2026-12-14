import { PROJECT_IMAGES } from './site';

export type ProjectCategory =
  | 'branding'
  | 'websites'
  | 'graphic'
  | 'posters'
  | 'advertising'
  | 'social'
  | 'digital-art'
  | 'motion';

export const categoryLabels: Record<ProjectCategory, { pl: string; en: string }> = {
  branding: { pl: 'Branding', en: 'Branding' },
  websites: { pl: 'Strony WWW', en: 'Websites' },
  graphic: { pl: 'Grafika', en: 'Graphic Design' },
  posters: { pl: 'Plakaty', en: 'Posters' },
  advertising: { pl: 'Reklama', en: 'Advertising' },
  social: { pl: 'Social Media', en: 'Social Media' },
  'digital-art': { pl: 'Sztuka cyfrowa', en: 'Digital Art' },
  motion: { pl: 'Motion Graphics', en: 'Motion Graphics' },
};

export interface Project {
  slug: string;
  category: ProjectCategory;
  year: number;
  client: string;
  accent: string;
  cover: string;
  gallery: string[];
  title: { pl: string; en: string };
  tagline: { pl: string; en: string };
  challenge: { pl: string; en: string };
  approach: { pl: string; en: string };
  outcome: { pl: string; en: string };
  tech: string[];
}

export const projects: Project[] = [
  {
    slug: 'nova-rebrand',
    category: 'branding',
    year: 2025,
    client: 'NOVA Studio (demo)',
    accent: '#ff5d3b',
    cover: PROJECT_IMAGES[0],
    gallery: [PROJECT_IMAGES[0], PROJECT_IMAGES[1], PROJECT_IMAGES[2]],
    title: { pl: 'NOVA — rebranding', en: 'NOVA — rebrand' },
    tagline: { pl: 'Nowa tożsamość dla studia architektury', en: 'New identity for an architecture studio' },
    challenge: {
      pl: 'Marka wyglądała przestarzale i nie odzwierciedlała ambicji studia. Potrzebowali systemu, który skaluje się od wizytówki po billboard.',
      en: 'The brand looked dated and failed to reflect the studio’s ambition. They needed a system that scales from a business card to a billboard.',
    },
    approach: {
      pl: 'Zbudowaliśmy modularny system znaków, siatkę typograficzną i paletę opartą na świetle. Każdy element ma swoją funkcję.',
      en: 'We built a modular mark system, a typographic grid and a light-driven palette. Every element has a job.',
    },
    outcome: {
      pl: 'Skok rozpoznawalności i spójność we wszystkich kanałach. System wdrożony w 3 tygodnie.',
      en: 'A leap in recognition and consistency across every channel. Rolled out in 3 weeks.',
    },
    tech: ['Illustrator', 'Figma', 'After Effects', 'Brand guidelines'],
  },
  {
    slug: 'aurora-web',
    category: 'websites',
    year: 2025,
    client: 'Aurora (demo)',
    accent: '#5b8cff',
    cover: PROJECT_IMAGES[3],
    gallery: [PROJECT_IMAGES[3], PROJECT_IMAGES[4], PROJECT_IMAGES[5]],
    title: { pl: 'Aurora — strona www', en: 'Aurora — website' },
    tagline: { pl: 'Immersyjna strona produktu z animacjami', en: 'Immersive product site with animation' },
    challenge: {
      pl: 'Produkt premium wymagał strony, która sama w sobie jest doświadczeniem, a nie tylko katalogiem.',
      en: 'A premium product needed a site that is an experience in itself, not just a catalogue.',
    },
    approach: {
      pl: 'Astro + lekkie animacje scroll, przejścia między sekcjami i 3D tilt na kartach produktu.',
      en: 'Astro + lightweight scroll animation, section transitions and 3D-tilt on product cards.',
    },
    outcome: {
      pl: 'Czas na stronie +140%, konwersja +22%. Wynik 98/100 w Lighthouse.',
      en: 'Time on page +140%, conversion +22%. Lighthouse 98/100.',
    },
    tech: ['Astro', 'GSAP', 'Three.js', 'CSS'],
  },
  {
    slug: 'monolith-poster',
    category: 'posters',
    year: 2024,
    client: 'Monolith Festival (demo)',
    accent: '#ffd23f',
    cover: PROJECT_IMAGES[6],
    gallery: [PROJECT_IMAGES[6], PROJECT_IMAGES[7], PROJECT_IMAGES[8]],
    title: { pl: 'Monolith — seria plakatów', en: 'Monolith — poster series' },
    tagline: { pl: 'Plakaty dla festiwalu muzyki eksperymentalnej', en: 'Posters for an experimental music festival' },
    challenge: {
      pl: 'Festiwal chciał serii spójnej, ale każda edycja musiała mieć swój charakter.',
      en: 'The festival wanted a coherent series, yet each edition needed its own character.',
    },
    approach: {
      pl: 'Jeden system siatki, zmienne typografie i generatywne tła dla każdej nocy.',
      en: 'One grid system, variable typography and generative backdrops for each night.',
    },
    outcome: {
      pl: 'Seria 24 plakatów, druk wielkoformatowy, zasięg w social media +300%.',
      en: 'A 24-poster series, large-format print, +300% social reach.',
    },
    tech: ['Photoshop', 'Illustrator', 'Generative'],
  },
  {
    slug: 'pulse-campaign',
    category: 'advertising',
    year: 2025,
    client: 'Pulse (demo)',
    accent: '#ff4d9d',
    cover: PROJECT_IMAGES[9],
    gallery: [PROJECT_IMAGES[9], PROJECT_IMAGES[10], PROJECT_IMAGES[11]],
    title: { pl: 'Pulse — kampania', en: 'Pulse — campaign' },
    tagline: { pl: 'Kampania 360° dla aplikacji fitness', en: '360° campaign for a fitness app' },
    challenge: {
      pl: 'Za mała świadomość marki wśród młodych użytkowników.',
      en: 'Low brand awareness among younger users.',
    },
    approach: {
      pl: 'Odważna typografia, motion assets i spójny język wizualny na OOH, social i wideo.',
      en: 'Bold type, motion assets and a consistent visual language across OOH, social and video.',
    },
    outcome: {
      pl: 'Wzrost pobrań o 60% w kwartale kampanii.',
      en: 'A 60% install lift during the campaign quarter.',
    },
    tech: ['Art Direction', 'After Effects', 'Photoshop'],
  },
  {
    slug: 'verve-social',
    category: 'social',
    year: 2024,
    client: 'Verve (demo)',
    accent: '#7c5cff',
    cover: PROJECT_IMAGES[12],
    gallery: [PROJECT_IMAGES[12], PROJECT_IMAGES[13], PROJECT_IMAGES[14]],
    title: { pl: 'Verve — social media', en: 'Verve — social media' },
    tagline: { pl: 'System contentu dla marki modowej', en: 'Content system for a fashion brand' },
    challenge: {
      pl: 'Brak spójności między postami i niska engagement.',
      en: 'Inconsistent posts and low engagement.',
    },
    approach: {
      pl: 'Szablonowa biblioteka assetów, stały rytm i eksperymentalne formaty.',
      en: 'A templated asset library, a steady cadence and experimental formats.',
    },
    outcome: {
      pl: 'Engagement +85%, zaoszczędzony czas produkcji o połowę.',
      en: 'Engagement +85%, production time cut in half.',
    },
    tech: ['Figma', 'Photoshop', 'Motion'],
  },
  {
    slug: 'echo-digital-art',
    category: 'digital-art',
    year: 2026,
    client: 'Personal (demo)',
    accent: '#19e3b1',
    cover: PROJECT_IMAGES[15],
    gallery: [PROJECT_IMAGES[15], PROJECT_IMAGES[16], PROJECT_IMAGES[17]],
    title: { pl: 'Echo — sztuka cyfrowa', en: 'Echo — digital art' },
    tagline: { pl: 'Generatywne composercje i shader art', en: 'Generative compositions and shader art' },
    challenge: {
      pl: 'Poszukiwanie własnego języka wizualnego poza zleceniami komercyjnymi.',
      en: 'Finding a personal visual language beyond commercial briefs.',
    },
    approach: {
      pl: 'Eksperymenty z szumem, polami i Glsl w przeglądarce.',
      en: 'Experiments with noise, fields and GLSL in the browser.',
    },
    outcome: {
      pl: 'Seria 40 prac, wystawa online, sprzedaż edycji cyfrowych.',
      en: 'A 40-piece series, an online show, sold-out digital editions.',
    },
    tech: ['GLSL', 'Three.js', 'Creative coding'],
  },
  {
    slug: 'kinetic-motion',
    category: 'motion',
    year: 2025,
    client: 'Kinetic (demo)',
    accent: '#ff8a3d',
    cover: PROJECT_IMAGES[18],
    gallery: [PROJECT_IMAGES[18], PROJECT_IMAGES[19], PROJECT_IMAGES[20]],
    title: { pl: 'Kinetic — motion graphics', en: 'Kinetic — motion graphics' },
    tagline: { pl: 'Intro i tytuły dla serii wideo', en: 'Intro and titles for a video series' },
    challenge: {
      pl: 'Budżet i czas wymagały systemowego podejścia do animacji.',
      en: 'Budget and time demanded a systematic animation approach.',
    },
    approach: {
      pl: 'Szablony AE, spójna typografia ruchoma i modułowy sound design.',
      en: 'AE templates, consistent kinetic type and modular sound design.',
    },
    outcome: {
      pl: '12 odcinków w 4 tygodnie, stały język animacji.',
      en: '12 episodes in 4 weeks with a consistent animation language.',
    },
    tech: ['After Effects', 'Illustrator', 'Sound'],
  },
  {
    slug: 'terra-graphic',
    category: 'graphic',
    year: 2024,
    client: 'Terra (demo)',
    accent: '#3ddc97',
    cover: PROJECT_IMAGES[21],
    gallery: [PROJECT_IMAGES[21], PROJECT_IMAGES[22], PROJECT_IMAGES[23]],
    title: { pl: 'Terra — grafika użytkowa', en: 'Terra — graphic design' },
    tagline: { pl: 'System drukowany dla marki spożywczej', en: 'Print system for a food brand' },
    challenge: {
      pl: 'Rozproszone opakowania i brak hierarchii na półce.',
      en: 'Scattered packaging and no shelf hierarchy.',
    },
    approach: {
      pl: 'Silna siatka, ikonografia i ciepła paleta budująca zaufanie.',
      en: 'A strong grid, iconography and a warm, trust-building palette.',
    },
    outcome: {
      pl: 'Wyraźniejsza obecność na półce i lepsza rozpoznawalność linii.',
      en: 'A clearer shelf presence and stronger line recognition.',
    },
    tech: ['Illustrator', 'InDesign', 'Print'],
  },
  {
    slug: 'horizon-brand',
    category: 'branding',
    year: 2026,
    client: 'Horizon (demo)',
    accent: '#4dd0ff',
    cover: PROJECT_IMAGES[24],
    gallery: [PROJECT_IMAGES[24], PROJECT_IMAGES[25], PROJECT_IMAGES[0]],
    title: { pl: 'Horizon — identyfikacja', en: 'Horizon — identity' },
    tagline: { pl: 'Marka dla startupu klimatycznego', en: 'Brand for a climate startup' },
    challenge: {
      pl: 'Złożona technologia wymagająca przystępnego przekazu.',
      en: 'Complex technology needing an approachable message.',
    },
    approach: {
      pl: 'Czysta typografia, zielono-błękitna paleta i żywa ikonografia.',
      en: 'Clean type, a green-blue palette and lively iconography.',
    },
    outcome: {
      pl: 'Fundraising ułatwiony dzięki spójnej narracji wizualnej.',
      en: 'Fundraising eased by a coherent visual narrative.',
    },
    tech: ['Figma', 'Illustrator', 'Guidelines'],
  },
  {
    slug: 'lumen-web',
    category: 'websites',
    year: 2026,
    client: 'Lumen (demo)',
    accent: '#b388ff',
    cover: PROJECT_IMAGES[1],
    gallery: [PROJECT_IMAGES[1], PROJECT_IMAGES[3], PROJECT_IMAGES[5]],
    title: { pl: 'Lumen — strona www', en: 'Lumen — website' },
    tagline: { pl: 'Portfolio dla fotografa z dużymi obrazami', en: 'Portfolio for a photographer with big imagery' },
    challenge: {
      pl: 'Zdjęcia musiały dominować, a strona być błyskawiczna.',
      en: 'The photos had to dominate while the site stayed lightning-fast.',
    },
    approach: {
      pl: 'Lazy loading, pełnoekranowe galerie i minimalna nawigacja.',
      en: 'Lazy loading, full-screen galleries and minimal navigation.',
    },
    outcome: {
      pl: 'Strona 0.8s do interakcji, zachwyt nad jakością obrazu.',
      en: '0.8s to interactive, praise for image quality.',
    },
    tech: ['Astro', 'View Transitions', 'CSS'],
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
