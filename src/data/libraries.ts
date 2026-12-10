// ── MY AI UNIVERSE — static libraries (styles, cameras, themes, layouts) ────
import type { StylePreset, WorldCategory } from '../types';

export const BUILTIN_STYLES: StylePreset[] = [
  { id: 'photorealistic', ownerId: null, name: 'Photorealistic', promptSuffix: 'photorealistic, ultra detailed, 8k, natural skin texture, shot on ARRI Alexa', negativeSuffix: 'cartoon, illustration, CGI look', description: 'Real-world photographic look', builtin: true },
  { id: 'cinematic-hollywood', ownerId: null, name: 'Cinematic Hollywood', promptSuffix: 'cinematic Hollywood film still, anamorphic lens, dramatic color grading, shallow depth of field', negativeSuffix: 'flat lighting, amateur photo', description: 'Blockbuster movie frame', builtin: true },
  { id: 'arcane', ownerId: null, name: 'Arcane / Fortiche-inspired', promptSuffix: 'painterly 3D animation in the style of Arcane, expressive brush strokes, bold shapes, rich saturated colors', negativeSuffix: 'photorealistic, 3D render plastic look', description: 'Painterly stylized animation', builtin: true },
  { id: '3d-animation', ownerId: null, name: '3D Animation', promptSuffix: 'high-quality 3D animation render, Pixar-style, soft subsurface scattering, polished', negativeSuffix: '2D, sketch, low poly', description: 'Family-animation 3D', builtin: true },
  { id: 'anime', ownerId: null, name: 'Anime', promptSuffix: 'anime style, cel shading, clean line art, vibrant colors, studio quality', negativeSuffix: 'photorealistic, 3D', description: 'Japanese animation', builtin: true },
  { id: 'oil-painting', ownerId: null, name: 'Oil Painting', promptSuffix: 'classical oil painting, visible brush strokes, canvas texture, chiaroscuro lighting', negativeSuffix: 'digital, photo', description: 'Fine-art painting', builtin: true },
  { id: 'graphic-novel', ownerId: null, name: 'Graphic Novel', promptSuffix: 'graphic novel illustration, ink outlines, halftone shading, bold composition', negativeSuffix: 'photo, 3D', description: 'Comic-book ink style', builtin: true },
  { id: 'dark-fantasy', ownerId: null, name: 'Dark Fantasy', promptSuffix: 'dark fantasy concept art, moody atmosphere, gothic details, desaturated palette with accent colors', negativeSuffix: 'bright, cheerful, cute', description: 'Gothic dark fantasy', builtin: true },
];

export const CAMERAS = [
  'Close-up', 'Extreme Close-up', 'Medium Shot', 'Full Body', 'Wide Shot',
  'Extreme Wide Shot', 'POV', 'Aerial', 'Low Angle', 'Tracking Shot',
];

export const CAMERA_DISTANCES = ['Intimate', 'Near', 'Standard', 'Far', 'Epic'];

export const WEATHERS = ['Clear', 'Rain', 'Snow', 'Fog', 'Storm', 'Golden Dust', 'Neon Haze'];
export const TIMES = ['Dawn', 'Morning', 'Noon', 'Golden Hour', 'Dusk', 'Night', 'Midnight'];
export const LIGHTINGS = ['Natural', 'Neon', 'Moonlight', 'Candlelight', 'Studio', 'Dramatic Rim', 'Soft Diffused', 'Harsh Flash'];
export const CLOTHINGS = ['Black Coat', 'Streetwear', 'Formal Suit', 'Sci-Fi Armor', 'Fantasy Robe', 'Casual', 'Cyberpunk Jacket', 'Vintage 80s', 'Uniform', 'Custom'];
export const ACTIONS = ['Walking', 'Standing', 'Running', 'Sitting', 'Looking at Camera', 'Fighting Stance', 'Dancing', 'Reading', 'Driving', 'Hero Pose', 'Custom'];
export const ASPECTS = ['16:9', '9:16', '1:1', '4:5', '2.39:1', '3:2'];

export const WORLD_CATEGORIES: WorldCategory[] = [
  'Real Cities', 'Fantasy Worlds', 'Cyberpunk Cities', 'Historical Locations',
  'Nature', 'Architecture', 'Interior', 'Sci-Fi', 'Post-Apocalyptic',
];

export interface ThemeDef { id: string; name: string; swatch: string; }
export const THEMES: ThemeDef[] = [
  { id: 'midnight-black', name: 'Midnight Black', swatch: '#0a0a0f' },
  { id: 'graphite', name: 'Graphite', swatch: '#26262b' },
  { id: 'dark-purple', name: 'Dark Purple', swatch: '#1c1030' },
  { id: 'cyber-neon', name: 'Cyber Neon', swatch: '#04121f' },
  { id: 'deep-blue', name: 'Deep Blue', swatch: '#0a1a33' },
  { id: 'warm-cinematic', name: 'Warm Cinematic', swatch: '#241812' },
  { id: 'light-minimal', name: 'Light Minimal', swatch: '#f4f4f2' },
  { id: 'arctic-silver', name: 'Arctic Silver', swatch: '#dfe6ec' },
];

export interface LayoutDef { id: string; name: string; description: string; }
export const LAYOUTS: LayoutDef[] = [
  { id: 'minimal-studio', name: 'Minimal Studio', description: 'Clean single column, generous whitespace' },
  { id: 'cinematic-dashboard', name: 'Cinematic Dashboard', description: 'Wide hero panels, film-strip feel' },
  { id: 'creative-workspace', name: 'Creative Workspace', description: 'Canvas-centric with side toolbars' },
  { id: 'professional-saas', name: 'Professional SaaS', description: 'Dense tables and structured cards' },
  { id: 'masonry-gallery', name: 'Masonry Gallery', description: 'Pinterest-style image grid' },
  { id: 'split-screen-studio', name: 'Split Screen Studio', description: 'Two-pane editor layout' },
  { id: 'command-center', name: 'Command Center', description: 'Multi-panel mission control' },
  { id: 'immersive-fullscreen', name: 'Immersive Fullscreen', description: 'Edge-to-edge media, minimal chrome' },
];

export const PROVIDERS = [
  { id: 'google-flow', name: 'Google Flow', url: 'https://labs.google/flow', kind: 'video' as const },
  { id: 'dreamina', name: 'Dreamina', url: 'https://dreamina.capcut.com', kind: 'image' as const },
  { id: 'kling', name: 'Kling', url: 'https://klingai.com', kind: 'video' as const },
  { id: 'runway', name: 'Runway', url: 'https://runwayml.com', kind: 'video' as const },
  { id: 'flux', name: 'FLUX', url: 'https://flux1.ai', kind: 'image' as const },
  { id: 'imagen', name: 'Imagen', url: 'https://deepmind.google/technologies/imagen-3', kind: 'image' as const },
  { id: 'comfyui', name: 'ComfyUI', url: 'https://github.com/comfyanonymous/ComfyUI', kind: 'image' as const },
];
