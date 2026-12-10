// ── MY AI UNIVERSE — Prompt Engine + external generator adapters ─────────────
// The engine assembles a complete prompt from structured selections so users
// never have to write long prompts from scratch. Each adapter formats the
// prompt for a specific generator's conventions. Adapters prepare export
// packages for manual use — they do NOT bypass other platforms' limits.

import type { Character, World, StylePreset, FrameSelection } from '../types';

export interface BuiltPrompt { prompt: string; negativePrompt: string; }

export function characterBlock(c?: Character): string {
  if (!c) return '';
  const d = c.dna;
  const parts = [
    `${c.name} — ${d.description}`,
    `Face: ${d.faceIdentity}. Features: ${d.facialFeatures}.`,
    `Hair: ${d.hair}. Eyes: ${d.eyes}.`,
    `Body: ${d.bodyType}, ${d.heightProportions}. Skin: ${d.skinAppearance}.`,
    d.tattoos ? `Tattoos: ${d.tattoos}.` : '',
    d.scars ? `Scars: ${d.scars}.` : '',
    `Outfit: ${d.clothing}. Palette: ${d.colorPalette}.`,
  ].filter(Boolean);
  return parts.join(' ');
}

export function worldBlock(w?: World): string {
  if (!w) return '';
  return `${w.name} (${w.category}). ${w.description} Key elements to preserve: ${w.keyElements}.`;
}

export class PromptEngine {
  static build(sel: FrameSelection, character?: Character, world?: World, style?: StylePreset): BuiltPrompt {
    const chunks: string[] = [];
    const cb = characterBlock(character);
    if (cb) chunks.push(cb);
    const wb = worldBlock(world);
    if (wb) chunks.push(wb);
    if (sel.scenario) chunks.push(`Scene: ${sel.scenario}.`);
    if (sel.clothing) chunks.push(`Wearing: ${sel.clothing}.`);
    if (sel.action) chunks.push(`Action: ${sel.action}.`);
    chunks.push(`Camera: ${sel.camera} shot, ${sel.cameraDistance} distance.`);
    chunks.push(`Lighting: ${sel.lighting}. Weather: ${sel.weather}. Time: ${sel.timeOfDay}.`);
    if (style) chunks.push(`Style: ${style.name} — ${style.promptSuffix}.`);
    chunks.push(`Aspect ratio: ${sel.aspectRatio}.`);
    const negative = [
      character?.dna.negativePrompts || '',
      style?.negativeSuffix || '',
      'low quality, watermark, text',
    ].filter(Boolean).join('; ');
    return { prompt: chunks.join(' '), negativePrompt: negative };
  }

  static referenceSheet(c: Character, style?: StylePreset): BuiltPrompt {
    const prompt = [
      `Character reference sheet for ${c.name}, multiple views (front, side, back, close-up portrait), consistent identity.`,
      characterBlock(c),
      style ? `Style: ${style.name} — ${style.promptSuffix}.` : '',
      'Clean neutral background, studio lighting, turnaround layout, high detail.',
    ].filter(Boolean).join(' ');
    return { prompt, negativePrompt: c.dna.negativePrompts || 'inconsistent face, different person' };
  }
}

// ── External generator adapters ──────────────────────────────────────────────
export interface AIAdapter {
  id: string;
  name: string;
  url: string;
  kind: 'image' | 'video';
  format(b: BuiltPrompt, sel?: FrameSelection): string;
  tips: string;
}

export const AI_ADAPTERS: AIAdapter[] = [
  {
    id: 'google-flow', name: 'Google Flow', url: 'https://labs.google/flow', kind: 'video',
    format: (b, sel) => `FLOW PROMPT (video)\n${b.prompt}\nCamera movement: ${sel?.camera === 'Tracking Shot' ? 'slow tracking dolly' : 'subtle cinematic push-in'}.\nDuration: 8s. Motion: natural, physics-based.\nNegative: ${b.negativePrompt}`,
    tips: 'Flow works best with a clear subject + camera movement. Paste, then add reference images in the Flow UI.',
  },
  {
    id: 'dreamina', name: 'Dreamina', url: 'https://dreamina.capcut.com', kind: 'image',
    format: (b) => `${b.prompt}\n\nNegative prompt: ${b.negativePrompt}`,
    tips: 'Dreamina accepts a single combined prompt. Use its "Reference" upload for character images.',
  },
  {
    id: 'kling', name: 'Kling', url: 'https://klingai.com', kind: 'video',
    format: (b, sel) => `KLING VIDEO PROMPT\nSubject: ${b.prompt}\nMotion: ${sel?.action || 'walking'} — smooth, realistic movement.\nCamera: ${sel?.camera || 'Cinematic'}.\nNegative: ${b.negativePrompt}`,
    tips: 'Kling separates subject and motion. Keep the subject block stable for character consistency.',
  },
  {
    id: 'runway', name: 'Runway', url: 'https://runwayml.com', kind: 'video',
    format: (b, sel) => `${b.prompt}\n\nCamera: ${sel?.camera || 'static'}.\nMotion intensity: medium.\nNegative: ${b.negativePrompt}`,
    tips: 'Runway Gen models respond well to explicit camera verbs ("dolly in", "orbit").',
  },
  {
    id: 'flux', name: 'FLUX', url: 'https://flux1.ai', kind: 'image',
    format: (b) => `${b.prompt}\n\nGuidance: 3.5 | Steps: 28\nNegative: ${b.negativePrompt}`,
    tips: 'FLUX (incl. ComfyUI nodes) likes natural-language prompts; negative weight is low — keep it short.',
  },
  {
    id: 'imagen', name: 'Imagen', url: 'https://deepmind.google/technologies/imagen-3', kind: 'image',
    format: (b) => `${b.prompt}\n\nAvoid: ${b.negativePrompt}`,
    tips: 'Imagen uses an "avoid" list instead of a classic negative prompt.',
  },
  {
    id: 'comfyui', name: 'ComfyUI', url: 'https://github.com/comfyanonymous/ComfyUI', kind: 'image',
    format: (b) => `POSITIVE:\n${b.prompt}\n\nNEGATIVE:\n${b.negativePrompt}\n\nSeed: random | CFG: 7 | Sampler: euler_ancestral`,
    tips: 'ComfyUI: paste into separate Positive/Negative nodes. Pair with IP-Adapter / InstantID for face consistency.',
  },
];

export function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  }
}
