# Ślad dźwięku — generator muzyki i wizualizacji

Niezależna, statyczna aplikacja **Web Audio + Canvas 2D**. Trzynaście gatunków
syntezowanych na żywo w przeglądarce, melodie generowane z akordów, humanizowany
groove, pięćdziesiąt dziewięć wizualizacji, własne tło i eksport WAV, PNG oraz wideo
— bez plików audio, bez serwera, bez zależności.

**Adres:** [`/05/slad-dzwieku/`](https://adrianmikigo-cloud.github.io/05/slad-dzwieku/)

## Co jest w środku

| Plik | Odpowiada za |
| --- | --- |
| `index.html` | układ: scena, lista utworów, efekty, obraz, eksport |
| `style.css` | wygląd; każdy utwór przynosi własną parę kolorów (`[data-track]`) |
| `js/instruments.js` | wszystkie głosy: organy, gitara, Rhodes, pad, dzwonki, marimba, bas, dub bass, Reese, sekcja dęta, melodica i perkusja |
| `js/tracks.js` | trzynaście utworów: tempo, tonacja, progresja, bas, melodia, perkusja |
| `js/sequencer.js` | zegar sekwencera, łańcuch master (kompresor + limiter), pogłos i delay |
| `js/visuals.js` | bazowe efekty rysowania i rejestr wszystkich efektów |
| `js/visuals-extra.js` | 12 dodatkowych efektów w pakietach Kosmos, Neon i rytm oraz Żywioły |
| `js/visuals-advanced.js` | 12 wielowarstwowych efektów: projekcje 3D/4D, organiczne struktury i podróże kosmiczne |
| `js/visuals-spatial.js` | 8 efektów z trójwymiarową geometrią, perspektywą i półprzezroczystymi ścianami |
| `js/export-wav.js` | render offline do 16-bitowego WAV |
| `js/export-video.js` | nagrywanie sceny + dźwięku do WebM/MP4 (MediaRecorder) |
| `js/composer.js` | generowanie melodii z akordów, humanizacja, kontr-melodia |
| `js/random.js` | losowość z ziarnem — ten sam seed daje tę samą wariację |
| `js/app.js` | spinanie wszystkiego: stan, skróty, eksport, pełny ekran |

## Utwory

| Utwór | Tempo | Tonacja | Co go wyróżnia |
| --- | --- | --- | --- |
| Roots Reggae | 76 | A minor | one-drop, organy na off-beacie, dubowy bas |
| Dub Techno | 124 | G minor | pogłos i delay, mało uderzeń, dużo przestrzeni |
| Afro House | 116 | C dorian | polirytmia, marimba, synkopowany bas |
| Lo-fi | 72 | F major | szum winylu, leniwe hi-haty, miękki Rhodes |
| Drum & Bass | 172 | D minor | Reese bass, breakbeat, szybkie stopy |
| Ambient | 66 | A major | bez perkusji, warstwy i dzwonki |
| Soul / Funk | 104 | D mixolydian | synkopy, dęciaki, bas goniący stopę |
| Cinematic | 90 | C minor | timpani, smyczki z syntezatora, szeroka linia |
| Ska / Rocksteady | 148 | G major | szybkie akordy, chodzący bas, dęciaki |
| Trip-hop | 84 | E minor | wolne stopy, smutny Rhodes, dzwonki |
| Rave / Hardgroove | 138 | F minor | cztery na cztery, akcenty na offbeat |
| Jazz / Bossa | 96 | A mixolydian | swing, marimba, miękka perkusja |
| Trójkolor | 80 | G# minor | żółty · zielony · czerwony — one-drop z dęciakami |

Każdy utwór ma własną progresję akordów, linię basu i melodię — nie tylko inny
podkład perkusyjny. Zmiana utworu zmienia też paletę interfejsu i skali.

**Trójkolor** to jedyny utwór w barwach Jamajki: żółty, zielony i czerwony.
Pozostałe dwanaście zachowuje swoje oryginalne dwukolorowe palety, a trójkolorowa
ramka sceny pojawia się tylko przy Trójkolorze (albo po wybraniu palety
„Żółty · zielony · czerwony”).

## Efekty

Ślad dźwięku · Widmo · Fala · Rezonans · Wstęgi · Konstelacja · Tunel ·
Krajobraz · Matryca · Orbity · Głębia · Rozbłysk · Helisa · Puls · Iskry ·
Oscyloskop · Odbicia · Kalejdoskop · Lissajous · Zorza · Fajerwerki · Wir ·
Siatka · Glitch · Kwiat · Krople · Komety

Dodatkowe pakiety:

- **Kosmos:** Galaktyka · Zaćmienie · Deszcz meteorów · Mgławica
- **Neon i rytm:** Neonowe miasto · Lasery · Fraktal · Dyskoteka
- **Żywioły:** Płomienie · Deszcz · Woda · Liście na wietrze
- **Wymiar 3D:** Hiperkostka 4D · Kryształ 3D · Sfera harmoniczna · Torus spektralny
- **Żywe struktury:** Drzewo życia · Pole przepływu · Meduza · Płynny marmur
- **Kosmiczne podróże:** Przelot przez kosmos · Portal przestrzenny · Sieć neuronowa · Mandala widma
- **Głębokie 3D:** Węzeł toroidalny · Wstęga Möbiusa · Planeta rezonansu · Ocean widma 3D · Miasto przyszłości 3D · Fraktal sześcianów · Stacja orbitalna · Podróż przez tunel 3D

Efekty przestrzenne to projekcje rysowane na Canvas 2D, bez WebGL. Wszystkie
pozostawiają widoczne tło obrazu lub wideo i reagują na muzykę.

Wszystkie czytają ten sam zestaw danych (pasma bas/środek/góra, przebieg fali,
faza taktu, licznik uderzeń), więc każdy gra inaczej na każdym utworze.
Dodanie efektu to jedna funkcja w `js/visuals.js`.

## Skróty

- `Space` — start / pauza
- `←` `→` — poprzedni / następny efekt
- `F` — pełny ekran
- kliknięcie sceny — start / pauza

## Generowanie

Sekcja **Gra** daje trzy przełączniki i przycisk nowej wariacji:

- **Melodia z akordów** — linia melodyczna powstaje z progresji: najpierw rytm
  (z pauzami), potem wysokości. Na mocnych częściach taktu zawsze ląduje dźwięk
  akordu, słabe dostają dźwięki przejściowe, a linia porusza się głównie krokami.
  Do tego druga, rzadsza kontr-melodia w miejscach, gdzie główna milczy.
- **Wariacje** — przy każdym powtórzeniu arpeggio traci część nut, więc pętla
  nie jest identyczna od początku do końca.
- **Ludzkie bicie** — mikroprzesunięcia czasu, drgania głośności i ghost notes
  na pustych offbeatach. Lo-fi buja się bardziej, drum & bass trzyma się siatki.

Przycisk ↻ losuje nową wariację: nowe ziarno, nowa melodia, nowe bicia.
Etykieta pod spodem pokazuje numer wariacji.

**Eksport brzmi jak odsłuch.** Ziarno trafia też do renderowania WAV, a eksport
używa pogłosu z linii opóźnień zamiast `ConvolverNode` (ten losuje przesunięcie
impulsu przy każdym renderze). Dwa eksporty tej samej wariacji różnią się
maksymalnie o 1 jednostkę z 32 768 — czyli nic.

## Tło

W sekcji **Tło** dostępne są:

- **Ciemne** — scena jest ciemna, a canvas zachowuje przezroczystość.
- **Wczytaj obraz** — zdjęcie z dysku pod wizualizacją.
- **Wczytaj wideo** — wyciszony film z dysku, odtwarzany pod wizualizacją.
  Przełącznik **Zapętl wideo w tle** pozwala włączyć lub wyłączyć powtarzanie;
  po wyłączeniu ostatnia klatka pozostaje na ekranie.

Obraz i wideo są dopasowane do kadru i przygaszone. Pliki pozostają w
przeglądarce, nie są wysyłane na serwer. Obsługa formatów zależy od przeglądarki.
PNG zapisuje bieżącą klatkę wraz z wybranym tłem, a w trybie ciemnym zachowuje
alfę. Wideo z tła pojawia się również w nagraniu, ale jego własny dźwięk jest
wyciszony — nagranie zawiera generowaną muzykę.

## Eksport

- **WAV** — wybrana długość (2 / 4 / 8 / 16 taktów) renderowana w
  `OfflineAudioContext` z pogłosem, limiterem i fade-outem.
  Plik `slad-dzwieku-<utwór>-<takty>takty.wav`; 4 takty to około 1 MB.
- **PNG** — pojedyncza klatka z alfą.
- **Wideo** — `MediaRecorder` nagrywa canvas razem z muzyką (10–60 s, 30/60 fps)
  i zapisuje WebM, a w przeglądarkach wspierających MP4 — MP4.
  Plik `slad-dzwieku-<utwór>-<sekundy>s.webm`; 20 s to kilkanaście MB.

## Podgląd lokalny

```bash
cd slad-dzwieku
python3 -m http.server 4190
# http://localhost:4190
```

Moduły ES wymagają serwera HTTP — otwarcie `index.html` z dysku nie zadziała.

## Test przeglądarkowy

Po `npm ci --prefix onelove-orchestra` uruchom serwer jak powyżej, a następnie
`SLAD_VIDEO=/ścieżka/do/pliku.mp4 node tests/slad-background.mjs` z katalogu
repozytorium. Test sprawdza prawdziwe wideo, pętlę, zmianę tła i obsługę błędu.
`node tests/slad-effects.mjs` sprawdza wybieranie pakietów, reagowanie na
dźwięk, rysowanie i przezroczystość dodatkowych efektów, również na małym ekranie.

## Uwaga

Projekt powstał w repo `01` (`slad-dzwieku/`) i jest tu rozwijany dalej jako
samodzielna strona; publikuje go ten sam workflow co resztę serwisu.
