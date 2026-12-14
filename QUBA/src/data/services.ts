// 12 services with bilingual copy and a simple inline SVG glyph id.
export interface Service {
  id: string;
  icon: string; // svg symbol id used in Services component
  title: { pl: string; en: string };
  desc: { pl: string; en: string };
  tags: string[];
}

export const services: Service[] = [
  {
    id: 'brand',
    icon: 'icon-brand',
    title: { pl: 'Brand Identity', en: 'Brand Identity' },
    desc: {
      pl: 'Systemy marki od logo po pełną księgę znaku — spójne i skalowalne.',
      en: 'Brand systems from logo to full guidelines — coherent and scalable.',
    },
    tags: ['Logo', 'System', 'Guidelines'],
  },
  {
    id: 'logo',
    icon: 'icon-logo',
    title: { pl: 'Logo Design', en: 'Logo Design' },
    desc: {
      pl: 'Znaki, które zapamiętujesz — od sketchingu po wektor.',
      en: 'Marks you remember — from sketch to vector.',
    },
    tags: ['Mark', 'Grid', 'Vector'],
  },
  {
    id: 'graphic',
    icon: 'icon-graphic',
    title: { pl: 'Graphic Design', en: 'Graphic Design' },
    desc: {
      pl: 'Druk, packaging i materiały, w których dbałość o detal jest widoczna.',
      en: 'Print, packaging and collateral where the care for detail shows.',
    },
    tags: ['Print', 'Editorial', 'Packaging'],
  },
  {
    id: 'web',
    icon: 'icon-web',
    title: { pl: 'Web Design', en: 'Web Design' },
    desc: {
      pl: 'Interfejsy i strony, które wyglądają i działają nowocześnie.',
      en: 'Interfaces and sites that look and work modern.',
    },
    tags: ['UI', 'Layout', 'Responsive'],
  },
  {
    id: 'dev',
    icon: 'icon-dev',
    title: { pl: 'Website Development', en: 'Website Development' },
    desc: {
      pl: 'Szybkie strony na Astro i nowoczesnym front-endzie.',
      en: 'Fast sites on Astro and modern front-end.',
    },
    tags: ['Astro', 'HTML', 'CSS'],
  },
  {
    id: 'uiux',
    icon: 'icon-uiux',
    title: { pl: 'UI/UX Design', en: 'UI/UX Design' },
    desc: {
      pl: 'Projektowanie produktów cyfrowych od researchu po prototyp.',
      en: 'Digital product design from research to prototype.',
    },
    tags: ['Research', 'Wireframe', 'Prototype'],
  },
  {
    id: 'motion',
    icon: 'icon-motion',
    title: { pl: 'Motion Design', en: 'Motion Design' },
    desc: {
      pl: 'Animacje, które nadają markom rytm i życie.',
      en: 'Animations that give brands rhythm and life.',
    },
    tags: ['After Effects', 'Lottie', 'Intro'],
  },
  {
    id: '2d',
    icon: 'icon-2d',
    title: { pl: '2D Animation', en: '2D Animation' },
    desc: {
      pl: 'Tłumaczone na ruch ilustracje i explainery.',
      en: 'Illustrations and explainers brought to motion.',
    },
    tags: ['Frame-by-frame', 'Rig', 'Explainers'],
  },
  {
    id: 'social',
    icon: 'icon-social',
    title: { pl: 'Social Media Design', en: 'Social Media Design' },
    desc: {
      pl: 'Systemy contentu, które budują zaangażowanie.',
      en: 'Content systems that build engagement.',
    },
    tags: ['Templates', 'Reels', 'Stories'],
  },
  {
    id: 'ad',
    icon: 'icon-ad',
    title: { pl: 'Advertising Campaigns', en: 'Advertising Campaigns' },
    desc: {
      pl: 'Kampanie 360° spójne na OOH, social i wideo.',
      en: '360° campaigns coherent across OOH, social and video.',
    },
    tags: ['OOH', 'Video', 'Art Direction'],
  },
  {
    id: 'art',
    icon: 'icon-art',
    title: { pl: 'Art Direction', en: 'Art Direction' },
    desc: {
      pl: 'Spójna wizja kreatywna dla marek i projektów.',
      en: 'A coherent creative vision for brands and projects.',
    },
    tags: ['Vision', 'Mood', 'Direction'],
  },
  {
    id: 'experience',
    icon: 'icon-exp',
    title: { pl: 'Digital Experiences', en: 'Digital Experiences' },
    desc: {
      pl: 'Interaktywne, immersyjne przeżycia w przeglądarce.',
      en: 'Interactive, immersive experiences in the browser.',
    },
    tags: ['WebGL', 'Three.js', 'Interaction'],
  },
];
