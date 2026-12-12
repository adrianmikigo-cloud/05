// Demo content: CRAZY LITTLE WORLD.
//
// Everything here is written by hand — it is sample production data, not
// generated or fetched. Artwork is drawn as inline SVG so the demo ships with
// zero binary files and renders offline.

import {
  makeProject, makeSeries, makeSeason, makeEpisode, makeScene, makeShot,
  makeCharacter, makeLocation, makeWorldElement, makeStory, makeTask, makeAsset, makePrompt,
  demoId, nowIso,
} from './model.js';

/* ---------------------------------------------------------------- drawing --- */

const dataUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const DAYS = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

function portrait({ bg1, bg2, fur, furDark, belly, accent, ears, extras = '', blush = true }) {
  const earShape = {
    raccoon: `<path d="M140 190 L120 96 L206 148 Z" fill="${furDark}"/><path d="M340 190 L360 96 L274 148 Z" fill="${furDark}"/>
      <path d="M150 176 L140 126 L192 156 Z" fill="${accent}" opacity=".55"/><path d="M330 176 L340 126 L288 156 Z" fill="${accent}" opacity=".55"/>`,
    pigeon: `<path d="M240 132 q-8 -54 -34 -66 q34 6 44 44 q18 -34 52 -38 q-32 22 -34 70 Z" fill="${furDark}"/>`,
    bulldog: `<ellipse cx="140" cy="196" rx="56" ry="66" fill="${furDark}" transform="rotate(-14 140 196)"/>
      <ellipse cx="340" cy="196" rx="56" ry="66" fill="${furDark}" transform="rotate(14 340 196)"/>`,
    alien: `<line x1="176" y1="168" x2="150" y2="96" stroke="${furDark}" stroke-width="10" stroke-linecap="round"/>
      <line x1="304" y1="168" x2="330" y2="96" stroke="${furDark}" stroke-width="10" stroke-linecap="round"/>
      <circle cx="146" cy="88" r="16" fill="${accent}"/><circle cx="334" cy="88" r="16" fill="${accent}"/>`,
  }[ears] ?? '';

  const mask = ears === 'raccoon'
    ? `<ellipse cx="190" cy="252" rx="62" ry="45" fill="${furDark}" transform="rotate(-12 188 246)"/>
       <ellipse cx="290" cy="252" rx="62" ry="45" fill="${furDark}" transform="rotate(12 292 246)"/>`
    : '';

  const eyes = ears === 'alien'
    ? `<ellipse cx="196" cy="244" rx="36" ry="45" fill="#131722"/><ellipse cx="284" cy="244" rx="36" ry="45" fill="#131722"/>
       <circle cx="209" cy="227" r="11" fill="#fff" opacity=".9"/><circle cx="295" cy="227" r="11" fill="#fff" opacity=".9"/>`
    : `<ellipse cx="196" cy="248" rx="32" ry="36" fill="#fff"/><ellipse cx="284" cy="248" rx="32" ry="36" fill="#fff"/>
       <circle cx="202" cy="252" r="16" fill="#12151d"/><circle cx="290" cy="252" r="16" fill="#12151d"/>
       <circle cx="208" cy="245" r="5" fill="#fff"/><circle cx="296" cy="245" r="5" fill="#fff"/>`;

  return dataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 600" width="480" height="600">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx=".5" cy=".35" r=".6">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".28"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient></defs>
    <rect width="480" height="600" fill="url(#bg)"/>
    <rect width="480" height="600" fill="url(#glow)"/>
    <ellipse cx="240" cy="576" rx="140" ry="20" fill="#0b0d12" opacity=".22"/>
    <path d="M158 566 q-6 -126 82 -126 q88 0 82 126 Z" fill="${fur}"/>
    <ellipse cx="240" cy="512" rx="56" ry="62" fill="${belly}" opacity=".92"/>
    ${earShape}
    <circle cx="240" cy="258" r="126" fill="${fur}"/>
    ${mask}
    ${eyes}
    <ellipse cx="240" cy="314" rx="70" ry="52" fill="${belly}"/>
    <path d="M223 294 q17 -13 34 0 q-17 21 -34 0 Z" fill="#20242e"/>
    <path d="M240 308 v13 M240 321 q-18 20 -34 4 M240 321 q18 20 34 4" stroke="#20242e" stroke-width="5" stroke-linecap="round" fill="none"/>
    ${blush ? `<ellipse cx="150" cy="306" rx="21" ry="12" fill="#ff8f7a" opacity=".45"/><ellipse cx="330" cy="306" rx="21" ry="12" fill="#ff8f7a" opacity=".45"/>` : ''}
    ${extras}
  </svg>`);
}

function plate({ sky1, sky2, ground, accents = '', sun = '#fff2cf', sunY = 130, kind = 'street' }) {
  const buildings = kind === 'street' ? `
    <g opacity=".9">
      <rect x="40" y="250" width="150" height="220" rx="6" fill="#222634"/>
      <rect x="70" y="280" width="26" height="34" fill="${accents}" opacity=".75"/>
      <rect x="112" y="280" width="26" height="34" fill="${accents}" opacity=".4"/>
      <rect x="70" y="334" width="26" height="34" fill="${accents}" opacity=".4"/>
      <rect x="112" y="334" width="26" height="34" fill="${accents}" opacity=".75"/>
      <rect x="700" y="300" width="190" height="170" rx="6" fill="#1e2230"/>
      <rect x="734" y="330" width="30" height="30" fill="${accents}" opacity=".6"/>
      <rect x="788" y="330" width="30" height="30" fill="${accents}" opacity=".35"/>
    </g>` : '';
  const trees = kind === 'park' ? `
    <g>
      <circle cx="150" cy="330" r="90" fill="#2f6b4e" opacity=".85"/>
      <circle cx="228" cy="368" r="62" fill="#37795a" opacity=".85"/>
      <rect x="140" y="400" width="18" height="90" fill="#3a2a20"/>
      <circle cx="770" cy="352" r="74" fill="#2f6b4e" opacity=".8"/>
      <rect x="762" y="412" width="16" height="70" fill="#3a2a20"/>
    </g>` : '';
  const counter = kind === 'interior' ? `
    <rect x="0" y="380" width="960" height="160" fill="#3b2a22"/>
    <rect x="0" y="380" width="960" height="16" fill="#59402f"/>
    <rect x="640" y="240" width="240" height="150" rx="10" fill="#252a36"/>
    <rect x="668" y="266" width="184" height="18" rx="9" fill="${accents}" opacity=".8"/>
    <rect x="668" y="300" width="120" height="12" rx="6" fill="#7f8899" opacity=".7"/>
    <rect x="668" y="326" width="150" height="12" rx="6" fill="#7f8899" opacity=".5"/>` : '';
  return dataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${sky1}"/><stop offset="1" stop-color="${sky2}"/></linearGradient></defs>
    <rect width="960" height="540" fill="url(#sky)"/>
    <circle cx="760" cy="${sunY}" r="54" fill="${sun}" opacity=".9"/>
    ${buildings}${trees}
    <rect x="0" y="440" width="960" height="100" fill="${ground}"/>
    <rect x="0" y="440" width="960" height="8" fill="#ffffff" opacity=".08"/>
    ${counter}
  </svg>`);
}

/* --------------------------------------------------------------- entities --- */

const CHARACTER_ART = {
  ricky: portrait({
    bg1: '#25324a', bg2: '#141a26', fur: '#8c93a3', furDark: '#3a4050', belly: '#d9dde6', accent: '#ffb45c', ears: 'raccoon',
    extras: `<path d="M162 486 q40 -58 88 -38" stroke="#3a4050" stroke-width="24" fill="none" stroke-linecap="round"/>
      <circle cx="272" cy="510" r="24" fill="#3a4050"/><circle cx="134" cy="528" r="20" fill="#3a4050"/>`,
  }),
  bob: portrait({
    bg1: '#33405c', bg2: '#171d2b', fur: '#9aa6c4', furDark: '#5e6c90', belly: '#cdd6ea', accent: '#f0a33c', ears: 'pigeon', blush: false,
    extras: `<path d="M222 296 q18 -10 36 0 q-18 20 -36 0 Z" fill="#f0a33c"/>
      <path d="M232 324 q8 8 16 0" stroke="#20242e" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M176 492 q64 -30 128 0 q-26 24 -128 0 Z" fill="#5e6c90" opacity=".7"/>`,
  }),
  bruno: portrait({
    bg1: '#3d2a26', bg2: '#1d1413', fur: '#c08a5f', furDark: '#7d5638', belly: '#eddcc6', accent: '#8f4b3a', ears: 'bulldog',
    extras: `<ellipse cx="194" cy="340" rx="27" ry="19" fill="#eddcc6"/><ellipse cx="286" cy="340" rx="27" ry="19" fill="#eddcc6"/>
      <path d="M198 362 q42 30 84 0" stroke="#2a1d18" stroke-width="6" fill="none" stroke-linecap="round"/>
      <ellipse cx="240" cy="300" rx="31" ry="21" fill="#3a2a24"/>
      <path d="M206 486 q34 22 68 0" stroke="#7d5638" stroke-width="8" fill="none" opacity=".6"/>`,
  }),
  zipp: portrait({
    bg1: '#1f3a33', bg2: '#101d1a', fur: '#7fd8a8', furDark: '#3f9d74', belly: '#c7f0d8', accent: '#ffef8f', ears: 'alien', blush: false,
    extras: `<path d="M208 332 q32 20 64 0" stroke="#1f5c48" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="156" cy="370" r="8" fill="#3f9d74" opacity=".7"/><circle cx="324" cy="370" r="8" fill="#3f9d74" opacity=".7"/>`,
  }),
};

const LOCATION_ART = {
  pizzeria: plate({ sky1: '#2a1c2c', sky2: '#171425', ground: '#2b2430', accents: '#ffb45c', sun: '#ffe4b5', sunY: 90, kind: 'interior' }),
  rooftop: plate({ sky1: '#1d2742', sky2: '#3e3a5c', ground: '#2a2f42', accents: '#ffd98a', sun: '#fff3d0', sunY: 140, kind: 'street' }),
  park: plate({ sky1: '#5ba8d6', sky2: '#cfe9f5', ground: '#3f7a52', accents: '#ffe08a', sun: '#fff8dc', sunY: 110, kind: 'park' }),
  alley: plate({ sky1: '#2f2b3d', sky2: '#1a1824', ground: '#282430', accents: '#ff9e6b', sun: '#f4d8ff', sunY: 100, kind: 'street' }),
  apartment: plate({ sky1: '#31506b', sky2: '#16232f', ground: '#2c3038', accents: '#9bd0ff', sun: '#e8f4ff', sunY: 120, kind: 'interior' }),
  market: plate({ sky1: '#f0a55c', sky2: '#f7d9a8', ground: '#6b4a33', accents: '#fff0c2', sun: '#fff5d6', sunY: 120, kind: 'street' }),
};

/* ------------------------------------------------------------ series tree --- */

const SEASON_ONE = [
  ['The Grand Opening', 'done', 'The gang accidentally opens a pizzeria in a condemned storefront and has to keep it running for one day.'],
  ['Bin There, Done That', 'done', 'Ricky\'s prize collection goes out with the recycling, and the whole block joins the rescue.'],
  ['The Perfect Pizza Heist', 'animation', 'The pizzeria runs out of dough at midnight and the gang plans a raid on the one shop that never closes.'],
  ['Pigeon Post', 'editing', 'Bob starts a same-day delivery service using only his feet and no sense of direction.'],
  ['The Squeaky Wheel', 'storyboard', 'A wheelbarrow with one loud wheel becomes the most important vehicle in the neighbourhood.'],
  ["Zipp's First Monday", 'done', 'Zipp tries to understand the concept of a work week and accidentally invents a holiday.'],
  ["Bruno's Big Nap", 'audio', 'Bruno guards the shop, asleep, and the gang must sneak past him for the whole episode.'],
  ['The Roof Garden', 'images', 'A tomato plant on the roof becomes a community project with a very strict schedule.'],
  ['Lost & Found & Lost Again', 'script', 'The lost-and-found box is the only place anyone can find anything, including Ricky.'],
  ['The Neighbourhood Watch', 'story', 'Bob appoints himself head of security with a clipboard and no authority.'],
  ['A Very Small Parade', 'concept', 'The gang throws a parade for one person who did something slightly nice.'],
  ['The Last Slice', 'concept', 'One slice of pizza, four friends, and a surprisingly emotional standoff.'],
];

const SEASON_TWO = [
  ['New Digs', 'concept', 'The pizzeria gets a second room and everyone has a strong opinion about the layout.'],
  ['The Interview', 'concept', 'Ricky is profiled by the local paper and says eleven untrue things.'],
  ['Zipp Goes To School', 'concept', 'Zipp enrols in night classes and takes the whole gang as homework.'],
  ['The Great Fence War', 'concept', 'Two neighbours, one fence, and a survey that makes everything worse.'],
  ["Ricky's Shortcut", 'concept', 'A shortcut through the market saves six minutes and costs a whole day.'],
  ["Bob's Delivery Service", 'concept', 'Bob expands into the pizza business with a strict no-boxes policy.'],
  ['The Loud Neighbour', 'concept', 'A new tenant plays the drums at three in the morning, beautifully.'],
  ['Scrapbook', 'concept', "The gang finds the old owner's scrapbook and learns the pizzeria's secret history."],
  ['The Talent Show', 'concept', 'Four acts, one stage, and a strict five-minute limit nobody respects.'],
  ['Bruno vs. the Vacuum', 'concept', 'Bruno meets a robot vacuum and declares a state of emergency.'],
  ['The Night Shift', 'concept', 'The gang runs the shop overnight and discovers the neighbourhood is different at 3 a.m.'],
  ['All Together Now', 'concept', 'A blackout forces the whole block into one room and one long conversation.'],
];

const SEASON_THREE = [
  ['The Bridge', 'concept', 'A footbridge over a very small puddle becomes a major infrastructure project.'],
  ["Zipp's Signal", 'concept', 'Zipp finally picks up a signal and has to decide whether to answer it.'],
  ['The Long Way Home', 'concept', 'Ricky insists he knows a shortcut home. It takes the entire night.'],
  ["Ricky's Reunion", 'concept', "Ricky's old crew turns up expecting the raccoon they remember."],
  ['The Last Day of Summer', 'concept', 'The gang tries to fit one perfect day into one very short evening.'],
  ['Crazy Little World', 'concept', 'The pizzeria turns one year old, and the whole block shows up with a chair and an opinion.'],
];

/* --------------------------------------------------------- the hero episode --- */

function pizzaHeistEpisodes(projectId) {
  const epId = demoId('ep', 's1e3-pizza-heist');
  const ricky = demoId('ch', 'ricky');
  const bob = demoId('ch', 'bob');
  const bruno = demoId('ch', 'bruno');
  const zipp = demoId('ch', 'zipp');
  const pizzeria = demoId('loc', 'pizzeria');
  const rooftop = demoId('loc', 'rooftop');
  const alley = demoId('loc', 'alley');

  const asset = (key) => demoId('asset', key);
  const cast = { RICKY: ricky, BOB: bob, BRUNO: bruno, ZIPP: zipp };

  const sceneData = [
    {
      id: demoId('sc', 'heist-1-closing-time'),
      name: 'Closing Time',
      summary: 'Midnight. Ricky counts the last of the dough, badly. Bob delivers bad news: they are out, and tomorrow is the anniversary rush.',
      status: 'completed',
      duration: 42,
      locationId: pizzeria,
      characterIds: [ricky, bob],
      continuity: 'Night. Interior. Aprons on, chairs up, one working light over the counter.',
      shots: [
        {
          description: 'Wide establishing shot of the pizzeria at night, chairs stacked, one light on.',
          cameraAngle: 'High angle', shotSize: 'Wide shot', action: 'Empty restaurant, single light, dust in the air.',
          expression: 'Quiet, tired', dialogue: '', sfx: 'Distant traffic, fridge hum', duration: 5,
          imagePrompt: 'Wide interior of a small pizzeria at midnight, chairs stacked on tables, one warm light over the counter, cold blue window light, empty, 2D cartoon, thick outlines, flat color, cinematic composition',
          animationPrompt: 'Slow push in over five seconds, dust motes drifting, light flicker on the third second.',
          imageAssetId: asset('heist-1-1'), animationAssetId: asset('heist-1-1-anim'), approved: true,
        },
        {
          description: 'Ricky counts dough balls, licks his finger, counts again and gets a different number.',
          cameraAngle: 'Eye level', shotSize: 'Medium shot', characterIds: [ricky], action: 'Counting on fingers, then recounting.',
          expression: 'Focused, then worried', dialogue: 'RICKY: Four. Four and a half. Four.',
          sfx: 'Cardboard scrape', duration: 4,
          imagePrompt: 'Gray raccoon in a floury apron counting dough balls on a steel counter, warm overhead light, worried expression, 2D cartoon, thick outlines, flat color',
          animationPrompt: 'Two-second hold, then a double take on the second count, eyebrows up, eight-frame settle.',
          imageAssetId: asset('heist-1-2'), animationAssetId: null, approved: true,
        },
        {
          description: 'Bob lands on the counter with a note in his beak. The note is a supplier invoice.',
          cameraAngle: 'Low angle', shotSize: 'Close-up', characterIds: [bob], action: 'Landing, dropping an invoice, one wing on hip.',
          expression: 'Smug, then apologetic', dialogue: 'BOB: The flour man says Friday. It is Thursday. I checked twice.',
          sfx: 'Wing flap, paper slap', duration: 5,
          imagePrompt: 'Gray pigeon in a tiny delivery cap standing on a steel counter holding a paper invoice in his beak, warm kitchen light, smug expression, 2D cartoon',
          animationPrompt: 'Land from top of frame with a two-frame wing hold, drop the invoice, one-second deadpan to camera.',
          imageAssetId: asset('heist-1-3'), animationAssetId: null, approved: false,
        },
      ],
    },
    {
      id: demoId('sc', 'heist-2-the-plan'),
      name: 'The Plan',
      summary: 'On the roof, the gang lays out a hand-drawn map. Zipp projects a hologram that is somehow less accurate than the crayon.',
      status: 'animation-approved',
      duration: 55,
      locationId: rooftop,
      characterIds: [ricky, bob, zipp],
      continuity: 'Night, exterior rooftop, city glow behind, wind moves the map corner.',
      shots: [
        {
          description: 'The gang crouched around a crayon map held down by four pizza boxes.',
          cameraAngle: 'Overhead', shotSize: 'Wide shot', characterIds: [ricky, bob, zipp], action: 'Pointing at the map, arguing about arrows.',
          expression: 'Serious, over-serious', dialogue: 'RICKY: One entrance. One exit. One dog.',
          sfx: 'Wind, paper flap', duration: 6,
          imagePrompt: 'Overhead view of three cartoon animals crouched around a crayon map pinned by pizza boxes on a rooftop at night, city lights in the corners, 2D cartoon, thick outlines',
          animationPrompt: 'Top-down locked camera, map corners flutter, arrows drawn in by hand over four seconds.',
          imageAssetId: asset('heist-2-1'), animationAssetId: asset('heist-2-1-anim'), approved: true,
        },
        {
          description: 'Zipp projects a glowing hologram of the shop. It shows the wrong building.',
          cameraAngle: 'Eye level', shotSize: 'Medium shot', characterIds: [zipp], action: 'Tapping a wrist device, hologram blooms.',
          expression: 'Proud, then confused', dialogue: 'ZIPP: I scanned it twice. That is definitely your shop. Probably.',
          sfx: 'Soft synth hum', duration: 6,
          imagePrompt: 'Small green alien with antennae projecting a glowing blue hologram of a building from a wrist device, rooftop at night, 2D cartoon, glow effects, thick outlines',
          animationPrompt: 'Hologram builds bottom to top over two seconds, flickers once, alien tilts head.',
          imageAssetId: asset('heist-2-2'), animationAssetId: null, approved: false,
        },
        {
          description: 'Bob undercuts the whole plan in one line, then volunteers for the hardest job.',
          cameraAngle: 'Eye level', shotSize: 'Close-up', characterIds: [bob], action: 'Steps forward, chest out.',
          expression: 'Flat, then noble', dialogue: 'BOB: It is a bad plan. I will do the roof.',
          sfx: 'Feather rustle', duration: 4,
          imagePrompt: 'Close up of a gray pigeon with a delivery cap on a rooftop, determined flat expression, city bokeh behind, 2D cartoon, thick outlines, flat color',
          animationPrompt: 'Single hold, one blink at frame 18, chest puff on the second sentence.',
          imageAssetId: asset('heist-2-3'), animationAssetId: null, approved: true,
        },
      ],
    },
    {
      id: demoId('sc', 'heist-3-dough-not-disturb'),
      name: 'Dough Not Disturb',
      summary: 'The alley behind the shop. Bruno is asleep against the door with a chew toy. The gang must cross eleven feet of gravel.',
      status: 'image-approved',
      duration: 60,
      locationId: alley,
      characterIds: [ricky, bob, bruno],
      continuity: 'Night, exterior alley, one streetlamp, wet ground reflecting orange.',
      shots: [
        {
          description: 'Reveal: Bruno asleep, enormous, blocking the entire doorway.',
          cameraAngle: 'Low angle', shotSize: 'Wide shot', characterIds: [bruno], action: 'Snoring, one ear twitching.',
          expression: 'Peaceful', dialogue: 'BRUNO: (snore) ...no more... cheese...',
          sfx: 'Deep snoring, dripping pipe', duration: 5,
          imagePrompt: 'Huge cartoon bulldog asleep against a back door in a wet alley at night, one streetlamp, orange reflections on the ground, 2D cartoon, thick outlines',
          animationPrompt: 'Slow tilt up from paws to closed eyes over four seconds; belly rises twice.',
          imageAssetId: asset('heist-3-1'), animationAssetId: null, approved: true,
        },
        {
          description: 'Ricky steps on gravel. The crunch is the loudest sound in the world.',
          cameraAngle: 'Eye level', shotSize: 'Close-up', characterIds: [ricky], action: 'Freezing mid-step, eyes wide.',
          expression: 'Terrified', dialogue: '', sfx: 'Gravel crunch, then total silence', duration: 3,
          imagePrompt: 'Close up of a gray raccoon mid-step, one foot raised over gravel, eyes huge, night alley lighting from below, 2D cartoon, thick outlines',
          animationPrompt: 'Freeze frame, then two-frame eye pop, sweat drop slides for eight frames.',
          imageAssetId: asset('heist-3-2'), animationAssetId: null, approved: true,
        },
        {
          description: 'Bob creates a distraction by loudly pretending to be a delivery pigeon.',
          cameraAngle: 'Eye level', shotSize: 'Medium shot', characterIds: [bob, bruno], action: 'Dancing badly, wings out.',
          expression: 'Overconfident', dialogue: 'BOB: Special delivery! For the dog! Do not look at the raccoon.',
          sfx: 'Feet scuff, single bark', duration: 8,
          imagePrompt: 'Cartoon pigeon doing an awkward dance in front of a sleeping bulldog in a night alley, one streetlamp, comedic staging, 2D cartoon, thick outlines',
          animationPrompt: 'Four-pose dance cycle at eight frames each, bulldog eyebrows rise on the fourth pose.',
          imageAssetId: asset('heist-3-3'), animationAssetId: null, approved: false,
        },
      ],
    },
    {
      id: demoId('sc', 'heist-4-the-oven-incident'),
      name: 'The Oven Incident',
      summary: 'Inside the rival shop, Ricky finds the dough. Zipp finds the emergency oven. Both things happen at once.',
      status: 'animation-required',
      duration: 63,
      locationId: pizzeria,
      characterIds: [ricky, zipp],
      continuity: 'Interior, harsh overhead light, flour dust in the air, oven glow from the right.',
      shots: [
        {
          description: 'Ricky lifts a tray of dough with both hands, triumphant.',
          cameraAngle: 'Low angle', shotSize: 'Medium shot', characterIds: [ricky], action: 'Lifting the tray, backlit by oven glow.',
          expression: 'Triumphant', dialogue: 'RICKY: Sixteen balls. That is sixteen pizzas. That is rent.',
          sfx: 'Tray clatter', duration: 5,
          imagePrompt: 'Gray raccoon lifting a steel tray of dough in a dark pizzeria, backlit by orange oven glow, heroic low angle, 2D cartoon, thick outlines',
          animationPrompt: 'Lift over ten frames with a two-frame strain, dust falls from the tray.',
          imageAssetId: asset('heist-4-1'), animationAssetId: null, approved: false,
        },
        {
          description: 'Zipp presses every button on the oven at once. The oven responds with enthusiasm.',
          cameraAngle: 'Eye level', shotSize: 'Wide shot', characterIds: [zipp], action: 'Slapping the control panel.',
          expression: 'Delighted', dialogue: 'ZIPP: This one says "self clean". I have cleaned myself. It cannot be that.',
          sfx: 'Beep, whoosh, rising roar', duration: 7,
          imagePrompt: 'Small green alien pressing a huge industrial oven control panel in a dark kitchen, bright orange glow building, comedic, 2D cartoon, thick outlines',
          animationPrompt: 'Panel lights cascade left to right, oven door glows brighter on each press, final flash transitions.',
          imageAssetId: asset('heist-4-2'), animationAssetId: null, approved: false,
        },
        {
          description: 'A wall of flame and flour dust. Silhouettes of both characters running.',
          cameraAngle: 'Low angle', shotSize: 'Wide shot', characterIds: [ricky, zipp], action: 'Both sprinting out of frame.',
          expression: 'Panic', dialogue: 'RICKY: (off screen) THE DOOR! THE OTHER DOOR!',
          sfx: 'Roar, footsteps, alarm', duration: 4,
          imagePrompt: 'Two cartoon silhouettes running from a wall of stove fire and floating flour dust in a dark kitchen, dramatic backlight, 2D cartoon',
          animationPrompt: 'Two-second effect hit: flash, dust cloud, silhouettes streak across in eight frames.',
          imageAssetId: asset('heist-4-3'), animationAssetId: null, approved: false,
        },
      ],
    },
    {
      id: demoId('sc', 'heist-5-bruno-wakes'),
      name: 'Bruno Wakes',
      summary: 'Bruno wakes up, sees the flour-covered intruders and makes a decision that surprises everyone, including Bruno.',
      status: 'image-required',
      duration: 48,
      locationId: alley,
      characterIds: [bruno, ricky, bob],
      continuity: 'Night alley, flour everywhere, streetlamp swinging slightly.',
      shots: [
        {
          description: 'Bruno opens one eye. The camera stays on the eye for a beat too long.',
          cameraAngle: 'Close-up', shotSize: 'Extreme close-up', characterIds: [bruno], action: 'Eye opens, pupil focuses.',
          expression: 'Suspicious', dialogue: '', sfx: 'Low rumble', duration: 3,
          imagePrompt: 'Extreme close up of a cartoon bulldog eye opening in a dark alley, flour dust in the air, dramatic, 2D cartoon, thick outlines',
          animationPrompt: 'Iris open over six frames, pupil snap to focus, hold four frames.',
          imageAssetId: null, animationAssetId: null, approved: false,
        },
        {
          description: 'Ricky and Bob, covered head to toe in flour, stand perfectly still.',
          cameraAngle: 'Eye level', shotSize: 'Medium shot', characterIds: [ricky, bob], action: 'Statue-still, eyes tracking Bruno.',
          expression: 'Frozen', dialogue: 'BOB: (whisper) We are statues. Statues do not get chased.',
          sfx: 'Wind, distant siren', duration: 5,
          imagePrompt: 'Gray raccoon and pigeon covered in white flour standing completely still in a night alley, eyes wide, comedic, 2D cartoon, thick outlines',
          animationPrompt: 'Locked camera, only the eyes move, two blink cycles, flour dust settles.',
          imageAssetId: null, animationAssetId: null, approved: false,
        },
        {
          description: 'Bruno sniffs, sneezes, and the flour cloud swallows the frame.',
          cameraAngle: 'Eye level', shotSize: 'Wide shot', characterIds: [bruno, ricky, bob], action: 'Huge sneeze, everything disappears.',
          expression: 'Pre-sneeze', dialogue: 'BRUNO: ...a... a...',
          sfx: 'Inhale, enormous sneeze', duration: 4,
          imagePrompt: 'Huge cartoon bulldog mid-sneeze, flour cloud exploding outward, raccoon and pigeon bracing, night alley, 2D cartoon, thick outlines',
          animationPrompt: 'Anticipation hold, sneeze at frame 20, then whiteout for twelve frames.',
          imageAssetId: null, animationAssetId: null, approved: false,
        },
      ],
    },
    {
      id: demoId('sc', 'heist-6-the-last-slice'),
      name: 'The Last Slice',
      summary: 'Back at the shop, the oven is cold and the dough is gone. Bruno arrives with the tray, sits down, and waits to be invited in.',
      status: 'storyboard',
      duration: 58,
      locationId: pizzeria,
      characterIds: [ricky, bob, bruno, zipp],
      continuity: 'Dawn. Interior. The good light. Everyone floury.',
      shots: [
        {
          description: 'The gang sits on the floor, defeated, in a very quiet shop.',
          cameraAngle: 'Eye level', shotSize: 'Wide shot', characterIds: [ricky, bob, zipp], action: 'Sitting, not talking.',
          expression: 'Deflated', dialogue: '', sfx: 'Fridge hum, first birds', duration: 6,
          imagePrompt: 'Three cartoon animals sitting on a pizzeria floor at dawn, deflated, warm morning light through the window, 2D cartoon, thick outlines',
          animationPrompt: 'Static wide, light shifts from blue to warm over the shot, one of them sighs.',
          imageAssetId: null, animationAssetId: null, approved: false,
        },
        {
          description: 'The door opens. Bruno fills it, holding the dough tray in his mouth.',
          cameraAngle: 'Low angle', shotSize: 'Wide shot', characterIds: [bruno], action: 'Entering, tray balanced.',
          expression: 'Neutral', dialogue: 'BRUNO: You forgot the dough.',
          sfx: 'Door creak, tray edge scrape', duration: 5,
          imagePrompt: 'Huge cartoon bulldog in a doorway at dawn holding a metal tray of dough in his mouth, silhouette with warm rim light, 2D cartoon',
          animationPrompt: 'Door open over eight frames, Bruno steps in, tray dips and recovers.',
          imageAssetId: null, animationAssetId: null, approved: false,
        },
        {
          description: 'The last slice, cut into four, one piece each. Nobody says anything for a while.',
          cameraAngle: 'Overhead', shotSize: 'Close-up', characterIds: [], action: 'Four hands reach for one slice.',
          expression: 'Content', dialogue: 'RICKY: Same time next week?',
          sfx: 'Soft laugh, oven clicks on', duration: 6,
          imagePrompt: 'Overhead shot of a single pizza slice cut into four pieces on a steel counter at dawn, four different cartoon hands reaching in, warm light, 2D cartoon',
          animationPrompt: 'Top-down, four hands enter from four edges and stop one frame apart.',
          imageAssetId: null, animationAssetId: null, approved: false,
        },
      ],
    },
  ];

  return makeEpisode({
    id: epId,
    name: 'The Perfect Pizza Heist',
    number: 3,
    description: 'The pizzeria runs out of dough at midnight and the gang plans a raid on the one shop that never closes. Bruno the guard dog makes a decision nobody expects.',
    duration: 5,
    status: 'animation',
    storyId: demoId('story', 'perfect-pizza-heist'),
    createdAt: nowIso(),
    thumbnail: null,
    publishing: {
      title: 'The Perfect Pizza Heist | Crazy Little World EP3',
      description: 'Out of dough at midnight? Obviously the only answer is a heist. Ricky, Bob, Zipp and Bruno discover that the hardest part of a heist is the sharing at the end.',
      tags: 'cartoon comedy, pizza heist, animated series, raccoon, kids animation',
      hashtags: '#CrazyLittleWorld #Animation #PizzaHeist',
      playlist: 'Crazy Little World — Season 1',
      scheduledFor: DAYS(9),
      pinnedComment: 'Would you have shared the last slice? Be honest.',
      social: 'One pizza. Four friends. Zero plan.',
      checklist: { video: false, audio: false, subtitles: true, thumbnail: false, description: true, license: false, playback: false },
    },
    scenes: sceneData.map((data, index) => {
      const shots = data.shots.map((shot, shotIndex) => makeShot({ ...shot, number: shotIndex + 1, characterIds: shot.characterIds ?? data.characterIds }));
      // Mirror the spoken lines into the dialogue track so the audio desk opens
      // with the same script the storyboard shows.
      const dialogue = [];
      shots.forEach((shot, shotIndex) => {
        if (!shot.dialogue) return;
        const match = shot.dialogue.match(/^([A-Z][A-Z ]+):\s*(.+)$/);
        const speaker = match ? match[1].trim() : '';
        const text = match ? match[2].trim() : shot.dialogue;
        const characterId = cast[speaker] ?? (shot.characterIds ?? data.characterIds)[0] ?? null;
        dialogue.push({
          id: demoId('line', `${data.id.split('_').pop()}-${shotIndex + 1}`),
          characterId,
          shotId: shot.id,
          text,
          assetId: shot.audioAssetId ?? null,
          take: '',
          duration: null,
          notes: '',
        });
      });
      return makeScene({
        ...data,
        number: index + 1,
        characterIds: data.characterIds,
        shots,
        audio: { music: data.music ?? '', sfx: data.sfx ?? (shots.map((s) => s.sfx).filter(Boolean).slice(0, 2).join(', ')), dialogue },
      });
    }),
    editing: {
      notes: 'Cut scene 3 and 5 together — Bruno should be asleep in one and awake in the next with no explanation.',
      subtitles: 'Burned-in subtitles 48 px, safe margin 12 %.',
      transitions: 'Hard cuts throughout; one 12-frame dip to white on the sneeze.',
      sequence: [],
    },
  });
}

/* ------------------------------------------------------------------ build --- */

function buildCharacters() {
  const ricky = makeCharacter({
    id: demoId('ch', 'ricky'),
    name: 'Ricky', species: 'Raccoon', age: 'Late 20s (in raccoon years)', gender: 'Male', role: 'Lead',
    personality: 'Eternally optimistic, allergic to planning, convinced every problem is one good idea away from solved. Generous with other people\'s things.',
    background: 'Grew up behind the pizzeria, learned to cook from the smell of the vents. Has opened and closed four businesses, all of them this one.',
    storyFunction: 'The engine. Starts the plot whether or not there should be a plot.',
    catchphrases: '"I have a plan." · "Trust me, this is the good idea." · "That was always part of the plan."',
    tags: ['lead', 'raccoon', 'optimist'],
    visual: {
      head: 'Broad raccoon head, wide cheek tufts, mask marking slightly asymmetric',
      eyes: 'Large, bright amber, visible white sclera, heavy brows for takes',
      nose: 'Short rounded snout, black nose, whiskers three per side',
      mouth: 'Wide crooked grin, two front teeth visible on big smiles',
      body: 'Pear-shaped, short legs, long striped tail used for balance and comedy',
      proportions: '2.1 heads tall, hands oversized, feet small and quick',
      height: '92 cm', clothing: 'Floury apron over a worn orange t-shirt, one pocket missing',
      accessories: 'Chewed wooden spoon behind the ear, bottle opener on a string',
      colors: 'Fur #8c93a3, mask #3a4050, belly #d9dde6, accent #ffb45c',
      features: 'Tail has exactly five stripes — count them in every scene',
    },
    consistencyMode: 'strict',
    consistencyProfile: 'Ricky: gray raccoon, dark mask across both eyes, orange t-shirt under a white floury apron, chewed wooden spoon behind right ear. Five tail stripes. Two head widths tall. Never wears shoes.',
    designApproved: true, designLocked: true,
    voice: { name: 'Ricky', pitch: 'medium', tone: 'warm, fast, slightly raspy', accent: 'New York', speed: 'fast', emotion: 'eager', reference: 'Fast-talking but never shrill; lands every punchline on the last word.', sampleAssetId: null },
    relationships: [
      { targetId: demoId('ch', 'bob'), type: 'Best friend', note: 'Ricky needs Bob to say no. Bob never does.' },
      { targetId: demoId('ch', 'bruno'), type: 'Uneasy ally', note: 'Ricky is scared of Bruno and would never admit it.' },
      { targetId: demoId('ch', 'zipp'), type: 'Fascinated by', note: 'Treats Zipp like a magic appliance.' },
    ],
    references: [demoId('asset', 'ricky-turnaround'), demoId('asset', 'ricky-expression')],
    primaryReferenceId: demoId('asset', 'ricky-turnaround'),
  });

  const bob = makeCharacter({
    id: demoId('ch', 'bob'),
    name: 'Bob', species: 'Pigeon', age: 'Unknown, possibly older than the building', gender: 'Male', role: 'Co-lead',
    personality: 'Deadpan, over-prepared, quietly the most competent member of the group. Treats every disaster as an administrative problem.',
    background: 'Former city courier. Has delivered to every address on the block and considers this ownership.',
    storyFunction: 'The brake. Corrects the plan, then goes along with it anyway.',
    catchphrases: '"I checked twice." · "That is not a plan, that is a sentence." · "I will do the roof."',
    tags: ['co-lead', 'pigeon', 'deadpan'],
    visual: {
      head: 'Small round head, faint crest, gray-blue plumage',
      eyes: 'Half-lidded, pale blue, one permanent sceptical brow',
      nose: 'Short orange beak, slightly hooked',
      mouth: 'Beak only — expression comes from the lids and the head tilt',
      body: 'Round chest, narrow shoulders, short tail, tiny delivery cap',
      proportions: '1.6 heads tall, wings read as hands, feet always visible',
      height: '48 cm', clothing: 'Tiny gray delivery cap, red canvas satchel strap across the chest',
      accessories: 'Satchel with exactly three pockets, one pencil, one crust',
      colors: 'Plumage #9aa6c4, wing tips #5e6c90, beak #f0a33c, cap #454b5c',
      features: 'Cap is always slightly too big and slides down on landings',
    },
    consistencyMode: 'strict',
    consistencyProfile: 'Bob: gray-blue pigeon, orange beak, tiny gray delivery cap that sits low over one eye, red satchel strap. Wings act as hands. 1.6 head-widths tall. Never animate the cap floating off.',
    designApproved: true, designLocked: true,
    voice: { name: 'Bob', pitch: 'low', tone: 'flat, dry, unhurried', accent: 'British', speed: 'normal', emotion: 'unimpressed', reference: 'Comedy through understatement. Never raise the volume; raise the eyebrow instead.', sampleAssetId: null },
    relationships: [
      { targetId: demoId('ch', 'ricky'), type: 'Best friend', note: 'Keeps Ricky alive and alphabetised.' },
      { targetId: demoId('ch', 'zipp'), type: 'Curious about', note: 'Suspicious of technology, secretly delighted by it.' },
    ],
    references: [demoId('asset', 'bob-turnaround')],
    primaryReferenceId: demoId('asset', 'bob-turnaround'),
  });

  const bruno = makeCharacter({
    id: demoId('ch', 'bruno'),
    name: 'Bruno', species: 'Bulldog', age: 'Nine', gender: 'Male', role: 'Antagonist / softie',
    personality: 'Loyal, slow-moving, extremely literal. Guards a door all night and then helps whoever is behind it.',
    background: 'Professional guard dog at the rival pizza shop. Has never caught anyone. Has never wanted to.',
    storyFunction: 'Obstacle that turns into ally two scenes too late.',
    catchphrases: '"...a..." (sneezes) · "You forgot the dough." · "I was not asleep. I was resting my eyes."',
    tags: ['antagonist', 'bulldog', 'softie'],
    visual: {
      head: 'Huge square head, heavy jowls, two teeth, one flopped ear',
      eyes: 'Small, warm brown, deeply set under heavy brows',
      nose: 'Wide flat nose, permanent slight frown that reads as friendly',
      mouth: 'Underbite, jowls bounce on every step',
      body: 'Wide chest, short legs, belly low to the ground',
      proportions: '2.4 heads tall but twice as wide as Ricky',
      height: '70 cm', clothing: 'Red collar with a brass tag shaped like a pizza slice',
      accessories: 'Chew toy shaped like a bone, permanently damp',
      colors: 'Fur #c08a5f, jowls #eddcc6, patches #7d5638, collar #b8433a',
      features: 'Collar tag catches light in every close-up; jowls animate on all dialogue',
    },
    consistencyMode: 'strict',
    consistencyProfile: 'Bruno: brown bulldog, cream jowls, red collar with a pizza-slice brass tag, one flopped ear, underbite with two teeth. Very wide, very low. Jowls move on every line.',
    designApproved: true, designLocked: false,
    voice: { name: 'Bruno', pitch: 'very low', tone: 'rumbling, slow, gentle', accent: 'American South', speed: 'very slow', emotion: 'content', reference: 'Every line lands half a beat late. Think about it before speaking.', sampleAssetId: null },
    relationships: [
      { targetId: demoId('ch', 'ricky'), type: 'Rival', note: 'Has no idea Ricky considers them rivals.' },
      { targetId: demoId('ch', 'bob'), type: 'Respects', note: 'They have never spoken. Bruno respects the cap.' },
    ],
    references: [demoId('asset', 'bruno-turnaround')],
    primaryReferenceId: demoId('asset', 'bruno-turnaround'),
  });

  const zipp = makeCharacter({
    id: demoId('ch', 'zipp'),
    name: 'Zipp', species: 'Alien (unconfirmed)', age: '3 Earth years, 131 home years', gender: 'Non-binary', role: 'Wildcard',
    personality: 'Curious, literal, delighted by everything. Takes instructions precisely and therefore incorrectly.',
    background: 'Landed in the park, tried to leave, got distracted by a pizza. Has not left since.',
    storyFunction: 'The complication. Solves problems in a way that creates two more.',
    catchphrases: '"That is not how my planet does it." · "I have cleaned myself." · "Is this a rule or a preference?"',
    tags: ['wildcard', 'alien', 'comedy'],
    visual: {
      head: 'Tall oval head, smooth green skin, two antennae with glowing tips',
      eyes: 'Huge black almond eyes with single white catchlights, no visible sclera',
      nose: 'Two small nostril slits, no bridge',
      mouth: 'Wide thin smile that extends past the eyes when delighted',
      body: 'Very thin, long limbs, three fingers, floats when excited',
      proportions: '2.8 heads tall, arms reach knees, legs bend the wrong way',
      height: '105 cm', clothing: 'Utility harness made of an unknown material, faintly glowing',
      accessories: 'Wrist scanner with a cracked screen, always projecting the wrong thing',
      colors: 'Skin #7fd8a8, harness #3f9d74, glow #ffef8f',
      features: 'Antennae tips pulse when Zipp is lying; harness glows brighter near pizza',
    },
    consistencyMode: 'strict',
    consistencyProfile: 'Zipp: slim green alien, oversized black eyes, two antennae with glowing tips, utility harness with a cracked wrist scanner. Floating when excited, knees bend backward. 2.8 head-widths tall.',
    designApproved: true, designLocked: true,
    voice: { name: 'Zipp', pitch: 'high', tone: 'bright, curious, slightly metallic', accent: 'neutral', speed: 'fast', emotion: 'delighted', reference: 'Every sentence is a discovery. The accent is a lack of one.', sampleAssetId: null },
    relationships: [
      { targetId: demoId('ch', 'ricky'), type: 'Fascinated by', note: 'Believes Ricky is the local expert and is wrong.' },
      { targetId: demoId('ch', 'bob'), type: 'Studies', note: 'Takes notes on how Bob blinks.' },
    ],
    references: [demoId('asset', 'zipp-turnaround')],
    primaryReferenceId: demoId('asset', 'zipp-turnaround'),
  });

  return [ricky, bob, bruno, zipp];
}

function buildLocations() {
  return [
    makeLocation({
      id: demoId('loc', 'pizzeria'), name: 'Crazy Little Pizzeria', type: 'Interior', interior: true,
      description: 'A narrow former laundromat with a working oven, eleven seats, and a sign that only lights up on the left side.',
      timeOfDay: 'night', lighting: 'One warm pendant over the counter, cold spill from the street, oven glow as an accent',
      colors: 'Burnt orange walls, cream tiles, dark green counter, brass trim',
      architecture: 'Long rectangle, counter down the left wall, kitchen through an arch, one window at the front',
      objects: 'Steel prep counter, two-door fridge, brick oven, stackable chairs, framed photo of the previous owner',
      layout: 'Door at frame left, counter frame right, kitchen arch centre back. Sight line from door to oven must stay clear.',
      viewpoints: 'Wide from door, overhead over the counter, low angle past the oven',
      continuity: 'Left window always has a neon reflection at night; the third seat from the door is broken.',
      primaryReferenceId: demoId('asset', 'pizzeria-plate'),
      references: [demoId('asset', 'pizzeria-plate')],
    }),
    makeLocation({
      id: demoId('loc', 'rooftop'), name: 'Pizzeria Rooftop', type: 'Exterior', interior: false,
      description: 'Tar paper, a water tank, four pizza boxes used as furniture, and the best view of the block.',
      timeOfDay: 'night', lighting: 'City glow from behind camera, practical light from a single bulb over the stairwell door',
      colors: 'Deep blue sky, warm sodium spill, black tar',
      architecture: 'Flat roof with a parapet, stairwell hut frame right, water tank silhouette frame left',
      objects: 'Water tank, string lights, crates, a map held down with boxes, an old fan',
      layout: 'Parapet runs along the bottom of the wide shot. Stairwell door always frame right.',
      viewpoints: 'Reverse angle over the parapet, overhead over the map, low angle against the skyline',
      continuity: 'String lights flicker on the same beat twice per episode; water tank always visible in wides.',
      primaryReferenceId: demoId('asset', 'rooftop-plate'),
      references: [demoId('asset', 'rooftop-plate')],
    }),
    makeLocation({
      id: demoId('loc', 'park'), name: 'Buena Park', type: 'Exterior', interior: false,
      description: 'A small square park with one bench, two trees, a broken fountain and a suspicious amount of pigeons.',
      timeOfDay: 'day', lighting: 'High sun, dappled through leaves, long soft shadows',
      colors: 'Green #3f7a52, warm sand path, pale sky',
      architecture: 'Open lawn, path crossing diagonally, fountain centre, bench frame left',
      objects: 'Bench, fountain, three bins, one abandoned shopping cart',
      layout: 'Fountain is the centre of any establishing shot; bench faces away from it.',
      viewpoints: 'Establishing wide from the east, ground level through grass, bench level',
      continuity: 'Fountain never works. The shopping cart moves between episodes but nobody mentions it.',
      primaryReferenceId: demoId('asset', 'park-plate'),
      references: [demoId('asset', 'park-plate')],
    }),
    makeLocation({
      id: demoId('loc', 'alley'), name: 'Service Alley', type: 'Exterior', interior: false,
      description: 'The gap between the pizzeria and the rival shop. Wet gravel, one lamp, a lot of doors that should be locked.',
      timeOfDay: 'night', lighting: 'Single swinging streetlamp, orange sodium, wet ground reflections',
      colors: 'Charcoal walls, orange light, deep teal shadows',
      architecture: 'Narrow corridor, brick on both sides, fire escape above, doors at both ends',
      objects: 'Bins, a broom, a milk crate, the rival shop\'s back door',
      layout: 'Camera always at the alley mouth looking in; lamp is 30 % from the top of frame.',
      viewpoints: 'Alley mouth wide, ground-level gravel insert, over-the-shoulder at the door',
      continuity: 'The lamp swings only when someone has just run past.',
      primaryReferenceId: demoId('asset', 'alley-plate'),
      references: [demoId('asset', 'alley-plate')],
    }),
    makeLocation({
      id: demoId('loc', 'apartment'), name: "Ricky's Apartment", type: 'Interior', interior: true,
      description: 'One room above the shop. Everything is either a chair or being used as a chair.',
      timeOfDay: 'morning', lighting: 'Hard morning sun through a single window, dust visible',
      colors: 'Mustard walls, blue blanket, cardboard brown',
      architecture: 'One room, window frame right, kitchenette frame left, mattress on the floor',
      objects: 'Mattress, crate table, three chairs (one is a bucket), stack of unopened mail',
      layout: 'Window frame right in every shot so time of day reads instantly.',
      viewpoints: 'Wide from the door, close on the window, overhead over the mattress',
      continuity: 'The mail stack grows by one envelope every episode and is never opened.',
      primaryReferenceId: demoId('asset', 'apartment-plate'),
      references: [demoId('asset', 'apartment-plate')],
    }),
    makeLocation({
      id: demoId('loc', 'market'), name: 'Night Market', type: 'Exterior', interior: false,
      description: 'Six stalls, too many lights, and a man who sells only one kind of tomato.',
      timeOfDay: 'dusk', lighting: 'Warm string bulbs, deep blue ambient, smoke from the grill',
      colors: 'Amber and plum, saturated highlights',
      architecture: 'Open street, stalls in two rows, awnings at three heights',
      objects: 'Crates of produce, a grill, a hand-painted sign, folding tables',
      layout: 'Rows converge toward the far end of the street; keep the exit visible in chases.',
      viewpoints: 'Wide down the row, low through the crates, over the grill',
      continuity: 'The tomato stall is always the third on the left, never the second.',
      primaryReferenceId: demoId('asset', 'market-plate'),
      references: [demoId('asset', 'market-plate')],
    }),
  ];
}

function buildAssets(characters, locations) {
  const assets = [];
  const add = (key, name, data, meta = {}) => {
    assets.push(makeAsset({
      id: demoId('asset', key), name, kind: 'image', mime: 'image/svg+xml',
      size: data.length, dataUrl: data, folder: meta.folder ?? 'CHARACTERS',
      tags: meta.tags ?? [], description: meta.description ?? '',
      links: meta.links ?? {}, favorite: Boolean(meta.favorite),
    }));
  };

  add('ricky-turnaround', 'Ricky — turnaround', CHARACTER_ART.ricky, { tags: ['ricky', 'turnaround', 'locked'], description: 'Front view, approved for production.', links: { characterId: demoId('ch', 'ricky') }, favorite: true });
  add('ricky-expression', 'Ricky — expression sheet', CHARACTER_ART.ricky, { tags: ['ricky', 'expressions'], description: 'Placeholder sheet built from the approved turnaround.', links: { characterId: demoId('ch', 'ricky') } });
  add('bob-turnaround', 'Bob — turnaround', CHARACTER_ART.bob, { tags: ['bob', 'turnaround', 'locked'], description: 'Front view, approved for production.', links: { characterId: demoId('ch', 'bob') }, favorite: true });
  add('bruno-turnaround', 'Bruno — turnaround', CHARACTER_ART.bruno, { tags: ['bruno', 'turnaround'], description: 'Design awaiting jowl approval.', links: { characterId: demoId('ch', 'bruno') } });
  add('zipp-turnaround', 'Zipp — turnaround', CHARACTER_ART.zipp, { tags: ['zipp', 'turnaround', 'locked'], description: 'Front view, approved for production.', links: { characterId: demoId('ch', 'zipp') }, favorite: true });

  const locationKeys = { pizzeria: 'pizzeria-plate', rooftop: 'rooftop-plate', park: 'park-plate', alley: 'alley-plate', apartment: 'apartment-plate', market: 'market-plate' };
  for (const [key, art] of Object.entries(LOCATION_ART)) {
    const location = locations.find((l) => l.id === demoId('loc', key));
    add(locationKeys[key], `${location.name} — master plate`, art, {
      folder: 'BACKGROUNDS', tags: [key, 'background'], description: 'Approved master plate for this location.',
      links: { locationId: location.id }, favorite: key === 'pizzeria',
    });
  }

  add('heist-1-1', 'Heist 01-01 — closing wide', LOCATION_ART.pizzeria, { folder: 'IMAGES', tags: ['heist', 'scene-1'], links: { episodeId: demoId('ep', 's1e3-pizza-heist') } });
  add('heist-1-2', 'Heist 01-02 — dough count', CHARACTER_ART.ricky, { folder: 'IMAGES', tags: ['heist', 'scene-1'] });
  add('heist-1-3', 'Heist 01-03 — Bob lands', CHARACTER_ART.bob, { folder: 'IMAGES', tags: ['heist', 'scene-1'] });
  add('heist-2-1', 'Heist 02-01 — the map', LOCATION_ART.rooftop, { folder: 'IMAGES', tags: ['heist', 'scene-2'] });
  add('heist-2-2', 'Heist 02-02 — Zipp hologram', CHARACTER_ART.zipp, { folder: 'IMAGES', tags: ['heist', 'scene-2'] });
  add('heist-2-3', 'Heist 02-03 — Bob volunteers', CHARACTER_ART.bob, { folder: 'IMAGES', tags: ['heist', 'scene-2'] });
  add('heist-3-1', 'Heist 03-01 — Bruno asleep', CHARACTER_ART.bruno, { folder: 'IMAGES', tags: ['heist', 'scene-3'] });
  add('heist-3-2', 'Heist 03-02 — gravel crunch', CHARACTER_ART.ricky, { folder: 'IMAGES', tags: ['heist', 'scene-3'] });
  add('heist-3-3', 'Heist 03-03 — pigeon distraction', CHARACTER_ART.bob, { folder: 'IMAGES', tags: ['heist', 'scene-3'] });
  add('heist-4-1', 'Heist 04-01 — dough lift', CHARACTER_ART.ricky, { folder: 'IMAGES', tags: ['heist', 'scene-4'] });
  add('heist-4-2', 'Heist 04-02 — oven panel', CHARACTER_ART.zipp, { folder: 'IMAGES', tags: ['heist', 'scene-4'] });
  add('heist-4-3', 'Heist 04-03 — flour fire', LOCATION_ART.alley, { folder: 'IMAGES', tags: ['heist', 'scene-4'] });

  add('heist-anim-1-1', 'Heist 01-01 — push-in animatic ref', LOCATION_ART.pizzeria, { folder: 'ANIMATIONS', tags: ['animatic', 'scene-1'] });
  add('heist-anim-2-1', 'Heist 02-01 — overhead animatic ref', LOCATION_ART.rooftop, { folder: 'ANIMATIONS', tags: ['animatic', 'scene-2'] });

  add('series-cover', 'Crazy Little World — series key art', LOCATION_ART.rooftop, { folder: 'BRANDING', tags: ['key art', 'series'], favorite: true, links: { seriesId: demoId('ser', 'clw') } });
  add('project-logo', 'Studio logo — Crazy Little World', LOCATION_ART.market, { folder: 'BRANDING', tags: ['logo'] });
  add('thumb-ep3', 'EP3 thumbnail — Pizza Heist', LOCATION_ART.pizzeria, { folder: 'BRANDING', tags: ['thumbnail', 'ep3'] });

  return assets;
}

/* ------------------------------------------------------------------ export --- */

export function seedProjects() {
  const projectId = demoId('prj', 'crazy-little-world');
  const characters = buildCharacters();
  const locations = buildLocations();
  const assets = buildAssets(characters, locations);

  const series = makeSeries({
    id: demoId('ser', 'clw'),
    name: 'Crazy Little World',
    description: 'A comedy about four animals running a tiny pizzeria in a city that is much too big for them.',
    genre: 'Comedy',
    style: 'Classic 2D cartoon, thick outlines, expressive faces, vibrant flat colors, subtle cel shading',
    animationStyle: '2D frame-by-frame, 24 fps, character-driven with limited background animation',
    language: 'English',
    audience: 'General / family',
    cover: demoId('asset', 'series-cover'),
    logo: demoId('asset', 'project-logo'),
    rules: 'No character ever explains the joke. Bruno speaks last in every scene he appears in. The pizzeria sign flickers once per episode.',
    promptInstructions: 'Keep the palette saturated but never neon. Thick 4 px outlines at 1080p. Avoid gradients on character skin; allow them only in backgrounds.',
    status: 'active',
  });

  const seasonOne = makeSeason({ id: demoId('sea', 's1'), name: 'Season 01 — Trash & Treasure', description: 'The gang opens a pizzeria by accident and spends twelve episodes learning how many things can go wrong in one day.', order: 1 });
  const seasonTwo = makeSeason({ id: demoId('sea', 's2'), name: 'Season 02 — Growth Spurt', description: 'The shop is stable. The neighbours are not.', order: 2 });
  const seasonThree = makeSeason({ id: demoId('sea', 's3'), name: 'Season 03 — Big Little City', description: 'Short season. The city starts pushing back.', order: 3 });

  const makeFromList = (list, season) => list.map(([name, status, description], index) => makeEpisode({
    id: demoId('ep', `${season.id}-${index + 1}`),
    name,
    number: index + 1,
    description,
    status,
    duration: 4 + ((index * 7) % 5),
  }));

  seasonOne.episodes = makeFromList(SEASON_ONE, seasonOne);
  // Replace the third episode with the fully developed one.
  const hero = pizzaHeistEpisodes(projectId);
  seasonOne.episodes[2] = hero;

  seasonTwo.episodes = makeFromList(SEASON_TWO, seasonTwo);
  seasonThree.episodes = makeFromList(SEASON_THREE, seasonThree);

  series.seasons = [seasonOne, seasonTwo, seasonThree];

  const worldElements = [
    makeWorldElement({
      id: demoId('wld', 'the-block'), name: 'The Block', kind: 'Place',
      description: 'Four buildings, one pizzeria, one rival shop, a park at the end of the street. Everything happens here.',
      relatedCharacterIds: characters.map((c) => c.id),
      notes: 'The block is a character. It should feel like it is listening.',
    }),
    makeWorldElement({
      id: demoId('wld', 'rival-pizzeria'), name: 'Rival Pizzeria', kind: 'Place', parentId: demoId('wld', 'the-block'),
      description: 'Never seen from the front. Has an industrial oven, an unlimited dough supply and one guard dog.',
      relatedCharacterIds: [demoId('ch', 'bruno')],
      notes: 'Never show the owner. If a script needs an owner, rewrite the script.',
    }),
    makeWorldElement({
      id: demoId('wld', 'the-sign'), name: 'The Broken Sign', kind: 'Object',
      description: 'The pizzeria sign only lights up on the left side. It has been repaired eleven times.',
      relatedCharacterIds: [demoId('ch', 'ricky')],
      notes: 'Flickers once per episode — a running gag, not a continuity error.',
    }),
    makeWorldElement({
      id: demoId('wld', 'dough-rules'), name: 'The Dough Rules', kind: 'Rule',
      description: 'Dough is made the night before. The oven is never turned off. Nobody orders pineapple.',
      notes: 'Episode 3 breaks rule one at midnight. That is the whole plot.',
    }),
    makeWorldElement({
      id: demoId('wld', 'test-the-slice'), name: 'One Slice Test', kind: 'Event',
      description: 'Every first-time customer gets one slice free. It is the only marketing the shop has ever done.',
      relatedCharacterIds: [demoId('ch', 'ricky'), demoId('ch', 'bob')],
      notes: 'Bruno has received four free slices and has never ordered.',
    }),
  ];

  const stories = [
    makeStory({
      id: demoId('story', 'perfect-pizza-heist'),
      title: 'The Perfect Pizza Heist',
      logline: 'Out of dough at midnight, Ricky plans a heist on the rival pizzeria, and the guard dog decides to help.',
      structure: 'unexpected-twist',
      outline: {
        hook: 'Ricky counts the last four dough balls and finds out tomorrow is the anniversary rush.',
        situation: 'Every shop is closed. Every shop except one, which has a guard dog and an industrial oven.',
        motivation: 'Without dough there is no pizzeria, and without the pizzeria Ricky has to explain himself to the landlord.',
        complication: 'The guard dog is asleep on the only door, and the back-up plan is a pigeon pretending to be a delivery courier.',
        escalation: 'Zipp finds the self-clean button, the oven responds, and half the block sees the glow.',
        twist: 'Bruno wakes up, and instead of chasing them he carries the dough back and waits to be invited in.',
        punchline: 'The last slice gets cut into four. Ricky asks "same time next week" with his mouth full.',
        postCredits: 'The oven clicks on again behind the credits. Nobody reacts.',
      },
      promptUsed: 'Unexpected twist: a heist that ends in sharing. Keep every beat inside the block.',
    }),
    makeStory({
      id: demoId('story', 'quiet-disaster'),
      title: 'The Last Slice (alt)',
      logline: 'One slice, four friends, and the most polite standoff in television history.',
      structure: 'quiet-disaster',
      outline: {
        hook: 'The last slice of the day sits on the counter under a heat lamp.',
        situation: 'Four friends arrive at exactly the same time with exactly the same appetite.',
        motivation: 'Nobody wants to be the one who takes it.',
        complication: 'Bruno arrives. He does not know about the slice. He is just happy to be there.',
        escalation: 'The slice gets colder. The conversation gets more elaborate. The sun comes up.',
        punchline: 'They cut it into four. It is the worst slice any of them have ever had.',
      },
      promptUsed: 'Quiet disaster structure, single location, no chase, no shouting.',
    }),
  ];

  const prompts = [
    makePrompt({
      id: demoId('prompt', 'character-consistent'),
      name: 'Character consistency — Google Flow',
      category: 'image', platform: 'google-flow',
      template: '{style}. {character}. Expression: {expression}. Pose: {action}. Location: {location}. Camera: {camera}. Lighting: {lighting}. Keep the character outfit, colours and proportions identical to the reference image.',
      variables: ['style', 'character', 'expression', 'action', 'location', 'camera', 'lighting'],
      tags: ['consistency', 'flow'], example: 'Classic 2D cartoon, thick outlines… Ricky the gray raccoon in a floury apron… Expression: determined.',
    }),
    makePrompt({
      id: demoId('prompt', 'background-plate'),
      name: 'Background plate — clean, no characters',
      category: 'image', platform: 'dreamina',
      template: '{style}. Empty background plate of {location}. {timeOfDay} lighting, {colors}. No characters, no text, no logos. Leave the lower third simple for character staging.',
      variables: ['style', 'location', 'timeOfDay', 'colors'],
      tags: ['background', 'plate'], example: 'Empty pizzeria interior at night, one pendant light, no characters.',
    }),
    makePrompt({
      id: demoId('prompt', 'animation-motion'),
      name: 'Motion prompt — start and end frame',
      category: 'animation', platform: 'general',
      template: 'Animate from the provided start frame to the end frame over {duration} seconds at {fps} fps. Motion: {motion}. Keep the character on model, keep the outline thickness constant, no morphing of the face. Camera: {camera}.',
      variables: ['duration', 'fps', 'motion', 'camera'],
      tags: ['animation', 'consistency'], example: 'Animate from start frame to end frame over 3 seconds at 24 fps. Motion: double take.',
    }),
    makePrompt({
      id: demoId('prompt', 'thumbnail'),
      name: 'YouTube thumbnail — readable at 320 px',
      category: 'thumbnail', platform: 'general',
      template: '{style}. Thumbnail: {subject} with an exaggerated reaction, high contrast, two focal colours, readable at 320 px wide. Leave space in the upper third for a three-word title. No small details.',
      variables: ['style', 'subject'],
      tags: ['thumbnail', 'publishing'], example: 'Raccoon staring at one pizza slice, huge eyes, high contrast.',
    }),
    makePrompt({
      id: demoId('prompt', 'voice-direction'),
      name: 'Voice direction — line read',
      category: 'audio', platform: 'general',
      template: 'Character: {character}. Voice: {pitch}, {tone}, {accent}, {speed}. Emotion: {emotion}. Line: "{line}". Direction: land the joke on the last stressed word, keep it under {duration} seconds.',
      variables: ['character', 'pitch', 'tone', 'accent', 'speed', 'emotion', 'line', 'duration'],
      tags: ['voice', 'direction'], example: 'Ricky, medium pitch, fast, New York. "I have a plan."',
    }),
    makePrompt({
      id: demoId('prompt', 'story-beat'),
      name: 'Story beat generator (template)',
      category: 'story', platform: 'general',
      template: 'Series: {series}. Characters: {characters}. Location: {location}. Write one beat for the "{template}" story structure where {hero} wants {goal} but {obstacle} is in the way. Keep it to {duration} seconds of screen time and end on a visual gag.',
      variables: ['series', 'characters', 'location', 'template', 'hero', 'goal', 'obstacle', 'duration'],
      tags: ['story', 'beats'], example: 'Series: Crazy Little World. Ricky wants dough but Bruno is asleep on the door.',
    }),
  ];

  const tasks = [
    makeTask({ id: demoId('task', 't1'), title: 'Approve Bruno jowl turnaround', stage: 'design', due: DAYS(2), priority: 'high', episodeId: null }),
    makeTask({ id: demoId('task', 't2'), title: 'Generate scene 5 key frames (Bruno wakes)', stage: 'images', due: DAYS(3), priority: 'high', episodeId: hero.id }),
    makeTask({ id: demoId('task', 't3'), title: 'Record Ricky lines for scenes 1–3', stage: 'audio', due: DAYS(5), priority: 'normal', episodeId: hero.id }),
    makeTask({ id: demoId('task', 't4'), title: 'Build EP3 thumbnail variants', stage: 'publishing', due: DAYS(6), priority: 'normal', episodeId: hero.id }),
    makeTask({ id: demoId('task', 't5'), title: 'Continuity pass: tail stripes in scene 4', stage: 'continuity', due: DAYS(1), priority: 'high', episodeId: hero.id }),
    makeTask({ id: demoId('task', 't6'), title: 'Write EP4 cold open', stage: 'story', due: DAYS(8), priority: 'low', episodeId: null }),
    makeTask({ id: demoId('task', 't7'), title: 'Export SRT for EP2 and check timing', stage: 'editing', due: DAYS(-1), priority: 'normal', episodeId: null }),
    makeTask({ id: demoId('task', 't8'), title: 'Colour-check rooftop night plates', stage: 'images', due: DAYS(10), priority: 'low', episodeId: null }),
  ];

  const project = makeProject({
    id: projectId,
    name: 'Crazy Little World',
    tagline: 'Four animals. One pizzeria. Zero plan.',
    description: 'A family comedy series about a raccoon, a pigeon, a bulldog and an alien who accidentally run a pizzeria together. Built to demonstrate every module of the studio with real production data.',
    genre: 'Comedy',
    style: 'Classic 2D cartoon, thick outlines, expressive faces, vibrant flat colors, subtle cel shading',
    audience: 'General / family',
    language: 'English',
    format: '2D animation',
    aspect: '16:9',
    resolution: '1920x1080',
    fps: 24,
    status: 'in-production',
    statusLabel: 'In production',
    logo: demoId('asset', 'project-logo'),
    cover: demoId('asset', 'series-cover'),
    notes: 'Demo project. Everything here can be edited or deleted — the studio is empty without it, so deleting the project recreates a fresh demo.',
    references: [demoId('asset', 'series-cover'), demoId('asset', 'project-logo')],
    series: [series],
    characters,
    locations,
    worldElements,
    assets,
    prompts,
    promptHistory: [
      { id: demoId('history', 'h1'), at: DAYS(-2), kind: 'image', label: 'Heist 02-01 — the map', text: 'Overhead of three cartoon animals crouched around a crayon map pinned by pizza boxes…' },
      { id: demoId('history', 'h2'), at: DAYS(-1), kind: 'animation', label: 'Heist 01-01 — push in', text: 'Slow push in over five seconds, dust motes drifting, light flicker on the third second.' },
    ],
    tasks,
    stories,
    production: { autoWizard: null },
  });

  return [project];
}
