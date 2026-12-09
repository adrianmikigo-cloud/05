/* Standalone, focused game runtime: no book/slider engine loaded. */
(()=>{
'use strict';
  const GAME_SCENES = {
    intro: {
      title: 'Ulica, której nie ma', scene: 'ROZDZIAŁ 1 · 01:17 · ŚRÓDMIEŚCIE', audio: 'https://adrianmikigo-cloud.github.io/05/book02/audio/game-intro.mp3', art: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-14-the-ghost-stop.webp', spread: 'prolog-bleed', progress: 12,
      shots: [
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-14-the-ghost-stop.webp', title: 'Przystanek widmo', caption: 'Szeroki plan: przystanek pojawia się dopiero w mgle.', clueId: 'intro-stop', clue: 'Na słupku został bilet z numerem nieistniejącej linii.', item: 'Skasowany bilet' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-02-the-erased-street.webp', title: 'Ulica wymazana z mapy', caption: 'Najazd na linię, której nie ma w miejskim atlasie.', clueId: 'intro-line', clue: 'Pod warstwą tuszu widać starą nazwę: Ślepa 4.', item: 'Nazwa ulicy' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-11-the-fog-on-the-vistula.webp', title: 'Mgła nad Wisłą', caption: 'Punkt widzenia z mostu; światła układają się w strzałkę.', clueId: 'intro-river', clue: 'Odbicie świateł wskazuje na zachód, ku dawnej zajezdni.' },
      ],
      paragraphs: ['01:17. Na szkicowniku Zosi sama pojawia się nowa ulica. Mosiężny żeton wskazuje dwie drogi: archiwum albo starą zajezdnię.'],
      choices: [{ label: 'Iść do archiwum i sprawdzić żeton', next: 'archive', effects: { time: -1, clues: 1 } }, { label: 'Wejść do starej zajezdni', next: 'depot', effects: { time: -1, clues: 1 } }],
    },
    archive: {
      title: 'Archiwum, które nie śpi', scene: 'ROZDZIAŁ 2A · CZYTELNIA NA Miodowej'.toLocaleUpperCase('pl'), audio: 'https://adrianmikigo-cloud.github.io/05/book02/audio/game-archive.mp3', art: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-16-the-archive-ladders.webp', spread: 'ch04-archive', progress: 48,
      shots: [
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-16-the-archive-ladders.webp', title: 'Drabiny archiwum', caption: 'Plan ogólny: jedną z szuflad wysunięto przed chwilą.', clueId: 'archive-drawer', clue: 'Na uchwycie zostało świeże włókno czerwonej wełny.' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-08-the-archive.webp', title: 'Czytelnia po godzinach', caption: 'Półzbliżenie Haliny przy zielonej lampie.', clueId: 'archive-lamp', clue: 'Światło lampy odbija się w szybie ukrytej gabloty.', item: 'Odbity znak' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-14-the-old-photograph.webp', title: 'Fotografia sprzed 70 lat', caption: 'Zbliżenie na piąte dziecko na zdjęciu.', clueId: 'archive-photo', clue: 'Na rewersie ktoś dopisał datę jutrzejszego dnia.', item: 'Data z fotografii' },
      ],
      paragraphs: ['Archiwista otwiera zamkniętą szufladę. W środku: plan zaginionej ulicy i fotografia pięciorga dzieci. Na odwrocie widnieje jutrzejsza data.'],
      choices: [{ label: 'Zabrać fotografię — może ostrzega przed jutrem', next: 'puzzle', result: 'photo', effects: { item: 'Stara fotografia', clues: 2, time: -1 } }, { label: 'Przepisać plan i zostawić zdjęcie', next: 'puzzle', result: 'map', effects: { item: 'Kopia planu', clues: 1, trust: 1 } }],
    },
    depot: {
      title: 'Zajezdnia pod mgłą', scene: 'ROZDZIAŁ 2B · ZA BRAMĄ STAREJ ZAJEZDNI', audio: 'https://adrianmikigo-cloud.github.io/05/book02/audio/game-depot.mp3', art: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-01-the-depot-at-dawn.webp', spread: 'ch13-depot', progress: 48,
      shots: [
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-01-the-depot-at-dawn.webp', title: 'Brama zajezdni', caption: 'Szeroki plan: świt jeszcze nie dotarł do wnętrza hali.', clueId: 'depot-gate', clue: 'Zamek jest otwarty od środka.', item: 'Odprysk mosiądzu' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-27-the-last-tram.webp', title: 'Ostatni tramwaj', caption: 'Niski kąt kamery prowadzi wzrok ku dzwonkowi.', clueId: 'depot-bell', clue: 'Na dzwonku wyryto rytm: trzy, pauza, dwa, pauza, cztery.' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-13-the-underpass-echo.webp', title: 'Echo w tunelu', caption: 'Perspektywa torów znika w ciemności.', clueId: 'depot-tunnel', clue: 'Trzy uderzenia wracają z tunelu jako dwa — ktoś odpowiada.' },
      ],
      paragraphs: ['W pustej hali czeka tramwaj. Dzwonek odpowiada echem z tunelu, a tory na szkicowniku rozchodzą się w pięć stron — po jednej dla każdego z was.'],
      choices: [{ label: 'Odpowiedzieć dzwonkiem: trzy krótkie sygnały', next: 'puzzle', result: 'bell', effects: { item: 'Rytm tramwaju', clues: 2, trust: 1 } }, { label: 'Położyć żeton na torach i zaczekać', next: 'puzzle', result: 'token', effects: { item: 'Ślad pod torami', clues: 1, time: 1 } }],
    },
    puzzle: {
      title: 'Szyfr pod brukiem', scene: 'ZAGADKA · RYTM STAREJ CZWÓRKI', audio: 'https://adrianmikigo-cloud.github.io/05/book02/audio/game-puzzle.mp3', art: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-13-the-underpass-echo.webp', spread: 'ch01-tram', progress: 76,
      shots: [
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-13-the-underpass-echo.webp', title: 'Tunel, który słucha', caption: 'Punkt zbiegu torów prowadzi do zamkniętych drzwi.', clueId: 'puzzle-echo', clue: 'Echo ma trzy dźwięki, dwie pauzy i cztery odbicia.' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-04-the-clock-face.webp', title: 'Zegar na ścianie', caption: 'Zbliżenie: wskazówki zatrzymały się na 3:24.', clueId: 'puzzle-clock', clue: 'Zegar podpowiada kolejność cyfr: 3 — 2 — 4.', item: 'Kod z zegara' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-18-the-bricked-archway.webp', title: 'Zamurowany łuk', caption: 'Za cegłami widać wąską szczelinę światła.', clueId: 'puzzle-arch', clue: 'Zaprawa jest świeża tylko w trzech miejscach.' },
      ],
      paragraphs: ['Trzy uderzenia. Pauza. Dwa. Pauza. Cztery. Powtórz rytm i otwórz przejście.'],
      choices: [
        { label: '3 — 2 — 4 · rytm z kasety Niny', next: 'ending', effects: { solved: true, clues: 2, trust: 1 } },
        { label: '3 — 4 — 2 · spróbujmy odwrócić kolejność', next: 'ending', effects: { solved: false, time: -2, trust: -1 } },
      ],
    },
    ending: {
      title: 'Ulica Pięciu Głosów', scene: 'FINAŁ · PRZED ŚWITEM', audio: 'https://adrianmikigo-cloud.github.io/05/book02/audio/game-ending.mp3', art: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-22-the-bridge-at-dawn.webp', spread: 'epilog-dawn', progress: 100,
      shots: [
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-22-the-bridge-at-dawn.webp', title: 'Most o świcie', caption: 'Finałowy szeroki plan: pięć sylwetek na moście.', clueId: 'ending-bridge', clue: 'Pięć cieni łączy się w jedną linię na mapie.', item: 'Wspólna trasa' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-12-the-second-map.webp', title: 'Druga mapa', caption: 'Widok z góry na linię, która zostaje na papierze.', clueId: 'ending-map', clue: 'Nowa ulica pojawiła się także na współczesnym planie.' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-07-the-rooftop-goodbye.webp', title: 'Pożegnanie na dachu', caption: 'Ostatnie zbliżenie: szkicownik zamyka się o świcie.', clueId: 'ending-roof', clue: 'Na ostatniej stronie czeka puste miejsce na następną przygodę.' },
      ],
      paragraphs: ['Żeton dotyka mapy. Tusz rozlewa się światłem, a dwie drogi łączą w Ulicę Pięciu Głosów.', '{outcome} {puzzle}'],
      choices: [{ label: 'Zagraj jeszcze raz — wybierz inną drogę', restart: true }, { label: 'Wróć do księgi', close: true }],
    },
  };
  const GAME_OUTCOMES = {
    photo: 'fotografia trafia do Zosi i ujawnia, kogo trzeba odnaleźć przed świtem.',
    map: 'przepisany plan pozwala odnaleźć pięć bezpiecznych przejść.',
    bell: 'odpowiedź dzwonka przywołuje motorniczego, który pamięta prawdziwy przebieg trasy.',
    token: 'żeton odsłania zejście do tunelu, którego nie ma na żadnym planie.',
  };
  const GAME_ENDING_AUDIO = {
    photo: 'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-photo.mp3', map: 'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-map.mp3',
    bell: 'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-bell.mp3', token: 'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-token.mp3',
  };
  const GAME_CAPTION_TRACKS = {
    'https://adrianmikigo-cloud.github.io/05/book02/audio/game-intro.mp3': [
      'Jest pierwsza siedemnaście.',
      'W starym szkicowniku Zosi pojawia się nowa linia, choć nikt nie dotykał ołówka.',
      'Prowadzi od nieczynnego przystanku wprost pod zamkniętą bramę dawnej zajezdni.',
      'Z kieszeni wypada mosiężny żeton. Na odwrocie ktoś wyrył: „Nie szukaj ulicy. Zapytaj tych, którzy ją pamiętają”.',
      'Zosia słyszy za sobą kroki. To Antek i Nina. Macie tylko kilka minut, zanim mgła zasłoni ślad. Co robicie?',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/game-archive.mp3': [
      'Wybieracie archiwum. W czytelni pachnie kurzem i mokrym papierem.',
      'Starszy archiwista rozpoznaje żeton, ale nie chce powiedzieć skąd.',
      'Dopiero gdy Nina nuci melodię zapisaną na starej kasecie, mężczyzna otwiera szufladę.',
      'W środku leży plan zaginionej ulicy i fotografia pięciorga dzieci.',
      'Jedno z nich ma twarz archiwisty. Na odwrocie zdjęcia widnieje data: jutro.',
      'Zosia rozumie, że mapa nie pokazuje przeszłości. Ostrzega przed tym, co dopiero nadejdzie.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/game-depot.mp3': [
      'Wybieracie zajezdnię. Brama ustępuje pod naciskiem, choć od lat nie ma tu prądu.',
      'W środku stoi tramwaj z mokrymi liśćmi na dachu.',
      'Kuba znajduje na pulpicie świeży odcisk dłoni.',
      'Antek uruchamia dzwonek, a z tunelu odpowiadają trzy uderzenia.',
      'Zosia rysuje tory, które rozchodzą się w pięć stron. Każda prowadzi do domu jednego z was.',
      'Miasto nie chce, żebyście odnaleźli jedną ulicę. Chce, żebyście zdecydowali, komu najpierw zaufać.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/game-puzzle.mp3': [
      'W bębnie tramwaju ktoś wystukał tajny rytm: trzy uderzenia, pauza, dwa uderzenia, pauza i cztery.',
      'To ten sam znak, który Zosia znalazła na planie.',
      'W tunelu odpowiadają jednak tylko dwa razy.',
      'Jak powtórzycie sygnał, żeby otworzyć przejście?',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/game-ending.mp3': [
      'Wkładacie żeton na środku mapy. Tusz rozlewa się jak światło pod skórą papieru.',
      'Dwie drogi łączą się w jedną, a pod nimi pojawia się nowa nazwa: Ulica Pięciu Głosów.',
      'Zosia zamyka szkicownik. Tym razem linia nie znika.',
      'Nad ranem Warszawa wygląda zupełnie zwyczajnie, ale każde z was pamięta tę samą rzecz:',
      'Miasto odpowiedziało dopiero wtedy, gdy zaczęliście słuchać siebie nawzajem.',
      'Historia na dziś się kończy. Mapa jeszcze nie.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-photo.mp3': [
      'Zosia odwraca fotografię ku światłu. Na odwrocie pojawia się piąte nazwisko — jej własne, zapisane atramentem sprzed siedemdziesięciu lat.',
      'Zdjęcie nie pokazuje, kto zniknie jutro.',
      'Pokazuje, kogo musicie odnaleźć dziś.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-map.mp3': [
      'Przepisany plan rozkładacie na pięć części. Każda wskazuje inne przejście, lecz tylko razem tworzą drogę do domu.',
      'Warszawa nie zgubiła ulicy.',
      'Czekała, aż ktoś odtworzy ją z pamięci wszystkich mieszkańców.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-bell.mp3': [
      'Trzy sygnały odbijają się w tunelu. Odpowiada im dzwonek, potem głos motorniczego: „Wsiadajcie, zanim miasto zmieni zdanie”.',
      'Na tablicy zapala się numer cztery.',
      'Tramwaj rusza trasą, której nie ma na mapie.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-token.mp3': [
      'Żeton wpada między szyny, a tory rozświetlają się bursztynową linią.',
      'Pod brukiem otwiera się wąskie zejście. Z głębi dochodzi szelest ołówka.',
      'Ktoś rysuje dalszy ciąg drogi, czekając na wasz następny krok.',
    ],
  };
  const SAVE_KEY='wf-book02-story-game-v1';
  const initial={node:'intro',result:'',history:[],time:6,clues:0,trust:1,inventory:['Mosiężny żeton'],puzzleSolved:null,foundShots:[]};
  let state={...initial,inventory:[...initial.inventory],history:[],foundShots:[]};
  try{const saved=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(saved&&GAME_SCENES[saved.node])state={...initial,...saved,history:Array.isArray(saved.history)?saved.history:[],inventory:Array.isArray(saved.inventory)?saved.inventory:[...initial.inventory],foundShots:Array.isArray(saved.foundShots)?saved.foundShots:[]}}catch{}
  const GAME_BASE=new URL('.',document.querySelector('script[src*="game.js"]').src);
  const $=id=>document.getElementById(id), el={title:$('title'),scene:$('scene'),caption:$('caption'),choices:$('choices'),audio:$('audio'),rate:$('rate'),status:$('status'),progress:$('progress'),time:$('time'),clues:$('clues'),trust:$('trust'),inventory:$('inventory'),game:$('game'),stageBackgroundA:$('stageBackgroundA'),stageBackgroundB:$('stageBackgroundB'),ambience:$('ambience'),shotToggle:$('shotToggle'),shotCard:$('shotCard'),shotImage:$('shotImage'),shotTitle:$('shotTitle'),shotCopy:$('shotCopy'),feedback:$('feedback'),thumbs:$('thumbnails'),shotPrevious:$('shotPrevious'),shotNext:$('shotNext')};
  let cueLines=[],cueIndex=-1,shots=[],shotIndex=0,visibleWordCount=0,activeBackground=null;
  const persist=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(state))}catch{}};
  const snapshot=()=>({node:state.node,result:state.result,time:state.time,clues:state.clues,trust:state.trust,inventory:[...state.inventory],puzzleSolved:state.puzzleSolved,foundShots:[...state.foundShots]});
  let backdropRequest=0;
  function backdrop(src){if(!src)return;const url=new URL(src,GAME_BASE).href;if(activeBackground?.dataset.src===url)return;const target=activeBackground===el.stageBackgroundA?el.stageBackgroundB:el.stageBackgroundA,request=++backdropRequest,preload=new Image();preload.onload=()=>{if(request!==backdropRequest)return;target.src=url;target.dataset.src=url;target.classList.add('is-visible');if(activeBackground)activeBackground.classList.remove('is-visible');activeBackground=target};preload.onerror=()=>{if(request===backdropRequest)el.status.textContent='Nie udało się wczytać ujęcia: '+url};preload.src=url;if(preload.complete&&preload.naturalWidth)preload.onload();}
  function paintStats(){el.time.textContent=String(state.time).padStart(2,'0');el.clues.textContent=state.clues;el.trust.textContent=state.trust;el.inventory.replaceChildren(...state.inventory.map(item=>{const x=document.createElement('span');x.className='item';x.textContent=item;return x}))}
  function showShot(i){if(!shots.length)return;shotIndex=(i+shots.length)%shots.length;const shot=shots[shotIndex],url=src=>new URL(src,GAME_BASE).href;el.shotImage.onload=null;el.shotImage.onerror=()=>{el.status.textContent='Nie udało się wczytać ujęcia: '+url(shot.src)};el.shotImage.src=url(shot.src);el.shotTitle.textContent=shot.title;el.shotCopy.textContent=shot.caption;el.feedback.textContent='';el.thumbs.replaceChildren(...shots.map((s,n)=>{const b=document.createElement('button'),im=document.createElement('img');im.src=url(s.src);im.alt=s.title;im.loading='eager';b.setAttribute('aria-label',s.title);b.setAttribute('aria-current',String(n===shotIndex));b.append(im);b.onclick=()=>showShot(n);return b}));backdrop(shot.src);}
  function caption(i){if(!cueLines.length)return;const n=Math.max(0,Math.min(cueLines.length-1,i));if(n!==cueIndex){cueIndex=n;el.caption.textContent=cueLines[n].trim();el.caption.classList.remove('cinematic-in');void el.caption.offsetWidth;el.caption.classList.add('cinematic-in');if(shots.length){const frameIndex=n%shots.length;if(frameIndex!==shotIndex)showShot(frameIndex)}}}
  function syncCaption(){if(!cueLines.length||!Number.isFinite(el.audio.duration)||!el.audio.duration)return;const weights=cueLines.map(line=>line.trim().split(/\s+/).length),total=weights.reduce((a,b)=>a+b,0);let marker=Math.max(0,Math.min(total,el.audio.currentTime/el.audio.duration*total)),index=weights.length-1,fraction=1;for(let i=0;i<weights.length;i++){if(marker<weights[i]){index=i;fraction=marker/weights[i];break}marker-=weights[i]}caption(index,fraction)}
  el.audio.addEventListener('timeupdate',syncCaption);el.audio.addEventListener('loadedmetadata',syncCaption);el.audio.addEventListener('ended',()=>{caption(cueLines.length-1,1);el.choices.hidden=false});
  function advance(choice){if(choice.restart){state={...initial,history:[],inventory:[...initial.inventory],foundShots:[]};persist();render();return}if(choice.close)return;state.history.push(snapshot());state.node=choice.next||'ending';state.result=choice.result||state.result;if(choice.effects){state.time=Math.max(0,Math.min(6,state.time+(choice.effects.time||0)));state.clues+=choice.effects.clues||0;state.trust+=choice.effects.trust||0;if(choice.effects.item&&!state.inventory.includes(choice.effects.item))state.inventory.push(choice.effects.item);if(typeof choice.effects.solved==='boolean')state.puzzleSolved=choice.effects.solved}persist();render()}
  function goBack(){if(!state.history.length)return;const history=[...state.history],previous=history.pop();state={...previous,history,foundShots:Array.isArray(previous.foundShots)?previous.foundShots:[]};persist();render()}
  function render(){const back=$('back');back.disabled=!state.history.length;const s=GAME_SCENES[state.node]||GAME_SCENES.intro;el.title.textContent=s.title;el.scene.textContent=s.scene;el.progress.style.width=s.progress+'%';paintStats();shots=s.shots||[];shotIndex=0;if(shots.length)showShot(0);else backdrop(s.art);el.choices.replaceChildren();el.choices.hidden=true;s.choices.forEach(c=>{const b=document.createElement('button');b.className='choice';b.textContent=c.label;b.onclick=()=>advance(c);el.choices.append(b)});const audioPath=state.node==='ending'?(GAME_ENDING_AUDIO[state.result]||s.audio):s.audio;cueLines=GAME_CAPTION_TRACKS[audioPath]||s.paragraphs;cueIndex=-1;el.audio.pause();el.audio.src=audioPath;el.audio.playbackRate=Number(el.rate.value)||.9;caption(0,0);el.audio.play().catch(()=>{el.status.textContent='Narracja niedostępna. Wybierz dalszy ciąg.';el.choices.hidden=false})}
  let ambientContext=null,ambientTimer=0,nightTimer=0,nightSource=null;
  function stopAmbience(){clearInterval(ambientTimer);clearInterval(nightTimer);ambientTimer=nightTimer=0;if(nightSource){try{nightSource.stop()}catch{}nightSource=null}if(ambientContext){const old=ambientContext;ambientContext=null;old.close().catch(()=>{})}}
  function playPianoNote(frequency,delay=0,duration=2){if(!ambientContext)return;const now=ambientContext.currentTime+delay,osc=ambientContext.createOscillator(),gain=ambientContext.createGain();osc.type='triangle';osc.frequency.setValueAtTime(frequency,now);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.09,now+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(gain);gain.connect(ambientContext.destination);osc.start(now);osc.stop(now+duration+.04)}
  function startAmbience(mode){stopAmbience();if(mode==='off')return;const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;ambientContext=new Ctx();ambientContext.resume().catch(()=>{});if(mode==='piano'||mode==='both'){const notes=[261.63,329.63,392,329.63,293.66,349.23,440,349.23,246.94,329.63,392,329.63];let step=0;const play=()=>{const n=notes[step%notes.length];playPianoNote(n,0,2.5);if(step%4===0)playPianoNote(n/2,.02,3.2);step++};play();ambientTimer=setInterval(play,2550)}if(mode==='night'||mode==='both'){const size=ambientContext.sampleRate*3,buffer=ambientContext.createBuffer(1,size,ambientContext.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<size;i++)data[i]=(Math.random()*2-1)*.28;nightSource=ambientContext.createBufferSource();nightSource.buffer=buffer;nightSource.loop=true;const filter=ambientContext.createBiquadFilter(),gain=ambientContext.createGain();filter.type='lowpass';filter.frequency.value=620;gain.gain.value=.12;nightSource.connect(filter);filter.connect(gain);gain.connect(ambientContext.destination);nightSource.start();const chirp=()=>{if(!ambientContext)return;const osc=ambientContext.createOscillator(),g=ambientContext.createGain(),t=ambientContext.currentTime;osc.type='sine';osc.frequency.setValueAtTime(2450,t);osc.frequency.exponentialRampToValueAtTime(3100,t+.18);osc.frequency.exponentialRampToValueAtTime(2350,t+.48);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.018,t+.06);g.gain.exponentialRampToValueAtTime(.0001,t+.5);osc.connect(g);g.connect(ambientContext.destination);osc.start(t);osc.stop(t+.52)};chirp();nightTimer=setInterval(chirp,3200)}}
  try{const savedAmbience=localStorage.getItem('wf-game-ambience');if(['off','piano','night','both'].includes(savedAmbience))el.ambience.value=savedAmbience}catch{}
  el.ambience.addEventListener('change',()=>{try{localStorage.setItem('wf-game-ambience',el.ambience.value)}catch{}startAmbience(el.ambience.value)});
  $('shotToggle').onclick=()=>{el.shotCard.hidden=!el.shotCard.hidden};$('shotClose').onclick=()=>el.shotCard.hidden=true;el.shotPrevious.onclick=()=>showShot(shotIndex-1);el.shotNext.onclick=()=>showShot(shotIndex+1);$('inspect').onclick=()=>{const s=shots[shotIndex];if(!s)return;if(!state.foundShots.includes(s.clueId)){state.foundShots.push(s.clueId);state.clues++;if(s.item&&!state.inventory.includes(s.item))state.inventory.push(s.item);persist();paintStats()}el.feedback.textContent=s.clue+(s.item?' · Znaleziono: '+s.item+'.':'')};$('mute').onclick=e=>{el.audio.muted=!el.audio.muted;e.currentTarget.setAttribute('aria-pressed',String(el.audio.muted));e.currentTarget.textContent=el.audio.muted?'Włącz dźwięk':'Wycisz'};$('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();
  $('back').onclick=goBack;$('restart').onclick=()=>{state={...initial,inventory:[...initial.inventory],history:[],foundShots:[]};persist();render()};
  render();
})();
