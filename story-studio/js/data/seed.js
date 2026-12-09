/* ==========================================================================
   STORY STUDIO — demo projects
   Two sample projects built from the real WARSAW MAP artwork and the repo's
   scenario (SCENARIUSZ.md). Everything here is flagged demo:true so the UI can
   label it "Dane przykładowe" and the user can delete it at any time.
   ========================================================================== */
import { blankProject, normalizeDoc } from '../core/store.js';

/* deterministic waveform peaks so the demo looks identical on every device */
function peaks(seed, n = 56) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const out = [];
  let x = h >>> 0;
  for (let i = 0; i < n; i++) {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >> 17;
    x ^= x << 5;
    x >>>= 0;
    const base = 0.22 + ((x % 1000) / 1000) * 0.7;
    const env = Math.sin((Math.PI * (i + 1)) / (n + 1)) ** 0.55;
    out.push(Number((base * env).toFixed(3)));
  }
  return out;
}

const MEDIA_ROOT = 'https://adrianmikigo-cloud.github.io/04/';
const img = (p) => `${MEDIA_ROOT}assets/img/${p}`;
const acts = (p) => `${MEDIA_ROOT}assets/media/acts/${p}`;
const media = (p) => `${MEDIA_ROOT}assets/media/${p}`;
const aud = (p) => `${MEDIA_ROOT}story-studio/assets/audio/${p}`;

const now = Date.now();
const iso = (offsetMin = 0) => new Date(now - offsetMin * 60000).toISOString();

/* ==========================================================================
   PROJECT 1 — WARSAW MAP · Season 01 (feature-length demo of every module)
   ========================================================================== */
export function buildWarsawProject() {
  const doc = blankProject({
    id: 'proj-demo-warsaw',
    code: 'WM01',
    demo: true,
    createdAt: iso(60 * 24 * 41),
    updatedAt: iso(3),
    title: 'WARSAW MAP — Sezon 01',
    subtitle: 'Pięć przyjaciół, jedno miasto, jedna tajemnica',
    logline:
      'Pięcioro nastolatków z różnych zakątków Warszawy odkrywa, że samo miasto rysuje mapę — a ktoś od siedemdziesięciu lat wymazuje z niej fragmenty. Aby dokończyć mapę, muszą zaufać sobie nawzajem w jedynej sprawie, której żadne z nich nie umie narysować: prawdzie.',
    kind: 'series',
    format: 'Serial animowany · 2.39:1 · 24 fps',
    genre: 'Przygoda · Tajemnica · Coming of age',
    audience: '10–14 lat, wspólne oglądanie z rodziną',
    status: 'production',
    cover: img('cover/key-art-warsaw-dusk.png'),
    color: '#f0b35a',
    style: 'Ink-3D · malowany tusz, ciepłe światło punktowe',
    durationTarget: 12 * 22 * 60,
    delivery: { resolution: '2048×858 (2.39:1)', fps: 24, aspect: '2.39:1', audio: '48 kHz / 24-bit · 5.1' },
    crew: [
      { role: 'Twórca', name: 'Adrian Miki Studio' },
      { role: 'Reżyseria', name: 'Warsaw Five writers’ room' },
      { role: 'Scenografia', name: 'Visual development unit' },
      { role: 'Pipeline', name: 'Canvas 01 — image studio + curated AI concepts' },
    ],
    acts: [
      { id: 'act-1', title: 'Akt I — Miasto rysuje', description: 'Tramwaj, który nie powinien jeździć. Księga, która nie powinna istnieć. Miasto, które zaczęło rysować z powrotem.', color: '#f0b35a' },
      { id: 'act-2', title: 'Akt II — Pięć wersji Warszawy', description: 'Pierwsza prawdziwa kłótnia. Pierwszy rysunek, który został narysowany. Pokój map pod podwórkiem.', color: '#6fb7c9' },
      { id: 'act-3', title: 'Akt III — Druga mapa', description: 'Mapa rysuje ulicę, której nikt nie wydrukował — i tym razem Zosia nie trzyma pióra.', color: '#a58bd8' },
    ],
    chapters: [
      { id: 'ch-1', actId: 'act-1', title: 'Odcinek 1 — Nocny tramwaj', number: 1 },
      { id: 'ch-2', actId: 'act-1', title: 'Odcinek 2 — Księga', number: 2 },
      { id: 'ch-3', actId: 'act-1', title: 'Odcinek 3 — Archiwum', number: 3 },
      { id: 'ch-4', actId: 'act-2', title: 'Odcinek 4 — Pięć wersji', number: 4 },
    ],
  });

  /* ---------------------------------------------------------------- CAST -- */
  const cast = [
    {
      id: 'char-zosia',
      name: 'Zosia Wiśniewska',
      shortName: 'Zosia',
      role: 'Artystka',
      roleEn: 'The Artist',
      age: 15,
      district: 'Powiśle',
      epithet: 'Rysuje to, co widzi — i to, czego się boi',
      personality: 'Obserwatorka. Mówi szybko, przeprasza w połowie zdania, a potem mówi najcelniejszą rzecz w pokoju. Uparta, ale niekonsekwentna: dowody trzyma dla siebie, aż jest za późno.',
      backstory:
        'Zapełnia szkicowniki szybciej, niż rodzina zdąża je kupować. Mapuje Warszawę ręcznie — przystanki, kruszący się tynk, dokładny kolor nieba o 16:00 w listopadzie. Kiedy jej rysunki zaczynają nie zgadzać się z miastem, ona pierwsza to widzi — i ostatnia, której się wierzy.',
      appearance: 'Drobna, 165 cm, ciemne włosy spięte ołówkiem, piegi, farba pod paznokciami.',
      wardrobe: 'Przetarta kurtka robocza ojca, mankiety pofarbowane, szalik w kratę, plecak ze szkicownikami.',
      features: 'Ołówek za uchem, plama ultramaryny na lewym mankiecie, skubie róg strony, kiedy kłamie.',
      speech: 'Szybko, ciepło, z nawiasami. Pyta „mogę dokończyć?” w środku cudzego zdania.',
      voice: 'Młody mezzosopran, lekko chropowaty; tempo 6/10, dużo oddechów.',
      goals: 'Chce, żeby ktoś potraktował jej rysunki jak dowód, nie jak hobby.',
      motivations: 'Dowiedzieć się, dlaczego miasto zgadza się z jej szkicownikiem, a nie odwrotnie.',
      fears: 'Że wszystko wymyśliła — i że nikt jej nie uwierzy, kiedy będzie miała rację.',
      emotions: ['determinacja', 'niepokój', 'zachwyt', 'złość tłumiona', 'czułość'],
      behaviors: 'Rysuje, kiedy się boi. Milczy, kiedy jest najbliżej prawdy.',
      palette: ['#E9A03C', '#C4552F', '#2E6E6A', '#F2E3C6'],
      portrait: img('characters/portraits/zosia-wisniewska-portrait.png'),
      fullBody: img('characters/full-body/zosia-wisniewska-full-body.png'),
      sheets: {
        expressions: img('characters/expressions-sheets/zosia-wisniewska-expressions.png'),
        poses: img('characters/poses/zosia-wisniewska-poses.png'),
        turnaround: img('characters/turnarounds/zosia-wisniewska-turnaround.png'),
      },
      refs: [
        { src: media('characters/char-01-zosia/full_body/char-01-zosia_view-front_fullbody.jpg'), label: 'Model · front, pełna sylwetka' },
        { src: media('characters/char-01-zosia/poses/char-01-zosia_pose-arms-crossed.jpg'), label: 'Poza · skrzyżowane ręce' },
        { src: img('characters/expressions/zosia-wisniewska-determination.png'), label: 'Emocja · determinacja' },
      ],
      relations: [
        { id: 'char-kuba', type: 'Zaufanie', note: 'On jeden nie pyta, czy wymyśliła. Pyta, co dalej.' },
        { id: 'char-antek', type: 'Sojusz', note: 'Razem czytają mapę jak tekst — ona obraz, on przypisy.' },
        { id: 'char-nina', type: 'Napięcie', note: 'Nina nagrywa wszystko, także to, czego Zosia jeszcze nie narysowała.' },
      ],
      voiceAssetId: 'audio-voice-zosia',
      status: 'final',
      tags: ['główna obsada', 'artystka', 'Powiśle'],
      demo: true,
    },
    {
      id: 'char-kuba',
      name: 'Kuba Nowak',
      shortName: 'Kuba',
      role: 'Majsterkowicz',
      roleEn: 'The Tinkerer',
      age: 16,
      district: 'Praga',
      epithet: 'Naprawia wszystko poza tym, co naprawdę ważne',
      personality: 'Suchy, niski głos, odpowiedzi jednym zdaniem. Gardzi sentymentem, dopóki nie dotknie czegoś dziadka. Rozwiązuje maszyny, żeby uniknąć rozmów.',
      backstory:
        'Kuba potrafi przywrócić do życia radio z lat 70. spinaczem i pogardą. Prowadzi warsztat naprawczy w garażu na Pradze, bierze tylko gotówkę i nie pyta, skąd rzeczy pochodzą. Warsztat — i księga, którą prowadził dziadek — okazuje się zawiasem, na którym obraca się cała tajemnica.',
      appearance: 'Szczupły, 180 cm, ciemny blond, gogle na czole, smar na jednym kciuku.',
      wardrobe: 'Fartuch, szara bluza z kapturem, cargo, buty robocze bez sznurówek.',
      features: 'Gogle na czole, obgryza ołówek, nigdy nie zdejmuje rękawa z prawej ręki.',
      speech: 'Krótko. Rzeczownik + czasownik. „Nie da się” znaczy u niego „spróbuję”.',
      voice: 'Baryton, wolne tempo, lekka chrypka, minimalna gestykulacja głosem.',
      goals: 'Zachować warsztat i nie stać się swoim ojcem.',
      motivations: 'Udowodnić, że dziadek nie był szaleńcem.',
      fears: 'Bycie potrzebnym — i poniesienie porażki mimo to.',
      emotions: ['spokój', 'ironia', 'gniew', 'wstyd', 'czułość ukryta'],
      behaviors: 'Naprawia, kiedy nie wie, co powiedzieć. Wychodzi w połowie zdania.',
      palette: ['#6E7F4B', '#C9A227', '#2B3A42', '#D8CFC0'],
      portrait: img('characters/portraits/kuba-nowak-portrait.png'),
      fullBody: img('characters/full-body/kuba-nowak-full-body.png'),
      sheets: {
        expressions: img('characters/expressions-sheets/kuba-nowak-expressions.png'),
        poses: img('characters/poses/kuba-nowak-poses.png'),
        turnaround: img('characters/turnarounds/kuba-nowak-turnaround.png'),
      },
      refs: [
        { src: media('characters/char-02-kuba/full_body/char-02-kuba_view-front_fullbody.jpg'), label: 'Model · front' },
        { src: media('characters/char-02-kuba/poses/char-02-kuba_pose-arms-crossed.jpg'), label: 'Poza · skrzyżowane ręce' },
        { src: img('characters/expressions/kuba-nowak-laughter.png'), label: 'Emocja · śmiech (jedyny)' },
      ],
      relations: [
        { id: 'char-zosia', type: 'Zaufanie', note: 'Nie wierzy jej opowieści, ale wierzy jej rękom.' },
        { id: 'char-mila', type: 'Rywalizacja', note: 'Kłócą się o to, kto pierwszy zauważył zakręt.' },
        { id: 'char-jadwiga', type: 'Rodzina', note: 'Babcia wie o szufladzie od 58 lat. On od trzech dni.' },
      ],
      voiceAssetId: 'audio-voice-kuba',
      status: 'final',
      tags: ['główna obsada', 'Praga', 'warsztat'],
      demo: true,
    },
    {
      id: 'char-mila',
      name: 'Mila Kowalczyk',
      shortName: 'Mila',
      role: 'Biegaczka',
      roleEn: 'The Runner',
      age: 15,
      district: 'Ochota',
      epithet: 'Zna każdy skrót, bo przebiegła je wszystkie',
      personality: 'Energiczna, rywalizacyjna, mierzy czas wszystkiemu — także zdaniom. Nie znosi czekania bez planu B.',
      backstory:
        'Mila trenuje na Ochocie od siódmego roku życia. Zna każdy skrót Warszawy, bo przebiegła je wszystkie — z wyjątkiem tego jednego, który pojawia się w jej logu treningowym, a którego nie pamięta.',
      appearance: 'Wysoka, 172 cm, warkocz, zegarek z polarem, bandaż na kostce.',
      wardrobe: 'Bluza startowa, legginsy, odblaskowa kamizelka, stoper na przegubie.',
      features: 'Stoper zawsze w lewej ręce, wystukuje rytm palcami.',
      speech: 'Szybko, rytmicznie, przelicza: „trzy zakręty, nie dwa”.',
      voice: 'Alt, szybkie tempo, wyraźna dykcja, przebija się przez hałas.',
      goals: 'Znaleźć trasę, której nie ma w żadnym logu treningowym.',
      motivations: 'Udowodnić, że jej ciało pamięta więcej niż mapa.',
      fears: 'Zatrzymania się — dosłownie i w przenośni.',
      emotions: ['skupienie', 'zniecierpliwienie', 'duma', 'lęk', 'radość'],
      behaviors: 'Tupie w miejscu, kiedy myśli. Nie siada pierwsza.',
      palette: ['#B5482C', '#E8C06A', '#2F4A46', '#EFE6D6'],
      portrait: img('characters/portraits/mila-kowalczyk-portrait.png'),
      fullBody: img('characters/full-body/mila-kowalczyk-full-body.png'),
      sheets: {
        expressions: img('characters/expressions-sheets/mila-kowalczyk-expressions.png'),
        poses: img('characters/poses/mila-kowalczyk-poses.png'),
        turnaround: img('characters/turnarounds/mila-kowalczyk-turnaround.png'),
      },
      refs: [
        { src: media('characters/char-03-mila/full_body/char-03-mila_view-front_fullbody.jpg'), label: 'Model · front' },
        { src: img('characters/poses/mila-kowalczyk-poses.png'), label: 'Arkusz póz · bieg' },
      ],
      relations: [
        { id: 'char-kuba', type: 'Rywalizacja', note: 'Kłótnia o zakręt to ich język czułości.' },
        { id: 'char-antek', type: 'Opieka', note: 'Pilnuje, żeby młodszy nie zostawał z tyłu.' },
      ],
      status: 'final',
      tags: ['główna obsada', 'Ochota'],
      demo: true,
    },
    {
      id: 'char-antek',
      name: 'Antek Zieliński',
      shortName: 'Antek',
      role: 'Kartograf',
      roleEn: 'The Cartographer',
      age: 12,
      district: 'Śródmieście',
      epithet: 'Najmłodszy, najmniejszy i jedyny, kto czyta przypisy',
      personality: 'Precyzyjny, spokojny, mówi ciszej niż reszta — i dlatego słychać go najlepiej. Uwielbia szczegóły, nienawidzi zaokrągleń.',
      backstory:
        'Antek czyta mapy tak, jak inni czytają powieści — od przypisów. Ma najstarszy rower w grupie i najnowszy notatnik. Kiedy mapa kończy się na krawędzi miasta, on pierwszy pyta, co jest dalej.',
      appearance: 'Niski, 150 cm, okulary w drucianej oprawie, tuba na mapy przewieszona przez plecak.',
      wardrobe: 'Kurtka ortalionowa, czapka z symbolem metra, rękawiczki bez palców.',
      features: 'Tuba na mapy, wieczne pióro, notatki na marginesach.',
      speech: 'Cicho, precyzyjnie, z przypisami w nawiasach. „To gorzej” — jego ulubione zdanie.',
      voice: 'Jasny, spokojny, delikatnie nosowy; mówi wolno i dokładnie.',
      goals: 'Narysować mapę Warszawy, która zgadza się z rzeczywistością co do centymetra.',
      motivations: 'Dowód, że precyzja nie jest dziecinna.',
      fears: 'Że dorośli uznają go za zbyt małego, by zrozumieć.',
      emotions: ['skupienie', 'zaskoczenie', 'duma', 'smutek', 'ciekawość'],
      behaviors: 'Koryguje cudze błędy w mapach. Zawsze ma zapasowy ołówek.',
      palette: ['#3E6E8E', '#C9A227', '#7D4E3A', '#EAE3D2'],
      portrait: img('characters/portraits/antek-zielinski-portrait.png'),
      fullBody: img('characters/full-body/antek-zielinski-full-body.png'),
      sheets: {
        expressions: img('characters/expressions-sheets/antek-zielinski-expressions.png'),
        poses: img('characters/poses/antek-zielinski-poses.png'),
        turnaround: img('characters/turnarounds/antek-zielinski-turnaround.png'),
      },
      refs: [
        { src: media('characters/char-04-antek/full_body/char-04-antek_view-front_fullbody.jpg'), label: 'Model · front' },
        { src: img('props/prop-antek-map-tube.png'), label: 'Rekwizyt · tuba na mapy' },
      ],
      relations: [
        { id: 'char-zosia', type: 'Sojusz', note: 'Jej obraz, jego przypisy. Działa.' },
        { id: 'char-mila', type: 'Opieka', note: 'Biegnie za nim, kiedy zostaje z tyłu.' },
      ],
      status: 'final',
      tags: ['główna obsada', 'Śródmieście', 'kartografia'],
      demo: true,
    },
    {
      id: 'char-nina',
      name: 'Nina Sokołowska',
      shortName: 'Nina',
      role: 'Opowiadaczka',
      roleEn: 'The Storyteller',
      age: 16,
      district: 'Praga',
      epithet: 'Nagrywa wszystko, żeby niczego nie dało się wymazać dwukrotnie',
      personality: 'Ciepła, uważna, uparta w sprawie nagrań. Słucha więcej niż mówi, ale jej pytania bolą.',
      backstory:
        'Nina nosi magnetofon kasetowy, choć wszyscy mają telefony. Twierdzi, że kaseta pamięta inaczej. To jej głos z offu opowiada sezon — i to jej nagranie pewnego dnia zawiera dźwięk, którego nikt nie pamięta.',
      appearance: 'Średni wzrost, kręcone włosy, słuchawki na szyi, magnetofon u pasa.',
      wardrobe: 'Kamizelka z kieszeniami, spodnie moro, kasety w kieszeni.',
      features: 'Magnetofon, słuchawki, kasetki opisane ołówkiem.',
      speech: 'Miękko, z pauzami. Zawsze najpierw powtarza cudze zdanie, potem swoje.',
      voice: 'Kontralto, ciepły, niski; doskonała dykcja do narracji.',
      goals: 'Nagranie, które przetrwa wymazanie.',
      motivations: 'Udowodnić, że pamięć dźwiękowa miasta jest dowodem.',
      fears: 'Że nagranie zostanie wymazane — i że ona sama się myli.',
      emotions: ['czułość', 'skupienie', 'niepokój', 'upór', 'smutek'],
      behaviors: 'Włącza magnetofon zamiast odpowiadać.',
      palette: ['#7D4E3A', '#C9A227', '#3E5F52', '#E9DFC8'],
      portrait: img('characters/portraits/nina-sokolowska-portrait.png'),
      fullBody: img('characters/full-body/nina-sokolowska-full-body.png'),
      sheets: {
        expressions: img('characters/expressions-sheets/nina-sokolowska-expressions.png'),
        poses: img('characters/poses/nina-sokolowska-poses.png'),
        turnaround: img('characters/turnarounds/nina-sokolowska-turnaround.png'),
      },
      refs: [
        { src: media('characters/char-05-nina/full_body/char-05-nina_view-front_fullbody.jpg'), label: 'Model · front' },
        { src: img('props/prop-nina-cassette-recorder.png'), label: 'Rekwizyt · magnetofon' },
      ],
      relations: [
        { id: 'char-zosia', type: 'Napięcie', note: 'Nagrywa ją, kiedy Zosia myśli, że nikt nie słucha.' },
        { id: 'char-jadwiga', type: 'Zaufanie', note: 'Jedyna osoba, której Jadwiga pozwala się nagrać.' },
      ],
      voiceAssetId: 'audio-voice-nina',
      status: 'final',
      tags: ['główna obsada', 'Praga', 'narracja'],
      demo: true,
    },
    {
      id: 'char-jadwiga',
      name: 'Jadwiga Nowak',
      shortName: 'Jadwiga',
      role: 'Strażniczka',
      roleEn: 'The Keeper',
      age: 78,
      district: 'Praga',
      epithet: 'Babcia Kuby. Widziała już tę mapę.',
      personality: 'Spokojna, oszczędna w słowach, mówi z sensem. Nigdy nie pyta, co robią w jej kuchni — od razu wie.',
      backstory:
        'Jadwiga mieszka przy ulicy, która nie istnieje w żadnym rejestrze. O szufladzie z księgą wie od pięćdziesięciu ośmiu lat. Jej pamięć jest najdokładniejszą mapą w serialu.',
      appearance: 'Niska, siwe włosy spięte, płaszcz z wełny, oczy które widziały więcej niż mówią.',
      wardrobe: 'Wełniany płaszcz, chustka, filcowe kapcie przy kuchni.',
      features: 'Składa dłonie na stole, nigdy nie podnosi głosu.',
      speech: 'Krótkie zdania, które brzmią jak przypisy do historii.',
      voice: 'Stary, ciepły kontralt; wolne tempo, chropowatość na końcach zdań.',
      goals: 'Przekazać mapę komuś, kto ją dokończy.',
      motivations: 'Zamknąć rachunek otwarty w 1968 roku.',
      fears: 'Że znowu nikt nie uwierzy.',
      emotions: ['spokój', 'czułość', 'upór', 'ból', 'ironia'],
      behaviors: 'Wyrównuje zdjęcia do krawędzi stołu, dokładnie jak mapę.',
      palette: ['#7D7466', '#B49A6A', '#3A3A34', '#E6DDCB'],
      portrait: img('characters/portraits/jadwiga-nowak-portrait.png'),
      fullBody: null,
      refs: [{ src: img('characters/portraits/jadwiga-nowak-portrait.png'), label: 'Portret · referencja' }],
      relations: [
        { id: 'char-kuba', type: 'Rodzina', note: 'Wnuk. Nie mówi mu wszystkiego od razu — dla jego dobra.' },
        { id: 'char-nina', type: 'Zaufanie', note: 'Pozwala się nagrać. Raz.' },
      ],
      status: 'draft',
      tags: ['obsada drugoplanowa', 'Praga', 'klucz fabularny'],
      demo: true,
    },
  ];
  doc.characters = cast;

  /* ------------------------------------------------------------- LOCATIONS -- */
  doc.locations = [
    { id: 'loc-srodmiescie-street', name: 'Śródmieście — ulica w deszczu', type: 'Zewnętrze', time: 'Noc', ref: img('locations/location-srodmiescie-courtyard-rain.png'), tags: ['deszcz', 'neon'], notes: 'Mokry asfalt odbija ciepłe światło. Latarnie żółte, nie białe.' },
    { id: 'loc-workshop', name: 'Warsztat Kuby — Praga', type: 'Wnętrze', time: 'Noc', ref: img('locations/location-kuba-workshop-praga-night.png'), tags: ['warsztat', 'smar'], notes: 'Jedna żarówka nad stołem. Zapach smaru i papieru.' },
    { id: 'loc-archive', name: 'Archiwum miejskie', type: 'Wnętrze', time: 'Dzień/Noc', ref: img('locations/location-archive-map-wall.png'), tags: ['archiwum', 'jarzeniówki'], notes: 'Szafy wyższe niż sięga światło. Artefakty: lampa biurkowa zielona.' },
    { id: 'loc-rooftop', name: 'Dachy Pragi', type: 'Zewnętrze', time: 'Zmierzch', ref: img('locations/location-praga-rooftops-night.png'), tags: ['dach', 'panorama'], notes: 'Panorama Warszawy jako kontrapunkt do kłótni.' },
    { id: 'loc-kitchen', name: 'Kuchnia Jadwigi', type: 'Wnętrze', time: 'Świt', ref: img('backgrounds/background-workshop-interior-plate.png'), tags: ['kuchnia'], notes: 'Jedna żarówka, trzy kubki, cztery ciężarki do chleba.' },
    { id: 'loc-lead', name: 'Pusty plac pod podwórkiem', type: 'Wnętrze', time: 'Noc', ref: img('locations/location-sklad-ze-slizgawka.png'), tags: ['map room'], notes: 'Pokój map — każda Warszawa przypięta jedna na drugą.' },
    { id: 'loc-bridge', name: 'Most, którego nie ma', type: 'Zewnętrze', time: 'Noc', ref: img('locations/location-vistula-boulevards-golden-hour.png'), tags: ['rzeka', 'most'], notes: 'Przęsła dopisują się w powietrzu, złotą linią.' },
  ];

  /* --------------------------------------------------------------- SCENES -- */
  const sceneDefs = [
    {
      id: 'scene-01',
      number: 1,
      actId: 'act-1',
      chapterId: 'ch-1',
      title: 'Nocny tramwaj',
      slug: 'night-tram',
      interior: 'EXT',
      timeOfDay: 'NOC',
      locationName: 'Śródmieście → Powiśle, godz. 1:00',
      locationId: 'loc-srodmiescie-street',
      description:
        'Zabytkowy tramwaj numer 4 wyłania się z mgły tam, gdzie o 1:00 w nocy żaden tramwaj nie powinien jeździć. Pięcioro nastolatków, które nigdy się nie spotkało, zostaje rzuconych razem — a tramwaj odmawia zatrzymania się.',
      logline: 'Tramwaj, który nie powinien jeździć. Most, którego nie ma na mapie. Pięć obcych osób, jedna noc.',
      synopsis:
        'Zosia, Kuba, Mila, Antek i Nina wsiadają do tej samej nocnej „czwórki”. Tramwaj nie zatrzymuje się na przystankach, a ołówek Zosi zaczyna rysować most, zanim tramwaj go przejedzie.',
      emotions: ['niepokój', 'ciekawość', 'niedowierzanie'],
      movements: 'Pięcioro zajmuje miejsca osobno, potem zbliża się ku sobie w miarę narastania dziwności.',
      beats: [
        'Wejście do tramwaju — pięć osobnych decyzji, jedna winda.',
        'Kuba szarpie linkę dwa razy. Nic.',
        'Mila liczy zakręty. Trzy identyczne.',
        'Tramwaj wznosi się nad Wisłą po moście, którego nie ma.',
        'Ołówek Zosi rusza sam.',
      ],
      props: ['Bilet z 1948', 'Szkicownik Zosi', 'Magnetofon Niny', 'Stoper Mili'],
      graphicsNeeds: 'Kadry tramwaju w mgle, most w budowie (linia złota), wnętrze wagonu z drewnianymi ławkami.',
      videoNeeds: 'Animacja przejazdu przez most (10 s) + reveal przęseł.',
      music: 'Ciepły, niepokojący pad + dzwonek tramwaju.',
      sfx: 'Deszcz, dzwonek tramwaju, szum szyn, skrzypienie drewna.',
      duration: 186,
      status: 'production',
      directorNotes:
        'Nie strasz muzyką — strasz ciszą. Tramwaj ma być ciepły i domowy, dopiero most ma być niemożliwy. Trzymaj twarze Zosi i Antka w kontrze do reszty.',
      storyboardNotes: '9 ujęć. Kamera z ręki, 35 mm, bez drone’a do mostu.',
      characterIds: ['char-zosia', 'char-kuba', 'char-mila', 'char-antek', 'char-nina'],
      tags: ['otwarcie', 'akt I', 'tramwaj', 'most'],
      visualRef: img('scenes/scene-01-the-night-tram.png'),
      locationRef: img('locations/location-srodmiescie-courtyard-rain.png'),
      keyframes: [img('keyframes/keyframe-29-rain-street-tram-lights.png'), img('keyframes/keyframe-27-the-missing-bridge-at-dawn.png')],
    },
    {
      id: 'scene-02',
      number: 2,
      actId: 'act-1',
      chapterId: 'ch-2',
      title: 'Księga',
      slug: 'ledger',
      interior: 'INT',
      timeOfDay: 'NOC',
      locationName: 'Warsztat Kuby, Praga — noc',
      locationId: 'loc-workshop',
      description:
        'Kuba otwiera szufladę warsztatu po dziadku i znajduje księgę: siedemdziesiąt lat Warszawy narysowanych ręcznie, ulica po ulicy. Jadwiga patrzy z progu. O szufladzie wie od pięćdziesięciu ośmiu lat.',
      logline: 'Księga, która nie powinna istnieć.',
      synopsis: 'Odkrycie księgi dziadka. Ostatnia strona jest datowana na przyszły tydzień.',
      emotions: ['zdziwienie', 'strach', 'ciężar'],
      movements: 'Kuba klęka przy szufladzie. Jadwiga stoi w progu, nie wchodzi.',
      beats: ['Szuflada otwiera się z oporem.', 'Księga — siedemdziesiąt lat rysunków.', 'Jadwiga: „To siedemdziesiąt lat, Kubusiu.”', 'Ostatnia strona datowana na przyszły tydzień.'],
      props: ['Księga dziadka', 'Latarka', 'Ołówek stolarski'],
      graphicsNeeds: 'Makro faktury papieru, stempel daty, dłonie na kartach.',
      videoNeeds: 'Zoom na datę (3 s).',
      music: 'Solo wiolonczeli, niska rejestracja.',
      sfx: 'Skrzypienie szuflady, papier, oddech.',
      duration: 132,
      status: 'storyboard',
      directorNotes: 'Światło tylko od żarówki warsztatu. Ostatni kadr: data większa niż twarz.',
      storyboardNotes: '6 ujęć, statyczna kamera, dużo detali.',
      characterIds: ['char-kuba', 'char-zosia', 'char-jadwiga'],
      tags: ['akt I', 'księga', 'odkrycie'],
      visualRef: img('scenes/scene-02-the-ledger.png'),
      locationRef: img('locations/location-kuba-workshop-praga-night.png'),
      keyframes: [img('keyframes/keyframe-16-the-archive-ladders.png')],
    },
    {
      id: 'scene-03',
      number: 3,
      actId: 'act-2',
      chapterId: 'ch-4',
      title: 'Pięcioro przeciw panoramie',
      slug: 'rooftop-argument',
      interior: 'EXT',
      timeOfDay: 'ZMierzch',
      locationName: 'Dachy Pragi — zmierzch',
      locationId: 'loc-rooftop',
      description:
        'Pierwsza prawdziwa kłótnia na dachu, z całym miastem udającym, że nie słucha. Każde z pięciorga niesie inną Warszawę.',
      logline: 'Pierwsza prawdziwa kłótnia, na dachu, z całym miastem udającym, że nie słucha.',
      synopsis: 'Grupa dzieli się co do znaczenia mapy. Poniżej gaśnie jedna oświetlona ulica.',
      emotions: ['gniew', 'wstyd', 'upór', 'samotność'],
      movements: 'Kamera krąży; postacie rozchodzą się na krawędzie kadru, wracają w środku.',
      beats: ['Kuba: „to żart”', 'Zosia: „to dowód”', 'Mila: „to trasa”', 'Antek: „to nie jest skończone”', 'Nina nagrywa całą kłótnię', 'Gaśnie ulica pod nimi'],
      props: ['Szkicownik', 'Magnetofon', 'Latarka'],
      graphicsNeeds: 'Panorama 360, kontrświatło, dym z kominów.',
      videoNeeds: 'Kręcąca się kamera 20 s, gasnąca ulica 4 s.',
      music: 'Perkusja ciszy — pojedyncze uderzenia.',
      sfx: 'Wiatr, dzwonek roweru z dołu, kroki na blasze.',
      duration: 154,
      status: 'draft',
      directorNotes: 'Nie pokazuj, kto ma rację. Kamera zawsze poza kręgiem.',
      storyboardNotes: '7 ujęć, oryginalna choreografia kłótni.',
      characterIds: ['char-zosia', 'char-kuba', 'char-mila', 'char-antek', 'char-nina'],
      tags: ['akt II', 'konflikt'],
      visualRef: img('scenes/scene-03-five-against-the-skyline.png'),
      locationRef: img('locations/location-praga-rooftops-night.png'),
      keyframes: [img('keyframes/keyframe-28-five-on-the-rooftop.png')],
    },
    {
      id: 'scene-04',
      number: 4,
      actId: 'act-1',
      chapterId: 'ch-3',
      title: 'Archiwum',
      slug: 'the-archive',
      interior: 'INT',
      timeOfDay: 'DZIEŃ',
      locationName: 'Archiwum akt — dzień',
      locationId: 'loc-archive',
      description:
        'Halina wyciąga szufladę, która nie powinna być odblokowana. W środku: akta Nowaków, pod ulicą, która już nie istnieje.',
      logline: 'Szuflada, która nie powinna być otwarta.',
      synopsis: 'Halina pokazuje akta pod nieistniejącą ulicą. Na każdej brakującej ulicy ten sam stempel.',
      emotions: ['chłód', 'napięcie', 'determinacja'],
      movements: 'Halina nie podnosi wzroku. Kuba podnosi.',
      beats: ['Szuflada odblokowana.', 'Akta pod nieistniejącą ulicą.', '„Nie mamy ulicy o tej nazwie.”', 'Ten sam stempel na każdej brakującej ulicy.'],
      props: ['Akta', 'Stempel urzędniczy', 'Latarka'],
      graphicsNeeds: 'Szafy kartotekowe do sufitu, jarzeniówki, kurz w powietrzu.',
      videoNeeds: 'Przesuw szuflady 6 s.',
      music: 'Ambient archiwum, niski dron.',
      sfx: 'Jarzeniówki, kurz, kserokopiarka w oddali.',
      duration: 118,
      status: 'writing',
      directorNotes: 'Zimne światło kontra ciepłe dłonie na papierze.',
      storyboardNotes: '5 ujęć, minimalne ruchy kamery.',
      characterIds: ['char-kuba', 'char-jadwiga'],
      tags: ['akt I', 'archiwum', 'dowód'],
      visualRef: img('scenes/scene-08-the-archive.png'),
      locationRef: img('locations/location-archive-map-wall.png'),
      keyframes: [img('keyframes/keyframe-16-the-archive-ladders.png'), img('keyframes/keyframe-30-archive-floating-pages.png')],
    },
    {
      id: 'scene-05',
      number: 5,
      actId: 'act-1',
      chapterId: 'ch-1',
      title: 'Stół w kuchni',
      slug: 'kitchen-table',
      interior: 'INT',
      timeOfDay: 'ŚWIT',
      locationName: 'Kuchnia Jadwigi, Praga — świt',
      locationId: 'loc-kitchen',
      description:
        'Szare światło. Goła żarówka nad stołem. Cztery ciężarki przyciskają jedną kartkę papieru. Mapa kończy się tam, gdzie kończy się miasto.',
      logline: 'Świt w kuchni Jadwigi i mapa na stole, której żadne z nich nie narysowało.',
      synopsis: 'Odkrycie, że mapa kończy się dokładnie na granicy miasta — i że pismo wygląda jak Antka.',
      emotions: ['zmęczenie', 'zdziwienie', 'czułość'],
      movements: 'Statyczne kadry. Postacie wchodzą w kadr osobno.',
      beats: ['Cztery ciężarki, jedna kartka.', '„Narysowałam do tego miejsca.”', '„To pismo Antka.”', 'Jadwiga w przejściu.', '„Nie rysujcie po linii tramwajowej. Jest nowsza, niż myślicie.”'],
      props: ['Ciężarki do chleba', 'Kartka', 'Kubki', 'Ołówek'],
      graphicsNeeds: 'Martwa natura kuchenna, para nad kubkiem.',
      videoNeeds: 'Brak.',
      music: 'Ciepły fortepian, pojedyncze nuty.',
      sfx: 'Czajnik, zegar, papier.',
      duration: 142,
      status: 'review',
      directorNotes: 'Jadwiga nigdy nie wchodzi do kadru całkowicie — tylko płaszcz i głos.',
      storyboardNotes: '6 ujęć, oświetlenie jak w martwej naturze.',
      characterIds: ['char-zosia', 'char-kuba', 'char-antek', 'char-mila', 'char-jadwiga'],
      tags: ['akt I', 'kuchnia', 'mapa'],
      visualRef: img('scenes/scene-13-the-kitchen-table.png'),
      locationRef: img('backgrounds/background-workshop-interior-plate.png'),
      keyframes: [img('keyframes/keyframe-12-the-midnight-bakery.png')],
    },
    {
      id: 'scene-06',
      number: 6,
      actId: 'act-1',
      chapterId: 'ch-2',
      title: 'Stara fotografia',
      slug: 'old-photograph',
      interior: 'INT',
      timeOfDay: 'NOC',
      locationName: 'Warsztat Kuby, Praga — noc',
      locationId: 'loc-workshop',
      description:
        'Puszka po zdjęciach pod huśtającą się żarówką. Jadwiga obraca jedno i nie wypuszcza go z ręki. Fotografia jest opatrzona w dwóch atramentach — jeden nie jest stary.',
      logline: 'Jadwiga trzyma fotografię ulicy, której Warszawa nie przyznaje się, że zbudowała.',
      synopsis: 'Fotografia Marszałkowskiej sprzed parkingu. Jadwiga: „Możesz rysować. Tylko nie zdziw się, jak ona odrysuje ciebie.”',
      emotions: ['nostalgia', 'ostrożność', 'lęk'],
      movements: 'Dłonie na zdjęciu. Kamera jak przez lupę.',
      beats: ['Puszka po zdjęciach.', 'Marszałkowska przed parkingiem.', '„Mogę to narysować?”', '„Tylko nie zdziw się, jak ona odrysuje ciebie.”', 'Wyrównanie zdjęcia do krawędzi stołu.'],
      props: ['Fotografia', 'Puszka po zdjęciach', 'Plan z 1956'],
      graphicsNeeds: 'Faktura starego zdjęcia, dwa atramenty.',
      videoNeeds: 'Insert: dwa atramenty (2 s).',
      music: 'Delikatny smyczkowy motyw pamięci.',
      sfx: 'Papier, blaszana puszka, huśtająca się żarówka.',
      duration: 126,
      status: 'storyboard',
      characterIds: ['char-zosia', 'char-kuba', 'char-jadwiga'],
      tags: ['akt I', 'fotografia', 'pamięć'],
      visualRef: img('scenes/scene-14-the-old-photograph.png'),
      locationRef: img('locations/location-kuba-workshop-praga-night.png'),
      keyframes: [img('keyframes/keyframe-02-the-erased-street.png')],
    },
    {
      id: 'scene-07',
      number: 7,
      actId: 'act-1',
      chapterId: 'ch-3',
      title: 'Sala akt',
      slug: 'record-room',
      interior: 'INT',
      timeOfDay: 'NOC',
      locationName: 'Archiwum miejskie, Śródmieście — noc',
      locationId: 'loc-archive',
      description: 'Sala szaf, wyższych niż sięga światło. Halina idzie alejką z latarką, Antek liczy etykiety szuflad.',
      logline: 'Szuflada na zaginioną ulicę istnieje. Ulica nie.',
      synopsis: 'Kurz w szufladzie mówi, że opróżniono ją w tym tygodniu, nie w 1968.',
      emotions: ['skupienie', 'chłód', 'upór'],
      movements: 'Latarka jako jedyne źródło światła, ruch plam światła.',
      beats: ['Sala szaf.', 'Liczenie etykiet.', 'Pusta szuflada.', 'Kurz jest świeży.'],
      props: ['Latarka', 'Etykiety', 'Kurz'],
      graphicsNeeds: 'Głębia sali, światło latarki, pył.',
      videoNeeds: 'Sweep latarki 5 s.',
      music: 'Dron + oddech.',
      sfx: 'Kroki, szuflady, echo.',
      duration: 108,
      status: 'idea',
      characterIds: ['char-antek', 'char-jadwiga'],
      tags: ['akt I', 'archiwum', 'noc'],
      visualRef: img('scenes/scene-15-the-record-room.png'),
      locationRef: img('locations/location-archive-map-wall.png'),
      keyframes: [img('keyframes/keyframe-16-the-archive-ladders.png')],
    },
    {
      id: 'scene-08',
      number: 8,
      actId: 'act-2',
      chapterId: 'ch-4',
      title: 'Pod podwórkiem',
      slug: 'map-room',
      interior: 'INT',
      timeOfDay: 'NOC',
      locationName: 'Pokój map pod podwórkiem — noc',
      locationId: 'loc-lead',
      description:
        'Pod podwórkiem w Śródmieściu grupa znajduje pokój map — każdą Warszawę, jaką kiedykolwiek narysowano, przypiętą jedną na drugą, z jedną warstwą jeszcze mokrą.',
      logline: 'Każda Warszawa, jaką kiedykolwiek narysowano, w jednym pokoju.',
      synopsis: 'Odkrycie pokoju map. Jedna warstwa jest jeszcze mokra.',
      emotions: ['zachwyt', 'strach', 'groza'],
      movements: 'Powolny dolly do przodu; postacie maleją przy ścianach.',
      beats: ['Zejście pod podwórko.', 'Ściany map.', 'Jedna warstwa mokra.', 'Ktoś tu wciąż rysuje.'],
      props: ['Lampa naftowa', 'Warstwy map', 'Pinezki'],
      graphicsNeeds: 'Pokój 360 z warstwami map, wilgoć na papierze.',
      videoNeeds: 'Dolly 15 s, reveal mokrej warstwy.',
      music: 'Narastający chór szeptów.',
      sfx: 'Kropla wody, echo, papier.',
      duration: 168,
      status: 'outline',
      characterIds: ['char-zosia', 'char-antek', 'char-nina'],
      tags: ['akt II', 'pokój map', 'odkrycie'],
      visualRef: img('scenes/scene-06-the-map-room.png'),
      locationRef: img('locations/location-sklad-ze-slizgawka.png'),
      keyframes: [img('keyframes/keyframe-25-the-pencil-moves-alone.png')],
    },
  ];

  doc.scenes = sceneDefs.map((s, i) => {
    const sceneAssets = doc.assets ? [] : [];
    return {
      id: s.id,
      number: s.number,
      actId: s.actId,
      chapterId: s.chapterId,
      title: s.title,
      slug: s.slug,
      interior: s.interior,
      timeOfDay: s.timeOfDay,
      locationName: s.locationName,
      locationId: s.locationId,
      description: s.description,
      logline: s.logline,
      synopsis: s.synopsis,
      emotions: s.emotions,
      movements: s.movements,
      beats: s.beats,
      props: s.props,
      graphicsNeeds: s.graphicsNeeds,
      videoNeeds: s.videoNeeds,
      music: s.music,
      sfx: s.sfx,
      dialogueNeeds: 'Nagrania dialogów do sceny — patrz Audio Studio, ścieżka „Dialogi”.',
      duration: s.duration,
      status: s.status,
      directorNotes: s.directorNotes,
      storyboardNotes: s.storyboardNotes,
      characterIds: s.characterIds,
      assetIds: [],
      shotIds: [],
      tags: s.tags,
      visualRef: s.visualRef,
      locationRef: s.locationRef,
      keyframes: s.keyframes || [],
      color: ['#f0b35a', '#6fb7c9', '#a58bd8', '#d8b263', '#7eb98a'][i % 5],
      createdAt: iso(60 * 24 * 30 - i * 200),
      updatedAt: iso(60 * 30 + i * 40),
      demo: true,
    };
  });

  /* ---------------------------------------------------------------- SHOTS -- */
  const shotDefs = [
    // Scene 1 — the night tram, 9 shots
    {
      sceneId: 'scene-01', number: 1, title: 'Przystanek w deszczu',
      image: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-01-boarding-the-four.png'),
      description: 'Szeroki kadr przystanku o 1:00. Tramwaj numer 4 wyłania się z mgły po prawej.',
      cameraPosition: 'Wysokość oczu, 35 mm, statyw', cameraMove: 'Statyczna, potem lekki push-in 5%',
      characterMove: 'Pięcioro wchodzi osobno — każde z innej strony kadru.',
      emotion: 'niepokój', lighting: 'Deszcz + sodowe latarnie; kontrast ciepłego okna tramwaju.',
      duration: 14, dialogue: '— To nie jest mój przystanek.', audio: 'Deszcz, dzwonek tramwaju, kroki',
      prompt: 'Cinematic 2.39:1 animation still, rainy Warsaw street at 1 AM, vintage 1948 tram number 4 emerging from fog, five teenagers boarding separately, sodium street lamps, wet asphalt reflections, warm gold tram windows vs cool blue night, painstakingly painted ink-3D style, volumetric fog, 35mm lens',
    },
    {
      sceneId: 'scene-01', number: 2, title: 'Linka, która nic nie robi',
      image: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-02-pulling-the-cord.png'),
      description: 'Kuba szarpie górną linkę. Zosia wskazuje mijany przystanek.',
      cameraPosition: 'Średni kadr, 50 mm, wnętrze wagonu', cameraMove: 'Kamera z ręki, mikro-drżenie',
      characterMove: 'Kuba w lewo, Zosia w prawo — kadr dzieli ich na pół.',
      emotion: 'niedowierzanie', lighting: 'Ciepłe żarówki wagonu, drewno ławek.',
      duration: 11, dialogue: 'KUBA: Pociągałem za linkę dwa razy. Jest dekoracyjna.', audio: 'Skrzypienie linki, szum szyn',
      prompt: 'Interior of a 1948 wooden tram at night, boy pulling the overhead stop cord, girl pointing at a passing station window, warm tungsten light on wood slats, shallow depth of field, cinematic animation still, ink-3D',
    },
    {
      sceneId: 'scene-01', number: 3, title: 'Trzy identyczne zakręty',
      image: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-03-counting-the-turns.png'),
      description: 'Mila mierzy zakręty stopere, Antek widzi trzy identyczne łuki na złożonej mapie.',
      cameraPosition: 'Zbliżenie na mapę + stoper, 85 mm', cameraMove: 'Statyczna, insert',
      characterMove: 'Dłonie Mili i Antka w jednym kadrze.',
      emotion: 'skupienie', lighting: 'Światło wagonu od góry, cień dłoni.',
      duration: 9, dialogue: 'MILA: Zakręty. Przejechaliśmy ten sam zakręt trzy razy.', audio: 'Stoper, papier',
      prompt: 'Close-up insert, folded city map with three identical glowing arcs drawn on it, stopwatch in a teenage girl hand, wooden tram interiors bokeh behind, warm tungsten, cinematic still',
    },
    {
      sceneId: 'scene-01', number: 4, title: 'Kabina Wandy',
      image: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-04-cab-of-wanda.png'),
      description: 'Wanda Rutkowska trzyma mosiężny nastawnik; z mgły wyłaniają się złote szyny.',
      cameraPosition: 'Za ramieniem, 40 mm, kabina', cameraMove: 'Powolny push przez szybę',
      characterMove: 'Wanda nieruchoma — jedyna spokojna osoba w filmie.',
      emotion: 'spokój', lighting: 'Złote szyny jako jedyne światło zewnętrzne.',
      duration: 10, dialogue: '— (bez dialogu)', audio: 'Szum szyn, dzwonek',
      prompt: 'Vintage tram driver cab, older woman hand on a brass controller, golden rails emerging from fog through the windshield, warm gold glow, rain streaks on glass, cinematic animation still',
    },
    {
      sceneId: 'scene-01', number: 5, title: 'Most, którego nie ma',
      image: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-05-the-unmapped-bridge.png'),
      description: 'Tramwaj wjeżdża nad Wisłę po moście, którego dalsze przęsła dopisują się w powietrzu.',
      cameraPosition: 'Szeroki, 24 mm, z dołu/znad rzeki', cameraMove: 'Powolny dolly po łuku + tilt up',
      characterMove: 'Tramwaj jedzie, przęsła budują się przed nim.',
      emotion: 'zachwyt', lighting: 'Noc nad Wisłą, złote linie rysujące konstrukcję.',
      duration: 16, dialogue: '— (cisza)', audio: 'Wiatr nad rzeką, metaliczny dźwięk rysowania',
      prompt: 'A 1948 tram crossing the Vistula river at night on an iron bridge whose far spans are still drawing themselves in glowing gold lines, cinematic wide shot, volumetric fog, Warsaw skyline silhouette, 2.39:1, ink-3D animation',
    },
    {
      sceneId: 'scene-01', number: 6, title: 'Ołówek sam',
      image: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-14-zosia-draws.png'),
      description: 'Ołówek Zosi porusza się sam, rysując most, zanim go przejadą.',
      cameraPosition: 'Zbliżenie, 100 mm, makro', cameraMove: 'Statyczna',
      characterMove: 'Dłoń Zosi nieruchoma, ołówek w ruchu.',
      emotion: 'strach', lighting: 'Światło od dołu od szkicownika.',
      duration: 8, dialogue: 'ZOSIA: Ja tego nie narysowałam.', audio: 'Skrzypienie ołówka',
      prompt: 'Extreme close-up of a pencil drawing a bridge by itself in a sketchbook, teenage girl hand hovering above the page, warm focused light, cinematic macro shot, ink illustration texture',
    },
    {
      sceneId: 'scene-01', number: 7, title: 'Pięcioro w wagonie',
      image: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-06-the-five-aboard.png'),
      description: 'Cała obsada rozproszona po pustym wagonie — miejsca należą do drewna i światła.',
      cameraPosition: 'Szeroki, 28 mm, z końca wagonu', cameraMove: 'Statyczna',
      characterMove: 'Pięcioro w rożnych ławkach, żadne nie patrzy w kamerę.',
      emotion: 'samotność', lighting: 'Ciepłe żarówki, ciemne okna.',
      duration: 12, dialogue: '— (chór oddechów)', audio: 'Szyn, deszcz',
      prompt: 'Wide interior shot of an empty 1948 wooden tram at night, five teenagers scattered across different benches, warm tungsten lamps, dark rainy windows, cinematic composition, ink-3D animation',
    },
    {
      sceneId: 'scene-01', number: 8, title: 'Okno na nocną Warszawę',
      image: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-08-night-window-passing.png'),
      description: 'Za szybą Warszawa przesuwa się wolniej, niż powinna.',
      cameraPosition: 'Z boku, 50 mm, przez szybę', cameraMove: 'Tracking z tramwajem',
      characterMove: 'Odbicia twarzy na szybie.',
      emotion: 'niepokój', lighting: 'Odbicia + światło zewnętrzne.',
      duration: 7, dialogue: '— (bez dialogu)', audio: 'Szum',
      prompt: 'View through a tram window at night, Warsaw city lights passing too slowly, reflections of teenage faces on glass, rain streaks, cinematic animation still',
    },
    {
      sceneId: 'scene-01', number: 9, title: 'Bug mostu — wideo testowe',
      image: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-16-train-bridge-bug.png'),
      description: 'Test animacji przejazdu. Przęsła budują się z opóźnieniem — błąd do poprawy.',
      cameraPosition: 'Wide, 24 mm', cameraMove: 'Dolly po łuku',
      characterMove: 'Tramwaj, przęsła',
      emotion: 'napięcie', lighting: 'Złote linie',
      duration: 10, dialogue: '—', audio: 'Wiatr',
      prompt: 'Animation test frame, tram crossing a bridge that constructs itself with gold lines, slightly wrong timing on the far spans, cinematic night, 2.39:1',
      video: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-16-train-bridge-bug.mp4'),
    },
    // Scene 5 — kitchen table, 6 shots
    {
      sceneId: 'scene-05', number: 1, title: 'Wejście do kuchni',
      image: acts('act-1/ep01-sc13-kitchen-table/a01-e01-s13-01-climbing-to-the-kitchen.png'),
      description: 'Kuchnia o świcie, szare światło, goła żarówka nad stołem.',
      cameraPosition: 'Szeroki, 32 mm, z progu', cameraMove: 'Statyczna',
      characterMove: 'Postacie wchodzą pojedynczo, siadają.',
      emotion: 'zmęczenie', lighting: 'Świt + jedna żarówka.',
      duration: 12, dialogue: '—', audio: 'Czajnik, zegar',
      prompt: 'Dawn in a small old Warsaw kitchen, bare bulb over a table, four bread weights pinning one sheet of paper, grey morning light, cinematic still, warm/cool contrast',
    },
    {
      sceneId: 'scene-05', number: 2, title: 'Cztery ciężarki, jedna kartka',
      image: acts('act-1/ep01-sc13-kitchen-table/a01-e01-s13-02-four-weights-on-paper.png'),
      description: 'Martwa natura: ciężarki do chleba, para nad kubkiem, mapa kończąca się na krawędzi miasta.',
      cameraPosition: 'Top-down, 50 mm', cameraMove: 'Statyczna',
      characterMove: 'Dłonie poza kadrem.',
      emotion: 'skupienie', lighting: 'Jedna żarówka, miękkie cienie.',
      duration: 9, dialogue: 'ZOSIA: Narysowałam do tego miejsca. Ten róg. Nic dalej.', audio: 'Papier',
      prompt: 'Top-down still life, four bread weights on a hand-drawn city map, steaming mug, one bare bulb light, edge of the map ending exactly at the city border, cinematic',
    },
    {
      sceneId: 'scene-05', number: 3, title: 'Kto dokończył ulicę',
      image: acts('act-1/ep01-sc13-kitchen-table/a01-e01-s13-03-who-finished-the-street.png'),
      description: 'Zosia i Kuba nad mapą; Antek z boku.',
      cameraPosition: 'Średni, 40 mm', cameraMove: 'Powolny push',
      characterMove: 'Kuba wskazuje palcem, Zosia cofa dłoń.',
      emotion: 'napięcie', lighting: 'Światło od stołu.',
      duration: 10, dialogue: 'KUBA: To kto dokończył ulicę?', audio: 'Oddechy',
      prompt: 'Two teenagers leaning over a map on a kitchen table at dawn, one pointing, one pulling her hand back, third smaller kid in the background, warm bulb light, cinematic',
    },
    {
      sceneId: 'scene-05', number: 4, title: 'Pismo Antka',
      image: acts('act-1/ep01-sc13-kitchen-table/a01-e01-s13-04-anteks-handwriting.png'),
      description: 'Makro na fragment mapy — pismo przypomina Antka.',
      cameraPosition: 'Makro, 100 mm', cameraMove: 'Statyczna',
      characterMove: '—',
      emotion: 'strach', lighting: 'Boczne światło uwydatniające fakturę papieru.',
      duration: 6, dialogue: 'MILA: To pismo Antka.', audio: 'Papier',
      prompt: 'Extreme close-up of hand-drawn city map with handwriting that looks like a child wrote it, paper texture, side light, cinematic macro',
    },
    {
      sceneId: 'scene-05', number: 5, title: 'Jadwiga w przejściu',
      image: acts('act-1/ep01-sc13-kitchen-table/a01-e01-s13-05-jadwiga-in-the-doorway.png'),
      description: 'Jadwiga w płaszczu patrzy długo na stół i nie pyta, co robią w jej kuchni.',
      cameraPosition: 'Od stołu w stronę przejścia, 35 mm', cameraMove: 'Statyczna',
      characterMove: 'Jadwiga nieruchoma w przejściu.',
      emotion: 'spokój', lighting: 'Kontrświatło z korytarza.',
      duration: 11, dialogue: 'JADWIGA: Odłóżcie ciężarki, jak skończycie.', audio: 'Cisza',
      prompt: 'Older woman in a wool coat standing in a doorway, silhouetted, looking at a kitchen table where teenagers sit, dawn light behind her, cinematic, emotional',
    },
    {
      sceneId: 'scene-05', number: 6, title: 'Linia tramwajowa',
      image: img('keyframes/keyframe-25-the-pencil-moves-alone.png'),
      description: 'Ostatni kadr: ołówek nad linią tramwajową, która jest nowsza, niż myślano.',
      cameraPosition: 'Zbliżenie, 85 mm', cameraMove: 'Powolny tilt',
      characterMove: '—',
      emotion: 'niepokój', lighting: 'Jedna żarówka.',
      duration: 8, dialogue: 'JADWIGA (off): I nie rysujcie po linii tramwajowej.', audio: 'Skrzypienie',
      prompt: 'Close-up of a pencil hovering over a tram line on an old map, warm single bulb, mysterious atmosphere, cinematic still',
    },
    // Scene 2 — ledger, 4 shots
    {
      sceneId: 'scene-02', number: 1, title: 'Szuflada',
      image: acts('act-1/act1-ep02-ledger-drawer.png'),
      description: 'Szuflada warsztatu otwiera się z oporem.',
      cameraPosition: 'Nisko, 35 mm', cameraMove: 'Push-in',
      characterMove: 'Dłoń Kuby na uchwycie.',
      emotion: 'ciekawość', lighting: 'Latarka + żarówka.',
      duration: 9, dialogue: '—', audio: 'Skrzypienie drewna',
      prompt: 'Old workshop drawer opening with resistance, hands on the handle, torch light, dust in the air, cinematic close-up, night',
    },
    {
      sceneId: 'scene-02', number: 2, title: 'Księga',
      image: img('scenes/scene-02-the-ledger.png'),
      description: 'Odkrycie księgi: siedemdziesiąt lat Warszawy narysowanych ręcznie.',
      cameraPosition: 'Szeroki, 40 mm', cameraMove: 'Statyczna',
      characterMove: 'Kuba klęka, Jadwiga w progu.',
      emotion: 'zdziwienie', lighting: 'Żarówka warsztatu.',
      duration: 14, dialogue: 'KUBA: Babcia. Powiedz, że to książka telefoniczna.', audio: 'Papier',
      prompt: 'Boy kneeling by an open drawer, discovering a thick hand-drawn ledger of city maps, grandmother silhouetted in the doorway, single bulb light, cinematic',
    },
    {
      sceneId: 'scene-02', number: 3, title: 'Karty księgi',
      image: img('keyframes/keyframe-30-archive-floating-pages.png'),
      description: 'Przewracane strony — pismo zmienia się, jakby miasto przechodziło z rąk do rąk.',
      cameraPosition: 'Makro, 100 mm', cameraMove: 'Tracking po stronie',
      characterMove: 'Dłoń Zosi.',
      emotion: 'zachwyt', lighting: 'Boczne ciepłe.',
      duration: 8, dialogue: 'ZOSIA: Pismo się zmienia.', audio: 'Papier',
      prompt: 'Pages of a hand-drawn city atlas turning in warm light, different handwriting styles across decades, macro cinematic',
    },
    {
      sceneId: 'scene-02', number: 4, title: 'Data z przyszłości',
      image: img('keyframes/keyframe-27-the-missing-bridge-at-dawn.png'),
      description: 'Ostatnia strona datowana na przyszły tydzień.',
      cameraPosition: 'Zbliżenie, 85 mm', cameraMove: 'Statyczna',
      characterMove: '—',
      emotion: 'strach', lighting: 'Żarówka, cień dłoni.',
      duration: 7, dialogue: '— (cisza)', audio: 'Cisza, zegar',
      prompt: 'Close-up of a handwritten date on the last page of an old ledger, the date is in the future, dramatic single light, cinematic',
    },
  ];

  doc.shots = shotDefs.map((s, i) => ({
    id: `shot-${String(i + 1).padStart(2, '0')}`,
    sceneId: s.sceneId,
    number: s.number,
    title: s.title,
    image: s.image,
    video: s.video || null,
    description: s.description,
    cameraPosition: s.cameraPosition,
    cameraMove: s.cameraMove,
    characterMove: s.characterMove,
    emotion: s.emotion,
    lighting: s.lighting,
    duration: s.duration,
    dialogue: s.dialogue,
    audio: s.audio,
    prompt: s.prompt,
    negative: 'text, watermark, logo, extra fingers, inconsistent character face, modern tram, daytime',
    status: i % 3 === 0 ? 'final' : i % 3 === 1 ? 'draft' : 'idea',
    tags: s.sceneId === 'scene-01' ? ['tramwaj', 'most'] : [],
    createdAt: iso(60 * 24 * 22 - i * 90),
    demo: true,
  }));

  for (const s of doc.scenes) {
    s.shotIds = doc.shots.filter((sh) => sh.sceneId === s.id).map((sh) => sh.id);
  }

  /* --------------------------------------------------------------- ASSETS -- */
  const assetDefs = [];
  const addAsset = (a) => assetDefs.push(a);

  // character portraits / references
  for (const c of doc.characters) {
    if (!c.portrait) continue;
    addAsset({
      id: `asset-portrait-${c.id.replace('char-', '')}`,
      name: `Portret — ${c.name}`,
      kind: 'image',
      cat: 'characters',
      src: c.portrait,
      tags: ['postać', 'portret', 'referencja', ...(c.tags || [])],
      description: `Referencyjny portret postaci ${c.name}. Używany do zachowania spójności twarzy we wszystkich scenach.`,
      sceneIds: [],
      characterIds: [c.id],
      status: 'final',
      favorite: true,
    });
    if (c.fullBody) {
      addAsset({
        id: `asset-fullbody-${c.id.replace('char-', '')}`,
        name: `Sylwetka — ${c.name}`,
        kind: 'image',
        cat: 'characters',
        src: c.fullBody,
        tags: ['postać', 'sylwetka', 'referencja'],
        description: `Pełna sylwetka ${c.name} — referencja proporcji i ubioru.`,
        characterIds: [c.id],
        status: 'final',
      });
    }
  }

  // scene illustrations
  for (const s of doc.scenes) {
    if (!s.visualRef) continue;
    addAsset({
      id: `asset-scene-${s.id}`,
      name: `Ilustracja sceny — ${s.title}`,
      kind: 'image',
      cat: 'storyboard',
      src: s.visualRef,
      tags: ['scena', 'key art', ...(s.tags || [])],
      description: `Główna ilustracja sceny ${s.number}. ${s.logline || ''}`,
      sceneIds: [s.id],
      status: s.status === 'idea' ? 'requested' : 'final',
    });
  }

  // location references
  for (const l of doc.locations) {
    if (!l.ref || l.ref.startsWith('image/')) continue;
    addAsset({
      id: `asset-loc-${l.id}`,
      name: `Lokacja — ${l.name}`,
      kind: 'image',
      cat: 'locations',
      src: l.ref,
      tags: ['lokacja', l.type.toLowerCase()],
      description: `Referencja lokacji: ${l.name}. ${l.notes}`,
      locations: [l.id],
      status: 'final',
    });
  }

  // storyboard frames (from real act media)
  for (const sh of doc.shots) {
    if (!sh.image) continue;
    addAsset({
      id: `asset-${sh.id}`,
      name: `${sh.sceneId === 'scene-01' ? 'S01' : sh.sceneId === 'scene-05' ? 'S05' : 'S02'} · Ujęcie ${String(sh.number).padStart(2, '0')} — ${sh.title}`,
      kind: 'image',
      cat: 'storyboard',
      src: sh.image,
      tags: ['storyboard', 'ujęcie'],
      description: sh.description,
      sceneIds: [sh.sceneId],
      shotIds: [sh.id],
      status: sh.status === 'final' ? 'final' : 'draft',
    });
  }

  // videos
  addAsset({
    id: 'asset-video-bridge-bug',
    name: 'Test mostu — train bridge bug',
    kind: 'video',
    cat: 'animatic',
    src: acts('act-1/ep01-sc01-tram-chase/a01-e01-s01-16-train-bridge-bug.mp4'),
    duration: 12,
    tags: ['wideo', 'animacja', 'test', 'most'],
    description: 'Test animacji przejazdu przez most. Przęsła budują się z opóźnieniem — do poprawy.',
    sceneIds: ['scene-01'],
    shotIds: ['shot-09'],
    status: 'draft',
  });
  addAsset({
    id: 'asset-video-tram',
    name: 'Nocny tramwaj — test animacji',
    kind: 'video',
    cat: 'clips',
    src: acts('act-1/a01-e01-s01-90-nocny-tramwaj-czworka.mp4'),
    duration: 22,
    tags: ['wideo', 'tramwaj', 'animacja'],
    description: 'Zmontowany test animacji nocnego tramwaju (1948).',
    sceneIds: ['scene-01'],
    status: 'final',
  });
  addAsset({
    id: 'asset-video-bridge',
    name: 'Most — reveal przęseł',
    kind: 'video',
    cat: 'clips',
    src: acts('act-1/act1-e01-s01-05-the-unmapped-bridge.mp4'),
    duration: 9,
    tags: ['wideo', 'most'],
    description: 'Wariant reveal przęseł mostu.',
    sceneIds: ['scene-01'],
    status: 'final',
  });

  // audio
  const audioDefs = [
    { id: 'audio-amb-night', name: 'Ambient — nocne miasto', file: 'amb-night-city.mp3', cat: 'ambience', dur: 20, tags: ['ambient', 'miasto', 'noc'], desc: 'Nocne tło Śródmieścia: szum, odległy dzwonek tramwaju.', scene: 'scene-01' },
    { id: 'audio-amb-archive', name: 'Ambient — archiwum', file: 'amb-library-archive.mp3', cat: 'ambience', dur: 16, tags: ['ambient', 'archiwum'], desc: 'Pokój akt: karty, zegar, cisza.', scene: 'scene-04' },
    { id: 'audio-music-map', name: 'Muzyka — The Map', file: 'music-the-map.mp3', cat: 'music', dur: 26, tags: ['muzyka', 'motyw'], desc: 'Główny motyw mapy. Powolne arpeggio, moll.', scene: null },
    { id: 'audio-music-tension', name: 'Muzyka — Tension Pulse', file: 'music-tension-pulse.mp3', cat: 'music', dur: 22, tags: ['muzyka', 'napięcie'], desc: 'Pulsujące napięcie do sceny archiwum.', scene: 'scene-04' },
    { id: 'audio-sfx-bell', name: 'SFX — dzwonek tramwaju', file: 'sfx-tram-bell.mp3', cat: 'sfx', dur: 3, tags: ['sfx', 'tramwaj'], desc: 'Dwa uderzenia dzwonka zabytkowego tramwaju.', scene: 'scene-01' },
    { id: 'audio-sfx-door', name: 'SFX — drzwi wagonu', file: 'sfx-door-slide.mp3', cat: 'sfx', dur: 2, tags: ['sfx', 'drzwi'], desc: 'Przesuwane drzwi wagonu.', scene: 'scene-01' },
    { id: 'audio-sfx-paper', name: 'SFX — karta papieru', file: 'sfx-paper-turn.mp3', cat: 'sfx', dur: 1, tags: ['sfx', 'papier'], desc: 'Odgłos przewracanej kartki.', scene: 'scene-02' },
    { id: 'audio-sfx-steps', name: 'SFX — kroki po mokrym', file: 'sfx-footsteps-wet.mp3', cat: 'sfx', dur: 5, tags: ['sfx', 'kroki', 'deszcz'], desc: 'Kroki po mokrym chodniku.', scene: 'scene-01' },
    { id: 'audio-sfx-pencil', name: 'SFX — ołówek', file: 'sfx-pencil-scratch.mp3', cat: 'sfx', dur: 3, tags: ['sfx', 'ołówek'], desc: 'Ołówek rysujący po papierze.', scene: 'scene-05' },
    { id: 'audio-amb-rain', name: 'Ambient — deszcz (pętla)', file: 'sfx-rain-loop.mp3', cat: 'ambience', dur: 14, tags: ['ambient', 'deszcz'], desc: 'Deszcz jako pętla.', scene: 'scene-01' },
  ];
  for (const a of audioDefs) {
    addAsset({
      id: a.id,
      name: a.name,
      kind: 'audio',
      cat: a.cat,
      src: aud(a.file),
      duration: a.dur,
      tags: a.tags,
      description: a.desc,
      sceneIds: a.scene ? [a.scene] : [],
      status: 'final',
      favorite: a.id === 'audio-music-map',
      peaks: peaks(a.id),
    });
  }

  // graphics/props + concept
  addAsset({ id: 'asset-prop-sketchbook', name: 'Rekwizyt — szkicownik Zosi', kind: 'image', cat: 'props', src: img('props/prop-zosia-sketchbook.png'), tags: ['rekwizyt'], description: 'Szkicownik Zosi — bohater drugiego planu we wszystkich scenach.', characterIds: ['char-zosia'], status: 'final' });
  addAsset({ id: 'asset-prop-recorder', name: 'Rekwizyt — magnetofon Niny', kind: 'image', cat: 'props', src: img('props/prop-nina-cassette-recorder.png'), tags: ['rekwizyt', 'audio'], description: 'Magnetofon kasetowy Niny.', characterIds: ['char-nina'], status: 'final' });
  addAsset({ id: 'asset-prop-stopwatch', name: 'Rekwizyt — stoper Mili', kind: 'image', cat: 'props', src: img('props/prop-mila-stopwatch.png'), tags: ['rekwizyt'], description: 'Stoper Mili.', characterIds: ['char-mila'], status: 'final' });
  addAsset({ id: 'asset-concept-palette', name: 'Palette Lock — paleta serialu', kind: 'image', cat: 'graphic', src: img('concept-art/palette-lock.png'), tags: ['paleta', 'style'], description: 'Zablokowana paleta barw serialu.', status: 'final' });
  addAsset({ id: 'asset-style-ink', name: 'Styl — Ink-3D', kind: 'image', cat: 'concept', src: img('styles/style-03-stylized-3d-animation.png'), tags: ['styl', 'wizualne'], description: 'Główny kierunek wizualny: stylizowane 3D z tuszerową fakturą.', status: 'final' });
  addAsset({ id: 'asset-cover', name: 'Key art — sezon 01', kind: 'image', cat: 'graphic', src: img('cover/key-art-warsaw-dusk.png'), tags: ['key art', 'plakat'], description: 'Główny key art sezonu — zachód słońca nad Warszawą.', status: 'final' });
  addAsset({ id: 'asset-poster', name: 'Plakat sezonu', kind: 'image', cat: 'graphic', src: img('poster/poster-warsaw-five-vertical.png'), tags: ['plakat', 'key art'], description: 'Pionowy one-sheet sezonu 01.', status: 'final' });

  // audio placeholders for missing dialogue & voice reference
  addAsset({ id: 'audio-voice-zosia', name: 'Głos — Zosia (próbka)', kind: 'audio', cat: 'voice', src: null, duration: 0, tags: ['głos', 'postaś'], description: 'Brak nagrania próbki głosu. Zamów u lektora / zsyntetyzuj.', characterIds: ['char-zosia'], status: 'requested', peaks: peaks('zosia-voice') });
  addAsset({ id: 'audio-voice-kuba', name: 'Głos — Kuba (próbka)', kind: 'audio', cat: 'voice', src: null, duration: 0, tags: ['głos', 'postaś'], description: 'Brak nagrania próbki głosu.', characterIds: ['char-kuba'], status: 'requested', peaks: peaks('kuba-voice') });
  addAsset({ id: 'audio-voice-nina', name: 'Głos — Nina (próbka)', kind: 'audio', cat: 'voice', src: null, duration: 0, tags: ['głos', 'postać'], description: 'Brak nagrania próbki głosu. Narracja sezonu.', characterIds: ['char-nina'], status: 'requested', peaks: peaks('nina-voice') });

  doc.assets = assetDefs.map((a, i) => ({
    id: a.id,
    name: a.name,
    kind: a.kind,
    cat: a.cat,
    src: a.src || null,
    fileKey: null,
    thumb: null,
    duration: a.duration || 0,
    sizeBytes: a.kind === 'video' ? 6_400_000 : a.kind === 'audio' ? 240_000 : 1_800_000,
    tags: a.tags || [],
    description: a.description || '',
    sceneIds: a.sceneIds || [],
    characterIds: a.characterIds || [],
    shotIds: a.shotIds || [],
    locationIds: a.locations || [],
    status: a.status || 'draft',
    favorite: !!a.favorite,
    peaks: a.peaks || null,
    addedAt: iso(60 * 24 * 21 - i * 11),
    updatedAt: iso(60 * 24 * 3 - i * 3),
    demo: true,
  }));

  // wire assets into scenes
  for (const s of doc.scenes) {
    s.assetIds = doc.assets.filter((a) => a.sceneIds.includes(s.id)).map((a) => a.id);
  }

  /* ----------------------------------------------------------- AUDIO TRACKS -- */
  const trackDefs = [
    { id: 'trk-01', name: 'D01 · ZOSIA — „To nie jest mój przystanek.”', cat: 'dialogue', sceneId: 'scene-01', characterId: 'char-zosia', assetId: null, status: 'missing', dur: 7, start: 6, text: 'Zosia: To nie jest mój przystanek. To nie jest niczyj przystanek.' },
    { id: 'trk-02', name: 'D02 · KUBA — „Jest dekoracyjna.”', cat: 'dialogue', sceneId: 'scene-01', characterId: 'char-kuba', assetId: null, status: 'missing', dur: 6, start: 18, text: 'Kuba: Pociągałem za linkę dwa razy. Jest dekoracyjna.' },
    { id: 'trk-03', name: 'D03 · MILA — „Trzy razy.”', cat: 'dialogue', sceneId: 'scene-01', characterId: 'char-mila', assetId: null, status: 'requested', dur: 6, start: 30, text: 'Mila: Zakręty. Przejechaliśmy ten sam zakręt trzy razy.' },
    { id: 'trk-04', name: 'D04 · ANTEK — „To gorzej.”', cat: 'dialogue', sceneId: 'scene-01', characterId: 'char-antek', assetId: null, status: 'requested', dur: 5, start: 40, text: 'Antek: Nie. Przejechaliśmy trzy identyczne zakręty. To gorzej.' },
    { id: 'trk-05', name: 'D05 · NINA — „Do mikrofonu.”', cat: 'dialogue', sceneId: 'scene-01', characterId: 'char-nina', assetId: null, status: 'missing', dur: 6, start: 50, text: 'Nina: Powtórz to. Powoli. Do mikrofonu.' },
    { id: 'trk-06', name: 'Narracja — otwarcie sezonu', cat: 'narration', sceneId: 'scene-01', characterId: 'char-nina', assetId: null, status: 'missing', dur: 14, start: 0, text: 'Nina (off): Miasto rysuje. Zawsze rysowało. Tylko nikt nie patrzył na rękę.' },
    { id: 'trk-07', name: 'Muzyka — The Map (motyw główny)', cat: 'music', sceneId: 'scene-01', characterId: null, assetId: 'audio-music-map', status: 'final', dur: 26, start: 62 },
    { id: 'trk-08', name: 'Muzyka — Tension Pulse', cat: 'music', sceneId: 'scene-04', characterId: null, assetId: 'audio-music-tension', status: 'final', dur: 22, start: 4 },
    { id: 'trk-09', name: 'Ambient — nocne miasto', cat: 'ambience', sceneId: 'scene-01', characterId: null, assetId: 'audio-amb-night', status: 'final', dur: 20, start: 0 },
    { id: 'trk-10', name: 'Ambient — deszcz (pętla)', cat: 'ambience', sceneId: 'scene-01', characterId: null, assetId: 'audio-amb-rain', status: 'final', dur: 14, start: 20 },
    { id: 'trk-11', name: 'Ambient — archiwum', cat: 'ambience', sceneId: 'scene-04', characterId: null, assetId: 'audio-amb-archive', status: 'final', dur: 16, start: 0 },
    { id: 'trk-12', name: 'SFX — dzwonek tramwaju', cat: 'sfx', sceneId: 'scene-01', characterId: null, assetId: 'audio-sfx-bell', status: 'final', dur: 3, start: 4 },
    { id: 'trk-13', name: 'SFX — kroki po mokrym', cat: 'sfx', sceneId: 'scene-01', characterId: null, assetId: 'audio-sfx-steps', status: 'final', dur: 5, start: 12 },
    { id: 'trk-14', name: 'SFX — drzwi wagonu', cat: 'sfx', sceneId: 'scene-01', characterId: null, assetId: 'audio-sfx-door', status: 'final', dur: 2, start: 16 },
    { id: 'trk-15', name: 'SFX — karta papieru', cat: 'sfx', sceneId: 'scene-02', characterId: null, assetId: 'audio-sfx-paper', status: 'final', dur: 1, start: 2 },
    { id: 'trk-16', name: 'SFX — ołówek', cat: 'sfx', sceneId: 'scene-05', characterId: null, assetId: 'audio-sfx-pencil', status: 'final', dur: 3, start: 30 },
  ];
  doc.audio.tracks = trackDefs.map((t) => ({
    id: t.id,
    name: t.name,
    cat: t.cat,
    sceneId: t.sceneId,
    characterId: t.characterId,
    assetId: t.assetId,
    fileKey: null,
    src: t.assetId ? doc.assets.find((a) => a.id === t.assetId)?.src || null : null,
    status: t.status,
    duration: t.dur,
    start: t.start,
    text: t.text || '',
    language: 'pl',
    peaks: t.assetId ? doc.assets.find((a) => a.id === t.assetId)?.peaks : peaks(t.id),
    volume: 0.8,
    muted: false,
    notes: '',
    demo: true,
  }));

  // audio timeline lanes for scene-01
  doc.audio.timeline = {
    sceneId: 'scene-01',
    length: 90,
    lanes: [
      { id: 'lane-dialogue', label: 'Dialogi', cat: 'dialogue' },
      { id: 'lane-narration', label: 'Narracja', cat: 'narration' },
      { id: 'lane-music', label: 'Muzyka', cat: 'music' },
      { id: 'lane-sfx', label: 'Efekty', cat: 'sfx' },
      { id: 'lane-ambience', label: 'Otoczenie', cat: 'ambience' },
    ],
  };

  /* --------------------------------------------------------------- PROMPTS -- */
  doc.prompts = [
    {
      id: 'prompt-01', name: 'Ujęcie 05 · Most, którego nie ma', kind: 'image', sceneId: 'scene-01', shotId: 'shot-05',
      text: 'Cinematic 2.39:1 animation still, a 1948 tram crossing the Vistula at night on an iron bridge whose far spans are still drawing themselves in glowing gold lines, Warsaw skyline silhouette, volumetric fog off the river, warm gold marking light vs deep blue night, ink-3D animation style, 24 fps film grain, 24 mm wide lens',
      negative: 'text, watermark, modern tram, daylight, cartoon outline, extra limbs',
      refs: ['Portret Zosi', 'Lokacja: Most'], model: 'image-gen · pending integration', status: 'ready', createdAt: iso(300), demo: true,
    },
    {
      id: 'prompt-02', name: 'Ujęcie 03 · Trzy zakręty (insert mapy)', kind: 'image', sceneId: 'scene-01', shotId: 'shot-03',
      text: 'Macro insert, hand-drawn Warsaw map on aged paper, three identical tram arcs glowing faintly gold, teenage fingers with a stopwatch at the edge, warm tungsten tram bokeh behind, shallow depth of field, cinematic still',
      negative: 'text, logos, modern map, GPS UI', refs: ['Rekwizyt: stoper'], model: 'image-gen · pending integration', status: 'ready', createdAt: iso(280), demo: true,
    },
    {
      id: 'prompt-03', name: 'Animacja · most buduje się przed tramwajem', kind: 'video', sceneId: 'scene-01', shotId: 'shot-05',
      text: '5 second animation, camera follows a vintage 1948 tram as the iron bridge assembles itself span by span in glowing gold brush lines ahead of it, rain, mist over the river, consistent character palette, 2.39:1, 24 fps',
      negative: 'camera shake, morphing, flicker, text', refs: ['Ujęcie 05', 'Styl: Ink-3D'], model: 'video-gen · pending integration', status: 'draft', createdAt: iso(260), demo: true,
    },
    {
      id: 'prompt-04', name: 'Głos · Zosia — próbka emocji', kind: 'voice', sceneId: null, shotId: null,
      text: 'Polish, teenage girl, 15, warm bright mezzo, quick tempo, slightly breathy, apologetic mid-sentence then sharp. Read: „Ja tego nie narysowałam. Chcę, żeby było odnotowane, że ja tego nie narysowałam.” Emotional arc: disbelief → defiance.',
      negative: 'robotic, monotone, adult woman', refs: ['Postać: Zosia'], model: 'tts · pending integration', status: 'draft', createdAt: iso(240), demo: true,
    },
    {
      id: 'prompt-05', name: 'Muzyka · motyw mapy (30 s)', kind: 'music', sceneId: 'scene-05', shotId: null,
      text: 'Slow minor arpeggio on felt piano, soft pad underneath, single cello line entering at 12 s, no percussion, warm analogue tape, 60 BPM, cinematic, hopeful but unresolved',
      negative: 'drums, EDM, vocals', refs: ['Scena: Stół w kuchni'], model: 'music-gen · pending integration', status: 'ready', createdAt: iso(200), demo: true,
    },
    {
      id: 'prompt-06', name: 'SFX · dzwonek tramwaju z 1948', kind: 'sfx', sceneId: 'scene-01', shotId: null,
      text: 'Vintage 1948 Warsaw tram bell, two strikes, brass body, close perspective, slight street reverb, rain ambience bleed',
      negative: 'modern electronic bell', refs: ['Scena: Nocny tramwaj'], model: 'sfx-gen · pending integration', status: 'final', createdAt: iso(160), demo: true,
    },
  ];

  /* ----------------------------------------------------------------- NOTES -- */
  doc.notes = [
    { id: 'note-01', title: 'Zasada spójności postaci', body: 'Każde ujęcie z postacią musi przejść kontrolę: ten sam portret referencyjny, ta sama paleta, ten sam kształt włosów. Jeśli generator zmienia twarz — odrzucamy klatkę, nie poprawiamy jej promptem.', kind: 'production', pinned: true, sceneId: null, characterId: null, createdAt: iso(4000), updatedAt: iso(120), demo: true },
    { id: 'note-02', title: 'Most — decyzja reżyserska', body: 'Most nie ma być efektem. Ma być konsekwencją: przęsła rysują się dlatego, że tramwaj już po nich jedzie. Nie pokazujemy go z powietrza, dopóki Zosia go nie narysuje.', kind: 'director', pinned: true, sceneId: 'scene-01', characterId: null, createdAt: iso(3000), updatedAt: iso(300), demo: true },
    { id: 'note-03', title: 'Jadwiga — nigdy w całym kadrze', body: 'W scenach kuchennych Jadwiga jest zawsze na granicy kadru: płaszcz, dłoń, głos. Pełny kadr dostaje tylko raz, w finale sezonu.', kind: 'director', pinned: false, sceneId: 'scene-05', characterId: 'char-jadwiga', createdAt: iso(2000), updatedAt: iso(500), demo: true },
    { id: 'note-04', title: 'Zakupy na planie (rekwizyty)', body: 'Potrzebne: 4 ciężarki do chleba (mosiądz), blaszana puszka po zdjęciach, plan Warszawy z 1956 (reprint), latarka z ciepłą żarówką.', kind: 'production', pinned: false, sceneId: 'scene-05', characterId: null, createdAt: iso(1000), updatedAt: iso(700), demo: true },
  ];

  /* ---------------------------------------------------------------- SCRIPT -- */
  const b = (type, text, extra = {}) => ({ id: `blk-${Math.random().toString(36).slice(2, 9)}`, type, text, ...extra });
  const blocks = [
    b('title', 'WARSAW MAP'),
    b('center', 'Sezon 01 · Odcinek 1 — Nocny tramwaj'),
    b('center', 'Scenariusz roboczny · wersja 0.9 · dane przykładowe'),
    b('note', 'Ten scenariusz jest DEMO. Zawiera prawdziwe fragmenty scenariusza WARSAW MAP z repozytorium, służy do prezentacji edytora. Edytuj śmiało — nic nie zniknie po odświeżeniu.', { sceneId: null }),
    b('act', 'AKT I'),
    b('chapter', 'Odcinek 1 — Nocny tramwaj'),
    b('sequence', 'Sekwencja 1 · Miasto po północy'),
    b('scene_heading', 'ZEWN. ULICA W ŚRÓDMIEŚCIU — NOC', { sceneId: 'scene-01' }),
    b('action', 'Zabytkowy tramwaj numer 4 wyłania się z mgły tam, gdzie o 1:00 w nocy żaden tramwaj nie powinien jeździć. Jego okna świecą złotem. W środku pięcioro nastolatków, które nigdy się nie spotkało, zostaje rzuconych razem — a tramwaj odmawia zatrzymania się.'),
    b('character', 'ZOSIA'),
    b('dialogue', 'To nie jest mój przystanek. To nie jest niczyj przystanek.'),
    b('character', 'KUBA'),
    b('dialogue', 'Pociągałem za linkę dwa razy. Jest dekoracyjna.'),
    b('character', 'MILA'),
    b('parenthetical', '(licząc pod nosem)'),
    b('dialogue', 'Zakręty. Przejechaliśmy ten sam zakręt trzy razy.'),
    b('character', 'ANTEK'),
    b('dialogue', 'Nie. Przejechaliśmy trzy identyczne zakręty. To gorzej.'),
    b('character', 'NINA'),
    b('parenthetical', '(włączony magnetofon)'),
    b('dialogue', 'Powtórz to. Powoli. Do mikrofonu.'),
    b('action', 'Tramwaj wznosi się — przez rzekę, po moście, którego nie ma na żadnej mapie, którą posiadają. Ołówek Zosi porusza się sam, rysując most, zanim go przejadą.'),
    b('character', 'ZOSIA'),
    b('dialogue', 'Ja tego nie narysowałam. Chcę, żeby było odnotowane, że ja tego nie narysowałam.'),
    b('transition', 'CIĘCIE DO:'),
    b('scene_heading', 'WN. KUCHNIA KUBY, PRAGA — ŚWIT', { sceneId: 'scene-05' }),
    b('action', 'Szare światło. Goła żarówka wciąż pali się nad stołem. Cztery ciężarki przyciskają jedną kartkę papieru.'),
    b('character', 'ZOSIA'),
    b('dialogue', 'Narysowałam do tego miejsca. Ten róg. Nic dalej.'),
    b('character', 'KUBA'),
    b('dialogue', 'To kto dokończył ulicę?'),
    b('character', 'ANTEK'),
    b('parenthetical', '(cicho)'),
    b('dialogue', 'Nikt nie dokończył. Ona nie jest skończona. Kończy się tam, gdzie kończy się miasto.'),
    b('character', 'MILA'),
    b('dialogue', 'To pismo Antka.'),
    b('character', 'ANTEK'),
    b('dialogue', 'O czwartej rano to pismo każdego.'),
    b('action', 'W przejściu pojawia się Jadwiga w płaszczu, patrzy długo na stół i nie pyta, co robią w jej kuchni.'),
    b('character', 'JADWIGA'),
    b('dialogue', 'Odłóżcie ciężarki, jak skończycie. I nie rysujcie po linii tramwajowej. Jest nowsza, niż myślicie.'),
    b('transition', 'CIĘCIE DO:'),
    b('chapter', 'Odcinek 2 — Księga'),
    b('scene_heading', 'WN. WARSZTAT KUBY — NOC', { sceneId: 'scene-02' }),
    b('action', 'Kuba otwiera szufladę warsztatu po dziadku i znajduje księgę: siedemdziesiąt lat Warszawy narysowanych ręcznie, ulica po ulicy. Jadwiga patrzy z progu. O szufladzie wie od pięćdziesięciu ośmiu lat.'),
    b('character', 'KUBA'),
    b('dialogue', 'Babcia. Powiedz, że to książka telefoniczna.'),
    b('character', 'JADWIGA'),
    b('dialogue', 'To siedemdziesiąt lat, Kubusiu. Każda ulica, na której kiedykolwiek mieszkałam. I te, na których nie.'),
    b('character', 'ZOSIA'),
    b('parenthetical', '(przewracając strony)'),
    b('dialogue', 'Pismo się zmienia. Jakby miasto wciąż przechodziło z rąk do rąk.'),
    b('character', 'KUBA'),
    b('dialogue', 'To ją spalamy i miasto wygrywa.'),
    b('character', 'JADWIGA'),
    b('dialogue', 'To miasto wygrywa dwa razy. Usiądź.'),
    b('action', 'Siada. Ostatnia strona jest datowana na przyszły tydzień.'),
    b('note', 'Pytanie do zespołu: czy data na ostatniej stronie ma być widoczna dla widza od razu, czy dopiero w odcinku 4? — decyzja po storyboardzie.', { sceneId: 'scene-02' }),
    b('transition', 'CIĘCIE DO:'),
    b('act', 'AKT II'),
    b('chapter', 'Odcinek 4 — Pięć wersji Warszawy'),
    b('scene_heading', 'ZEWN. DACHY PRAGI — ZMIERZCH', { sceneId: 'scene-03' }),
    b('action', 'Pierwsza prawdziwa kłótnia, na dachu, z całym miastem udającym, że nie słucha. Poniżej, w jednej z ulic, gaśnie światło — jedna lampa po drugiej, jakby ktoś wymazywał ją z mapy.'),
    b('character', 'KUBA'),
    b('dialogue', 'To żart. Ktoś nas bawi.'),
    b('character', 'ZOSIA'),
    b('dialogue', 'To dowód. I to twój dziadek go zostawił.'),
    b('character', 'MILA'),
    b('dialogue', 'To trasa. Trzy zakręty, ani jednego przystanku.'),
    b('character', 'ANTEK'),
    b('dialogue', 'To nie jest skończone. To najważniejsze, co wiemy.'),
    b('character', 'NINA'),
    b('dialogue', 'Nagrywam to. Wszystko. Przepraszam.'),
    b('note', 'Kamera krąży wokół grupy, ale nigdy nie wchodzi do środka kręgu — widz zostaje na zewnątrz, dokładnie tak jak każde z nich.', { sceneId: 'scene-03' }),
    b('transition', 'CIĘCIE DO:'),
    b('chapter', 'Odcinek 3 — Archiwum'),
    b('scene_heading', 'WN. ARCHIWUM AKT — DZIEŃ', { sceneId: 'scene-04' }),
    b('action', 'Światło jarzeniowe, niekończące się półki. Halina wyciąga szufladę, która nie powinna być odblokowana. W środku: akta Nowaków, pod ulicą, która już nie istnieje.'),
    b('character', 'HALINA'),
    b('parenthetical', '(bez podnoszenia wzroku)'),
    b('dialogue', 'Nie mamy ulicy o tej nazwie.'),
    b('character', 'KUBA'),
    b('dialogue', 'Macie pod nią adres mojej babci.'),
    b('character', 'JADWIGA'),
    b('dialogue', 'Mieszkam przy niej od pięćdziesięciu ośmiu lat, pani Halino. Ktoś wciąż kserował ten plik. Ktoś potrzebował, żeby przetrwał.'),
    b('character', 'HALINA'),
    b('parenthetical', '(pauza)'),
    b('dialogue', 'To ktoś powinien przestać wymazywać.'),
    b('action', 'Zostawia szufladę otwartą. Na każdej brakującej ulicy w aktach: ten sam urzędniczy stempel.'),
  ];
  // stable ids for blocks
  blocks.forEach((x, i) => {
    x.id = `blk-${String(i + 1).padStart(3, '0')}`;
  });
  doc.script.blocks = blocks;
  doc.script.updatedAt = iso(20);
  doc.script.versions = [
    {
      id: 'ver-01',
      at: iso(60 * 24 * 5),
      label: 'Wersja 0.8 — po czytaniu',
      words: 2640,
      blocks: blocks.slice(0, Math.max(10, blocks.length - 14)).map((x) => ({ ...x })),
    },
    {
      id: 'ver-02',
      at: iso(60 * 24 * 2),
      label: 'Wersja 0.9 — sceny archiwum',
      words: 3210,
      blocks: blocks.slice(0, Math.max(10, blocks.length - 5)).map((x) => ({ ...x })),
    },
  ];
  doc.script.notes = [
    { id: 'snote-1', text: 'Sprawdzić, czy „trzy identyczne zakręty” nie brzmi jak błąd w tłumaczeniu.', blockId: 'blk-019', resolved: false },
  ];
  doc.script.cursor = null;

  /* -------------------------------------------------------------- ACTIVITY -- */
  doc.activity = [
    { id: 'act-demo-01', at: iso(3), kind: 'edit', icon: 'edit', text: 'Edytowano scenę „Nocny tramwaj” (notatki reżyserskie)' },
    { id: 'act-demo-02', at: iso(55), kind: 'asset', icon: 'image', text: 'Dodano materiał: „Test mostu — train bridge bug”' },
    { id: 'act-demo-03', at: iso(180), kind: 'audio', icon: 'audio', text: 'Przypisano muzykę „The Map” do sceny 01' },
    { id: 'act-demo-04', at: iso(400), kind: 'shot', icon: 'storyboard', text: 'Dodano 3 ujęcia do storyboardu sceny 05' },
    { id: 'act-demo-05', at: iso(1500), kind: 'prompt', icon: 'sparkles', text: 'Wygenerowano prompt: „Ujęcie 05 · Most, którego nie ma”' },
    { id: 'act-demo-06', at: iso(2600), kind: 'script', icon: 'script', text: 'Zapisano wersję 0.9 scenariusza' },
  ];

  /* -------------------------------------------------------------- TIMELINE -- */
  doc.timeline = {
    zoom: 1,
    order: doc.scenes.map((s) => s.id),
    tracks: {
      video: doc.assets.filter((a) => a.kind === 'video').map((a) => ({ assetId: a.id, sceneId: a.sceneIds[0] || 'scene-01', start: 0, duration: a.duration })),
      audio: doc.audio.tracks.filter((t) => t.assetId).map((t) => ({ trackId: t.id, sceneId: t.sceneId, start: t.start, duration: t.duration })),
    },
    captions: [
      { id: 'cap-1', sceneId: 'scene-01', start: 6, end: 13, text: 'To nie jest mój przystanek.' },
      { id: 'cap-2', sceneId: 'scene-01', start: 18, end: 24, text: 'Jest dekoracyjna.' },
      { id: 'cap-3', sceneId: 'scene-01', start: 30, end: 36, text: 'Przejechaliśmy ten sam zakręt trzy razy.' },
    ],
  };

  return normalizeDoc(doc);
}

/* ==========================================================================
   PROJECT 2 — a smaller documentary demo (proves multi-project switching)
   ========================================================================== */
export function buildDocumentaryProject() {
  const doc = blankProject({
    id: 'proj-demo-doc',
    code: 'DOC2',
    demo: true,
    createdAt: iso(60 * 24 * 9),
    updatedAt: iso(60 * 20),
    title: 'Miasto, które pamięta',
    subtitle: 'Film dokumentalny · 52 min',
    logline:
      'Esej dokumentalny o Warszawie, która zapamiętuje więcej niż jej archiwa. Kamera towarzyszy trzem osobom, które przez całe życie rysowały to samo miasto.',
    kind: 'documentary',
    format: 'Dokument · 1920×1080 · 25 fps',
    genre: 'Dokument · Esej wizualny',
    audience: 'Dorośli, festiwale dokumentalne',
    status: 'development',
    cover: img('locations/location-praga-rooftops-night.png'),
    color: '#6fb7c9',
    style: 'Realistyczny dokument, naturalne światło',
    durationTarget: 52 * 60,
    delivery: { resolution: '1920×1080', fps: 25, aspect: '16:9', audio: '48 kHz / 24-bit · stereo' },
    crew: [{ role: 'Reżyseria', name: 'Adrian Miki Studio' }],
    acts: [
      { id: 'doc-a1', title: 'Część I — Ręka', description: '', color: null },
      { id: 'doc-a2', title: 'Część II — Miasto', description: '', color: null },
      { id: 'doc-a3', title: 'Część III — Pamięć', description: '', color: null },
    ],
    chapters: [{ id: 'doc-ch1', actId: 'doc-a1', title: 'Rozdział 1 — Rysownicy', number: 1 }],
  });

  doc.characters = [
    {
      id: 'char-doc-halina', name: 'Halina Wróblewska', role: 'Bohaterka dokumentu', roleEn: 'Subject', age: 64, district: 'Śródmieście',
      epithet: 'Prowadzi archiwum akt i od lat po cichu kseruje ten sam plik.',
      personality: 'Precyzyjna, oszczędna w słowach.', backstory: 'Czterdzieści lat w archiwum miejskim.',
      appearance: 'Okulary, sweter, teczka.', wardrobe: 'Sweter, spódnica, płaski but.', features: 'Zawsze ma teczkę.',
      speech: 'Krótkie, rzeczowe zdania.', voice: 'Kontralt, spokojny.',
      goals: 'Ocalić dokumenty, które miasto zapomina.',
      portrait: img('characters/portraits/halina-wroblewska-portrait.png'),
      fullBody: null, refs: [], relations: [], emotions: ['spokój', 'upór'], behaviors: 'Porządkuje dokumenty.', palette: ['#8b93a7', '#d8b263'],
      tags: ['dokument'], status: 'draft', demo: true,
    },
  ];
  doc.locations = [
    { id: 'doc-loc-archive', name: 'Archiwum miejskie', type: 'Wnętrze', time: 'Dzień', ref: img('locations/location-archive-map-wall.png'), tags: [], notes: '' },
  ];
  doc.scenes = [
    {
      id: 'doc-scene-01', number: 1, actId: 'doc-a1', chapterId: 'doc-ch1', title: 'Rysownicy', slug: 'rysownicy',
      interior: 'INT', timeOfDay: 'DZIEŃ', locationName: 'Archiwum — czytelnia', locationId: 'doc-loc-archive',
      description: 'Portret Haliny w czytelni archiwum. Rozmowa o tym, co robi z dokumentami, których nikt nie pyta.',
      logline: 'Człowiek, który od lat kseruje ten sam plik.', synopsis: 'Wprowadzenie bohaterki.',
      emotions: ['skupienie'], movements: 'Statyczne portrety.', beats: ['Czytelnia', 'Teczka', 'Kserokopiarka'],
      props: ['Teczka', 'Akta'], graphicsNeeds: 'Zdjęcia archiwum', videoNeeds: 'B-roll', music: 'Cicha elektronika',
      sfx: 'Kserokopiarka', duration: 240, status: 'draft', directorNotes: 'Bez wywiadu — tylko praca rąk.',
      storyboardNotes: '6 ujęć dokumentalnych', characterIds: ['char-doc-halina'], assetIds: [], shotIds: [],
      tags: ['dokument'], visualRef: img('locations/location-archive-map-wall.png'),
      locationRef: img('locations/location-archive-map-wall.png'), keyframes: [], color: '#6fb7c9',
      createdAt: iso(4000), updatedAt: iso(80), demo: true,
    },
    {
      id: 'doc-scene-02', number: 2, actId: 'doc-a2', chapterId: 'doc-ch1', title: 'Miasto nocą', slug: 'miasto-noca',
      interior: 'EXT', timeOfDay: 'NOC', locationName: 'Praga — dachy', locationId: 'doc-loc-archive',
      description: 'Nocne dachy Pragi. Miasto jako organizm.', logline: 'Miasto oddycha nocą.', synopsis: 'Esej wizualny.',
      emotions: ['zachwyt'], movements: 'Powolne przejazdy.', beats: ['Dachy', 'Panorama'],
      props: [], graphicsNeeds: 'Zdjęcia nocne', videoNeeds: 'Timelapse', music: 'Ambient', sfx: 'Miasto', duration: 180,
      status: 'idea', directorNotes: 'Kręcić o 3:00, kiedy miasto jest najciszej.', storyboardNotes: '3 ujęcia timelapse',
      characterIds: [], assetIds: [], shotIds: [], tags: ['noc'], visualRef: img('locations/location-praga-rooftops-night.png'),
      locationRef: img('locations/location-praga-rooftops-night.png'), keyframes: [], color: '#a58bd8',
      createdAt: iso(3600), updatedAt: iso(200), demo: true,
    },
  ];
  doc.assets = [
    { id: 'doc-asset-1', name: 'Lokacja — archiwum', kind: 'image', cat: 'locations', src: img('locations/location-archive-map-wall.png'), thumb: null, fileKey: null, duration: 0, sizeBytes: 1_800_000, tags: ['lokacja'], description: 'Referencja archiwum.', sceneIds: ['doc-scene-01'], characterIds: [], shotIds: [], status: 'final', favorite: false, addedAt: iso(3000), demo: true },
    { id: 'doc-asset-2', name: 'Panorama nocna Pragi', kind: 'image', cat: 'locations', src: img('locations/location-praga-rooftops-night.png'), thumb: null, fileKey: null, duration: 0, sizeBytes: 1_800_000, tags: ['lokacja', 'noc'], description: 'Referencja dachów.', sceneIds: ['doc-scene-02'], characterIds: [], shotIds: [], status: 'final', favorite: false, addedAt: iso(3000), demo: true },
    { id: 'doc-asset-3', name: 'Ambient — nocne miasto', kind: 'audio', cat: 'ambience', src: aud('amb-night-city.mp3'), fileKey: null, duration: 20, sizeBytes: 240_000, tags: ['ambient'], description: 'Tło nocne.', sceneIds: ['doc-scene-02'], characterIds: [], shotIds: [], status: 'final', favorite: false, peaks: peaks('doc-amb'), addedAt: iso(2000), demo: true },
  ];
  doc.scenes[0].assetIds = ['doc-asset-1'];
  doc.scenes[1].assetIds = ['doc-asset-2', 'doc-asset-3'];
  doc.audio.tracks = [
    { id: 'doc-trk-1', name: 'Ambient — nocne miasto', cat: 'ambience', sceneId: 'doc-scene-02', characterId: null, assetId: 'doc-asset-3', fileKey: null, src: aud('amb-night-city.mp3'), status: 'final', duration: 20, start: 0, text: '', peaks: peaks('doc-amb'), volume: 0.8, muted: false, demo: true },
  ];
  doc.timeline.order = ['doc-scene-01', 'doc-scene-02'];
  doc.activity = [{ id: 'act-doc-1', at: iso(60 * 20), kind: 'edit', icon: 'edit', text: 'Utworzono projekt dokumentalny' }];
  doc.script.blocks = [
    { id: 'doc-blk-1', type: 'title', text: 'MIASTO, KTÓRE PAMIĘTA' },
    { id: 'doc-blk-2', type: 'center', text: 'Esej dokumentalny · 52 min' },
    { id: 'doc-blk-3', type: 'scene_heading', text: 'WN. ARCHIWUM MIEJSKIE — DZIEŃ', sceneId: 'doc-scene-01' },
    { id: 'doc-blk-4', type: 'action', text: 'Czytelnia. Halina odkłada teczkę na stół, przesuwa ją dokładnie do krawędzi. Za nią półki, których nie widzi już nikt.' },
    { id: 'doc-blk-5', type: 'character', text: 'HALINA (V.O.)' },
    { id: 'doc-blk-6', type: 'dialogue', text: 'Ludzie myślą, że archiwum to miejsce, gdzie rzeczy się kończą. To miejsce, gdzie rzeczy czekają.' },
  ];
  return normalizeDoc(doc);
}

export const DEMO_SEEDS = { buildWarsawProject, buildDocumentaryProject };
