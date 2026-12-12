// Offline template generators.
//
// These are combinatorial text builders: the user picks a template, the studio
// assembles a prompt or an outline from stored data plus a seeded variation.
// Nothing here talks to a network and nothing is presented as AI output —
// every piece is labelled "template-generated" in the UI.

import { pick, rng, shuffle, titleCase } from './utils.js';

export const STORY_TEMPLATES = {
  'unexpected-twist': {
    name: 'Unexpected Twist',
    shape: ['hook', 'situation', 'motivation', 'complication', 'escalation', 'twist', 'punchline'],
    beats: {
      hook: ['{HERO} finds a {OBJECT} that looks completely ordinary.', '{HERO} wakes up certain today will be a normal day.', '{HERO} is showing off a {OBJECT} that nobody asked to see.'],
      situation: ['The plan is simple: {GOAL}. Nothing else matters.', 'Everyone agrees the job will take exactly one afternoon.', '{SIDEKICK} has already made a list of things that could go wrong.'],
      motivation: ['{HERO} needs this because {STAKES}.', 'Winning means {STAKES}. Losing means explaining it to {AUTHORITY}.', '{HERO} promises {SIDEKICK} that this time nothing will explode.'],
      complication: ['{RIVAL} appears with the same {OBJECT} and a much better plan.', 'The {LOCATION} is closed, and the only key belongs to {RIVAL}.', '{SIDEKICK} accidentally reveals the plan to everyone nearby.'],
      escalation: ['The plan grows to three steps and an unreasonable amount of tape.', '{GOAL} is now being attempted in front of the whole town.', '{HERO} improvises using a {PROP}, a ladder and pure confidence.'],
      twist: ['The {OBJECT} was never the prize — {RIVAL} wanted the box it came in.', '{GOAL} succeeds, but {HERO} forgot they were supposed to be hiding.', 'The {OBJECT} speaks, and it has opinions.'],
      punchline: ['Everyone learns a lesson. Everyone forgets it by the next scene.', '{HERO} gets exactly what they wanted, which is the problem.', 'The camera pulls back. It is now a tourism ad for {LOCATION}.'],
    },
  },
  'quiet-disaster': {
    name: 'Quiet Disaster',
    shape: ['hook', 'situation', 'motivation', 'complication', 'escalation', 'punchline'],
    beats: {
      hook: ['{HERO} has prepared a small, perfect thing in the {LOCATION}.', 'It is a peaceful morning, which is the first warning sign.', '{HERO} is finally organised for once.'],
      situation: ['Somebody knocks. The small perfect thing is now at risk.', 'The neighbours want to be helpful, in the worst way.', '{SIDEKICK} arrives early, with equipment.'],
      motivation: ['{HERO} only wants everyone to sit down and be quiet.', 'If this is ruined, {HERO} has promised to move out.', '{HERO} wants {SIDEKICK} to take one afternoon off.'],
      complication: ['A {OBJECT} rolls under the {LOCATION} and everything follows it.', 'The {PROP} does not work the way the instructions hoped.', '{RIVAL} keeps calling to "help".'],
      escalation: ['Furniture is moved, then piled, then used as scaffolding.', 'The {LOCATION} becomes a temporary workshop for {GOAL}.', 'Someone suggests calling the fire brigade, and someone else agrees.'],
      punchline: ['They sit down at last. It is slightly burnt. It is perfect.', 'The neighbours bring leftovers. Nobody mentions the {OBJECT}.', '{HERO} silently adds "buy a new {PROP}" to the list.'],
    },
  },
  'three-tries': {
    name: 'Three Tries',
    shape: ['hook', 'situation', 'complication', 'escalation', 'twist', 'punchline'],
    beats: {
      hook: ['{HERO} is given one day and three tries to {GOAL}.', '{HERO} is certain {GOAL} is easy. {SIDEKICK} is certain it is not.', '{GOAL} is announced at a {LOCATION} meeting, and everyone looks at {HERO}.'],
      situation: ['Attempt one: a simple, elegant approach.', 'Attempt one uses a {PROP} and takes eleven seconds.'],
      complication: ['Attempt two needs {RIVAL} to lend a {OBJECT}.', 'Attempt two is off to a great start when it catches fire.', 'Attempt three is technically a duplicate of attempt one.'],
      escalation: ['Everything is now on wheels, including the goal.', 'A crowd gathers. Somebody has brought snacks.', '{HERO} begins speaking in slogans.'],
      twist: ['{SIDEKICK} quietly succeeds while {HERO} is busy narrating.', 'The {OBJECT} turns out to be the solution, not the {PROP}.', 'Nobody notices that the goal moved to the {LOCATION}.'],
      punchline: ['{HERO} takes the credit and immediately loses it.', '{SIDEKICK} writes it down. It will be needed later.', 'The credits roll over a very slow pull away from the mess.'],
    },
  },
};

export const BEAT_KEYS = ['hook', 'situation', 'motivation', 'complication', 'escalation', 'twist', 'punchline', 'postCredits'];

export const BEAT_LABEL = {
  hook: 'Hook', situation: 'Situation', motivation: 'Motivation', complication: 'Complication',
  escalation: 'Escalation', twist: 'Twist', punchline: 'Punchline', postCredits: 'Post-credits',
};

/**
 * Build a beat sheet from a template and the project's own nouns.
 * Same seed + same inputs = same story. Only uses names the user has stored.
 */
export function buildStoryOutline({ templateId, seed, hero, sidekick, rival, location, object, prop, goal, stakes, authority }) {
  const template = STORY_TEMPLATES[templateId] ?? STORY_TEMPLATES['unexpected-twist'];
  const random = rng(seed);
  const values = {
    HERO: hero || 'the hero',
    SIDEKICK: sidekick || 'the sidekick',
    RIVAL: rival || 'the rival',
    LOCATION: location || 'the location',
    OBJECT: object || 'the object',
    PROP: prop || 'the prop',
    GOAL: goal || 'win the day',
    STAKES: stakes || 'everything is on the line',
    AUTHORITY: authority || 'the boss',
  };
  const outline = {};
  for (const beat of template.shape) {
    const choices = template.beats[beat] ?? [];
    if (!choices.length) continue;
    outline[beat] = pick(random, choices).replace(/\{(\w+)\}/g, (m, key) => values[key] ?? m);
  }
  return { outline, templateName: template.name, values };
}

/** Turn a beat sheet into a readable linear script outline. */
export function outlineToText(outline, { title = 'Story', logline = '' } = {}) {
  const lines = [`TITLE: ${title}`];
  if (logline) lines.push(`LOGLINE: ${logline}`, '');
  for (const key of BEAT_KEYS) {
    if (!outline?.[key]) continue;
    lines.push(`${BEAT_LABEL[key].toUpperCase()}`, outline[key], '');
  }
  return lines.join('\n');
}

/* ------------------------------------------------------------ scene beats --- */

export const SCENE_BEAT_TEMPLATES = {
  'meet-and-greet': {
    name: 'Meet and Greet',
    beats: ['Characters are introduced doing their normal job.', 'A small problem interrupts the routine.', 'The problem turns out to be someone arriving.', 'Introductions go badly, then well.'],
  },
  'plot-ignites': {
    name: 'The Plot Ignites',
    beats: ['Something is announced in the {LOCATION}.', 'The heroes react before thinking.', 'They commit out loud, in front of witnesses.', 'The plan is already going wrong.'],
  },
  'chase-and-slip': {
    name: 'Chase and Slip',
    beats: ['A {PROP} is grabbed and immediately dropped.', 'The chase goes through the {LOCATION} at speed.', 'Somebody takes a shortcut that is not a shortcut.', 'The chase ends in the least dramatic place possible.'],
  },
  'quiet-reveal': {
    name: 'Quiet Reveal',
    beats: ['The characters are doing something ordinary in silence.', 'One detail is wrong and only the audience sees it.', 'Someone explains it away convincingly.', 'The detail returns in the final beat.'],
  },
  'boss-fight': {
    name: 'Boss Confrontation',
    beats: ['The {RIVAL} arrives with an unfair advantage.', 'The heroes attempt the thing they cannot do.', 'The {RIVAL} is defeated by something small.', 'Everyone pretends it was the plan.'],
  },
  'heart-moment': {
    name: 'Heart Moment',
    beats: ['The characters are alone in the {LOCATION}.', 'One of them apologises, badly.', 'The apology is accepted, reluctantly.', 'They agree on something impossible.'],
  },
};

export const SCENE_PURPOSES = ['Establish', 'Escalate', 'Reveal', 'Complicate', 'Resolve', 'Button'];

/* ------------------------------------------------------------- animation --- */

export const MOTION_CATEGORIES = {
  Walk: ['Walk cycle', 'Run cycle', 'Sneak walk', 'March', 'Stomp'],
  Gesture: ['Wave', 'Point', 'Shrug', 'Cross arms', 'High five'],
  Face: ['Blink', 'Double take', 'Slow smile', 'Eyebrow raise', 'Gasp'],
  Interaction: ['Push', 'Pull', 'Lift', 'Throw', 'Catch'],
  Effects: ['Dust puff', 'Shake impulse', 'Dizzy swirl', 'Sparkle burst', 'Squash and stretch'],
  Camera: ['Push in', 'Pull out', 'Pan left', 'Pan right', 'Tilt up'],
};

export const ANIMATION_TEMPLATES = [
  { id: 'a-walk-cycle', name: 'Walk cycle, 2 s loop', category: 'Walk', frames: 48, notes: 'Contact, down, pass, up. Keep the head bob to 2 px so the rig stays stable.' },
  { id: 'a-run-cycle', name: 'Run cycle, 1 s loop', category: 'Walk', frames: 24, notes: 'Twelve frames per stride, exaggerated lean, dust puffs on the contact.' },
  { id: 'a-double-take', name: 'Double take, 20 frames', category: 'Face', frames: 20, notes: 'Head snaps away, hold eight frames, snap back wider. Big eyes on the return.' },
  { id: 'a-blink-hold', name: 'Blink and hold, 12 frames', category: 'Face', frames: 12, notes: 'Two-frame close, six-frame hold, three-frame open. Run it every four seconds.' },
  { id: 'a-reaction-pop', name: 'Reaction pop, 8 frames', category: 'Face', frames: 8, notes: 'Anticipation one frame, pop to extreme, settle over five frames.' },
  { id: 'a-squash-land', name: 'Squash and stretch landing, 16 frames', category: 'Effects', frames: 16, notes: 'Stretch on the way down, squash on contact, dust puff, recover.' },
  { id: 'a-push-in', name: 'Push in, 2 s', category: 'Camera', frames: 48, notes: 'Move 4 % closer per second. Keep the horizon stable.' },
  { id: 'a-pan-reveal', name: 'Pan reveal, 3 s', category: 'Camera', frames: 72, notes: 'Pan across the location and settle on the character. Lead the action by 6 frames.' },
];

export const LOOP_HINTS = {
  Walk: 'Close the loop: the last frame must match the first.',
  Effects: 'Break the loop deliberately so the effect does not read as a texture.',
  Camera: 'Cameras rarely loop — hold the final framing instead.',
};

/* -------------------------------------------------------------- dialogue --- */

export const DIALOGUE_TEMPLATES = {
  'intro-character': [
    '{NAME}: Okay, listen. I know what this looks like.',
    '{OTHER}: It looks like you are standing on the roof.',
    '{NAME}: That is one interpretation.',
  ],
  'explain-the-plan': [
    '{NAME}: Simple plan. We go in, we take the thing, we leave.',
    '{OTHER}: What about the dog?',
    '{NAME}: That is why it is not a simple plan.',
  ],
  'refuse-and-relent': [
    '{NAME}: No. Absolutely not. Not again.',
    '{OTHER}: Five minutes.',
    '{NAME}: ...Fine. Five minutes. Do not make me regret this.',
  ],
  'quiet-payoff': [
    '{OTHER}: You kept it?',
    '{NAME}: It was useful.',
    '{OTHER}: It is a rock.',
    '{NAME}: A useful rock.',
  ],
};

export const VOICE_PRESETS = [
  { id: 'warm-friend', name: 'Warm friend', pitch: 'medium', tone: 'warm, gentle, reassuring', accent: 'neutral', speed: 'normal', emotion: 'calm' },
  { id: 'fast-talker', name: 'Fast talker', pitch: 'high', tone: 'bright, quick, nervous', accent: 'neutral', speed: 'fast', emotion: 'excited' },
  { id: 'deadpan', name: 'Deadpan', pitch: 'low', tone: 'flat, dry, understated', accent: 'neutral', speed: 'slow', emotion: 'unimpressed' },
  { id: 'announcer', name: 'Announcer', pitch: 'low', tone: 'booming, theatrical', accent: 'neutral', speed: 'slow', emotion: 'dramatic' },
  { id: 'kid-energy', name: 'Kid energy', pitch: 'high', tone: 'bouncy, curious, loud', accent: 'neutral', speed: 'fast', emotion: 'delighted' },
  { id: 'gravelly', name: 'Gravelly veteran', pitch: 'low', tone: 'rough, patient, amused', accent: 'neutral', speed: 'slow', emotion: 'wry' },
];

export const ACCENTS = ['neutral', 'British', 'American South', 'New York', 'Irish', 'Scottish', 'Australian', 'German', 'French', 'Polish', 'Spanish', 'Canadian', 'Indian'];
export const PITCHES = ['very low', 'low', 'medium', 'high', 'very high'];
export const SPEEDS = ['very slow', 'slow', 'normal', 'fast', 'very fast'];

/* ---------------------------------------------------------------- prompts --- */

export function buildImagePrompt({ style, character, expression, action, location, lighting, camera, extra, negative, platform }) {
  const parts = [];
  if (style) parts.push(style);
  if (character) parts.push(character);
  if (expression) parts.push(expression);
  if (action) parts.push(action + ' (clear silhouette, readable at a glance)');
  if (location) parts.push(location);
  if (lighting) parts.push(`${lighting} lighting`);
  if (camera) parts.push(`${camera} shot`);
  if (extra) parts.push(extra);
  const negativeParts = (negative ?? '').trim();
  const suffix = negativeParts ? `\n\nNegative prompt: ${negativeParts}` : '';
  const platformNote = {
    'google-flow': 'Google Flow — paste the subject line first, keep the reference image attached.',
    dreamina: 'Dreamina — weight the style tokens first, keep the seed stable between frames.',
    general: '',
  }[platform] ?? '';
  return {
    prompt: parts.filter(Boolean).join('. ') + '.',
    negative: negativeParts,
    note: platformNote,
  };
}

export function buildAnimationPrompt({ shot, motionCategory, formula, fps, duration, startFrame, endFrame, continuity }) {
  const lines = [];
  lines.push(`Animate shot ${shot?.number ?? ''} at ${fps} fps, ${duration ?? 3} seconds.`);
  if (formula) lines.push(`Motion: ${formula}.`);
  if (motionCategory) lines.push(`Category: ${motionCategory}.`);
  if (startFrame) lines.push(`Start frame: ${startFrame}`);
  if (endFrame) lines.push(`End frame: ${endFrame}`);
  if (continuity) lines.push(`Continuity: ${continuity}`);
  return lines.join('\n');
}

/* ------------------------------------------------------------ QC helpers --- */

export const CONTINUITY_RULES = [
  { id: 'character-locked', label: 'Character design is approved and locked', check: (project, scene) => sceneCharacterDesigns(project, scene).every((c) => c.designApproved) },
  { id: 'location-set', label: 'Scene has a location', check: (project, scene) => Boolean(scene.locationId) },
  { id: 'dialogue-audio', label: 'Every dialogue line has a recorded clip', check: (project, scene) => (scene.shots ?? []).filter((s) => s.dialogue).every((s) => (scene.audio?.dialogue ?? []).some((l) => l.shotId === s.id && l.assetId)) },
  { id: 'image-approved', label: 'All key frames are approved', check: (project, scene) => (scene.shots ?? []).every((s) => s.approved || !s.imageAssetId) },
  { id: 'animation-prompt', label: 'Every shot has an animation prompt', check: (project, scene) => (scene.shots ?? []).every((s) => Boolean(s.animationPrompt)) },
];

function sceneCharacterDesigns(project, scene) {
  return (scene.characterIds ?? []).map((id) => (project.characters ?? []).find((c) => c.id === id)).filter(Boolean);
}

/** Run the continuity rules over one scene and return the results. */
export function checkSceneContinuity(project, scene) {
  return CONTINUITY_RULES.map((rule) => {
    let ok = false;
    let error = null;
    try { ok = rule.check(project, scene); } catch (e) { error = e.message; }
    return { ...rule, ok, error };
  });
}

/** Weighted score, used by the QC view — only real checks count. */
export function sceneQuality(project, scene) {
  const rules = checkSceneContinuity(project, scene);
  const shots = scene.shots ?? [];
  const checks = [
    { label: 'Has location', ok: Boolean(scene.locationId) },
    { label: 'Has cast', ok: (scene.characterIds ?? []).length > 0 },
    { label: 'Has summary', ok: Boolean(scene.summary) },
    { label: 'Has storyboard', ok: shots.length > 0 },
    { label: 'All image prompts', ok: shots.length > 0 && shots.every((s) => Boolean(s.imagePrompt)) },
    { label: 'All animation prompts', ok: shots.length > 0 && shots.every((s) => Boolean(s.animationPrompt)) },
    ...rules.map((r) => ({ label: r.label, ok: r.ok })),
  ];
  const passed = checks.filter((c) => c.ok).length;
  return { checks, percent: Math.round((passed / checks.length) * 100) };
}

export { pick, rng, shuffle, titleCase };
