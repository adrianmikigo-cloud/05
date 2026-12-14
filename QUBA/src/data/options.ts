// Option metadata for the 8 layouts / 8 styles / 8 themes used by the
// Creative Settings panel and the inline pre-paint script.
export interface Option {
  id: string;
  label: { pl: string; en: string };
  sw: string; // swatch background (css)
}

export const LAYOUTS: Option[] = [
  { id: 'editorial', label: { pl: 'Editorial Grid', en: 'Editorial Grid' }, sw: 'linear-gradient(135deg,#888,#ddd)' },
  { id: 'cinematic', label: { pl: 'Cinematic', en: 'Cinematic' }, sw: 'linear-gradient(135deg,#111,#444)' },
  { id: 'minimal', label: { pl: 'Minimal Luxury', en: 'Minimal Luxury' }, sw: 'linear-gradient(135deg,#fafafa,#ccc)' },
  { id: 'brutalist', label: { pl: 'Brutalist', en: 'Brutalist' }, sw: 'linear-gradient(135deg,#000,#fff)' },
  { id: 'immersive', label: { pl: '3D Immersive', en: '3D Immersive' }, sw: 'linear-gradient(135deg,#6cf,#36e)' },
  { id: 'masonry', label: { pl: 'Masonry', en: 'Masonry' }, sw: 'conic-gradient(#888 0 25%,#bbb 0 50%,#666 0 75%,#aaa 0)' },
  { id: 'dark-exp', label: { pl: 'Dark Experimental', en: 'Dark Experimental' }, sw: 'linear-gradient(135deg,#1a0033,#ff2bd6)' },
  { id: 'agency', label: { pl: 'Modern Agency', en: 'Modern Agency' }, sw: 'linear-gradient(135deg,#3d7bff,#18e0ff)' },
];

export const STYLES: Option[] = [
  { id: 'swiss', label: { pl: 'Swiss Modernism', en: 'Swiss Modernism' }, sw: 'linear-gradient(135deg,#fff,#bbb)' },
  { id: 'neo-brutalism', label: { pl: 'Neo-Brutalism', en: 'Neo-Brutalism' }, sw: 'linear-gradient(135deg,#fff,#000)' },
  { id: 'editorial-luxury', label: { pl: 'Editorial Luxury', en: 'Editorial Luxury' }, sw: 'linear-gradient(135deg,#f4e9d8,#b3421f)' },
  { id: 'cyber', label: { pl: 'Cyber Digital', en: 'Cyber Digital' }, sw: 'linear-gradient(135deg,#ff2bd6,#18e0ff)' },
  { id: 'glass', label: { pl: 'Futuristic Glass', en: 'Futuristic Glass' }, sw: 'linear-gradient(135deg,rgba(120,200,255,.6),rgba(255,120,220,.6))' },
  { id: 'organic', label: { pl: 'Organic Creative', en: 'Organic Creative' }, sw: 'linear-gradient(135deg,#ffd9a0,#9be7c4)' },
  { id: 'experimental-type', label: { pl: 'Experimental Type', en: 'Experimental Type' }, sw: 'linear-gradient(135deg,#111,#eee)' },
  { id: 'cinematic-ad', label: { pl: 'Cinematic Art', en: 'Cinematic Art' }, sw: 'linear-gradient(135deg,#0a0a0a,#3a3a3a)' },
];

export const THEMES: Option[] = [
  { id: 'obsidian', label: { pl: 'Obsidian', en: 'Obsidian' }, sw: 'linear-gradient(135deg,#0b0b0d,#f5f5f7)' },
  { id: 'electric-blue', label: { pl: 'Electric Blue', en: 'Electric Blue' }, sw: 'linear-gradient(135deg,#060b18,#3d7bff)' },
  { id: 'acid-lime', label: { pl: 'Acid Lime', en: 'Acid Lime' }, sw: 'linear-gradient(135deg,#0a0c07,#c6ff2e)' },
  { id: 'purple-haze', label: { pl: 'Purple Haze', en: 'Purple Haze' }, sw: 'linear-gradient(135deg,#0d0913,#b388ff)' },
  { id: 'warm-editorial', label: { pl: 'Warm Editorial', en: 'Warm Editorial' }, sw: 'linear-gradient(135deg,#f3ece1,#b3421f)' },
  { id: 'cyber-neon', label: { pl: 'Cyber Neon', en: 'Cyber Neon' }, sw: 'linear-gradient(135deg,#07050a,#ff2bd6)' },
  { id: 'pure-minimal', label: { pl: 'Pure Minimal', en: 'Pure Minimal' }, sw: 'linear-gradient(135deg,#fbfbfc,#14151a)' },
  { id: 'sunset', label: { pl: 'Sunset Gradient', en: 'Sunset Gradient' }, sw: 'linear-gradient(135deg,#ffb13d,#b13dff)' },
];

export const DEFAULTS = {
  layout: 'editorial',
  style: 'swiss',
  theme: 'obsidian',
  anim: 'standard',
  cursor: true,
  intensity: 1,
};

export const ANIM_MODES = ['standard', 'advanced', 'reduced'] as const;
