# Ślad dźwięku — generator muzyki i wizualizacji

Niezależna, statyczna aplikacja **Web Audio + Canvas 2D**. Trzynaście gatunków
syntezowanych na żywo w przeglądarce, dwadzieścia siedem wizualizacji, własne tło
i eksport WAV, PNG oraz wideo — bez plików audio, bez serwera, bez zależności.

**Adres:** [`/05/slad-dzwieku/`](https://adrianmikigo-cloud.github.io/05/slad-dzwieku/)

## Co jest w środku

| Plik | Odpowiada za |
| --- | --- |
| `index.html` | układ: scena, lista utworów, efekty, obraz, eksport |
| `style.css` | wygląd; każdy utwór przynosi własną parę kolorów (`[data-track]`) |
| `js/instruments.js` | wszystkie głosy: organy, gitara, Rhodes, pad, dzwonki, marimba, bas, dub bass, Reese, sekcja dęta, melodica i perkusja |
| `js/tracks.js` | trzynaście utworów: tempo, tonacja, progresja, bas, melodia, perkusja |
| `js/sequencer.js` | zegar sekwencera, łańcuch master (kompresor + limiter), pogłos i delay |
| `js/visuals.js` | dwadzieścia siedem efektów rysowania |
| `js/export-wav.js` | render offline do 16-bitowego WAV |
| `js/export-video.js` | nagrywanie sceny + dźwięku do WebM/MP4 (MediaRecorder) |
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

Wszystkie czytają ten sam zestaw danych (pasma bas/środek/góra, przebieg fali,
faza taktu, licznik uderzeń), więc każdy gra inaczej na każdym utworze.
Dodanie efektu to jedna funkcja w `js/visuals.js`.

## Skróty

- `Space` — start / pauza
- `←` `→` — poprzedni / następny efekt
- `F` — pełny ekran
- kliknięcie sceny — start / pauza

## Tło

Dwie opcje w sekcji **Tło**:

- **Ciemne** — czysta, ciemna płyta sceny.
- **Wczytaj obraz** — dowolne zdjęcie z dysku leży pod wizualizacją, dopasowane
  do kadru i przygaszone, żeby linie były czytelne.

Canvas cały czas ma kanał alfa, więc **Zapisz PNG (alpha)** daje klatkę z
prawdziwą przezroczystością — do montażu na własnym tle.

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

## Uwaga

Projekt powstał w repo `01` (`slad-dzwieku/`) i jest tu rozwijany dalej jako
samodzielna strona; publikuje go ten sam workflow co resztę serwisu.
