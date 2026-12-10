// ── MY AI UNIVERSE — domain types ────────────────────────────────────────────

export interface User {
  id: string; // UUID
  email: string;
  name: string;
  passwordHash: string;
  avatar?: string;
  createdAt: string;
  role: 'user' | 'admin';
}

export type CharacterStatus = 'draft' | 'approved' | 'locked' | 'archived';

export interface CharacterDNA {
  faceIdentity: string;
  facialFeatures: string;
  hair: string;
  eyes: string;
  bodyType: string;
  heightProportions: string;
  skinAppearance: string;
  tattoos: string;
  scars: string;
  clothing: string;
  visualStyle: string;
  colorPalette: string;
  negativePrompts: string;
  description: string;
}

export interface Character {
  id: string;
  ownerId: string;
  name: string;
  status: CharacterStatus;
  dna: CharacterDNA;
  referenceImages: string[]; // data URLs (demo) / storage URLs (prod)
  versions: CharacterVersion[];
  favorite: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CharacterVersion {
  id: string;
  label: string;
  dna: CharacterDNA;
  createdAt: string;
}

export type WorldCategory =
  | 'Real Cities' | 'Fantasy Worlds' | 'Cyberpunk Cities' | 'Historical Locations'
  | 'Nature' | 'Architecture' | 'Interior' | 'Sci-Fi' | 'Post-Apocalyptic';

export interface World {
  id: string;
  ownerId: string;
  name: string;
  category: WorldCategory;
  description: string;
  keyElements: string; // characteristic elements to preserve during transformation
  images: string[];
  favorite: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StylePreset {
  id: string;
  ownerId: string | null; // null = built-in library
  name: string;
  promptSuffix: string;
  negativeSuffix: string;
  description: string;
  builtin?: boolean;
}

export interface FrameSelection {
  characterId?: string;
  worldId?: string;
  scenario: string;
  clothing: string;
  action: string;
  camera: string;
  cameraDistance: string;
  lighting: string;
  weather: string;
  timeOfDay: string;
  styleId?: string;
  aspectRatio: string;
  count: number; // 1 | 4 | 8 | 16
}

export interface GeneratedFrame {
  id: string;
  ownerId: string;
  selection: FrameSelection;
  prompt: string;
  negativePrompt: string;
  index: number;
  createdAt: string;
}

export interface ScenePreset {
  id: string;
  ownerId: string;
  name: string;
  selection: FrameSelection;
  createdAt: string;
}

export interface StoryScene {
  id: string;
  title: string;
  description: string;
  dialogue: string;
  prompt?: string;
}

export interface Episode {
  id: string;
  title: string;
  scenes: StoryScene[];
}

export interface Story {
  id: string;
  ownerId: string;
  title: string;
  logline: string;
  genre: string;
  episodes: Episode[];
  createdAt: string;
  updatedAt: string;
}

export interface PromptRecord {
  id: string;
  ownerId: string;
  provider: string;
  title: string;
  prompt: string;
  negativePrompt?: string;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  ownerId: string;
  kind: 'Characters' | 'Character References' | 'Locations' | 'Worlds' | 'Generated Images' | 'Frames' | 'Storyboards' | 'Videos' | 'Prompts' | 'Projects';
  title: string;
  image?: string;
  refId?: string;
  tags: string[];
  favorite: boolean;
  archived: boolean;
  createdAt: string;
}

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  characterIds: string[];
  worldIds: string[];
  storyIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Preferences {
  theme: string;
  layout: string;
  defaultStyleId?: string;
  defaultProvider: string;
}

export interface UserData {
  characters: Character[];
  worlds: World[];
  styles: StylePreset[];
  frames: GeneratedFrame[];
  scenePresets: ScenePreset[];
  stories: Story[];
  prompts: PromptRecord[];
  gallery: GalleryItem[];
  projects: Project[];
  preferences: Preferences;
}

export type Page =
  | 'dashboard' | 'characters' | 'worlds' | 'styles' | 'frames'
  | 'scene' | 'stories' | 'aihub' | 'gallery' | 'projects' | 'settings';
