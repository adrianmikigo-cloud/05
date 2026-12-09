# FLOW — trailer room + klipy produkcyjne / production clips

Dwie rzeczy w jednym folderze:

1. **`flow/index.html`** — trailer room („FLOW — Cinematic Trailer Showcase”): 18 filmów
   z archiwum + **13 klipów z tego folderu** w kategorii **FLOW CLIPS**, 8 motywów × 8 układów,
   pełnoekranowy odtwarzacz.
2. **`flow/*.mp4` + `flow/*.jpg`** — źródło prawdy dla klipów produkcyjnych, które nie należą
   do drop-zone aktów (`assets/media/acts/`).

## Strona jest „static-first” / The page is static-first

To jest odpowiedź na zgłoszenie „na stronie FLOW nie ma kafelków”. Wcześniej `flow/index.html`
miał pusty `<div id="stage">`, a kafelki powstawały dopiero po `fetch('flow.json')` w `flow.js`.
Jeżeli cokolwiek w tym łańcuchu zawiodło (stary silnik JS, zablokowany moduł, cache, brak sieci),
strona była **pusta i bez komunikatu**.

Teraz:

- każdy film jest **prawdziwym kafelkiem w HTML** (`<a class="fcard" href="…mp4">`) — działa bez JS,
  kliknięcie otwiera plik w nowej karcie,
- katalog jest **wklejony w stronę** jako `<script type="application/json" id="flowData">`,
  więc odtwarzacz nie robi żadnego zapytania sieciowego,
- `flow.js` tylko **dokłada** funkcje (filtry, układy, lightbox); jeśli nie wystartuje, siatka zostaje,
  a po 2,5 s pojawia się krótka informacja,
- `<noscript>` mówi to samo przy wyłączonym JS.

## Indywidualne linki / Item share links

- Każdy kafelek w interaktywnym katalogu ma przycisk **LINK** kopiujący własny adres
  `flow/?media=<unikalne-id>`. Otwiera on konkretną pozycję, a nie sam katalog.
- Otwarty odtwarzacz pokazuje też **FILE ↗** z bezpośrednim adresem pliku. Statyczne kafelki
  nadal prowadzą wprost do MP4, więc dotychczasowe linki do filmów pozostają bez zmian.
- Rodzaj pliku jest rozpoznawany po rozszerzeniu: obraz i audio otwierają się jako bezpośredni
  plik przeglądarki, a pozycje wideo — w odtwarzaczu FLOW. Katalog ma teraz pozycje filmowe;
  zdjęcia w nim pełnią rolę plakatów, a osobnych nagrań audio jeszcze nie ma.

## Konwencja / Convention

```
flow/<dowolna-nazwa>.mp4     # klip — 1280×720 · 24 fps · H.264 + AAC
flow/<ta-sama-nazwa>.jpg     # poster: jedna klatka (np. 30% długości klipu)
```

- Nazwa może być dowolna — manifest bierze ją bez zmian (obsługiwane są też znaki nie-ASCII, np. `…`).
- Plakat musi mieć **ten sam stem** co MP4, inaczej karta zostanie bez obrazu (builder zgłosi błąd).
- Oryginałów nie ruszamy: żadne narzędzie nie nadpisuje ani nie przenosi MP4.

## Co się dzieje po wrzuceniu pliku / What happens on drop

```bash
python3 tools/build_video_manifest.py   # 1. skan flow/*.mp4 → category "flow", tytuły PL/EN
python3 tools/build_media.py            # 2. media-manifest.json + deck w catalog.html
python3 tools/build_studio_index.py     # 3. katalog FLOW w studio (KATALOG · 08)
python3 tools/build_flow_manifest.py    # 4. flow/flow.json = 18 filmów + klipy z flow/
python3 tools/build_flow_page.py        # 5. statyczne kafelki + inline data w flow/index.html
```

Kolejność ma znaczenie: krok 4 czyta `assets/data/video-manifest.json`, a krok 5 czyta `flow/flow.json`.

Klip pojawia się wtedy w czterech miejscach:

- [`flow/`](index.html) — kategoria **FLOW CLIPS** w trailer roomie,
- `catalog.html` — zakładka źródła **FLOW** + deck slidera,
- `video.html` — filtr „Klipy FLOW”,
- `studio/` — katalog **FLOW** (KATALOG · 08).

## Wersje nieme / silent cuts

`tools/build_pages_artifact.py` **nie publikuje** plików `*_silent.mp4` (są duplikatami cięcia ze
scorem). Dlatego `tools/build_flow_manifest.py` pomija takie pozycje w `flow/flow.json` — inaczej
kafelek prowadziłby do pliku, którego na stronie nigdy nie ma (404 i „Nie można odtworzyć tego pliku”).
Jeżeli wersja niema ma być dostępna, trzeba ją najpierw dopuścić do publikacji.

## Tytuły i opisy PL/EN

Kuratorowana tabela `FLOW_CLIPS` w `tools/build_video_manifest.py` (klucz = stem pliku) dostarcza
dwujęzyczny tytuł i notkę. Nowy plik bez wpisu nadal działa — tytuł powstaje z nazwy pliku.

## Test

```bash
python3 -m http.server 5300            # z katalogu repo
node tests/flow.mjs http://127.0.0.1:5300/flow/
```

Test sprawdza statyczne kafelki bez JS, start odtwarzacza z danych inline (z siecią wyłączoną),
każdy układ z linkami SHARE, kopiowanie adresu, wejście z deep-linku oraz fallback po awarii
katalogu. Dodatkowo weryfikuje, że każdy plik MP4 i plakat da się pobrać (HEAD) i że nie ma
`*_silent.mp4`.
