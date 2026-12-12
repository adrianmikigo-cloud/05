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

const URL_LIMIT=400;
function sanitizeImage(value){
  if(typeof value!=='string')return '';
  const raw=value.trim();
  // Własny kadr z URL: dozwolone tylko http(s), bez cudzysłowów i spacji.
  if(/^https?:\/\//i.test(raw)){
    if(raw.length>URL_LIMIT||/[\s"'<>]/.test(raw))return '';
    try{const parsed=new URL(raw);if(parsed.protocol!=='https:'&&parsed.protocol!=='http:')return '';return raw;}catch{return '';
    }
  }
  const path=raw.replace(/^\/+/,'').replace(/[^a-zA-Z0-9/._-]/g,'').slice(0,IMAGE_LIMIT);
  return path.includes('..')?'':path;
}

// Warianty warunkowe dialogu: numer wariantu + jego tekst/mówca.
// Warunki (when) zostają nietknięte — edytujemy tylko brzmienie linii.
function sanitizeDialogueVariants(raw){
  if(!Array.isArray(raw)||!raw.length||raw.length>49)return null;
  const out=[];
  for(const item of raw){
    if(!item||typeof item!=='object')continue;
    const i=item.i;
    if(typeof i!=='number'||!Number.isInteger(i)||i<0||i>49)continue;
    const entry={i};
    const text=sanitizeText(item.text);
    if(text)entry.text=text;
    const speaker=sanitizeSpeaker(item.speaker);
    if(speaker)entry.speaker=speaker;
    if(entry.text||entry.speaker)out.push(entry);
  }
  out.sort((a,b)=>a.i-b.i);
  return out.length?out:null;
}

// Ślad do zbadania: nazwa przedmiotu i treść clue; flaga zostaje z data.js.
function sanitizeInspect(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const out={};
  const clue=sanitizeLine(raw.clue,300);
  const item=sanitizeLine(raw.item,60);
  if(clue)out.clue=clue;
  if(item)out.item=item;
  return Object.keys(out).length?out:null;
}

// Pola nagłówka sceny: jedna linia, krótkie, bez znaczników.
function sanitizeLine(value,max){
  if(typeof value!=='string')return '';
  return value.replace(/\s+/g,' ').trim().slice(0,max);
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

const HEADER_FIELDS=[['title',80],['kicker',80],['location',80],['caption',400]];
// Pola karty misji (rozdział): to, co widać na karcie „ROZDZIAŁ 01".
const MISSION_FIELDS=[['title',80],['chapter',80],['location',80],['description',400]];

// Cele misji (journal/HUD): mapa id → tekst; id i reszta struktury z data.js.
function sanitizeMissionObjectives(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const out={};
  for(const [id,text] of Object.entries(raw)){
    if(typeof id!=='string'||id.length>60||!/^[a-z0-9][a-z0-9._-]*$/i.test(id))continue;
    const clean=sanitizeLine(text,200);
    if(clean)out[id]=clean;
  }
  return Object.keys(out).length?out:null;
}

function sanitizeMission(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const out={};
  for(const [field,max] of MISSION_FIELDS){
    const clean=sanitizeLine(raw[field],max);
    if(clean)out[field]=clean;
  }
  const objectives=sanitizeMissionObjectives(raw.objectives);
  if(objectives)out.objectives=objectives;
  return Object.keys(out).length?out:null;
}

function sanitizeChoiceLabels(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const out={};
  for(const [id,label] of Object.entries(raw)){
    if(typeof id!=='string'||!(/^[a-z0-9][a-z0-9._-]*$/i.test(id)&&id.length<=80))continue;
    const clean=sanitizeLine(label,160);
    if(clean)out[id]=clean;
  }
  return Object.keys(out).length?out:null;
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
  for(const [field,max] of HEADER_FIELDS){
    const clean=sanitizeLine(raw[field],max);
    if(clean)entry[field]=clean;
  }
  const choiceLabels=sanitizeChoiceLabels(raw.choiceLabels);
  if(choiceLabels)entry.choiceLabels=choiceLabels;
  const dialogueVariants=sanitizeDialogueVariants(raw.dialogueVariants);
  if(dialogueVariants)entry.dialogueVariants=dialogueVariants;
  const inspect=sanitizeInspect(raw.inspect);
  if(inspect)entry.inspect=inspect;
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
    if(clean.text||clean.image||clean.dialogue||clean.title||clean.kicker||clean.location||clean.caption||clean.choiceLabels||clean.dialogueVariants||clean.inspect)out.scenes[sceneId]=clean;
  }
  const missions=raw.missions&&typeof raw.missions==='object'&&!Array.isArray(raw.missions)?raw.missions:{};
  for(const [missionId,entry] of Object.entries(missions)){
    if(typeof missionId!=='string'||missionId.length>40||!/^[a-z0-9][a-z0-9._-]*$/i.test(missionId))continue;
    const clean=sanitizeMission(entry);
    if(clean){
      if(!out.missions)out.missions={};
      out.missions[missionId]=clean;
    }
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
  if(entry.text||entry.image||entry.dialogue||entry.title||entry.kicker||entry.location||entry.caption||entry.choiceLabels||entry.dialogueVariants||entry.inspect)scenes[sceneId]=entry;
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

// Nagłówek sceny (title/kicker/location/caption): puste pole kasuje nadpis,
// przez co wartość równa oryginałowi wraca do wersji z data.js.
export function setSceneHeader(edition,sceneId,values){
  return withScene(edition,sceneId,entry=>{
    for(const [field,max] of HEADER_FIELDS){
      const clean=sanitizeLine(values&&values[field],max);
      if(clean)entry[field]=clean;
      else delete entry[field];
    }
  });
}

// Etykieta jednego wyboru: pusta wartość kasuje nadpis (wraca oryginał).
export function setChoiceLabel(edition,sceneId,choiceId,label){
  if(typeof choiceId!=='string'||!/^[a-z0-9][a-z0-9._-]*$/i.test(choiceId))return edition;
  return withScene(edition,sceneId,entry=>{
    const clean=sanitizeLine(label,160);
    const labels={...(entry.choiceLabels||{})};
    if(clean)labels[choiceId]=clean;
    else delete labels[choiceId];
    if(Object.keys(labels).length)entry.choiceLabels=labels;
    else delete entry.choiceLabels;
  });
}

// Jeden wariant dialogu: puste pole kasuje tę część nadpisu; pusty wpis
// w ogóle znika, a scena wraca do oryginalnych wariantów z data.js.
export function setDialogueVariant(edition,sceneId,index,patch){
  if(typeof index!=='number'||!Number.isInteger(index)||index<0||index>49)return edition;
  return withScene(edition,sceneId,entry=>{
    const list=(entry.dialogueVariants||[]).filter(item=>item.i!==index);
    const next={i:index};
    const text=sanitizeText(patch&&patch.text);
    if(text)next.text=text;
    const speaker=sanitizeSpeaker(patch&&patch.speaker);
    if(speaker)next.speaker=speaker;
    if(next.text||next.speaker)list.push(next);
    list.sort((a,b)=>a.i-b.i);
    if(list.length)entry.dialogueVariants=list;
    else delete entry.dialogueVariants;
  });
}

// Ślad do zbadania: nadpisuje clue/item, flaga i cała reszta zostają.
export function setSceneInspect(edition,sceneId,values){
  return withScene(edition,sceneId,entry=>{
    const out={};
    const clue=sanitizeLine(values&&values.clue,300);
    const item=sanitizeLine(values&&values.item,60);
    if(clue)out.clue=clue;
    if(item)out.item=item;
    if(Object.keys(out).length)entry.inspect=out;
    else delete entry.inspect;
  });
}

function withMission(edition,missionId,mutate){
  const out={...(edition&&typeof edition==='object'?edition:{version:EDITION_VERSION,scenes:{}})};
  if(!out.scenes)out.scenes={};
  const missions={...(out.missions||{})};
  const entry={...(missions[missionId]||{})};
  mutate(entry);
  if(Object.keys(entry).length)missions[missionId]=entry;
  else delete missions[missionId];
  if(Object.keys(missions).length)out.missions=missions;
  else delete out.missions;
  return out;
}

// Karta misji (tytuł/rozdział/lokacja/opis): puste pole kasuje nadpis.
export function setMissionHeader(edition,missionId,values){
  if(typeof missionId!=='string'||missionId.length>40||!/^[a-z0-9][a-z0-9._-]*$/i.test(missionId))return edition;
  return withMission(edition,missionId,entry=>{
    for(const [field,max] of MISSION_FIELDS){
      const clean=sanitizeLine(values&&values[field],max);
      if(clean)entry[field]=clean;
      else delete entry[field];
    }
  });
}

// Tekst jednego celu misji: puste pole kasuje nadpis (wraca oryginał).
export function setMissionObjective(edition,missionId,objectiveId,text){
  if(typeof missionId!=='string'||missionId.length>40||!/^[a-z0-9][a-z0-9._-]*$/i.test(missionId))return edition;
  if(typeof objectiveId!=='string'||objectiveId.length>60||!/^[a-z0-9][a-z0-9._-]*$/i.test(objectiveId))return edition;
  return withMission(edition,missionId,entry=>{
    const clean=sanitizeLine(text,200);
    const objectives={...(entry.objectives||{})};
    if(clean)objectives[objectiveId]=clean;
    else delete objectives[objectiveId];
    if(Object.keys(objectives).length)entry.objectives=objectives;
    else delete entry.objectives;
  });
}

// Oryginał karty misji (przed nałożeniem edycji) — do clear-if-equal w UI.
export function originalMission(missionId){
  return pristine.get(`mission:${missionId}`)||null;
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
  const missions={};
  for(const source of [base,local]){
    const sourceMissions=source&&source.missions&&typeof source.missions==='object'?source.missions:null;
    if(sourceMissions){
      for(const [missionId,entry] of Object.entries(sourceMissions)){
        if(typeof missionId!=='string'||missionId.length>40||!/^[a-z0-9][a-z0-9._-]*$/i.test(missionId))continue;
        const clean=sanitizeMission(entry);
        if(clean){
          const merged={...(missions[missionId]||{}),...clean};
          if(clean.objectives&&missions[missionId]&&missions[missionId].objectives){
            merged.objectives={...missions[missionId].objectives,...clean.objectives};
          }
          missions[missionId]=merged;
        }
      }
    }
    // Both shapes: a full edition ({version, scenes}) and the raw scene map
    // published as world.sceneEditions in data.js.
    const scenes=source&&(source.scenes||source);
    if(!scenes||typeof scenes!=='object')continue;
    for(const [sceneId,entry] of Object.entries(scenes)){
      const clean=sceneEntry(entry);
      if(!clean.text&&!clean.image&&!clean.dialogue&&!clean.title&&!clean.kicker&&!clean.location&&!clean.caption&&!clean.choiceLabels&&!clean.dialogueVariants&&!clean.inspect)continue;
      out.scenes[sceneId]={...(out.scenes[sceneId]||{}),...clean};
    }
  }
  if(Object.keys(missions).length)out.missions=missions;
  return out;
}

export function countOverrides(edition){
  const scenes=edition&&edition.scenes?Object.keys(edition.scenes).length:0;
  const missions=edition&&edition.missions?Object.keys(edition.missions).length:0;
  return scenes+missions;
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
  // Karty misji: published warstwa world.missionEditions + lokalna edition.missions
  // (lokalna wygrywa) — tak samo jak sceny przez world.sceneEditions.
  const publishedMissions=world&&world.missionEditions&&typeof world.missionEditions==='object'?world.missionEditions:{};
  const localMissions=edition&&edition.missions&&typeof edition.missions==='object'?edition.missions:{};
  for(const [missionId,mission] of Object.entries(world&&world.missions?world.missions:{})){
    const mKey=`mission:${missionId}`;
    if(!pristine.has(mKey))pristine.set(mKey,{title:mission.title,chapter:mission.chapter,location:mission.location,description:mission.description,objectives:Array.isArray(mission.objectives)?mission.objectives.map(objective=>({...objective})):mission.objectives});
    const mOriginal=pristine.get(mKey);
    const mOverride=(publishedMissions[missionId]&&localMissions[missionId])
      ?{...publishedMissions[missionId],...localMissions[missionId]}
      :(localMissions[missionId]||publishedMissions[missionId]||null);
    for(const [field] of MISSION_FIELDS){
      mission[field]=mOverride&&mOverride[field]?mOverride[field]:mOriginal[field];
    }
    // Cele: zawsze odbudowane z oryginału + nadpis po id (pusty nadpis = oryginał).
    if(Array.isArray(mOriginal.objectives)){
      const oOverrides=mOverride&&mOverride.objectives&&typeof mOverride.objectives==='object'?mOverride.objectives:null;
      mission.objectives=mOriginal.objectives.map(objective=>{
        const text=oOverrides&&typeof oOverrides[objective.id]==='string'&&oOverrides[objective.id]?oOverrides[objective.id]:objective.text;
        return text===objective.text?objective:{...objective,text};
      });
    }
    (mission.scenes||[]).forEach((scene,index)=>{
      const key=typeof scene.id==='string'&&scene.id?scene.id:`${missionId}:${index}`;
      if(!pristine.has(key))pristine.set(key,{text:scene.text,conditionText:scene.conditionText,image:scene.image,video:scene.video,dialogue:scene.dialogue,title:scene.title,kicker:scene.kicker,location:scene.location,caption:scene.caption,choices:Array.isArray(scene.choices)?scene.choices.map(choice=>({...choice})):scene.choices,inspect:scene.inspect&&{...scene.inspect}});
      const original=pristine.get(key);
      const override=overrides[scene.id];
      scene.text=override&&override.text?override.text:original.text;
      scene.conditionText=override&&override.text!==undefined?undefined:original.conditionText;
      scene.image=override&&override.image?override.image:original.image;
      // Wybrany kadr zastępuje też klip: inaczej video zasłaniałoby tło.
      scene.video=override&&override.image?undefined:original.video;
      // Dialog: linia bazowa bez wariantów — resolveDialogue nie ma już z czego
      // wybierać, więc edycja pokaże się niezależnie od flag. Bez nadpisu bazy
      // warianty zostają i tylko ich tekst/mówca są patchowane (dialogueVariants).
      if(override&&override.dialogue&&override.dialogue.text){
        scene.dialogue={speaker:override.dialogue.speaker||(original.dialogue&&original.dialogue.speaker)||'',text:override.dialogue.text};
      }else{
        scene.dialogue=original.dialogue;
        const patches=override&&Array.isArray(override.dialogueVariants)?override.dialogueVariants:null;
        if(patches&&original.dialogue&&Array.isArray(original.dialogue.variants)&&original.dialogue.variants.length){
          const byIndex=new Map(patches.map(item=>[item.i,item]));
          scene.dialogue={...original.dialogue,variants:original.dialogue.variants.map((variant,i)=>{
            const patch=byIndex.get(i);
            if(!patch)return variant;
            const merged={...variant};
            if(patch.text)merged.text=patch.text;
            if(patch.speaker)merged.speaker=patch.speaker;
            return merged;
          })};
        }
      }
      // Ślad: nadpis tylko gdy podany, flaga i klucz zawsze z oryginału.
      scene.inspect=original.inspect
        ? {...original.inspect,
           ...(override&&override.inspect&&override.inspect.clue?{clue:override.inspect.clue}:{}),
           ...(override&&override.inspect&&override.inspect.item?{item:override.inspect.item}:{})}
        : original.inspect;
      // Nagłówek: nadpis tylko gdy podany, w przeciwnym razie oryginał.
      for(const [field] of HEADER_FIELDS){
        scene[field]=override&&override[field]?override[field]:original[field];
      }
      // Etykiety wyborów: kopia oryginalnej tablicy, potem nadpis po id.
      scene.choices=Array.isArray(original.choices)?original.choices.map(choice=>({...choice})):original.choices;
      const labels=override&&override.choiceLabels;
      if(labels&&Array.isArray(scene.choices)){
        for(const choice of scene.choices){
          if(typeof labels[choice.id]==='string'&&labels[choice.id])choice.label=labels[choice.id];
        }
      }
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
  const missions=(edition&&edition.missions)||{};
  let out=`// FIVE VOICES — edycje scen wygenerowane z edytora w szufladzie reżysera.\n// Wklej poniższe pole do world w js/data.js (obok missionOrder), aby edycje\n// obowiązywały wszystkich graczy — lokalna warstwa przeglądarki nadal wygrywa.\nsceneEditions: ${JSON.stringify(scenes,null,2)},\n`;
  if(Object.keys(missions).length)out+=`missionEditions: ${JSON.stringify(missions,null,2)},\n`;
  return out;
}

// Wczytanie eksportu z edytora: surowy JSON ({scenes, missions} albo sama mapa
// scen) albo fragment `sceneEditions: {...}` z editionSnippet(). Zwraca
// znormalizowaną edycję albo null dla śmieci.
export function parseEdition(text){
  if(typeof text!=='string'||!text.trim())return null;
  const trimmed=text.trim();
  const extract=(pattern)=>{
    const at=trimmed.search(pattern);
    if(at<0)return null;
    const start=trimmed.indexOf('{',at);
    if(start<0)return null;
    let depth=0,end=-1,inString=false,escaped=false;
    for(let i=start;i<trimmed.length;i++){
      const ch=trimmed[i];
      if(inString){
        if(escaped)escaped=false;
        else if(ch==='\\')escaped=true;
        else if(ch==='"')inString=false;
        continue;
      }
      if(ch==='"'){inString=true;continue;}
      if(ch==='{')depth++;
      else if(ch==='}'){depth--;if(depth===0){end=i+1;break;}}
    }
    if(end<0)return null;
    try{return JSON.parse(trimmed.slice(start,end));}catch{return null;}
  };
  let raw=null;
  let fromJson=false;
  if(trimmed.startsWith('{')){
    try{raw=JSON.parse(trimmed);fromJson=true;}catch{raw=null;}
  }
  if(fromJson&&raw&&typeof raw==='object'){
    // JSON: pełna edycja albo sama mapa scen ({"intro-1": {...}}).
    if(!raw.scenes&&!raw.missions)raw={scenes:raw};
  }else{
    const scenes=extract(/sceneEditions\s*:/);
    const missions=extract(/missionEditions\s*:/);
    if(!scenes&&!missions)return null;
    raw={};
    if(scenes&&typeof scenes==='object'&&!Array.isArray(scenes))raw.scenes=scenes;
    if(missions&&typeof missions==='object'&&!Array.isArray(missions))raw.missions=missions;
  }
  const edition=normalizeEdition(raw);
  const sceneCount=Object.keys(edition.scenes).length;
  const missionCount=edition.missions?Object.keys(edition.missions).length:0;
  return sceneCount||missionCount?edition:null;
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
