# CITY REBORN — ścieżka rozwoju

Ten plik jest **planem**, nie dokumentacją stanu obecnego. Stan opisuje
[`README.md`](README.md), a dane — `data/plates.json` (źródło prawdy) i
`data/catalog.json` (pochodne).

Zasada nadrzędna, wspólna z resztą repo: **system nigdy nie udaje**. Brak modelu →
brak generowania; brak potwierdzonej lokalizacji → `do potwierdzenia`; brak rekordu
archiwalnego → puste pole `sourceUrl`, a nie wymyślony link.

---

## 1. Gdzie jesteśmy (2026-12-09, po Etapach 3b + 4)

| Obszar | Stan |
|---|---|
| Rdzeń | `plates.json` → `catalog.json`, CLI (`doctor/ingest/assign/list/prompts/generate/publish/dossier`), mostek lokalny, test e2e (38 asercji) |
| Archiwum | 1 płyta (`warsaw-1945-street-01`), 3/3 warianty, 1 miasto z 3 zdefiniowanych |
| Proweniencja | dossier `data/provenance/<id>.json` + zamrożone prompty `data/prompts/<id>/<wariant>.json`; pobieranie z UI |
| UI | karta = źródło + mikro-podgląd 3 wariantów; detail = slider ORIGINAL/RESTORED, źródło, dossier, prompt |
| Waga | podglądy WebP 320/640/1280 (~200 KB zamiast ~2,7 MB na kafelek) |
| Cache | ten sam hash + wariant + prompt → poprzedni wynik zamiast nowego wywołania modelu |
| Porównania | tryb „oryginał ↔ wariant” **i** „wariant ↔ wariant” (klawisz `C`, dwa selektory stron) |
| Produkty | eksport paczki ZIP — per płyta **i per miasto** (`index.json` + foldery płyt); strona miasta `miasto/<slug>/` z katalogu; filtr „tylko potwierdzone źródła”; sortowanie (rok, dzielnica, warianty) |
| Nawigacja | ścieżka czasu w detail (zdjęcie → A → B → C), klawisz `O` = oryginał |
| Historia | każda regeneracja archiwizuje poprzedni PNG + prompt (`restored/<id>/history/`), wpis z modelem, hashem i **powodem**; `history` w katalogu i dossier; panel „Historia wariantów” |
| Bramka | `tools/check_city_reborn.py` — 8 sekcji kontroli (dane, pliki+hashe, podglądy, proweniencja, historia, źródła, katalog, strony miast); `--strict`, `--json`; testy `tests/city-reborn-check.py` (10 przypadków) |

To, co **blokuje** projekt najbardziej: **jedna płyta**. System jest gotowy, brakuje
kolekcji i potwierdzonych źródeł.

---

## 2. Zasady, których nie łamiemy

1. **Zdjęcie archiwalne jest referencją i podmiotem**, nie materiałem do podmiany.
2. **Lokalizacja bez dokumentu = `inne` / „do potwierdzenia”** — nigdy zgadywanie.
3. **Każdy wynik ma proweniencję**: prompt (zamrożony), model, data, hashe.
4. **Wynik to hipoteza odbudowy**, nie dokumentacja konserwatorska — komunikat w UI,
   w dossier i w API.
5. **Klucze API tylko w zmiennych środowiskowych**, nigdy w repo i nigdy w Pages.
6. **Brak sieci w runtime strony** — obrazy i dane leżą w repo, bez CDN.

---

## 3. Etapy

### Etap 1 — domknięcie pojedynczej płyty ✅ (zrobione 2026-12-09)

- [x] Dossier proweniencji per płyta (`data/provenance/<id>.json`) + `dossier` w katalogu
- [x] Zamrożone prompty per wariant (`data/prompts/<id>/<key>.json`) + pobieranie z UI
- [x] Pola źródła archiwalnego: `sourceUrl`, `sourceArchive`, `sourceCredit`, `sourceLicense` (CLI + API + UI)
- [x] Sekcja „Zdjęcie źródłowe” w panelu meta z uczciwym komunikatem przy braku rekordu
- [x] Podglądy WebP (320/640/1280) + mikro-kafle 3 wariantów na karcie
- [x] `generate --city` / `--all` (batch) z raportem i odpornością na błąd jednego wariantu
- [x] Cache generowania (hash + wariant + prompt), `--force` pomija cache
- [x] Cache-busting podglądów (`?v=` z timestampem katalogu)
- [x] Test e2e rozszerzony do 38 asercji (dossier, thumbs, źródło, cache tag)

### Etap 2 — kolekcja i źródła (następne; bez nowego kodu)

Cel: **6–12 płyt w 3 miastach**, każda z potwierdzonym rekordem archiwalnym.

- [ ] Wybrać źródła o wolnej licencji (NAC, szukajwarchiwach, Wikimedia Commons / Polona)
      i dla każdej płyty zapisać `--source-url`, `--source-archive`, `--source-credit`, `--source-license`
- [ ] Warszawa: Stare Miasto, Śródmieście, Wola (3 płyty)
- [ ] Wrocław: Śródmieście / Ostrów Tumski (2 płyty; `districts` trzeba dopisać)
- [ ] Gdańsk: Główne Miasto / Długie Ogrody (2 płyty)
- [ ] Dla każdej płyty: `ingest` → `generate --variant all` → weryfikacja dossier → PR
- [ ] Zdjęcie z niepewną lokalizacją zostaje `inne` — to też jest wynik

Weryfikacja jednej płyty:

```bash
python3 tools/city_reborn.py ingest ~/zdjecia/pl.jpg \
  --city warsaw --district stare-miasto --date 1945 \
  --title-pl "Warszawa — Plac Zamkowy po 1945" --title-en "Warsaw — Castle Square after 1945" \
  --source-url "https://..." --source-archive NAC --source-credit "NAC, sygn. ..." --source-license PD
python3 tools/city_reborn.py generate warsaw-plac-zamkowy-1945 --variant all
python3 tools/city_reborn.py dossier warsaw-plac-zamkowy-1945
```

### Etap 3 — kolekcja jako produkt ✅ (zrobione 2026-12-09)

- [x] Tryb „wariant ↔ wariant” w detail: przyciski trybu, dwa selektory (lewa/prawa strona), klawisz `C`,
      etykiety pokazują nazwy porównywanych wariantów; brak dwóch gotowych wariantów = tryb niedostępny
- [x] Strona miasta `city-reborn/miasto/<slug>/index.html` — generowana z katalogu przez
      `tools/build_city_pages.py` (płyty, dzielnice, źródła, 3 warianty, linki do dossier i archiwum);
      `--check` w CI; miasto bez płyt nie dostaje strony
- [x] Eksport paczki ZIP w przeglądarce (store-only ZIP bez bibliotek): 3 PNG + dossier JSON + `README.txt`;
      zweryfikowany `unzip`/`zipfile`
- [x] Filtr „tylko potwierdzone źródła” + kropka proweniencji na każdej karcie (zielona = potwierdzone)
- [x] Link „Strony miast ↗” w archiwum i „Strona miasta ↗” w detail (podąża za filtrem miasta)
- [x] **Ścieżka czasu** w detail: zdjęcie 1945 → A → B → C jako klikalny pasek (klawisz `O` wraca do oryginału)
- [x] **Paczka per miasto**: `index.json` + foldery `<płyta>/{3 warianty, dossier.json}` + `README.txt`
- [x] **Sortowanie archiwum**: rok ↑/↓, dzielnica, liczba gotowych wariantów

### Etap 4 — wiarygodność jako funkcja ✅ (zrobione 2026-12-09, poza linkiem do planu z epoki)

- [x] `tools/check_city_reborn.py` — bramka archiwum: 8 sekcji, `--strict` (ostrzeżenie = błąd), `--json`;
      uruchamiana w CI przed deployem
- [x] **Hashe**: podmieniony PNG źródła lub wyniku = błąd (nie „cichy” plagiat pliku)
- [x] **Źródła**: `sourceUrl` musi być http(s) i z allowlisty archiwów (`ARCHIVE_HOSTS`); link bez licencji = błąd;
      nieznana domena = ostrzeżenie — żadne skany o niejasnej licencji nie przechodzą po cichu
- [x] **Historia wariantów**: poprzednia wersja archiwizowana razem z promptem; wpis ma model, hash, powód i datę;
      `city_reborn.py history` + panel w UI; brak zarchiwizowanego pliku = błąd bramki
- [x] **Testy samej bramki**: `tests/city-reborn-check.py` — 10 przypadków (zdrowa archiwum, podmiana pliku,
      link bez licencji, nieznana domena, nieaktualny katalog, brak archiwum historii, obcy schemat dossier)
- [x] **Podpis dossier**: `publish` zapisuje `signature {algorithm, scope, sha256, bytes}` (hash treści dossier bez pola
      `signature`), a katalog — `dossierSha256` całego pliku. Edycja dossier po publikacji = błąd bramki i `verify`.
      Każdy sprawdzi to bez naszego kodu: usuń blok `signature`, policz `sha256sum` pliku, porównaj
- [x] **`city_reborn.py verify [--json]`**: ponownie liczy hashe źródła i wariantów, sprawdza obecność promptów,
      sygnaturę dossier i zgodność z katalogiem; kod wyjścia 1 = problem (odtąd „zaufaj, ale sprawdź” jest komendą)
- [x] **Żywy HEAD do `sourceUrl`**: `check_city_reborn.py --online` — 404/410 to błąd, inna awaria sieci to ostrzeżenie.
      **Świadomie poza CI** (sieć w CI bywa niedostępna); w CI zostaje format + domena
- [ ] Porównanie z rekonstrukcją historyczną: link do planu/zdjęcia z epoki, jeśli istnieje w rekordzie
      (wymaga danych: potwierdzonego planu w rejestrze — bez danych nie zmyślamy adresu)

### Etap 5 — produkcyjne skalowanie (dopiero po 10+ płytach)

- [ ] Kolejka generowania (batch asynchroniczny, postęp w UI mostka) zamiast synchronicznego POST
- [ ] Drugi model jako kontrola krzyżowa: te same wejścia, dwa modele, oznaczone różnice
- [ ] `--variant modern --provider openai` + `--provider gemini` → wariant „kontrolny” w dossier
- [ ] Analiza zmian (co doszło: zieleń, tramwaj, elewacja) jako tekstowe `changes[]` w dossier,
      generowane przez model wizji; **zawsze oznaczone jako interpretacja**
- [x] ~~Publiczne API statyczne: dodać `data/index.json`~~ — **zrobione w Etapie 6**;
      zostaje wersjonowanie kontraktu (`@2`), gdy zmieni się schemat (patrz niżej)

### Etap 6 — połączenie z ekosystemem WARSAW FIVE

- [x] **Deep-link zwrotny**: płyta deklaruje `storyPlace` (id miejsca z atlasu gry), a UI pokazuje
      „Zobacz w FIVE VOICES ↗” → `../cinematic/?place=<id>`. Gra czyta `?place=` i otwiera atlas na tym miejscu
      (`selectPlace`), z `aria-current` na wybranej pozycji. Płyta bez `storyPlace` nie dostaje linku — nie zgadujemy miejsca
- [x] **Link mostka w drugą stronę**: panel w grze prowadzi prosto do dossier płyty (`../city-reborn/#/plate/<id>`),
      nie tylko do drzwi archiwum. Archiwum rozumie `#/plate/<id>` (także przy wejściu z adresu)
- [x] **Bramka pilnuje powiązań**: `check_story_links` — `storyPlace` musi istnieć w atlasie gry (sekcja „powiązania z grą”)
- [x] **Wspólny słownik dzielnic**: `districtKeys` w `plates.json` (klucz → id WARSAW MAP, puste = nie mapujemy),
      pilnowany przez bramkę; bramka sprawdza też, że każda dzielnica ma wpis
- [x] **Płyty jako warstwa w WARSAW MAP**: karta miejsca z `mapPlace` pokazuje sekcję
      „Tu było, tu jest rekonstrukcja” (źródło obok trzech wariantów AI, „hipoteza, nie dokumentacja”,
      link do dossier); media.json dostaje `locationId` i `plateId` z indeksu publicznego
- [x] **Publiczny kontrakt** `data/index.json` (`city-reborn/index@1`): 1,4 KB listy płyt bez wariantów
      i podglądów — dla WARSAW MAP, gry i artykułów; bramka porównuje pole w pole z katalogiem
- [ ] Więcej płyt z `storyPlace` — dziś jedyna płyta nie ma potwierdzonego miejsca (świadomie puste)
- [x] **Strona miejsca w WARSAW MAP**: osobny adres `warsaw-map/miejsce/<id>/` na 47 miejsc —
      własne zdjęcie albo glif kategorii (nigdy cudze), sekcja rekonstrukcji tylko dla płyty
      z jawnym `mapPlace` i `status: "ready"`, warianty A/B/C z linkiem do dossier; generuje
      `tools/build_place_pages.py`, `--check` pilnuje świeżości, `tests/place-pages.py` ma 18 przypadków
- [x] **Indeks miejsc** `warsaw-map/miejsce/index.html` — 47 pozycji w grupach dzielnicowych,
      link w topnavie mapy („Miejsca”)
- [x] **Idempotentny build**: drugi `build_all.py` nie rusza drzewa — `added` bierze się z opublikowanego
      manifestu, nie z gita (squash podmieniał daty na datę scalenia), `generated` zostaje przy niezmienionej
      treści, a `related` w studio-index nie zależy już od `PYTHONHASHSEED`; pilnuje tego
      `tests/build-idempotent.py`
- [ ] Wersjonowanie kontraktu: `index@2` + pole `compat.minVersion` dopiero, gdy zmiana schematu
      naprawdę będzie potrzebna (dziś `@1` jest zamknięty i sprawdzany przez bramkę)
- [ ] Kolejka testów wizualnych: zrzuty ekranu kart (Playwright) dopiero, gdy CI będzie miało
      przeglądarkę; dziś jsdom sprawdza strukturę, nie piksele

---

## 4. Kolejność, którą proponuję

1. **Etap 2, cztery płyty warszawskie** — natychmiastowy efekt: archiwum przestaje być demonstracją jednego zdjęcia.
2. ✅ **Etap 3, wariant ↔ wariant, strony miast, paczka ZIP** — kolekcja zaczyna się „czytać”.
3. **Etap 3b, ścieżka czasu + paczka per miasto** — tanie, domyka produkt.
4. ✅ **Etap 4, bramka `check_city_reborn.py`** — hashe, licencje, domeny archiwów, historia.
5. ✅ **Etap 6** — deep-link w obie strony, kontrakt publiczny (`data/index.json`), wspólny słownik
   dzielnic, warstwa płyt w karcie miejsca WARSAW MAP; bramka 11 sekcji.
6. **Etap 5** — dopiero gdy kolekcja ma ≥ 10 płyt i źródła są potwierdzone (kolejka, drugi model).

## 5. Czego świadomie NIE robimy

- Nie podmieniamy zdjęcia archiwalnego na wersję „ładniejszą”.
- Nie zgadujemy dzielnicy, roku ani archiwum na podstawie wyglądu.
- Nie generujemy w przeglądarce — klucz nigdy nie trafia do Pages.
- Nie nazywamy wizualizacji rekonstrukcją konserwatorską.
- Nie dodajemy zewnętrznych bibliotek ani CDN do runtime strony.

---

## 6. Skrócona ściąga developerska

```bash
python3 tools/city_reborn.py doctor            # co jest podłączone
python3 tools/city_reborn.py list              # płyty i pokrycie wariantów
python3 tools/city_reborn.py ingest plik.jpg --city warsaw --district srodmiescie \
  --date 1945 --title-pl "…" --title-en "…" --source-url "https://…" --source-archive NAC
python3 tools/city_reborn.py prompts <id>      # co dokładnie pójdzie do modelu
python3 tools/city_reborn.py generate <id> --variant all
python3 tools/city_reborn.py generate --city warsaw          # batch
python3 tools/city_reborn.py dossier <id>                    # proweniencja na żądanie
python3 tools/city_reborn.py publish                         # katalog + podglądy + dossier
python3 tools/build_city_pages.py                            # strony miast z katalogu
python3 tools/build_city_pages.py --check                    # czy strony są aktualne (CI)
python3 tools/city_reborn_server.py            # mostek: http://127.0.0.1:8765/city-reborn/
node tests/city-reborn.mjs http://127.0.0.1:8765/city-reborn/
```

Uwaga: po zmianie zdjęcia lub wariantu trzeba przebudować podglądy — robi to `publish`
(ImageMagick `convert`; bez niego aplikacja wraca do PNG i nic nie pęka).
