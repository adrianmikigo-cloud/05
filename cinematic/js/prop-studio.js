/* STUDIO SCEN — scenariusz scen z jednym ruchomym przedmiotem.
   Każdy przedmiot ma: geometrię SVG, sensowny zakres ruchu, dźwięk, teksty i beaty.
   Podgląd liczy transformację tak samo jak silnik gry (progress 0–1 + easing). */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = (n, l = 2) => String(n).padStart(l, '0');

  /* ───────────────── easing (te same krzywe co w silniku) ───────────────── */
  const EASE = {
    'linear': t => t,
    'ease-in-out': t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
    'ease-out': t => 1 - Math.pow(1 - t, 3),
    'ease-in': t => t * t * t,
    'step': t => (t < .35 ? 0 : 1),
    'spring': t => 1 - Math.cos(t * Math.PI * 2.4) * Math.exp(-t * 4.2)
  };

  /* ───────────────── biblioteka przedmiotów ───────────────── */
  const ICON = {
    trapdoor: '<path d="M3 16h18M6 16l3-9h6l3 9M8 7h8"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    crane: '<path d="M3 20h18M6 20V6h13M6 9h6M15 6v6"/><circle cx="15" cy="15" r="2"/>',
    valve: '<circle cx="12" cy="12" r="6"/><path d="M12 6v12M6 12h12M3 12h3M18 12h3"/>',
    lift: '<rect x="6" y="4" width="12" height="16" rx="1"/><path d="M9 8v8M15 8v8"/>',
    belt: '<rect x="3" y="11" width="18" height="5" rx="2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    jib: '<path d="M5 20V8l11-3M5 12h8M14 5v6"/><path d="M14 11v4"/>',
    fan: '<circle cx="12" cy="12" r="8"/><path d="M12 12c0-3 2-4 2-6M12 12c3 0 4 2 6 2M12 12c0 3-2 4-2 6"/>',
    curtain: '<path d="M3 4h18M6 4v16M18 4v16"/><path d="M6 4c3 4 3 12 0 16M18 4c-3 4-3 12 0 16"/>',
    spot: '<path d="M8 4h8l-1 5H9zM9 9l-3 11h12L15 9"/><path d="M12 20v1"/>',
    pump: '<rect x="5" y="10" width="10" height="7" rx="1"/><path d="M15 13h4V7M8 10V6h4v4"/>',
    turntable: '<ellipse cx="12" cy="15" rx="9" ry="4"/><path d="M12 4v7M9 7l3-3 3 3"/>'
  };

  const PROPS = {
    trapdoor: {
      anchor: [800, 646], k: 1.5,
      name: 'ZAPADNIA', icon: ICON.trapdoor, unit: 'px', from: 0, to: 250, step: 5,
      sound: 'metal', axis: 'x', pivot: null, range: [[120, 300]],
      text: 'W hali pod sufitem wisi jeszcze kurz. Zapadnia w podłodze jest zamknięta — do pierwszej próby.',
      line: 'Otwórz to. Powoli.',
      effect: 'odkrywa zejście do tunelu i ustawia flagę trapdoor_open',
      lines: ['Otwórz to. Powoli.', 'Pod nami jest drugie miasto.', 'Zamknij. Ktoś idzie.'],
      build: () => `
        <path d="M682 640h236l14 84H668Z" fill="#03060a" stroke="#2a3644" stroke-width="3"/>
        <path d="M682 640h236l14 84H668Z" fill="url(#lampGlow)" opacity=".18"/>
        <g stroke="#e8ad60" stroke-width="5" opacity=".38" stroke-linecap="round">
          <path d="M706 708h188M700 730h198"/>
        </g>
        <path d="M682 724h236" stroke="#8fa2b6" stroke-width="2" opacity=".18"/>
        <g id="trapPanel">
          <path d="M682 636h236l10 16H672Z" fill="#384555" stroke="#4d6076" stroke-width="2"/>
          <path d="M682 636h236" stroke="#f0b35b" stroke-width="3" opacity=".45"/>
          <circle cx="742" cy="645" r="4" fill="#0b1118" stroke="#7e93a8" stroke-width="1.5"/>
          <circle cx="858" cy="645" r="4" fill="#0b1118" stroke="#7e93a8" stroke-width="1.5"/>
        </g>`
    },
    clock: {
      anchor: [1180, 300], k: 1.18,
      name: 'ZEGAR', icon: ICON.clock, unit: '°', from: 0, to: 300, step: 5,
      sound: 'tick', axis: 'rot', pivot: [1180, 300], range: [[120, 360], [540, 900]],
      text: 'Zegar nad drzwiami zatrzymał się o 01:17. Wskazówka drga, jakby chciała ruszyć.',
      line: 'Przesuń wskazówkę. To nie jest godzina — to kombinacja.',
      effect: 'odblokowuje skrytkę, jeśli wskazówka stanie na 01:17',
      lines: ['To nie godzina. To kombinacja.', 'Zegar chodzi do tyłu.', 'Słyszysz? Zawsze o 01:17.'],
      build: () => `
        <g>
          <circle cx="1180" cy="300" r="86" fill="#0d141c" stroke="#3c4a5b" stroke-width="6"/>
          <circle cx="1180" cy="300" r="74" fill="none" stroke="#1b2530" stroke-width="2"/>
          <g stroke="#8fa2b6" stroke-width="3" opacity=".8">
            <path d="M1180 232v12M1180 356v12M1112 300h12M1236 300h12"/>
          </g>
          <g id="clockHand" stroke="#f0b35b" stroke-width="5" stroke-linecap="round">
            <path d="M1180 300 L1180 244"/>
          </g>
          <g id="clockHand2" stroke="#e6dcc8" stroke-width="3" stroke-linecap="round" opacity=".65">
            <path d="M1180 300 L1224 316"/>
          </g>
          <circle cx="1180" cy="300" r="6" fill="#f0b35b"/>
        </g>`
    },
    crane: {
      anchor: [800, 206], k: 1.25,
      name: 'SUWNICA', icon: ICON.crane, unit: 'px', from: 320, to: 1180, step: 10,
      sound: 'motor', axis: 'x', pivot: null, range: [[240, 1300]],
      text: 'Suwnica jedzie nad halą. Hak kołysze się pół metra nad podłogą.',
      line: 'Stój. Niech przejedzie.',
      effect: 'zasłania widok na wroga na 2 sekundy (bezpieczne przejście)',
      lines: ['Stój. Niech przejedzie.', 'Pod hakiem. Teraz.', 'Suwnica nie pyta, czy zdążysz.'],
      build: () => `
        <g>
          <rect x="0" y="196" width="1600" height="12" fill="#1e2833"/>
          <rect x="0" y="208" width="1600" height="6" fill="#f0b35b" opacity=".25"/>
          <g id="craneTrolley">
            <rect x="-46" y="176" width="92" height="26" rx="4" fill="#2b3746" stroke="#4a5c70" stroke-width="2"/>
            <rect x="-6" y="202" width="12" height="120" fill="#33404f"/>
            <g id="craneHook">
              <rect x="-22" y="322" width="44" height="16" rx="3" fill="#3a4a5c" stroke="#6b7f95" stroke-width="2"/>
              <path d="M0 338v26c0 12-20 12-20 0" fill="none" stroke="#8fa2b6" stroke-width="5" stroke-linecap="round"/>
            </g>
          </g>
        </g>`
    },
    valve: {
      anchor: [330, 700], k: 1.35,
      name: 'ZAWÓR', icon: ICON.valve, unit: '°', from: 0, to: 540, step: 10,
      sound: 'air', axis: 'rot', pivot: [330, 700], range: [[90, 270], [360, 720]],
      text: 'Zawór pary przy ścianie jest zakręcony do oporu. Rura pod nim drga.',
      line: 'Trzy obroty. Nie więcej.',
      effect: 'spuszcza parę i odsłania napis na ścianie',
      lines: ['Trzy obroty. Nie więcej.', 'Para zejdzie za dziesięć sekund.', 'Zakręć. Już.'],
      build: () => `
        <g>
          <g fill="#1a232d" stroke="#39485a" stroke-width="2">
            <rect x="190" y="716" width="18" height="26" rx="3"/><rect x="440" y="716" width="18" height="26" rx="3"/>
          </g>
          <rect x="150" y="690" width="360" height="26" rx="6" fill="#232e3a" stroke="#46586c" stroke-width="2"/>
          <rect x="486" y="676" width="22" height="54" rx="4" fill="#2c3947"/>
          <text x="150" y="752" fill="#8fa2b6" font-family="monospace" font-size="16" opacity=".7">P · 12</text>
          <g id="valveWheel">
            <circle cx="330" cy="700" r="46" fill="none" stroke="#e8ad60" stroke-width="7"/>
            <g stroke="#e8ad60" stroke-width="5">
              <path d="M330 654v92M284 700h92M298 668l64 64M362 668l-64 64"/>
            </g>
            <circle cx="330" cy="700" r="9" fill="#e8ad60"/>
          </g>
          <g id="valveSteam" opacity="0" filter="url(#soft)">
            <circle cx="498" cy="634" r="14" fill="#dbe9fb" opacity=".35"/>
            <circle cx="524" cy="606" r="20" fill="#dbe9fb" opacity=".28"/>
            <circle cx="552" cy="574" r="27" fill="#dbe9fb" opacity=".2"/>
            <circle cx="584" cy="536" r="34" fill="#dbe9fb" opacity=".12"/>
          </g>
        </g>`
    },
    lift: {
      anchor: [1190, 200], k: 1.15,
      name: 'WINDA', icon: ICON.lift, unit: 'px', from: 640, to: 250, step: 10,
      sound: 'motor', axis: 'y', pivot: null, range: [[640, 220]],
      text: 'Klatka windy stoi na parterze. Licznik pięter mruga, choć nikt nie nacisnął guzika.',
      line: 'Wsiadaj. Za minutę nie będzie czym zjechać.',
      effect: 'przenosi gracza na poziom -1 (nowa lokacja)',
      lines: ['Wsiadaj. Za minutę nie będzie czym zjechać.', 'To piętro nie istnieje.', 'Nacisnij minus jeden.'],
      build: () => `
        <g>
          <rect x="1080" y="120" width="220" height="520" fill="#070c11" fill-opacity=".55" stroke="#46586c" stroke-width="4"/>
          <g stroke="#2c3a49" stroke-width="3">
            <path d="M1080 240h220M1080 360h220M1080 480h220"/>
          </g>
          <g id="liftCage">
            <rect x="1104" y="560" width="172" height="80" fill="none" stroke="#46586c" stroke-width="3"/>
            <rect x="1104" y="560" width="172" height="9" fill="#2b3746" stroke="#46586c" stroke-width="2"/>
            <g stroke="#3a4a5c" stroke-width="3"><path d="M1120 569v71M1160 569v71M1200 569v71M1240 569v71"/></g>
            <rect x="1104" y="631" width="172" height="9" fill="#2b3746" stroke="#46586c" stroke-width="2"/>
            <circle cx="1258" cy="576" r="5" fill="#f0b35b"/>
            <path d="M1112 560V132M1268 560V132" stroke="#1e2833" stroke-width="3"/>
          </g>
        </g>`
    },
    belt: {
      anchor: [800, 730], k: 1.15,
      name: 'TAŚMA', icon: ICON.belt, unit: 'px', from: 0, to: 900, step: 10,
      sound: 'motor', axis: 'x', pivot: null, range: [[200, 1340]],
      text: 'Taśma rusza bez ostrzeżenia. Na niej — jedna skrzynia i jedno nazwisko.',
      line: 'Nie dotykaj. Najpierw zobacz, co jest w środku.',
      effect: 'przywozi dowód (skrzynia z inicjałami)',
      lines: ['Nie dotykaj. Najpierw zobacz, co w środku.', 'Taśma nie czeka.', 'Zatrzymaj ją, zanim dojedzie do prasy.'],
      build: () => `
        <g>
          <rect x="120" y="700" width="1360" height="34" rx="17" fill="#1d2632" stroke="#3a4a5c" stroke-width="3"/>
          <g stroke="#2c3947" stroke-width="3" opacity=".9">
            <path d="M150 700v34M300 700v34M450 700v34M600 700v34M750 700v34M900 700v34M1050 700v34M1200 700v34M1350 700v34"/>
          </g>
          <g fill="#26313d" stroke="#46586c" stroke-width="2">
            <circle cx="170" cy="734" r="14"/><circle cx="470" cy="734" r="14"/>
            <circle cx="770" cy="734" r="14"/><circle cx="1070" cy="734" r="14"/><circle cx="1370" cy="734" r="14"/>
          </g>
          <g stroke="#2c3947" stroke-width="7">
            <path d="M240 748v42M640 748v42M1040 748v42M1340 748v42"/>
          </g>
          <g id="beltCrate">
            <rect x="-46" y="626" width="92" height="72" rx="4" fill="#39485a" stroke="#6b7f95" stroke-width="3"/>
            <path d="M-46 662h92" stroke="#22303c" stroke-width="3"/>
            <text x="-14" y="652" fill="#f0b35b" font-family="monospace" font-size="22">K·W</text>
          </g>
        </g>`
    },
    jib: {
      anchor: [420, 640], k: 1.35,
      name: 'DŹWIG', icon: ICON.jib, unit: '°', from: -10, to: 18, step: 1,
      sound: 'metal', axis: 'rot', pivot: [420, 250], range: [[-18, 34]],
      text: 'Dźwig nad rampą obraca się wolno, jakby szukał czegoś na ziemi.',
      line: 'Pod ładunkiem. Nie pod liną.',
      effect: 'przesuwa ładunek i odsłania wejście na rampę',
      lines: ['Pod ładunkiem. Nie pod liną.', 'Obrót w lewo. Dobrze.', 'Dźwig pracuje — my nie.'],
      build: () => `
        <g>
          <rect x="404" y="250" width="32" height="390" fill="#212b36"/>
          <g stroke="#33404f" stroke-width="3">
            <path d="M404 280h32M404 330h32M404 380h32M404 430h32M404 480h32M404 530h32M404 580h32"/>
          </g>
          <g id="jibArm">
            <path d="M420 250 L1020 186" stroke="#54687f" stroke-width="18"/>
            <path d="M420 250 L1020 186" stroke="#f0b35b" stroke-width="3" opacity=".4"/>
            <path d="M1000 189v150" stroke="#8fa2b6" stroke-width="3"/>
            <rect x="976" y="338" width="48" height="26" rx="3" fill="#3a4a5c" stroke="#6b7f95" stroke-width="2"/>
          </g>
          <rect x="380" y="636" width="80" height="14" fill="#2c3947"/>
        </g>`
    },
    fan: {
      anchor: [1240, 470], k: 1.3,
      name: 'WENTYL', icon: ICON.fan, unit: '°', from: 0, to: 1080, step: 30,
      sound: 'air', axis: 'rot', pivot: [1240, 470], range: [[360, 1440]],
      text: 'Wentylator w ścianie kręci się coraz szybciej, choć wyłącznik jest wyłączony.',
      line: 'Wciśnij dłoń. Poczekaj, aż zwolni.',
      effect: 'zasysa dokument — dowód znika, jeśli gracz nie zdąży',
      lines: ['Wciśnij dłoń. Poczekaj, aż zwolni.', 'Wentylacja ciągnie jak odkurzacz.', 'Coś wpadło do środka.'],
      build: () => `
        <g>
          <circle cx="1240" cy="470" r="128" fill="#0c1219" stroke="#33404f" stroke-width="6"/>
          <g id="fanBlades" stroke="#8fa2b6" stroke-width="0" fill="#2b3746">
            <path d="M1240 470c46-30 96-18 108 12-34 30-84 25-108-12z"/>
            <path d="M1240 470c30 46 18 96-12 108-30-34-25-84 12-108z"/>
            <path d="M1240 470c-46 30-96 18-108-12 34-30 84-25 108 12z"/>
            <path d="M1240 470c-30-46-18-96 12-108 30 34 25 84-12 108z"/>
          </g>
          <circle cx="1240" cy="470" r="18" fill="#46586c"/>
          <g stroke="#1a222c" stroke-width="3" opacity=".8">
            <path d="M1240 342v-18M1240 598v18M1112 470h-18M1368 470h18"/>
          </g>
        </g>`
    },
    curtain: {
      anchor: [800, 400], k: 1,
      name: 'KURTYNA', icon: ICON.curtain, unit: 'px', from: 0, to: 320, step: 10,
      sound: 'cloth', axis: 'split', pivot: null, range: [[40, 380]],
      text: 'Kurtyna jest zasunięta. Za nią widać tylko buty i smugę światła.',
      line: 'Odsuń. Tylko na szerokość dłoni.',
      effect: 'odsłania scenę — pierwsze spojrzenie na przeciwnika',
      lines: ['Odsuń. Tylko na szerokość dłoni.', 'Za kurtyną nikt nie klaszcze.', 'Zasłoń. Nie patrz mu w oczy.'],
      build: () => `
        <g>
          <rect x="140" y="150" width="1320" height="490" fill="#070a0e"/>
          <g id="curtainL">
            <rect x="140" y="150" width="660" height="490" fill="#3a2027" stroke="#52303a" stroke-width="2"/>
            <g stroke="#20141a" stroke-width="5" opacity=".8">
              <path d="M180 150v490M240 150v490M300 150v490M360 150v490M420 150v490M480 150v490M540 150v490M600 150v490M660 150v490M720 150v490"/>
            </g>
          </g>
          <g id="curtainR">
            <rect x="800" y="150" width="660" height="490" fill="#3a2027" stroke="#52303a" stroke-width="2"/>
            <g stroke="#20141a" stroke-width="5" opacity=".8">
              <path d="M840 150v490M900 150v490M960 150v490M1020 150v490M1080 150v490M1140 150v490M1200 150v490M1260 150v490M1320 150v490M1380 150v490"/>
            </g>
          </g>
          <rect x="120" y="136" width="1360" height="16" rx="4" fill="#2b3746"/>
        </g>`
    },
    spot: {
      anchor: [300, 185], k: 1.5,
      name: 'REFLEKTOR', icon: ICON.spot, unit: '°', from: 0, to: 34, step: 1,
      sound: 'silence', axis: 'rot', pivot: [300, 180], range: [[-40, 60]],
      text: 'Reflektor nad ringiem jeszcze nie złapał twarzy. Operator poprawia go dłonią.',
      line: 'Prawo. Teraz. Trzymaj.',
      effect: 'oświetla twarz przeciwnika — uruchamia rozpoznanie',
      lines: ['Prawo. Teraz. Trzymaj.', 'Światło prosto w oczy. Nie mruga.', 'Zgaś. Za jasno.'],
      build: () => `
        <g>
          <rect x="286" y="96" width="28" height="84" fill="#212b36"/>
          <g id="spotHead">
            <rect x="262" y="168" width="76" height="34" rx="6" fill="#2b3746" stroke="#46586c" stroke-width="2"/>
            <circle cx="300" cy="185" r="14" fill="#f0b35b" opacity=".85"/>
          </g>
          <g id="spotCone" opacity=".5">
            <path d="M300 186 L900 900 L120 900 Z" fill="url(#lampGlow)"/>
          </g>
        </g>`
    },
    pump: {
      anchor: [720, 650], k: 1.35,
      name: 'POMPA', icon: ICON.pump, unit: 'mm', from: 0, to: 120, step: 5,
      sound: 'hydraulic', axis: 'y', pivot: null, range: [[20, 160]],
      text: 'Pompa hydrauliczna dobija ciśnienie. Manometr drga w czerwonym polu.',
      line: 'Pompuj. Równomiernie.',
      effect: 'podnosi platformę — odsłania schowek pod nią',
      lines: ['Pompuj. Równomiernie.', 'Ciśnienie trzyma dziesięć sekund.', 'Puść. Sama zejdzie.'],
      build: () => `
        <g>
          <rect x="620" y="600" width="180" height="90" rx="6" fill="#242f3b" stroke="#46586c" stroke-width="2"/>
          <rect x="660" y="520" width="16" height="80" fill="#33404f"/>
          <rect x="742" y="520" width="16" height="80" fill="#33404f"/>
          <g id="pumpPiston"><rect x="648" y="470" width="124" height="24" rx="4" fill="#3a4a5c" stroke="#6b7f95" stroke-width="2"/></g>
          <circle cx="820" cy="626" r="34" fill="#0c1219" stroke="#46586c" stroke-width="3"/>
          <g id="pumpGauge"><path d="M820 626 L840 604" stroke="#e8ad60" stroke-width="3" stroke-linecap="round"/></g>
          <path d="M820 604a22 22 0 0 0-16 38" fill="none" stroke="#c04a3a" stroke-width="3" opacity=".7"/>
        </g>`
    },
    turntable: {
      anchor: [800, 660], k: 1.3,
      name: 'OBROTNICA', icon: ICON.turntable, unit: '°', from: 0, to: 180, step: 5,
      sound: 'metal', axis: 'rot', pivot: [800, 660], range: [[45, 270]],
      text: 'Obrotnica w podłodze stoi w miejscu. Znak na niej wskazuje na drzwi, których nie ma.',
      line: 'Obróć o dziewięćdziesiąt. I nie stawaj na krawędzi.',
      effect: 'obraca platformę — odsłania wejście po drugiej stronie hali',
      lines: ['Obróć o dziewięćdziesiąt. I nie stawaj na krawędzi.', 'Podłoga pamięta każdego.', 'Zatrzymaj. Stąd wejdziesz.'],
      build: () => `
        <g>
          <ellipse cx="800" cy="660" rx="260" ry="72" fill="#141c25" stroke="#3a4a5c" stroke-width="4"/>
          <ellipse cx="800" cy="660" rx="200" ry="54" fill="#1b2530" stroke="#2c3947" stroke-width="2"/>
          <ellipse cx="800" cy="652" rx="200" ry="54" fill="#232f3b" stroke="#4a5c70" stroke-width="2"/>
          <rect x="742" y="596" width="116" height="52" rx="4" fill="#33404f" stroke="#6b7f95" stroke-width="2"/>
          <g id="turntableTop">
            <path d="M800 652 L868 636" stroke="#f0b35b" stroke-width="6" stroke-linecap="round"/>
            <circle cx="800" cy="652" r="7" fill="#f0b35b"/>
            <path d="M800 610v14" stroke="#e6dcc8" stroke-width="3" opacity=".5"/>
          </g>
          <g stroke="#f0b35b" stroke-width="2" opacity=".22">
            <path d="M540 660h-40M1060 660h40M800 588v-30"/>
          </g>
        </g>`
    }
  };

  const TRIGGER_LABEL = {
    auto: 'automatycznie po wejściu w scenę',
    click: 'klik gracza / „Zbadaj”',
    dialogue: 'po linii dialogu (najpierw mówi, potem ruch)',
    choice: 'po wyborze gracza (decyzja = ruch)',
    tension: 'gdy napięcie osiągnie 3/5'
  };
  const CAMERA_LABEL = {
    static: 'statyczna, plan średni',
    pan: 'pan w bok, plan średni',
    push: 'push-in (najazd), plan średni → bliski',
    tilt: 'tilt w dół, z sufitu na podłodze',
    follow: 'follow — kamera podąża za przedmiotem'
  };
  const SOUND_LABEL = {
    metal: 'metal / zawias (suchy, krótki)',
    hydraulic: 'hydraulika (niskie buczenie + syk)',
    tick: 'tykanie / zegar (punktowe)',
    motor: 'silnik / suwnica (ciągły, narastający)',
    air: 'powietrze / para (szum, wybrzmiewa)',
    cloth: 'tkanina / kurtyna (miękki szelest)',
    silence: 'cisza — tylko oddech i krok'
  };

  /* ───────────────── stan ───────────────── */
  const state = { prop: 'trapdoor', progress: 0, playing: false, t0: 0, queue: [] };

  const el = {
    list: $('#propList'), select: $('#propSelect'),
    from: $('#from'), to: $('#to'), unit: $('#unit'),
    dur: $('#dur'), delay: $('#delay'), ease: $('#ease'),
    trigger: $('#trigger'), camera: $('#camera'), sound: $('#sound'),
    text: $('#text'), speaker: $('#speaker'), line: $('#line'), effect: $('#effect'),
    prop: $('#prop'), world: $('#world'), haze: $('#haze'),
    label: $('#stageLabel'), time: $('#stageTime'),
    scrub: $('#scrub'), pct: $('#scrubPct'),
    scenario: $('#scenario'), json: $('#json'),
    play: $('#playBtn'), reset: $('#resetBtn'), rand: $('#randomize'),
    add: $('#addScene'), clear: $('#clearQueue'), queueInfo: $('#queueInfo'),
    toast: $('#toast')
  };

  /* ───────────────── budowa UI ───────────────── */
  function buildList() {
    el.list.innerHTML = Object.entries(PROPS).map(([id, p]) => `
      <button class="prop-btn${id === state.prop ? ' is-on' : ''}" data-prop="${id}" role="option"
              aria-selected="${id === state.prop}" type="button" title="${p.name}">
        <svg viewBox="0 0 24 24">${p.icon}</svg>${p.name}
      </button>`).join('');
    el.select.innerHTML = Object.values(PROPS).map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    el.select.innerHTML = Object.entries(PROPS).map(([id, p]) => `<option value="${id}">${p.name}</option>`).join('');
    el.list.addEventListener('click', e => {
      const b = e.target.closest('[data-prop]');
      if (b) setProp(b.dataset.prop);
    });
  }

  function setProp(id, keepValues = false) {
    state.prop = id;
    const p = PROPS[id];
    if (!keepValues) {
      el.from.value = p.from;
      el.to.value = p.to;
      el.unit.value = p.unit;
      el.sound.value = p.sound;
      if (!el.text.dataset.touched) el.text.value = p.text;
      if (!el.line.dataset.touched) el.line.value = p.line;
      if (!el.effect.dataset.touched) el.effect.value = p.effect;
    }
    el.select.value = id;
    el.label.textContent = p.name.toLowerCase();
    [...el.list.children].forEach(b => {
      const on = b.dataset.prop === id;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
    });
    const [ax, ay] = p.anchor || [800, 560], k = p.k || 1;
    const sw = p.shadow || 170;
    el.prop.innerHTML = `<ellipse cx="${ax}" cy="${ay + 4}" rx="${sw}" ry="${sw * .16}" fill="#000" opacity=".42" filter="url(#soft)"/>`
      + `<g transform="translate(${ax} ${ay}) scale(${k}) translate(${-ax} ${-ay})">${p.build()}</g>`;
    state.progress = 0;
    render(0);
    updateScenario();
  }

  /* ───────────────── ruch przedmiotu ───────────────── */
  function eased(t) {
    const fn = EASE[el.ease.value] || EASE['ease-in-out'];
    return clamp(fn(clamp(t, 0, 1)), -0.15, 1.15);
  }

  function render(progress) {
    const p = PROPS[state.prop];
    const from = Number(el.from.value) || 0;
    const to = Number(el.to.value) || 0;
    const e = eased(progress);
    const v = from + (to - from) * e;
    const q = id => el.prop.querySelector('#' + id);

    switch (state.prop) {
      case 'trapdoor': {
        const panel = q('trapPanel');
        if (panel) panel.setAttribute('transform', `translate(${v} 0)`);
        break;
      }
      case 'clock': {
        const h1 = q('clockHand'), h2 = q('clockHand2');
        if (h1) h1.setAttribute('transform', `rotate(${v} 1180 300)`);
        if (h2) h2.setAttribute('transform', `rotate(${v * 12} 1180 300)`);
        break;
      }
      case 'crane': {
        const t = q('craneTrolley'), hook = q('craneHook');
        if (t) t.setAttribute('transform', `translate(${v - 800} 0)`);
        if (hook) hook.setAttribute('transform', `rotate(${Math.sin(progress * 9) * 4} ${0} 322)`);
        break;
      }
      case 'valve': {
        const w = q('valveWheel'), st = q('valveSteam');
        if (w) w.setAttribute('transform', `rotate(${v} 330 700)`);
        if (st) st.setAttribute('opacity', String(clamp((progress - .55) * 2, 0, .85)));
        break;
      }
      case 'lift': {
        const c = q('liftCage');
        if (c) c.setAttribute('transform', `translate(0 ${v - 640})`);
        break;
      }
      case 'belt': {
        const c = q('beltCrate');
        if (c) c.setAttribute('transform', `translate(${120 + (v / 900) * 1240} 0)`);
        break;
      }
      case 'jib': {
        const a = q('jibArm');
        if (a) a.setAttribute('transform', `rotate(${v} 420 250)`);
        break;
      }
      case 'fan': {
        const b = q('fanBlades');
        if (b) b.setAttribute('transform', `rotate(${v} 1240 470)`);
        break;
      }
      case 'curtain': {
        const l = q('curtainL'), r = q('curtainR');
        if (l) l.setAttribute('transform', `translate(${-v} 0)`);
        if (r) r.setAttribute('transform', `translate(${v} 0)`);
        break;
      }
      case 'spot': {
        const h = q('spotHead'), c = q('spotCone');
        if (h) h.setAttribute('transform', `rotate(${v} 300 185)`);
        if (c) {
          c.setAttribute('transform', `rotate(${v} 300 186)`);
          c.setAttribute('opacity', String(clamp(.25 + progress * .6, .2, .95)));
        }
        break;
      }
      case 'pump': {
        const pst = q('pumpPiston'), g = q('pumpGauge');
        if (pst) pst.setAttribute('transform', `translate(0 ${-v * 0.5})`);
        if (g) g.setAttribute('transform', `rotate(${v * 1.6} 820 626)`);
        break;
      }
      case 'turntable': {
        const t = q('turntableTop');
        if (t) t.setAttribute('transform', `rotate(${v * .28} 800 652)`);
        break;
      }
    }

    // kamera
    const cam = el.camera.value;
    let tr = 'translate(0 0) scale(1)';
    if (cam === 'pan') tr = `translate(${-80 * progress} 0) scale(${1 + .02 * progress})`;
    if (cam === 'push') tr = `scale(${1 + .1 * progress}) translate(${-40 * progress} ${-14 * progress})`;
    if (cam === 'tilt') tr = `translate(0 ${-40 * progress}) scale(${1 + .05 * progress})`;
    if (cam === 'follow') tr = `translate(${-(v - (from + to) / 2) * .10} 0)`;
    el.world.setAttribute('transform', tr);

    // kurz w powietrzu
    if (!el.haze.dataset.built) {
      let h = '', seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 120; i++) {
        const x = rnd() * 1600, y = 120 + rnd() * 720, r = .5 + rnd() * 1.5;
        const o = .04 + rnd() * .12;
        h += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#f6e7c8" opacity="${o.toFixed(2)}"/>`;
      }
      el.haze.innerHTML = h;
      el.haze.dataset.built = '1';
    }

    el.pct.textContent = Math.round(progress * 100) + '%';
    el.scrub.value = String(Math.round(progress * 1000));
    el.time.textContent = (progress * (Number(el.dur.value) || 1)).toFixed(2) + ' s';
  }

  /* ───────────────── odtwarzanie ───────────────── */
  let raf = 0;
  function play() {
    const dur = Math.max(.2, Number(el.dur.value) || 1) * 1000;
    const delay = Math.max(0, Number(el.delay.value) || 0) * 1000;
    cancelAnimationFrame(raf);
    state.playing = true;
    state.t0 = performance.now() + delay;
    const step = now => {
      const t = (now - state.t0) / dur;
      if (t < 0) { raf = requestAnimationFrame(step); return; }
      if (t >= 1) { render(1); state.playing = false; return; }
      render(t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function reset() { cancelAnimationFrame(raf); state.playing = false; render(0); }

  /* ───────────────── scenariusz ───────────────── */
  function fmt(t) {
    const m = Math.floor(t / 60), s = t - m * 60;
    return `${pad(m)}:${s.toFixed(1).padStart(4, '0')}`;
  }

  /* ───────────────── migawka bieżącej sceny ───────────────── */
  function snapshot() {
    return {
      prop: state.prop,
      from: Number(el.from.value) || 0,
      to: Number(el.to.value) || 0,
      dur: Math.max(.2, Number(el.dur.value) || 1),
      delay: Math.max(0, Number(el.delay.value) || 0),
      ease: el.ease.value,
      trigger: el.trigger.value,
      camera: el.camera.value,
      sound: el.sound.value,
      text: el.text.value.trim(),
      speaker: (el.speaker.value || 'BOHATER').toUpperCase(),
      line: el.line.value.trim(),
      effect: el.effect.value.trim()
    };
  }

  const timing = s => s.delay + s.dur + 2.4;

  /* ───────────────── jedna scena: nagłówek + beaty + instrukcja ───────────────── */
  function sceneBlock(s, index, offset, sequenced) {
    const p = PROPS[s.prop] || PROPS.trapdoor;
    const dur = s.dur, delay = s.delay;
    const trig = s.trigger, cam = s.camera, snd = s.sound;
    const sign = v => (v > 0 ? '+' : '');
    const dir = s.to > s.from ? 'w prawo / w górę' : 'w lewo / w dół';
    const total = timing(s);
    const at = t => t + offset;

    const beats = [
      [at(0), 'USTAWIENIE', `${p.name.toLowerCase()} stoi w pozycji wyjściowej (${s.from}${p.unit}). W kadrze widz rozpoznaje mechanizm, zanim go dotknie.`],
      [at(Math.max(.1, delay - .2)), 'ZAPOWIEDŹ', `trigger: ${TRIGGER_LABEL[trig]}.`],
      [at(delay), 'INTERAKCJA', `ruch startuje: ${s.from}${p.unit} → ${s.to}${p.unit} (${sign(s.to - s.from)}${(s.to - s.from).toFixed(0)}${p.unit}, ${dir}), ${dur.toFixed(1)} s, ${s.ease}.`],
      [at(delay + dur * .55), 'PRZEJŚCIE', `mechanizm pracuje — opór, tarcie, drobne drgania; kamera nie przecina ruchu.`],
      [at(delay + dur), 'SKUTEK', s.effect || 'zmiana stanu sceny (flaga).'],
      [at(delay + dur + .4), 'KAMERA', `${CAMERA_LABEL[cam]}.`],
      [at(delay + dur + 1.0), 'DŹWIĘK', `${SOUND_LABEL[snd]}; dźwięk kończy się razem z ruchem, nie wcześniej.`],
      [at(delay + dur + 2.0), 'CIĘCIE', 'przejście do następnej sceny — ostatnia klatka trzyma nową pozycję przedmiotu.']
    ];

    const head = [
      sequenced ? `SCENA ${pad(index + 1)} / ${pad(state.queue.length + 1)} — ${p.name}` : `SCENA — ${p.name}`,
      '─'.repeat(46),
      sequenced ? `START       +${fmt(offset)} od początku sekwencji` : null,
      `UJĘCIE      ${CAMERA_LABEL[cam]}`,
      `CZAS        ${total.toFixed(1)} s (trigger ${delay.toFixed(1)} s + ruch ${dur.toFixed(1)} s + oddech)`,
      `TRIGGER     ${TRIGGER_LABEL[trig]}`,
      `PRZEDMIOT   ${p.name.toLowerCase()} · ${s.from}${p.unit} → ${s.to}${p.unit} · ${s.ease}`,
      `DŹWIĘK      ${SOUND_LABEL[snd]}`,
      `SKUTEK      ${s.effect || '—'}`,
      ''
    ].filter(l => l !== null).join('\n');

    const timeline = beats
      .map(([t, k, d]) => `${fmt(t)}  ${k.padEnd(11, ' ')} ${d}`)
      .join('\n');

    const body = [
      '',
      'TEKST SCENY',
      '  ' + (s.text || '—').replace(/\n/g, '\n  '),
      '',
      'DIALOG',
      `  ${s.speaker}: „${s.line || '…'}”`,
      '',
      'JAK ZBUDOWAĆ W SILNIKU',
      `  • warstwa: <div class="prop" data-prop="${s.prop}"> nad tłem sceny (z-index 4).`,
      `  • ruch: transform ${p.axis === 'rot' ? `rotate(${s.to}${p.unit})` : p.axis === 'x' ? `translateX(${s.to - s.from}${p.unit})` : `translateY(${s.to - s.from}${p.unit})`}, transition ${dur.toFixed(1)}s ${s.ease}.`,
      `  • trigger: ${trig} → propEngine.play() po zdarzeniu (${trig === 'click' ? 'klik „Zbadaj”' : trig === 'dialogue' ? 'koniec linii dialogu' : trig === 'choice' ? 'zatwierdzenie wyboru' : trig === 'tension' ? 'situation.tension >= 3' : 'wejście w scenę'}).`,
      `  • stan: po zakończeniu ustaw flagę i zapisz ją (save-engine), żeby pozycja nie wróciła po powrocie do sceny.`,
      `  • dostępność: przy prefers-reduced-motion pokaż stan końcowy od razu, bez animacji.`
    ].join('\n');

    return { text: head + '\nBEATY\n' + timeline + '\n' + body, dur: total };
  }

  /* ───────────────── cały scenariusz: 1 scena albo sekwencja ───────────────── */
  function buildScenario() {
    const seq = state.queue.concat([snapshot()]);
    const sequenced = state.queue.length > 0;

    if (!sequenced) return sceneBlock(seq[0], 0, 0, false);

    const blocks = [];
    const chain = [];
    let t = 0;
    seq.forEach((s, i) => {
      const b = sceneBlock(s, i, t, true);
      blocks.push(b.text);
      chain.push(`${pad(i + 1)}. +${fmt(t)}  ${PROPS[s.prop].name.padEnd(11, ' ')} ${s.from}${PROPS[s.prop].unit} → ${s.to}${PROPS[s.prop].unit} · ${s.dur.toFixed(1)} s · ${TRIGGER_LABEL[s.trigger].split(' (')[0]}`);
      t += b.dur;
    });

    const head = [
      `SEKWENCJA — ${seq.length} SCEN Z RUCHOMYM PRZEDMIOTEM`,
      '═'.repeat(46),
      `CZAS CAŁKOWITY  ${t.toFixed(1)} s`,
      `PRZEDMIOTY      ${seq.map(s => PROPS[s.prop].name.toLowerCase()).join(' → ')}`,
      '',
      'KOLEJNOŚĆ',
      ...chain,
      '',
      'ZASADA ŁAŃCUCHA',
      '  każda scena kończy się zmianą stanu (flaga); następna może jej użyć jako warunku wejścia.',
      '  między scenami trzymaj 0.4 s ciszy — dopiero potem cięcie.',
      '═'.repeat(46),
      ''
    ].join('\n');

    return { text: head + '\n\n' + blocks.join('\n\n'), dur: t };
  }

  function sceneObject(s) {
    const p = PROPS[s.prop];
    return {
      id: 'prop-' + s.prop,
      title: p.name.charAt(0) + p.name.slice(1).toLowerCase(),
      kicker: 'SCENA INTERAKTYWNA · ' + p.name,
      location: 'HALA · 01:17',
      text: s.text,
      dialogue: { speaker: s.speaker, text: s.line },
      prop: {
        type: s.prop,
        from: s.from,
        to: s.to,
        unit: p.unit,
        axis: p.axis,
        duration: s.dur,
        delay: s.delay,
        ease: s.ease,
        trigger: s.trigger,
        camera: s.camera,
        sound: s.sound,
        effect: s.effect
      }
    };
  }

  function sceneJSON() {
    const seq = state.queue.concat([snapshot()]);
    if (state.queue.length === 0) return JSON.stringify(sceneObject(seq[0]), null, 2);
    return JSON.stringify({
      sequence: { scenes: seq.length, total: Number(seq.reduce((a, s) => a + timing(s), 0).toFixed(1)) },
      scenes: seq.map(sceneObject)
    }, null, 2);
  }

  function updateScenario() {
    el.scenario.textContent = buildScenario().text;
    el.json.textContent = sceneJSON();
  }

  /* ───────────────── losowanie ───────────────── */
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  function randomize() {
    const ids = Object.keys(PROPS);
    const id = pick(ids);
    state.prop = id;
    const p = PROPS[id];
    const rng = pick(p.range);
    const from = pick([0, 0, 0, rng[0]]);
    const to = pick([rng[1], rng[0], rng[1]]) || rng[1];
    el.from.value = from;
    el.to.value = to;
    el.unit.value = p.unit;
    el.dur.value = (Math.round(rand(0.8, 2.6) * 10) / 10).toFixed(1);
    el.delay.value = (Math.round(rand(0, 1.2) * 10) / 10).toFixed(1);
    el.ease.value = pick(['ease-in-out', 'ease-out', 'ease-in', 'linear', 'spring', 'step']);
    el.trigger.value = pick(['click', 'click', 'dialogue', 'auto', 'choice', 'tension']);
    el.camera.value = pick(['static', 'push', 'pan', 'tilt', 'follow']);
    el.sound.value = p.sound;
    el.text.value = p.text;
    el.line.value = pick(p.lines);
    el.effect.value = p.effect;
    el.speaker.value = pick(['MAJOR', 'HALINA', 'TADEK', 'LEKARZ']);
    ['text', 'line', 'effect'].forEach(k => delete el[k].dataset.touched);
    setProp(id, true);
    play();
    toast('Wylosowano: ' + p.name.toLowerCase());
  }

  /* ───────────────── toasty / kopiowanie / pliki ───────────────── */
  let toastT = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.toast.classList.remove('is-on'), 1800);
  }

  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      toast('Skopiowano ' + label);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove();
      toast('Skopiowano ' + label);
    }
  }

  function download(text, name, type) {
    const blob = new Blob([text], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Pobrano ' + name);
  }

  /* ───────────────── podłączenia ───────────────── */
  function wire() {
    el.select.addEventListener('change', () => setProp(el.select.value));
    ['from', 'to', 'dur', 'delay', 'ease', 'trigger', 'camera', 'sound'].forEach(id => {
      el[id].addEventListener('input', () => { render(Number(el.scrub.value) / 1000); updateScenario(); });
    });
    ['text', 'line', 'effect', 'speaker'].forEach(id => {
      el[id].addEventListener('input', () => { el[id].dataset.touched = '1'; updateScenario(); });
    });

    el.scrub.addEventListener('input', () => {
      cancelAnimationFrame(raf);
      state.playing = false;
      render(Number(el.scrub.value) / 1000);
    });

    el.play.addEventListener('click', play);
    el.reset.addEventListener('click', () => { reset(); toast('Reset'); });
    el.rand.addEventListener('click', randomize);

    el.add.addEventListener('click', () => {
      state.queue.push(snapshot());
      el.clear.hidden = false;
      el.clear.textContent = `Wyczyść sekwencję (${state.queue.length})`;
      el.queueInfo.textContent = `${state.queue.length} scen w kolejce — teraz edytujesz kolejną`;
      updateScenario();
      toast(`Dodano scenę ${state.queue.length}`);
    });
    el.clear.addEventListener('click', () => {
      state.queue.length = 0;
      el.clear.hidden = true;
      el.queueInfo.textContent = 'jedna scena — dodaj kolejne, żeby zbudować sekwencję';
      updateScenario();
      toast('Sekwencja wyczyszczona');
    });

    document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => {
      const kind = b.dataset.copy;
      copy(kind === 'json' ? sceneJSON() : el.scenario.textContent, kind === 'json' ? 'JSON' : 'scenariusz');
    }));
    document.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => {
      const kind = b.dataset.dl;
      if (kind === 'json') download(sceneJSON(), `scena-${state.prop}.json`, 'application/json');
      else download(el.scenario.textContent, `scena-${state.prop}.md`, 'text/markdown');
    }));

    document.addEventListener('keydown', e => {
      const t = e.target;
      if (t && t.matches && t.matches('input, textarea, select')) return;
      if (e.code === 'Space') { e.preventDefault(); play(); }
      if (e.key.toLowerCase() === 'r') { randomize(); }
    });

  }

  /* ───────────────── start ───────────────── */
  buildList();
  wire();
  setProp(state.prop);
  el.text.addEventListener('input', () => { el.text.dataset.touched = '1'; });
  el.line.addEventListener('input', () => { el.line.dataset.touched = '1'; });
  el.effect.addEventListener('input', () => { el.effect.dataset.touched = '1'; });
  requestAnimationFrame(play);
})();
