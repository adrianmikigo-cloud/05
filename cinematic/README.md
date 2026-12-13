# FIVE VOICES — gra filmowa

**Marka:** `FIVE VOICES` · **Tytuł:** *Ulica Pięciu Głosów* · **Sezon 01** · **Adres:** [`/04/cinematic/`](https://adrianmikigo-cloud.github.io/04/cinematic/)

Interaktywny film w świecie **WARSAW FIVE**: cztery misje, wybory, dowody i dedukcje, relacje
między bohaterami i kilka zakończeń. Gracz nie „przechodzi leveli” — prowadzi śledztwo w mieście,
które pamięta ulice wymazane z mapy.

Nazwa i zasady nazewnictwa: [`PROJECTS.md`](../PROJECTS.md) (FIVE VOICES należy do rodziny
`FLOW` / `CITY REBORN`, a folder `cinematic/` pozostaje stabilnym adresem).

## Co jest w środku

| Warstwa | Plik | Odpowiada za |
|---|---|---|
| Dane | `js/data.js` | graf misji i scen, postacie, dowody, dedukcje, presety wyglądu, walidacja grafu |
| Silniki | `js/engines/*.js` | story, slider (crossfade + parallax + swipe), misje, sceny, dialogi, dowody, relacje, wybory, stan, zapis, audio, **sytuacja** (pasek + atlas), **reveal** (animacja tekstu), **kontrola** (arkusz skrótów + progi gestów), **edytor scen** (tekst, dialog, key frame + eksport data.js) |
| UI | `js/app.js` | wyłącznie okablowanie widoku — stan zmieniają silniki |
| Styl | `cinematic.css` | HUD, intro, ekran gry, panel misji, ustawienia |
| Architektura | [`ARCHITECTURE.md`](ARCHITECTURE.md) | opis modułów, kształt stanu, jak dodawać treść |

**Zapis gry:** `localStorage`, wersjonowany stan z migracją (`save-engine.js`), migawki przy
cofaniu. **Dostępność:** napisy do narracji, pauza, pełny ekran, sterowanie klawiaturą,
`prefers-reduced-motion`.

## Ekran: sytuacja, atlas, tekst

Sześć warstw, które sprawiają, że ekran opisuje dokładnie tę scenę, którą widzi gracz:

1. **Pasek sytuacji** (w karcie narracji) — sześć małych chipów: `⌖` miejsce, `◷` godzina,
   `☾/◐/☀/◑` pora nocy, `▮▮▮▯▯` napięcie (1–5), `◈` dowody, `✓` cele. Miejsce i godzina
   otwierają atlas, napięcie i cele — dziennik, dowody — tablicę dowodów. Wszystkie wartości
   liczy `situation-engine.js` ze stanu gry, więc pasek nie może rozjechać się z fabułą.
2. **Atlas** (`#atlasDrawer`, skrót `A`) — stylizowana mapa SVG z sześcioma miejscami sezonu,
   bieżące miejsce podświetlone, odwiedzone oznaczone `✓`, miejsca z nieosiągniętych aktów
   zablokowane `○`. Pod mapą: karta „teraz na ekranie", lista miejsc i **kadry bieżącej misji**
   (aktywny / zapamiętany / jeszcze przed tobą) z podglądem grafiki i tekstem sceny.
   Atlas tylko pokazuje — wybór miejsca ani kadru nie zmienia stanu opowieści.
   Każde miejsce ma **kotwicę w prawdziwym mieście**: link `../warsaw-map/?place=<id>`
   otwiera tę samą lokalizację w module WARSAW MAP (karta miejsca, współrzędne, historia),
   a precyzja jest podana wprost: `dokładne` / `rejon` / `fikcja`.
3. **Dźwięk sceny** — tło zależy od aktu (`city-night`, `lamp-buzz`, `rain`), a sygnał od sytuacji:
   wzrost napięcia = dzwonek tramwaju, scena z niezbadanym śladem = stukanie w drzwi. Włącznik
   w *Ustawieniach*, tło zmiksowane na 0,16, więc narracja zawsze jest na wierzchu.
4. **Muzyka** — dwie warstwy (spokój `music-the-map`, napięcie `music-tension-pulse`) miksowane
   z napięcia: 1–2 tylko spokój, 3 pół na pół, 4–5 prawie tylko puls. Karta końcowa wycisza
   muzykę do zera. Miks główny 0,12, a gdy mówi lektor — 55 % tej wartości (narracja ma priorytet,
   ale muzyka nie znika na całą misję).
5. **Most CITY REBORN** (w atlasie i w kodeksie) — zdjęcie archiwalne obok rekonstrukcji AI z suwakiem
   porównania i trzema wariantami (historyczna / współczesna / przyszłość). Oba obrazy pochodzą
   z opublikowanego katalogu; przy pustym katalogu panel **znika**, żeby gra nie udawała odbudowy.
   Płyta jest wybierana **po dzielnicy wybranego miejsca** (`districtKey`), potem po mieście,
   potem jako archiwum ogólne — i panel mówi, który to przypadek („płyta dzielnicy" /
   „archiwum miasta"), więc nic nie udaje konkretnej ulicy.
6. **Animacja tekstu** — narracja i dialogi wchodzą słowo po słowie, ale wyrazy są w DOM
   od pierwszej klatki (animuje się tylko `opacity`), więc czytnik ekranu dostaje całe zdanie,
   a układ nie skacze. Pierwsze naciśnięcie *Dalej* (albo klik w tekst) dopełnia zdanie,
   drugie przewraca scenę; auto-przewijanie startuje dopiero po pełnym zdaniu.

## Media, z których korzysta gra

- obrazy scen: `assets/img-webp/keyframes/*.webp` (ścieżki w `data.js` są relatywne do `assets/img-webp/`),
- narracja: `book02/audio/*.mp3` (ścieżki relatywne do `book02/audio/`),
- wideo: `assets/media/acts/**/*.mp4` — pole `video` na scenie; użyte w pięciu scenach
  (otwarcie `act1-anim06-keyframe-cinema`, tunel `…-16-train-bridge-bug`, most
  `…-05-the-unmapped-bridge` i `…-17-train-bridge-reveal`, finał `…-19-train-bridge-logo-sting`)
  plus karta końcowa w napisach; w repo czeka 31 kolejnych klipów, ale scena nigdy nie ładuje
  pliku cięższego niż 8 MB,
- SFX i ambienty: `assets/audio/sfx/*.wav` (bity sceny), `story-studio/assets/audio/*.mp3`,
- archiwum CITY REBORN: `city-reborn/data/catalog.json` + `city-reborn/source|restored/**` (tylko odczyt),
- muzyka: `story-studio/assets/audio/music-*.mp3` (dwie warstwy partytury).

Audio jest **opt-in** (wymaga gestu użytkownika) — to świadoma decyzja: przeglądarki blokują
autoplay, a gra nie może zaczynać się od dźwięku bez zgody.

## Uruchomienie i testy

```bash
python3 -m http.server 5300            # z katalogu repo
# http://127.0.0.1:5300/cinematic/

node tests/run-all.mjs                # wszystko naraz: 74 testy jednostkowe + 11 suit (532 asercje)
node --test tests/cinematic.test.mjs   # graf, stan, dowody, dialogi, audio, zapis, sytuacja, reveal
node --test tests/cinematic-edition.mjs # edytor scen: tekst + key frame, warstwy, walidacja
node tests/cinematic-ui.mjs            # jsdom: pasek sytuacji, atlas, animacja tekstu (wymaga jsdom)
node tests/cinematic-controls.mjs      # arkusz skrótów vs. prawdziwy handler klawiszy (jsdom)
node tests/cinematic-a11y.mjs          # kontrast, inert, pułapka fokusu, poster klipu
node tests/cinematic-credits.mjs       # napisy końcowe, zwiastun, karta zakończenia
node tests/cinematic-share.mjs         # linki głębokie do misji i finału, udostępnianie
node tests/cinematic-director.mjs      # tryb reżysera: podgląd scen bez ruszania zapisu
node tests/cinematic-print.mjs         # dziennik sprawy: arkusz wydruku, PDF, print.css
node tests/cinematic-preview-link.mjs  # link do jednej sceny (?view=preview)
node tests/cinematic-offline.mjs       # manifest, sw.js (uruchomiony w sandboxie), cache offline
node tests/cinematic-projection.mjs    # projekcja aktu I: rozmiar, brak zapisu, strumień z sieci
node tests/cinematic-sfx.mjs           # foley: mapa cue'ów, tłumienie, przełącznik, jsdom
node tests/cinematic-narration.mjs     # lektor: mapa scen ↔ dysk, trzy tryby, fallback, jsdom
node tests/cinematic-cast.mjs          # obsada: pula ↔ próbki, role ↔ tekst, runtime ↔ cast.json, CLI
node tests/cinematic-voices.mjs        # głosy postaci: mapa ↔ cast.json, cisza z powodem, jsdom: przycisk i przekazanie po lektorze
node tests/cinematic-axe.mjs           # axe-core na żywym DOM: 6 stanów gry + 2 strony obsady, WCAG 2.1 A/AA
node tests/e2e.mjs http://127.0.0.1:5300/   # reszta strony (linki, galerie)
```

Testy `cinematic.test.mjs` nie potrzebują przeglądarki — importują silniki bezpośrednio.
Zmiana nazwy marki jest pilnowana testem (patrz `tests/cinematic.test.mjs`).

## Offline i instalacja (PWA)

Gra działa na telefonie jak aplikacja: `manifest.webmanifest` + service worker `sw.js`
(scope `/cinematic/`, więc reszta portfolio zostaje nietknięta).

- **Powłoka w cache** — przy pierwszym wejściu worker zapisuje `index.html`, oba arkusze,
  `manifest`, ikony i **wszystkie** moduły (25 silników + `data.js` + `app.js`). Start bez
  sieci bootuje całą grę, nie połowę. Lista jest sprawdzana testem: każdy wpis musi istnieć
  na dysku, a każdy import z `app.js` musi być w liście.
- **Trzy zasady** — JSON miasta i rekonstrukcji: *network first* (offline z kopii, żeby liczby
  nie zamarzły na zawsze); klipy, plakaty i narracja: *cache first* z limitem 40 plików
  (najstarsze wypadają); reszta powłoki: *stale-while-revalidate*.
- **Nawigacja offline** — każde wejście w scope kończy się na zapisanej powłoce, więc
  odświeżenie strony w tunelu nie daje ekranu „brak internetu”.
- **Typografia offline** — cztery rodziny (Cormorant Garamond, Manrope, DM Mono, Caveat)
  leżą w `fonts/` jako 22 pliki WOFF2 (432 kB, subset `latin` + `latin-ext`, tylko użyte
  wagi) i wchodzą do powłoki cache. Bez Google Fonts gra nie traci kroju ani w sieci, ani
  w tunelu — test pilnuje, że każdy `@font-face` ma plik i że ten plik jest w `PRECACHE`.
- **Czego nie cache'ujemy** — niczego z obcych domen: filmu projekcji (8,7 MB, leci
  z sieci tylko na żądanie) i tego, co leży poza scope `/cinematic/`.
- **Uczciwy komunikat** — *Ustawienia → Offline* mówi wprost, czy ta przeglądarka zapisała grę
  („Gra jest zapisana w pamięci przeglądarki…”), czy nie (HTTP, brak service workera), a przy
  utracie sieci pojawia się toast. Ikony (`icons/*.png`) są generowane z tego samego znaku `V`,
  co `brand-symbol`.
- **Zmiana powłoki** = podbicie `const CACHE = 'fv-v…'`; stare cache usuwają się w `activate`.

## System obsady (głos dla każdego aktora)

Pytanie „kto to mówi” ma jedną odpowiedź w jednym pliku: **`voice/cast.json`**. Są tam aktorzy
(13 głosów z próbkami), role (lektor, Zosia, Antek, Halina, Kuba) i to, kto kogo gra. **Tekstu
nie ma tam ani jednej linii** — linie zawsze pochodzą z `js/data.js`, więc scena i nagranie nie
mogą się rozjechać.

Trzy komendy, cała obsługa:

```
node tools/voice-cast.mjs status          # kto gra, ile linii, czego brakuje
node tools/voice-cast.mjs script zosia    # gotowy tekst do nagrania: numer, klucz, plik, zdanie
node tools/voice-cast.mjs verify          # spójność obsady, próbek i map plików (exit 1 przy błędzie)
```

- Dla każdej obsadzonej roli leży gotowy skrypt w `voice/scripts/<rola>-<aktor>.txt`; test pilnuje,
  żeby nie zgubił ani jednej linii z `js/data.js`.
- `script` pisze `voice/scripts/<rola>-<aktor>.txt` — ten sam plik jest wejściem dla syntezy
  i dla człowieka przy mikrofonie. Warianty dialogu (np. Zosia z dowodem / bez dowodu) liczą się
  jako osobne nagrania, bo w grze rozbrzmiewa tylko jeden z nich.
- `verify` pilnuje rzeczy, które psują się cicho: aktor bez próbki, próbka bez właściciela, rola
  obsadzona spoza puli, dwóch aktorów na jednego speakera, duplikat nazwy pliku.
- **`voice/casting.html`** to podgląd: karta każdej roli, cała pula do odsłuchania, obecna obsada
  i policzone nagrania. Strona jest tylko czytelnią — edytuje się `cast.json`, nie HTML.

Stan: lektor obsadzony (`voice-11`, 12 z 12 scen), cztery role postaci obsadzone, **35 z 35 linii**
nagranych. Obsada jest domknięta — kolejną pracą jest budżet publikacji, nie kolejne klipy.

## Dostępność mierzona, nie deklarowana (5)

`tests/cinematic-axe.mjs` puszcza **axe-core** na żywy DOM w sześciu stanach gry — ekran
startowy, scena, szuflada misji, ustawienia, zakończenia, kodeks — oraz na dwie strony
obsady. Reguły: WCAG 2.1 A/AA. Zero naruszeń, zero wyjątków poza jednym świadomym:

- **`color-contrast` jest wyłączony**, bo jsdom nie liczy układu ani kolorów. Test, który
  udawałby, że widzi kontrast, byłby gorszy niż jego brak. Kontrast palety pilnuje osobno,
  wąsko, `tests/cinematic-a11y.mjs`.
- **Kontrola negatywna**: test wstrzykuje przycisk bez dostępnej nazwy i sprawdza, że axe go
  łapie. Bez tego cały plik mógłby przechodzić na zielono, gdyby axe przestał cokolwiek
  widzieć.

Pierwszy przebieg znalazł realny błąd: mapa misji miała `aria-label` bez części widocznego
tekstu (miejsca akcji), a dwa glify w przycisku nie były oznaczone jako dekoracyjne — czytnik
ekranu czytał nazwę inną niż napis. Teraz nazwa bierze się z treści przycisku, status dopisuje
`.sr-only`, a glify mają `aria-hidden`.

## Głosy postaci (D)

Kwestia w grze to teraz **druga warstwa dźwięku**: narrator czyta scenę, a postać odpowiada
swoim głosem — po zakończeniu klipu lektora, nie na ślepo w środku zdania.

| Postać | Głos | Kwestie |
| --- | --- | --- |
| Zosia | `voice-13` | 11 z 11 |
| Halina | `voice-14` | 7 z 7 |
| Kuba | `voice-12` | 3 z 3 |
| Antek | `voice-09` | 2 z 2 |

**Sezon 01 jest zagrany w całości: 35 z 35 linii.** `voice-cast status` pokazuje same zera
w kolumnie braków — każda kwestia, którą gra może pokazać, ma swoje nagranie.

W finale Halina i Kuba mówią **wewnątrz sceny Zosi**. Wariant dialogu może więc nieść własnego
speakera (`variant.speaker`) i wtedy gra go inny aktor — inaczej Zosia czytałaby cudze zdanie.

- Klipy leżą w `assets/audio/dialogue/<rola>-<scena>[-v<n>].mp3`. Wariant ma własny plik, bo
  w grze rozbrzmiewa tylko ten, który jest pokazany na ekranie.
- Pod dialogiem stoi przycisk **„Usłysz kwestię"** — pojawia się tylko wtedy, gdy kwestia ma
  nagranie, i znika przy wyłączonej narracji. Bez nagrania nie ma przycisku udającego dźwięk.
- Wyłączona narracja wyłącza **obie** warstwy. Cisza jest decyzją, nie awarią.
- Dźwięk kwestii gra też sam z siebie po klipie narratora, ale tylko gdy narracja jest włączona,
  gra nie jest w pauzie i nie trwa podgląd reżysera.

## Lektor: scena po scenie (C)

Do tej pory misja miała **jedno nagranie na kilka scen** — ten sam głos opowiadał przystanek
i spowiedź. Teraz każda scena może mieć własny klip, czytający dokładnie jej tekst.

Trzy stany, żadnego udawania:

| Wybór w Ustawieniach | Co gra |
| --- | --- |
| **Lektor AI · scena po scenie** (domyślnie) | klip tej sceny; jeśli klipu nie ma — nagranie misji, a kod mówi `fallback` |
| **Nagranie misji** | zachowanie sprzed lektora, jedno nagranie na misję |
| **Bez narracji** | cisza; napisy i tekst na ekranie zostają |

- Klipy leżą w `assets/audio/narration/scene-NN-<id>.mp3`, obok ludzkiego nagrania
  `scenes-01-10-lektor.wav`, które zostało nietknięte. Głos: `voice-00` (sesja robocza).
- **Pokrycie: 12 z 12 scen.** Ustawienia liczą to z dysku („Wgrane klipy: 12 z 12 scen”),
  a test pilnuje, że mapa scen zgadza się z dyskiem **w obie strony**: ani martwego pliku, ani
  obietnicy bez pliku. Nowa scena bez nagrania nadal uczciwie spadnie na `fallback`.
- Wybór zapisuje się w `preferences.narration` razem z przebiegiem, więc wraca po odświeżeniu.
- Miks: partytura schodzi do 55% pod lektorem (istniejący ducking), a przycisk ♫ zatrzymuje
  narrację źródła, które właśnie gra.

## Foley interfejsu (F2)

Cztery nagrania, 133 kB razem, dają interfejsowi ciało:

| Kiedy | Dźwięk |
| --- | --- |
| Otwierasz dziennik, atlas, kodeks, ustawienia | szuflada (`door-slide.mp3`) |
| Zmieniasz zakładkę dziennika, wybierasz trop | kartka (`paper-turn.mp3`) |
| Potwierdzasz dedukcję | ołówek (`pencil-scratch.mp3`) |
| Zaczynasz przebieg | mokre kroki (`footsteps-wet.mp3`) |

Zasady, które trzymają to z dala od hałasu:

- **Jeden przełącznik.** Foley podlega temu samemu „Dźwięki sceny” co ambient — żadnego
  drugiego suwaka, żadnego cichego wyjątku.
- **Tłumienie per dźwięk.** Ten sam cue nie odezwie się częściej niż co 140 ms, ale kartka
  nie zjada szuflady: każdy cue ma własny zegar.
- **Jedno `Audio` na cue.** Klikany dziennik nie tworzy trzydziestu elementów.
- **Nieznane = cisza.** Akcja spoza mapy nie zgaduje dźwięku, tylko milczy.
- **Awaria nie psuje kliknięcia.** Brak elementu audio kończy się `blocked`, nie wyjątkiem.

Pliki leżą w `assets/audio/sfx/` (obok ambientów), więc wchodzą w regułę mediów service
workera i po pierwszym użyciu są dostępne offline.

## Projekcja aktu I (film)

W intro jest czwarte wejście: **Akt I jako film**. To montaż, który leżał w repo bez
zastosowania — `assets/media/films/keyframes-scenes-01-10-lektor.mp4`, dziesięć scen aktu I
z ludzkim lektorem.

- **8,7 MB, więc nie jest klipem sceny.** Limit klipu to 8 MB i ten plik go przekracza —
  dlatego jest *projekcją*: leci z sieci tylko po kliknięciu, nigdy nie wchodzi do
  `PRECACHE`, a `sw.js` ma dla `/assets/media/films/` osobną regułę „prosto z sieci,
  bez zapisu w cache”. Test pilnuje obu rzeczy.
- **Nic nie zapisuje.** Projekcja nie podejmuje decyzji, nie rusza sceny, nie dotyka
  `warsaw-cinematic-story-v1`; po wyjściu wracasz w to samo miejsce opowieści.
- **Miks wraca taki, jaki był.** Partytura i ambient milkną na czas filmu, a po zamknięciu
  wracają tylko wtedy, gdy były włączone. Narracja nie startuje sama — to była decyzja gracza.
- **Uczciwa etykieta.** Kicker mówi „MONTAŻ ROBOCZY”, meta podaje 10 scen, lektora, 8,7 MB
  i zdanie „nie zmienia zapisu”, a ostrzeżenie wprost: plik leci z sieci i nie jest częścią
  zapisu offline.
- **Sterowanie:** `Odtwórz/Pauza`, zegar i pasek postępu z `timeupdate`, `Esc` zamyka
  i oddaje fokus przyciskowi, który otworzył projekcję.

## Dziennik sprawy (PDF / druk)

`Dziennik sprawy (PDF) ↓` w karcie finału (oraz *Drukuj dziennik ↓* w stopce kodeksu, a także
zwykłe `Ctrl+P`) składa z zapisu dokument do wydruku albo do „Zapisz jako PDF”.

- **Co zawiera** — nagłówek z linkiem do przebiegu, wybrane zakończenie z jego zdaniem,
  tabelę przebiegu (te same liczby co napisy), trasę misji ze statusami (`ukończona / otwarta /
  zablokowana`), wszystkie podjęte decyzje z misją i sceną, znalezione dowody i domknięte
  dedukcje, głosy z progiem zaufania, ekwipunek, źródła i stopkę „wygenerowano lokalnie”.
- **Uczciwość** — dokument buduje `dossier-engine.js` wyłącznie ze stanu: przebieg bez tropów
  drukuje „Żaden trop nie został jeszcze znaleziony.”, a nie listę tego, czego gracz nie odkrył.
  Liczby są te same, co w napisach końcowych, więc karta i papier nie mogą się różnić.
- **Karta zakończenia w komplecie** — jeśli przeglądarka umie rysować canvas, do dziennika
  trafia też karta PNG (1080 × 1350) jako obraz; po wydruku obraz jest usuwany z DOM.
- **Papier, nie scena** — arkusz `#printSheet` jest `display:none` na ekranie (i `aria-hidden`),
  a style druku żyją w osobnym `print.css` ładowanym z `media="print"`, więc ekran nigdy nie
  płaci za reguły druku, a test kontrastu sceny ich nie widzi. Druk jest czarno-biały,
  z marginesami `@page` i zakazem dzielenia sekcji (`break-inside: avoid`).

## Tryb reżysera (podgląd scen bez zapisu)

Wejście: **D** w grze, *Ustawienia → Tryb reżysera*, albo link `Tryb reżysera ▸` na pierwszym
ekranie (wtedy podgląd otwiera się nad prologiem i nie tworzy zapisu).

- **Przegląd scen** — `directorDrawer` listuje wszystkie węzły i wszystkie sceny sezonu
  (`buildSceneIndex`), z numerem, kickerem i oznaczeniem: `↗` scena z wyborami, `◈` scena ze
  śladem, `▷` scena z klipem. Klik = podgląd tej sceny.
- **Pasek podglądu** — mówi wprost, gdzie jesteś (`MISJA 04 · Ulica Pięciu Głosów — Co zostawimy
  po sobie?`, `02 / 02`) i że podgląd nie trafia do zapisu ani do archiwum zakończeń.
  `‹`/`›` (albo strzałki) chodzą po scenach **w obrębie misji**, nie po grafie fabuły.
- **Co jest wyłączone** — wybory są widoczne, ale nieaktywne (z podpisem „Podgląd — decyzja nie
  zostanie zapisana”), karta zakończenia i napisy się nie pokazują, karty rozdziałów nie wchodzą,
  „Zbadaj ślad” jest schowany.
- **Powrót** — `Esc` albo *Wyjdź z podglądu* przywraca dokładnie tę samą scenę i stan; podgląd
  nie zmienia `localStorage` ani galerii zakończeń. Silnik czyta stan gracza, więc finał
  oglądany na świeżym zapisie pokazuje uczciwy wariant („kolejność pozostaje niepewna”), a nie
  wyobrażoną wersję.

## Studio scen — scenariusz pod ruchomy przedmiot (bez zapisu)

`prop-studio.html` to osobne narzędzie reżyserskie: wybierasz **jeden przedmiot w kadrze**, ustawiasz jego ruch (start → koniec, jednostka, czas, opóźnienie, easing) i dostajesz gotowy **scenariusz sceny** plus **dane sceny** do wklejenia w silnik.

- **12 przedmiotów:** zapadnia, zegar, suwnica, zawór, winda, taśma, dźwignik, wentyl, kurtyna, reflektor, pompa, obrotnica. Ruch: przesuw (px), obrót (°), rozsunięcie (kurtyna).
- **Podgląd 1:1 z silnikiem:** `progress 0–1` + easing (`linear`, `ease-in-out`, `ease-out`, `ease-in`, `step`, `spring`) — dokładnie ten sam model, który stosuje `propEngine`.
- **Trigger:** auto po wejściu, klik „Zbadaj”, koniec linii dialogu, wybór gracza, napięcie ≥ 3.
- **Kamera:** statyczna, pan, push-in, tilt, follow za przedmiotem.
- **Wyjście:** `SCENA` + `BEATY` (mm:ss.s) + `TEKST` + `DIALOG` + `JAK ZBUDOWAĆ W SILNIKU` (warstwa `div.prop[data-prop]`, `transform`/`transition`, flaga + save-engine, `prefers-reduced-motion`).
- **Sekwencja:** przycisk „＋ Do sekwencji” dokłada scenę do kolejki; wyjście zmienia się w `SEKWENCJA — n SCEN` z czasem całkowitym, kolejnością, offsetami `+mm:ss` i zasadą łańcucha (flaga z jednej sceny = warunek wejścia następnej).
- **Eksport:** `.md` i `.json` (JSON pojedynczej sceny ma kształt wpisu `scenes[]` z `js/data.js`; sekwencja to `{ sequence, scenes: [...] }`).
- **Skróty:** `spacja` = odtwórz, `R` = losuj scenę.

Plik nie dotyka zapisu gry ani `scene-engine` — to czysta kartka reżysera. Wejście: przycisk **Studio scen** na ekranie startowym gry.

## Edytor scen (tekst, dialog, key frame)

Szuflada, w której zmieniasz to, co widać na ekranie wybranej sceny: **tekst narracji**,
**kwestię dialogową** i **key frame w tle** — dla dowolnie wielu scen naraz. Wejście:
*Ustawienia → Edytor sceny — Twój tekst i Twój kadr*, albo przycisk **Edytuj** na pasku
trybu reżysera (scena podglądu = scena do edycji).

- **Tekst na ekranie** — pole uzupełnia się tym, co gracz właśnie widzi (wraz z wariantem
  warunkowym), a zapis kasuje `conditionText` na tej scenie: Twoja wersja wygrywa z wariantem.
  Tytuł, napisy i nagranie lektora zostają oryginalne — to świadoma granica edytora.
- **Dialog postaci** — sekcja pojawia się tylko przy scenach z dialogiem: *Kto mówi* +
  *Kwestia*. Zapis podmienia całą linję (bez wariantów warunkowych), więc Twoja kwestia
  pokaże się zawsze, niezależnie od flag; *Przywróć oryginał* wraca z wariantami.
  Lektor dalej czyta oryginalne nagranie.
- **Kadr w tle** — siatka miniaturek z katalogu `../assets/data/shots.json` (112 kadrów
  `keyframes/*`) plus kafelek *Oryginał*. Wybrany kadr zastępuje też klip video tej sceny
  (inaczej film zasłaniałby tło); po *Przywróć oryginał* klip wraca. Brak katalogu
  (offline, pierwsze wejście) = siatka gaśnie, edycja tekstu i dialogu działa dalej.
- **Wiele scen naraz** — na górze szuflady jest lista *Twoje edycje (N)* z oznaczeniami
  (tekst · dialog · kadr); klik przenosi podgląd i odświeża edytor na wskazanej scenie.
  Wszystkie edycje akumulują się lokalnie, dopóki ich nie wyeksportujesz.
- **Zapis i warstwy** — *Zapisz zmiany* trafia do `localStorage` (`fv-edition-v1`,
  `edition-engine.js`), *Przywróć oryginał* czyści jedną scenę, *Wyczyść wszystkie* (z potwierdzeniem)
  całą lokalną warstwę. Wszystkie powierzchnie czytają te same dane — story, slider, dialogi,
  kadry atlasu, zwiastun i karty miejsc pokazują edycję bez osobnych haków.
- **Eksport: cały plik `data.js`** — *Cały data.js ↓* pobiera kompletny plik z edycjami
  wbitymi w pola scen (nagłówek i walidator ze źródła, `world` jako JSON, `sceneEditions`
  puste — edycje są już w scenach). Podmień `cinematic/js/data.js` i **zbij wersję `?v=`**
  w czterech importach (`data.js?v=9` → `10`); wygenerowany plik przechodzi `validateWorld()`.
  Alternatywnie *Fragment sceneEditions ↓* daje tylko pole do wklejenia obok `missionOrder`
  (bez podmiany pliku — warstwa lokalna dalej wygrywa pole po polu).
- **Oznaczenia** — w liście scen reżysera edytowane sceny dostają `✎`; stopka szuflady mówi
  zawsze, czy scena żyje na *Twoja wersja*, *edycja opublikowana* czy *oryginał*.

Testy: `node --test tests/cinematic-edition.mjs` (normalizacja tekstu/dialogu/kadru, czystość
funkcji, scalanie warstw, nakładanie na world, warianty dialogu, localStorage, eksport fragmentu
i całego `data.js` z walidacją wygenerowanego pliku, walidacja publikacji).

## Udostępnianie przebiegu (karta PNG + linki głębokie)

Finał nie kończy się na napisach: gracz może zabrać swoją wersję miasta na zewnątrz.

1. **Karta zakończenia (PNG)** — `Pobierz kartę zakończenia` w karcie finału rysuje na canvasie
   plik 1080 × 1350 (4:5, gotowy na telefon): tytuł, decyzja, zdanie zakończenia, statystyki,
   szyfr, zaufanie i link do własnego przebiegu. Wszystkie liczby pochodzą z `buildCredits()`,
   więc karta nie może obiecać niczego, czego nie było w przebiegu; drawingu pilnuje test
   (żadne pole nie może wypaść jako `undefined`, nic nie może wyjechać poza 1350 px).
2. **Link do przebiegu** — `Kopiuj link do przebiegu` zapisuje `?mission=&scene=&ending=`
   w schowku (na telefonie otwiera systemowe udostępnianie), a po skończonym finale ten sam
   link trafia do paska adresu.
3. **Link do jednej sceny** — `?mission=&scene=&view=preview` otwiera od razu podgląd reżyserski
   tej sceny (bez zapisu, bez archiwum), a *Kopiuj link do sceny ↓* w przeglądarce scen tworzy
   taki link z aktualnego kadru. Na karcie „Link do przebiegu” jest też trzeci przycisk:
   *Podgląd tej sceny*.
4. **Cudzy przebieg** — wejście z takim linkiem pokazuje na starcie kartę „Link do przebiegu”
   z nazwą cudzego zakończenia i dwoma wyjściami: **Odtwórz tę trasę** albo **Zacznij własną
   wersję**. Link nigdy nie nadpisuje zapisu bez kliknięcia.
5. **Uczciwe odtworzenie** — `seedDeepLinkState()` odblokowuje misje do wskazanej i dokłada
   tylko te flagi i relacje, których wymaga finał z linku (`ENDING_SEEDS`), więc każdy z czterech
   finałów jest grywalny od pierwszej sceny, a pozostałe zostają zablokowane z podanym warunkiem.
   Przebieg z linku ma flagę `run_preview`, widoczną w zapisie, i nie podmienia adresu po finale.

## Zasady nazewnictwa w tym projekcie

- **Marka w UI:** `FIVE VOICES` (CAPS) + podtytuł `GRA FILMOWA · INTERACTIVE FILM`.
- **Tytuł dzieła:** *Ulica Pięciu Głosów* — tylko w `<h1>`, dokumentacji i materiałach.
- **Nowe silniki:** `js/engines/<rola>-engine.js` (np. `score-engine.js`, `fmv-engine.js`);
  silnik opisujący ekran bierze stan gry i nic nie zapisuje (wzór: `situation-engine.js`).
- **Nowe sceny:** wyłącznie w `js/data.js` (`world.missions`), z walidacją grafu.
- **Media:** w folderach współdzielonych (`assets/`, `book02/audio/`), nigdy w duplikacie
  `cinematic/assets/`.
- **Adres:** `/04/cinematic/` — nie zmieniamy (URL jest kontraktem).

## Roadmapa multimediów (kolejność wg stosunku efektu do pracy)

1. **Pakiet filmowy** — ✅ gotowy: tryb kinowy (letterbox + mocniejsze ziarno), karty rozdziałów
   przy wejściu w misję, napisy końcowe liczone z zapisu, klipy w scenach tunelu i finału.
   Świadomie poza pakietem: dwa masters (24 MB i 22 MB) — scena nigdy nie ładuje klipu
   cięższego niż 8 MB; `logo sting` i `keyframe cinema` weszły do gry jako otwarcie i finał.
2. **ScoreEngine + SFX bus** — 3–4 stem'y muzyki crossfadowane wg napięcia (dowody, relacje, finał),
   stingle wyborów i dowodów, ambience per lokacja, ducking pod narracją.
3. **Trailer Twojego przebiegu** — ✅ gotowy w przeglądarce: montaż z `history` (sceny, które gracz
   faktycznie widział), bez ffmpeg i bez pliku wideo; kończy się prawdziwym zakończeniem i liczbami.
4. **Galeria zakończeń + graf przebiegu** — ✅ gotowa: cztery finały czytane z własnych wyborów finału,
   graf misji z zaznaczoną przebytą drogą, eksport/wgranie zapisu jako plik JSON.
5. **Codex z mostem do CITY REBORN** — ✅ gotowy: karta miejsca w kodeksie ma przycisk
   *Zobacz po odbudowie →* (albo *Po odbudowie (archiwum miasta) →*, gdy katalog nie ma płyty
   dla tej dzielnicy). Klik otwiera atlas z wybranym miejscem i panelem porównania; brak
   katalogu = brak przycisku, więc gra nigdy nie obiecuje rekonstrukcji, której nie ma.
6. **Udostępnianie** — ✅ gotowe: karta zakończenia PNG 1080 × 1350, link do przebiegu,
   karta „cudzy przebieg” na starcie i uczciwe odtworzenie trasy z linku.
7. **Tryb reżysera** — ✅ gotowy: przegląd wszystkich scen sezonu, podgląd bez zapisu,
   powrót do własnej sceny, wejście z intro, Ustawień i klawisza `D`.
8. **Dziennik sprawy do druku / PDF** — ✅ gotowy: jeden dokument z przebiegu (zakończenie,
   statystyki, decyzje, tropy, dedukcje, głosy, źródła, karta PNG), osobny `print.css`.
9. **Projekcja aktu I** — ✅ gotowa: montaż z lektorem jako film do obejrzenia, nie do grania.
10. **Offline / instalacja (PWA)** — ✅ gotowe: manifest, ikony 192/512/maskable + 180 dla iOS,
   service worker z trzema cache i uczciwym komunikatem w Ustawieniach.
11. **Foley interfejsu** — ✅ gotowy: cztery cue'y, tłumienie per dźwięk, wspólny przełącznik.
12. **Lektor AI per scena** — ✅ gotowy dla wszystkich 12 scen (mapa `SCENE_NARRATION`);
   nagrania leżą w `assets/audio/narration/`, a ich stan pokazuje `voice-cast status`.
13. **Następne w kolejce** (jeszcze nie zaimplementowane): wersja EN interfejsu, sezon 02.

## Stan

| Element | Status |
|---|---|
| Graf misji (prolog → archiwum/zajezdnia → szyfr → świt) | gotowy |
| Wybory, dowody, dedukcje, relacje, zakończenia | gotowe |
| Zapis/wczytanie + migracje | gotowe |
| Narracja audio + napisy | częściowo (opt-in, per scena) |
| Pasek sytuacji (miejsce, godzina, pora, napięcie, dowody, cele) | gotowy |
| Dźwięk sceny (tło per akt + dzwonek/stukanie, przełącznik) | gotowy |
| Muzyka dynamiczna (2 warstwy, miks z napięcia, ducking pod lektora) | gotowa |
| Most CITY REBORN w atlasie (archiwum vs rekonstrukcja, 3 warianty) | gotowy |
| Deep linki do atlasu miasta (`?place=`) + kotwice miejsc | gotowe |
| Zdjęcia z archiwum miasta w scenie, karcie miejsca i wskazówce | gotowe |
| Przejście do galerii miasta (`gallery.html#loc=`) ze zdjęcia i z kotwicy | gotowe |
| Atlas: mapa 6 miejsc + karta miejsca + kadry misji | gotowy |
| Animacja tekstu (słowo po słowie, skip, reduced motion) | gotowa |
| Wideo w scenach | 5 scen + karta końcowa (masters 24/22 MB poza pakietem, limit 8 MB) |
| Tryb kinowy (letterbox, ziarno, przełącznik w ustawieniach) | gotowy |
| Karty rozdziałów przy wejściu w misję | gotowe |
| Napisy końcowe ze statystykami przebiegu | gotowe (liczone z zapisu, bez wymyślonych liczb) |
| Galeria zakończeń (4 finały, archiwum w `localStorage`) | gotowa |
| Graf przebiegu w galerii (misje + przebyte krawędzie) | gotowy |
| Eksport / import zapisu (plik JSON) | gotowe |
| Zwiastun przebiegu (sceny z `history`, bez renderu wideo) | gotowy |
| Karta zakończenia PNG (1080 × 1350, liczby z napisów) | gotowa |
| Link do przebiegu (`?mission=&scene=&ending=`) + karta „cudzy przebieg” | gotowe |
| Tryb reżysera (przegląd wszystkich scen, podgląd bez zapisu, powrót) | gotowy |
| Dziennik sprawy do druku / PDF (`printSheet` + `print.css`) | gotowy |
| Link do jednej sceny (`?view=preview`) + kopiowanie z przeglądarki scen | gotowy |
| PWA: manifest, ikony, service worker (powłoka + dane + media z limitem) | gotowe |
| Typografia self-host: 22 pliki WOFF2, zero zapytań do Google, pierwszeństwo preload | gotowa |
| Projekcja aktu I: montaż 10 scen z lektorem, strumieniowany, bez wpływu na zapis | gotowa |
| Foley interfejsu: szuflada, kartka, ołówek, kroki — pod jednym przełącznikiem | gotowy |
| Lektor AI per scena: 12 klipów, tryb misji i cisza, uczciwy fallback | gotowy |
| System obsady: cast.json, generator skryptu do nagrania, verify w CI, strona obsady | gotowy |
| Głosy postaci: osobny klip na kwestię, przekazanie po lektorze, cisza z powodem | gotowy (35 z 35 linii) |
| Dostępność: axe-core w CI na sześciu stanach gry i obu stronach obsady | gotowy |
| Komunikat offline w Ustawieniach + toast przy utracie sieci | gotowy |
| Odtworzenie cudzej trasy z linku (`run_preview`, tylko wymagane flagi) | gotowe |
| Kodeks sprawy (głosy, miejsca, tropy, dedukcje + szukanie) | gotowy |
| Most kodeks → CITY REBORN (przycisk przy miejscu, uczciwy dobór płyty) | gotowy |
| Dostępność: `inert` tła, pułapka fokusu, powrót fokusu | gotowe |
| Kontrast tekstu ≥ 4,5:1 (test na CSS) | gotowy |
| Poster klipu z kadru + limit 8 MB na scenę | gotowe |
| Arkusz sterowania (klawiatura, dotyk, gesty) w Ustawieniach | gotowy |
| Podpowiedź sterowania na pierwszym ekranie | gotowa |
| Progi gestów wspólne z silnikiem (test na rozjazd) | gotowe |
| Dynamiczna muzyka / SFX | gotowe: tło per akt, stingle, dwuwarstwowa muzyka z miksem |
