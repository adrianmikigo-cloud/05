# CITY REBORN — AI rekonstrukcja miast z fotografii archiwalnej

Zdjęcie zrujnowanego miasta jest **referencją, nie tematem**. System bierze Twoją
fotografię archiwalną, zapisuje ją jako płytę (kadr, proporcje, hash), a następnie
generuje **trzy warianty odbudowy tego samego miejsca** — z tą samą perspektywą,
osią ulicy, bryłami budynków i punktami orientacyjnymi.

| Wariant | Co pokazuje |
|---|---|
| **A · Historical Restoration** | odbudowa w historycznym kształcie (przedwojenne kamienice, dachy, detal) |
| **B · Modern Restoration** | ten sam układ i charakter, współczesne elewacje, infrastruktura, zieleń |
| **C · Future City** | ta sama siatka ulic, miasto przyszłości: drewno+szkło, zielone tarasy, transport |

Strona: [`city-reborn/`](index.html) · CLI: [`tools/city_reborn.py`](../tools/city_reborn.py) ·
mostek lokalny: [`tools/city_reborn_server.py`](../tools/city_reborn_server.py) ·
plan rozwoju: [`ROADMAP.md`](ROADMAP.md)

> Wizualizacje AI to **hipotezy odbudowy**, nie dokumentacja konserwatorska. System
> nigdy nie podmienia zdjęcia na materiał stockowy — jeśli nie ma podłączonego modelu,
> generowanie jest **wyłączone** i wypisuje instrukcję konfiguracji.

---

## 1. Jak to działa

```
zdjęcie ──ingest──► https://adrianmikigo-cloud.github.io/04/city-reborn/<miasto>/<dzielnica>/<id>.png
                          │
                          │  (kadr + proporcje + sha256 → data/plates.json)
                          ▼
                   generate  ──►  model obrazu (Gemini / OpenAI / ComfyUI)
                          │        prompt = blok ZACHOWANIA + styl wariantu
                          ▼
        https://adrianmikigo-cloud.github.io/04/city-reborn/<id>/{historical,modern,future}.png
                          │
                      publish ──► data/catalog.json  ──►  aplikacja (galeria,
                                  porównanie ORIGINAL/RESTORED, pobieranie)
```

`data/plates.json` jest **źródłem prawdy** (kuratorowane tytuły, miasto, dzielnica,
proweniencja). `data/catalog.json` jest plikiem pochodnym: wymiary, hashe, liczniki —
to jego ładuje strona.

## 2. Pierwsza płyta w repozytorium

`warsaw-1945-street-01` — zdjęcie dostarczone przez użytkownika. Trzy warianty
zostały wygenerowane **z tego zdjęcia jako referencji** i leżą w
`restored/warsaw-1945-street-01/`. Proweniencja (prompt, data, model) jest zapisana
przy każdym pliku, więc wynik można odtworzyć:

```bash
python3 tools/city_reborn.py prompts warsaw-1945-street-01   # dokładne prompty
python3 tools/city_reborn.py generate warsaw-1945-street-01 --variant all --force
```

Dzielnica nie jest zgadywana — płyta ma `district: inne` i notkę „do potwierdzenia”.
Przypisanie robi się jednym poleceniem albo z panelu w aplikacji:

```bash
python3 tools/city_reborn.py assign warsaw-1945-street-01 --district srodmiescie
```

## 2a. Proweniencja: dossier i zamrożone prompty

Każde `publish` pisze **dossier płyty** — `data/provenance/<id>.json` — z:

- zdjęciem źródłowym: plik, hash, wymiary, oraz `sourceUrl` / `sourceArchive` /
  `sourceCredit` / `sourceLicense` (puste, dopóki nie są znane — nigdy nie wymyślane),
- trzema wariantami: plik, wymiary, hash wyniku, provider, model, data, prompt,
- **zamrożonymi promptami** (`data/prompts/<id>/<wariant>.json`) — dokładne słowa,
  bloki i `cacheKey`, więc wynik można odtworzyć nawet po zmianie globalnego `STYLE`.

Dossier pobiera się z aplikacji (przyciski „Pobierz dossier” w pasku i w panelu
„Pochodzenie”), a zamrożony prompt wariantu — osobno („Pobierz zamrożony prompt”).
Dossier jest częścią archiwum: leży w repo obok zdjęć, nie w bazie.

```bash
python3 tools/city_reborn.py dossier warsaw-1945-street-01   # zapisz na nowo
python3 tools/city_reborn.py dossier --all                   # wszystkie płyty
```

### Cache generowania

`generate` liczy `cacheKey` = hash zdjęcia + wariant + dokładny prompt. Jeśli taki
sam klucz już istnieje w `data/prompts/`, wynik jest kopiowany z poprzedniego pliku
zamiast wywołania modelu — ponowny build nie kosztuje tokenów. `--force` pomija cache
i renderuje świeżo podłączonym modelem.

### Podglądy

`publish` buduje WebP 320/640/1280 px obok każdego opublikowanego PNG
(`nazwa-320.webp` itd., ImageMagick `convert`). Karta w archiwum pokazuje podgląd
źródła i **trzy mikro-kafle wariantów**, więc widać efekt odbudowy bez wchodzenia
w detail. Jeśli `convert` nie jest dostępny, katalog nie zapisuje podglądów,
a aplikacja wraca do PNG — build się nie wywala.

## 2b. Porównania, strony miast, paczka ZIP

**Wariant ↔ wariant.** W detail dwa tryby: „Oryginał ↔ wariant” (domyślny) i
„Wariant ↔ wariant” (`C`) — porównuje dwie hipotezy odbudowy (np. historyczna vs
współczesna) z dwoma selektorami stron. Tryb znika, gdy gotowy jest mniej niż
dwa warianty.

**Ścieżka czasu.** Pod porównaniem biegnie pasek: zdjęcie 1945 → historyczna → współczesna →
przyszłość. Kliknięcie kroku przełącza wariant, krok „zdjęcie” pokazuje oryginał w pełnym kadrze
(klawisz `O`). Gotowe warianty są podświetlone, brakujące — wyszarzone.

**Sortowanie.** Archiwum sortuje się po roku (↑/↓), dzielnicy i liczbie gotowych wariantów.

**Paczka miasta.** „Paczka miasta ↓” pakuje wszystkie płyty wybranego miasta: `index.json`
z rekordami źródłowymi, folder na płytę (3 PNG + `dossier.json`) i `README.txt`.

**Strony miast.** `tools/build_city_pages.py` pisze `city-reborn/miasto/<slug>/index.html`
z `catalog.json`: płyty miasta, dzielnice, źródła, trzy warianty, linki do dossier.
Miasto bez płyt nie dostaje strony — pusta strona byłaby obietnicą archiwum,
którego nie ma.

```bash
python3 tools/build_city_pages.py           # zbuduj / odśwież
python3 tools/build_city_pages.py --check   # CI: czy strony są aktualne
```

**Paczka ZIP.** Przycisk „Pobierz paczkę 3 wariantów” buduje w przeglądarce
archiwum ZIP (store-only, bez bibliotek): trzy PNG w pełnej rozdzielczości +
`<id>-dossier.json` + `README.txt` z miastem, rokiem, źródłem i licencją.
Nic nie leci na serwer — pliki składają się z tego, co strona już ma.

**Filtr źródeł.** „Tylko potwierdzone źródła” zawęża archiwum do płyt z
`sourceUrl`; każda karta ma kropkę proweniencji (zielona = rekord potwierdzony).

## 2c. Historia wariantów i bramka jakości

**Idempotencja.** `publish` nie zmienia plików, jeśli dane się nie zmieniły:
znacznik `generated` i sygnatura dossier zostają, więc `git status` po dwóch
kolejnych uruchomieniach jest czysty, a `publish | verify` w CI nie tworzy
fałszywego diffu.

**Podpis dossier.** `publish` pisze dossier i podpisuje je: `signature.sha256`
to hash treści pliku bez pola `signature`. Katalog trzyma dodatkowo `dossierSha256`
całego pliku. Sprawdzenie nie wymaga naszego kodu — usuń w edytorze blok `signature`,
policz `sha256sum` pliku i porównaj z zapisaną wartością. `verify` robi to samo:

```bash
python3 tools/city_reborn.py verify          # hashe źródeł i wariantów + sygnatury dossier + katalog
python3 tools/city_reborn.py verify --json   # dla CI/skryptów
```

**Powiązanie z mapą.** `plates.json` ma tabelę `districtKeys`: klucz dzielnicy
CITY REBORN → `id` z `warsaw-map/data/districts.json` (puste = nie mapujemy —
np. `inne` = „do potwierdzenia”). Kilka kluczy może wskazywać na jedną dzielnicę
(Stare Miasto → Śródmieście administracyjnie). Płyta może też zadeklarować
`mapPlace` — `id` miejsca z `warsaw-map/data/locations.json`:

```bash
python3 tools/city_reborn.py ingest zdjecie.jpg --city warsaw --district wola \
  --map-place zajezdnia --story-place zajezdnia --source-url "https://..."
```

Wtedy karta tego miejsca w WARSAW MAP pokazuje sekcję **„Tu było, tu jest
rekonstrukcja”**: zdjęcie źródłowe obok trzech wariantów AI, z wyraźnym
„hipoteza, nie dokumentacja” i linkiem do pełnego dossier, a w archiwum pojawia
się „Zobacz na mapie miasta ↗” (`../warsaw-map/?place=<id>`). Bez `mapPlace`
ani link, ani sekcja się nie pojawiają — nie przypisujemy zdjęcia do adresu
bez dokumentu.
Bramka ma sekcję „powiązania z mapą”: nieistniejący `mapPlace` lub `districtKey`
to błąd.

**Indeks publiczny.** `publish` pisze obok katalogu `data/index.json`
(schemat `city-reborn/index@1`): lista płyt bez wariantów, podglądów i dossier —
1,4 KB zamiast 9 KB, dla innych projektów (WARSAW MAP, gra, artykuł). Bramka ma
sekcję „indeks publiczny” i porównuje każde pole z katalogiem.

**Powiązanie z grą.** Płyta może zadeklarować `storyPlace` (id miejsca z atlasu
FIVE VOICES, np. `most`). Wtedy:

- w archiwum pojawia się „Zobacz w FIVE VOICES ↗” → `../cinematic/?place=most`,
- gra otwiera atlas na tym miejscu,
- panel mostka w grze linkuje wprost do dossier płyty (`#/plate/<id>`).

Brak `storyPlace` = brak linku. Bramka ma sekcję „powiązania z grą” i odrzuca
`storyPlace` wskazujący na miejsce, którego w atlasie nie ma.

**Historia.** Nadpisanie wariantu (`generate --force`) nie kasuje poprzedniej pracy:
stary PNG i jego zamrożony prompt lądują w `restored/<id>/history/<wariant>-<czas>.png|json`,
a `plates.json#history` dostaje wpis z modelem, hashem, datą i **powodem**
(`generate --force --reason "nowy model kontrolny"`). Katalog i dossier niosą tę historię
dalej, aplikacja pokazuje ją w panelu „Historia wariantów”.

```bash
python3 tools/city_reborn.py generate <id> --force --variant modern --reason "kontrola krzyżowa"
python3 tools/city_reborn.py history <id>        # lista nadpisanych generacji
```

**Bramka.** `tools/check_city_reborn.py` sprawdza archiwum przed publikacją:

| Sekcja | Co pilnuje |
|---|---|
| dane | id-slogi, unikalność, zadeklarowane miasta i dzielnice, tytuły PL/EN |
| pliki | każdy PNG istnieje, a zapisany `sha256` zgadza się z plikiem (podmiana = błąd) |
| podglądy | każdy WebP istnieje i jest mniejszy od PNG |
| proweniencja | dossier istnieje i ma ważną sygnaturę, hash źródła się zgadza, każdy gotowy wariant ma prompt |
| historia | zarchiwizowane pliki istnieją, nie duplikują bieżącego, mają powód i datę |
| źródła | `sourceUrl` http(s) z allowlisty archiwów; link bez licencji = błąd |
| powiązania z grą | `storyPlace` musi istnieć w atlasie FIVE VOICES |
| powiązania z mapą | `mapPlace` i `districtKeys` muszą wskazywać realne id z WARSAW MAP |
| indeks publiczny | `data/index.json` odpowiada katalogowi pole w pole |
| katalog | `catalog.json` odpowiada `plates.json` (liczniki, komplet płyt) |
| strony miast | każda strona istnieje, nie ma martwych linków ani osieroconych miast |

```bash
python3 tools/check_city_reborn.py            # raport (ostrzeżenia nie blokują)
python3 tools/check_city_reborn.py --strict   # ostrzeżenie = błąd
python3 tools/check_city_reborn.py --json     # dla CI
python3 tools/check_city_reborn.py --online   # + HEAD do linków archiwalnych (404/410 = błąd)
python3 tests/city-reborn-check.py            # 24 testy samej bramki
```

Bramka działa w workflow Pages przed deployem — ale bez `--strict`, bo jedyna płyta
wciąż czeka na rekord archiwalny i to ostrzeżenie ma być widoczne, nie ukryte.
`--online` jest świadomie **poza CI**: sieć w CI bywa niedostępna, a sprawdzenie linku
to czynność człowieka przed publikacją nowej płyty.

## 3. Podłączenie modelu generowania (wymagane do `generate`)

Bez klucza system **nie generuje** i kończy się kodem 3 z instrukcją. Wybierz jednego
dostawcę — klucze trzymamy wyłącznie w zmiennych środowiskowych, nigdy w repo.

```bash
# A) Google Gemini — domyślnie gemini-2.5-flash-image (najlepsza wierność zdjęciom archiwalnym)
export GEMINI_API_KEY="..."                       # https://aistudio.google.com/apikey
export CITY_REBORN_GEMINI_MODEL="gemini-2.5-flash-image"    # opcjonalnie

# B) OpenAI — gpt-image-1 (image edit z input_fidelity=high)
export OPENAI_API_KEY="..."                       # https://platform.openai.com/api-keys
export CITY_REBORN_OPENAI_MODEL="gpt-image-1"

# C) lokalny ComfyUI (img2img; workflow w formacie API z placeholderami)
export CITY_REBORN_COMFY_URL="http://127.0.0.1:8188"
export CITY_REBORN_COMFY_WORKFLOW="/path/to/workflow_api.json"   # {{PROMPT}} i {{IMAGE}}
```

Opcjonalne: `CITY_REBORN_PROVIDER=gemini|openai|comfyui` (domyślnie: pierwszy
skonfigurowany), `CITY_REBORN_TIMEOUT=180` (sekundy).

Sprawdzenie konfiguracji:

```bash
python3 tools/city_reborn.py doctor
python3 tools/city_reborn.py generate warsaw-1945-street-01 --variant future
```

## 4. Praca z własnymi zdjęciami

```bash
# 1. wrzuć zdjęcie (kopiuje się do archiwum; proporcje i hash liczone automatycznie)
python3 tools/city_reborn.py ingest ~/zdjecia/1945-ulica.jpg \
  --city warsaw --district srodmiescie --date 1945 \
  --title-pl "Warszawa — ulica przy placu" --title-en "Warsaw — street by the square" \
  --horizon 0.5 --vanishing 0.52          # opcjonalny „lock perspektywy” do promptu

# 2. zobacz, co dokładnie poleci do modelu
python3 tools/city_reborn.py prompts warsaw-1945-ulica

# 3. wygeneruj warianty (--force nadpisuje istniejące i pomija cache)
python3 tools/city_reborn.py generate warsaw-1945-ulica --variant all
python3 tools/city_reborn.py generate --city warsaw            # cała seria miasta
python3 tools/city_reborn.py dossier warsaw-1945-ulica          # proweniencja do archiwum

# 4. odśwież katalog dla strony
python3 tools/city_reborn.py publish
```

Nowe miasto/dzielnicę dopisuje się do `data/plates.json` w sekcjach `cities` /
`districts` (slug → nazwa PL/EN).

## 5. Mostek lokalny (pełny system w przeglądarce)

GitHub Pages jest statyczny — nie może trzymać klucza API. Do pracy z wgrywaniem
i generowaniem w UI służy mostek:

```bash
export GEMINI_API_KEY="..."
python3 tools/city_reborn_server.py            # http://127.0.0.1:8765/city-reborn/
```

Aplikacja sama wykrywa mostek (`GET /api/health`) i przełącza się z trybu
„archiwum” na pełny: wgrywanie zdjęć, przypisywanie miasta/dzielnicy, generowanie
pojedynczych wariantów i „3 warianty od razu”. Endpointy:

| Metoda | Ścieżka | Do czego |
|---|---|---|
| GET | `/api/health` | dostawcy, liczba płyt, gotowe warianty |
| GET | `/api/catalog` | świeżo opublikowany katalog |
| POST | `/api/ingest` | multipart: `file`, `city`, `district`, `date`, `titlePl/En`, `horizon`, `vanishing` |
| POST | `/api/assign` | `{plate, city, district, districtNote}` |
| POST | `/api/generate` | `{plate, variant}` → generuje i publikuje |
| POST | `/api/publish` | przebudowa `catalog.json` |

W trybie statycznym (Pages) aplikacja pokazuje dokładne polecenie CLI dla wybranego
pliku — nic nie udaje, że wysłało plik na serwer.

## 6. Publikacja na GitHub Pages

PNG-i z tego folderu są nowe, a `tools/build_pages_artifact.py` publikuje tylko te
wymienione w `tools/pages-keep-png.txt`. Dlatego `publish` **automatycznie dopisuje**
wszystkie PNG-i CITY REBORN do oznaczonej sekcji tej listy, a workflow
`.github/workflows/pages.yml` uruchamia `publish` przed budową artefaktu. Bez tego
galeria na stronie miałaby puste obrazy.

## 7. Testy

```bash
python3 -m http.server 5300                                   # z katalogu repo
node tests/city-reborn.mjs http://127.0.0.1:5300/city-reborn/  # tryb archiwum
node tests/city-reborn.mjs http://127.0.0.1:8765/city-reborn/  # z mostkiem
```

Test sprawdza integralność katalogu (3 warianty na płytę, wymiary, sha256),
dostępność każdego pliku i każdego podglądu (HEAD), siatkę i mikro-kafle wariantów,
porównanie ORIGINAL/RESTORED, przełączanie wariantów (klik i klawisze 1–3),
pobieranie, **dossier** (istnieje, ma hash źródła i trzy warianty), sekcję źródła
(uczciwy brak linku), cache-busting podglądów, oba tryby porównania, stronę miasta
(istnieje i zawiera płytę), paczkę ZIP oraz filtry, zmianę języka i to, czy tryb
pracy (archiwum / mostek / brak klucza) jest poprawnie komunikowany, a także deep-link
`#/plate/<id>` z gry i ukrycie linku do mapy. Razem 60 asercji; z
`CITY_REBORN_ANCHOR=pkin` ten sam zestaw działa na kopii katalogu z zakotwiczoną
płytą i sprawdza, że link prowadzi dokładnie do `warsaw-map/?place=pkin`
(wtedy też 60/60).
Bramkę archiwum testuje osobno `python3 tests/city-reborn-check.py` (24 przypadki).

## 8. Ograniczenia — czytaj przed użyciem

- Model nie odtwarza oryginału co do piksela: utrzymuje kadr, oś, bryły i punkty
  orientacyjne, ale detale (ludzie, szyldy) interpretuje.
- „Perspektywa” jest liczona z proporcji zdjęcia; linia horyzontu i punkt zbiegu to
  **opcjonalne prowadnice**, które dopisują się do promptu — nie ma tu detekcji
  geometrii z obrazu.
- Nie przypisujemy dzielnic automatycznie: przypisanie jest jawne (CLI/UI), bo
  fałszywa lokalizacja to gorszy błąd niż „do potwierdzenia”.
- Warianty to wizje odbudowy, nie rekomendacja konserwatorska.
