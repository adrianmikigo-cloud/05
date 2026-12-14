export interface Skill {
  name: string;
  level: number; // 0..100
  group: 'tools' | 'craft';
}

export const tools: Skill[] = [
  { name: 'Photoshop', level: 95, group: 'tools' },
  { name: 'Illustrator', level: 96, group: 'tools' },
  { name: 'After Effects', level: 90, group: 'tools' },
  { name: 'Figma', level: 94, group: 'tools' },
  { name: 'Blender', level: 78, group: 'tools' },
  { name: 'InDesign', level: 88, group: 'tools' },
];

export const craft: Skill[] = [
  { name: 'HTML', level: 95, group: 'craft' },
  { name: 'CSS', level: 97, group: 'craft' },
  { name: 'JavaScript', level: 90, group: 'craft' },
  { name: 'Astro', level: 92, group: 'craft' },
  { name: 'GSAP', level: 86, group: 'craft' },
  { name: 'Three.js', level: 74, group: 'craft' },
];
