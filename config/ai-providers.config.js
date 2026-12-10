// External generator adapters (prompt export only — no API bypassing).
// See src/services/prompt.ts for the adapter implementations.
export const aiProviders = [
  { id: 'google-flow', name: 'Google Flow', url: 'https://labs.google/flow', kind: 'video' },
  { id: 'dreamina', name: 'Dreamina', url: 'https://dreamina.capcut.com', kind: 'image' },
  { id: 'kling', name: 'Kling', url: 'https://klingai.com', kind: 'video' },
  { id: 'runway', name: 'Runway', url: 'https://runwayml.com', kind: 'video' },
  { id: 'flux', name: 'FLUX', url: 'https://flux1.ai', kind: 'image' },
  { id: 'imagen', name: 'Imagen', url: 'https://deepmind.google/technologies/imagen-3', kind: 'image' },
  { id: 'comfyui', name: 'ComfyUI', url: 'https://github.com/comfyanonymous/ComfyUI', kind: 'image' },
];
