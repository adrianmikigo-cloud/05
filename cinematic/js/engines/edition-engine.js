// edition-engine — warstwa edycji scen: tekst narracji + kadr key frame w tle.
// Zgodnie z konwencją dokumentu: czysty, testowalny kod bez DOM, bez fetcha,
// bez API i zapisu do storage poza jawne loadEdition()/saveEdition().
// Edycje gracza trzyma localStorage (fv-edition-v1), a edycje wklejone do
// data.js (world.sceneEditions) tworzą trwałą, opublikowaną warstwę.
export const EDITION_KEY='fv-edition-v1';
export const EDITION_VERSION=1;
const TEXT_LIMIT=800;
const IMAGE_LIMIT=180;
const pristine=new Map();

function sanitizeImage(value){
  if(typeof value!=='string')return '';
  const path=value.trim().replace(/^\/+/,'').replace(/[^a-zA-Z0-9/._-]/g,'').slice(0,IMAGE_LIMIT);
  return path.includes('..')?'':path;
}

function sanitizeText(value){
  if(typeof value!=='string')return '';
  return value.replace(/\r\n?/g,'\n').trim().slice(0,TEXT_LIMIT);
}

function sanitizeSpeaker(value){
  if(typeof value!=='string')return '';
  return value.replace(/\s+/g,' ').trim().slice(0,40);
}

// Dialog to zawsze pełne zastąpienie linii: bez wariantów warunkowych
// (ich teksty i tak nadpisywałyby pole base w resolveDialogue).
function sanitizeDialogue(raw){
  if(!raw||typeof raw!=='object')return null;
  const text=sanitizeText(raw.text);
  if(!text)return null;
  return {speaker:sanitizeSpeaker(raw.speaker),text};
}

function sceneEntry(raw){
  const entry={};
  if(!raw||typeof raw!=='object')return entry;
  const text=sanitizeText(raw.text);
  const image=sanitizeImage(raw.image);
  const dialogue=sanitizeDialogue(raw.dialogue);
  if(text)entry.text=text;
  if(image)entry.image=image;
  if(dialogue)entry.dialogue=dialogue;
  return entry;
}

// Twarda normalizacja: obcy kształt danych nigdy nie trafia do storage ani do gry.
export function normalizeEdition(raw){
  const out={version:EDITION_VERSION,scenes:{}};
  if(!raw||typeof raw!=='object')return out;
  const scenes=raw.scenes&&typeof raw.scenes==='object'?raw.scenes:{};
  for(const [sceneId,entry] of Object.entries(scenes)){
    // id musi wyglądać jak prawdziwy identyfikator sceny: litera + [a-z0-9._-].
    if(typeof sceneId!=='string'||sceneId.length>100||!/^[a-z0-9][a-z0-9._-]*$/i.test(sceneId)||!/[a-z]/i.test(sceneId))continue;
    const clean=sceneEntry(entry);
    if(clean.text||clean.image||clean.dialogue)out.scenes[sceneId]=clean;
  }
  return out;
}

export function getOverride(edition,sceneId){
  return edition&&edition.scenes&&edition.scenes[sceneId]?edition.scenes[sceneId]:null;
}

function withScene(edition,sceneId,mutate){
  const scenes={...(edition&&edition.scenes)||{}};
  const entry={...(scenes[sceneId]||{})};
  mutate(entry);
  if(entry.text||entry.image||entry.dialogue)scenes[sceneId]=entry;
  else delete scenes[sceneId];
  return {version:EDITION_VERSION,scenes};
}

export function setSceneText(edition,sceneId,text){
  const clean=sanitizeText(text);
  return withScene(edition,sceneId,entry=>{if(clean)entry.text=clean;else delete entry.text;});
}

export function setSceneImage(edition,sceneId,image){
  const clean=sanitizeImage(image);
  return withScene(edition,sceneId,entry=>{if(clean)entry.image=clean;else delete entry.image;});
}

// Pusta kwestia kasuje tylko pole dialogu (tekst i kadr sceny zostają).
export function setSceneDialogue(edition,sceneId,line){
  const clean=sanitizeDialogue(line);
  return withScene(edition,sceneId,entry=>{if(clean)entry.dialogue=clean;else delete entry.dialogue;});
}

export function clearSceneOverride(edition,sceneId){
  const scenes={...(edition&&edition.scenes)||{}};
  delete scenes[sceneId];
  return {version:EDITION_VERSION,scenes};
}

export function clearAllOverrides(){
  return {version:EDITION_VERSION,scenes:{}};
}

// Warstwa lokalna (localStorage) wygrywa pole po polu z warstwą opublikowaną
// (world.sceneEditions z data.js) — tak, by wyczyszczenie lokalnego pola
// odsłaniało edycję opublikowaną, a nie wymazywało ją.
export function mergeEditions(base,local){
  const out={version:EDITION_VERSION,scenes:{}};
  for(const source of [base,local]){
    const scenes=source&&source.scenes;
    if(!scenes||typeof scenes!=='object')continue;
    for(const [sceneId,entry] of Object.entries(scenes)){
      const clean=sceneEntry(entry);
      if(!clean.text&&!clean.image&&!clean.dialogue)continue;
      out.scenes[sceneId]={...(out.scenes[sceneId]||{}),...clean};
    }
  }
  return out;
}

export function countOverrides(edition){
  return edition&&edition.scenes?Object.keys(edition.scenes).length:0;
}

// Oryginał z data.js (sprzed nałożenia edycji) — do kafelka „Oryginał"
// i podglądu „co wróci po przywróceniu".
export function originalOf(sceneId){
  return pristine.get(sceneId)||null;
}

// Nakładanie edycji na world: idempotentne (przywraca oryginał z kopii
// pierwotnej, potem kładzie edycję), więc można je wołać po każdym zapisie.
// Dzięki mutacji danych spójne są WSZYSTKIE powierzchnie: story, slider,
// storyboard atlasu, trailery, karty miejsc — bez modyfikowania silników.
export function applyEdition(world,edition){
  const overrides=edition&&edition.scenes?edition.scenes:{};
  for(const [missionId,mission] of Object.entries(world&&world.missions?world.missions:{})){
    (mission.scenes||[]).forEach((scene,index)=>{
      const key=typeof scene.id==='string'&&scene.id?scene.id:`${missionId}:${index}`;
      if(!pristine.has(key))pristine.set(key,{text:scene.text,conditionText:scene.conditionText,image:scene.image,video:scene.video,dialogue:scene.dialogue});
      const original=pristine.get(key);
      const override=overrides[scene.id];
      scene.text=override&&override.text?override.text:original.text;
      scene.conditionText=override&&override.text!==undefined?undefined:original.conditionText;
      scene.image=override&&override.image?override.image:original.image;
      // Wybrany kadr zastępuje też klip: inaczej video zasłaniałoby tło.
      scene.video=override&&override.image?undefined:original.video;
      // Dialog: linia bez wariantów — resolveDialogue nie ma już z czego wybierać,
      // więc edycja pokaże się niezależnie od flag; bez edycji wraca oryginał.
      scene.dialogue=override&&override.dialogue&&override.dialogue.text
        ? {speaker:override.dialogue.speaker||(original.dialogue&&original.dialogue.speaker)||'',text:override.dialogue.text}
        : original.dialogue;
    });
  }
}

// Jawny zapis do localStorage — jedyny storage w module (jak save-engine).
export function loadEdition(){
  try{
    if(typeof localStorage==='undefined')return normalizeEdition(null);
    return normalizeEdition(JSON.parse(localStorage.getItem(EDITION_KEY)));
  }catch{
    return normalizeEdition(null);
  }
}

export function saveEdition(edition){
  try{
    if(typeof localStorage==='undefined')return false;
    localStorage.setItem(EDITION_KEY,JSON.stringify(normalizeEdition(edition)));
    return true;
  }catch{
    return false;
  }
}

// Fragment gotowy do wklejenia w world (data.js) — trwała publikacja edycji.
export function editionSnippet(edition){
  const scenes=(edition&&edition.scenes)||{};
  return `// FIVE VOICES — edycje scen wygenerowane z edytora w szufladzie reżysera.\n// Wklej poniższe pole do world w js/data.js (obok missionOrder), aby edycje\n// obowiązywały wszystkich graczy — lokalna warstwa przeglądarki nadal wygrywa.\nsceneEditions: ${JSON.stringify(scenes,null,2)},\n`;
}

// Cały plik data.js z wbitymi edycjami: nagłówek i walidator zostają ze
// źródła szablonu (znaczniki `export const world` / `export function validateWorld`),
// a world leci jako JSON — edycje są już w polach scen (conditionText/video
// zniknęły przy nadpisaniu), więc sceneEditions wraca puste.
export function buildDataJs(source,world){
  if(typeof source!=='string'||!world||typeof world!=='object')return '';
  const start=source.indexOf('export const world');
  const end=source.indexOf('export function validateWorld');
  if(start<0||end<=start)return '';
  const middle=source.slice(start,end);
  if(!/^export const world = \{[\s\S]*\};\s*$/.test(middle))return '';
  const exportWorld={...world,sceneEditions:{}};
  return '// FIVE VOICES — data.js z edytora scen (wersja gracza, edycje w polach scen).\n'
    +'// Po podmianie pliku zbij wersję ?v= we wszystkich importach data.js.\n'
    +source.slice(0,start)
    +'export const world = '+JSON.stringify(exportWorld,null,2)+';\n\n'
    +source.slice(end);
}
