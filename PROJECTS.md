# PROJECTS — rejestr projektów MY AI UNIVERSE

Jedno miejsce, w którym żyją nazwy marek, tytuły prac i **stabilne adresy folderów**.
Folder projektu raz nadany nie zmienia się — linki, nagrania i adresy na GitHub Pages
muszą działać latami, więc nazwa folderu jest częścią umowy, nie ozdobą.

## Zasady nazewnictwa

1. **Marka ≠ tytuł pracy.** Marka to szyld (np. `FIVE VOICES`), tytuł to konkretna
   praca (np. *Ulica Pięciu Głosów*). W nagłówkach strony najpierw marka, potem tytuł.
2. **Folder = adres.** Ścieżka `cinematic/`, `onelove-orchestra/`, `slad-dzwieku/` jest
   publicznym adresem projektu i nie jest zmieniana po publikacji.
3. **Rdziny projektów.** Projekty należą do rodzin: `FLOW` / `CITY REBORN`
   (`cinematic/`, `city-reborn/`, `warsaw-map/` — warstwy tego samego miasta),
   `MUSIC` (`onelove-orchestra/`, `slad-dzwieku/`), `STUDIO` (aplikacja w `src/`).
4. **Live pod `/05/`.** Adres publikacji:
   `https://adrianmikigo-cloud.github.io/05/<folder>/`.
5. **Media spoza repo.** Zdjęcia, klipy i nagrania leżą w opublikowanym katalogu
   `/04/` (patrz `cinematic/js/data.js` → `MEDIA_ROOT`) — repo trzyma kod i dane,
   nie ciężkie pliki.

## Rejestr

| Marka | Tytuł | Folder | Rodzina | Opis |
|---|---|---|---|---|
| **MY AI UNIVERSE** | *AI Character & Cinematic Creation Studio* | `src/` | STUDIO | Aplikacja studia: postacie, światła, kadry, historie |
| **FIVE VOICES** | *Ulica Pięciu Głosów* | `cinematic/` | FLOW / CITY REBORN | Interaktywny film: misje, wybory, dowody, dedukcje, finały |
| **ONE LOVE ORCHESTRA** | *One Love Orchestra* | `onelove-orchestra/` | MUSIC | Strona zespołu reggae: koncerty, muzyka, galeria |
| **ŚLAD DŹWIĘKU** | *Ślad Dźwięku* | `slad-dzwieku/` | MUSIC | Eksperyment dźwiękowy: tło i efekty strony |
| **XDZAPER** | *XDZAPER — galeria* | `XDZAPER-galeria/` | — | Galeria kanałów, czat i mini-gry |
| **REKSIO PROMS** | *Reksio Proms* | `ReksioProms/` | — | Galeria i materiały promocyjne |
| **FRIGHT WORLD** | *Fright World* | `FrightWorld/` | — | Identyfikacja wizualna marki horroru |
| **UNIVERSAL WEBSITE MODIFIER** | *Universal Website Modifier* | `universal-website-modifier/` | — | Narzędzie modyfikacji stron |
| **ANIMATION STUDIO** | *Animation Studio* | `animation-studio/` | — | Materiały i testy animacji |
| **AUDI ATLAS** | *Atlas 3D Audi R8* | `ATLAS/` | 3D / WIZUALIZACJA | Interaktywny atlas 3D Audi R8: 94 części, rozkładanka, lakier, X-ray, siatka, matcap, studia i pokaz automatyczny |
| **SMAX** | *Instrukcja Ford Galaxy / S-MAX* | `SMAX/` | NARZĘDZIA | Przeszukiwarka instrukcji obsługi (PDF 304 strony) z analizą problemów |
| **AUTO** | *Awarie samochodowe i jak działa auto* | `AUTO/` | NARZĘDZIA | Kody OBD-II (9 533), objaw → kroki diagnozy (99), opis układów, katalog projektów |
| **BEZ STRONY** | *Firmy bez strony WWW — schemat pozyskiwania* | `BEZ-STRONY/` | LEADGEN | Schemat: research → weryfikacja → baza leadów → oferta → demo → follow-up; analiza: 50 warsztatów Warszawa (21 bez strony, 10 leadów; 1 wykluczony — likwidacja) |

## Indeks stron na Pages

Wszystkie opublikowane strony pod `/05/` zbiera **LISTA STRON**:
`https://adrianmikigo-cloud.github.io/05/lista-stron/` (manifest: `lista-stron/manifest.json`).
Strona jest generowana w CI z gotowego artefaktu Pages przez
`node scripts/build-page-list.mjs <artefakt>` — każda opublikowana strona HTML
trafia na listę z tytułem, adresem i opisem, więc indeks nie rozjeżdża się z
deployem. Skrypt nie wymaga żadnych zależności; test: `node tests/lista-stron.mjs`.

## SMAX — instrukcja Ford Galaxy / S-MAX

`SMAX/` to strona-instrukcja zbudowana z PDF-a `SMAX/PLPOL_CG3533_GLX_og_200908.pdf`
(Ford Galaxy / Ford S-MAX — Instrukcja obsługi, wyd. PL 08/2009, 304 strony):

- **wyszukiwarka pełnotekstowa** całej instrukcji (pola: ranking z IDF, odmiana
  przez przypadki, synonimy potoczne → słownictwo manuala, frazy w cudzysłowie),
- **analiza problemu** — wpisujesz objaw („świeci się kontrolka oleju”, „auto nie
  odpala”, „hamulec ręczny nie puszcza”), a strona szuka komunikatów z tabeli
  wyświetlacza, wskazuje rozdział, wyciąga kroki postępowania i ostrzeżenia,
- **spis treści** (zakładki PDF) i **tabela 60 komunikatów** z lampkami,
- podgląd treści strony z numeracją jak w stopce (numer wydrukowany = PDF − 2).

Dane są generowane z PDF skryptem `python3 scripts/build-smax-data.py`
(wymaga `pypdf` i `pdfminer.six`; wynik `SMAX/data/guide.js` jest commitowany,
więc strona działa bez Pythona i bez internetu). Cała logika działa w przeglądarce
— nic nie jest wysyłane na serwer. Test integralności: `node tests/smax.mjs`.
W CI `pages.yml` kopiuje `SMAX/index.html`, `SMAX/data/` i PDF do artefaktu,
a strona główna dostaje kafelek SMAX.

## AUTO — awarie samochodowe i jak działa samochód

`AUTO/` to statyczna strona z otwartymi bazami wiedzy o diagnozie samochodu:

- **kody OBD-II** — 9 533 kody generyczne SAE J2012 z bazy **OBDex** (dane CC0 1.0):
  opis, przyczyny z prawdopodobieństwem, objawy, orientacyjny koszt i czas naprawy,
  flagi (MIL, emisje, cykl jazdy, limp), powiązane kody; wyszukiwanie po kodzie,
  po polsku (słownik polskich słów → angielskie opisy) albo po objawie; dla 298
  najczęstszych kodów polska nazwa i pilność („można jechać” / „do warsztatu wkrótce” / „nie jechać”)
  — nazwy z **AI ELM (aielm.online)** przez anetesa/obd2-fault-codes (CC BY 4.0),
- **objawy z OBDex** — indeks 16 465 objawów → kody (26 762 powiązania): wpisz
  „rough idle”, „limp mode”, „biały dym” albo „tryb awaryjny” i zobacz pasujące
  objawy oraz kody, w których występują (126 najczęstszych objawów z polską nazwą),
- **„objaw → kroki diagnozy”** — 99 przypadków w 13 układach auta z datasetu
  **Automotive Faults Dataset** (Zenodo 15626055, CC BY 4.0), po polsku,
- **schematy blokowe** — 4 schematy z Zenodo (hamulce, elektryka, skrzynia biegów,
  przegrzewanie silnika): oryginalne PNG + tekstowe drzewa decyzyjne po polsku
  (czytelne na telefonie i w czytnikach ekranu),
- **„jak działa”** — 10 układów: zasada działania i typowe awarie,
- **katalog projektów** — 20 otwartych repo: bazy kodów, zbiory objawów, modele
  budowy, serwisy naprawcze (stan 2026-12-15, `AUTO/PROJEKTY.md`).

Dane generuje `node scripts/build-auto-data.mjs --obdex <kopia OBDex>` (wynik leży
w `AUTO/data/`: `index.json`, `codes-*.json.gz`, `symptoms.json.gz`, `codes-pl.js`,
`flowcharts.js` + `flowcharts/*.png`, `faults.js`, `projects.js`).
Test integralności: `node tests/auto.mjs`. W CI `pages.yml` kopiuje `AUTO/index.html`
i `AUTO/data/` do artefaktu, a strona główna dostaje kafelek AUTO.

## AUDI ATLAS — atlas 3D Audi R8

`ATLAS/` to interaktywny atlas 3D **Audi R8** (React 19 + Three.js 0.159 + Vite 8 + Tailwind 4),
publikowany pod `/05/ATLAS/`:

- **94 osobne części** (152 700 trójkątów, 14 materiałów, kompresja Draco z dekoderem lokalnie
  w `public/draco/`), każda z polską i angielską nazwą (`src/data/names.ts`) oraz kategorią,
- **rozkładanka** z suwakiem 0–100 % (płynne rozsuwanie części od środka auta),
- **lakier** — 12 gotowych lakierów + własny kolor + połysk/mat (re-tint materiału `body`),
  osobny kolor zacisków hamulcowych,
- **efekty**: X-ray (szklane nadwozie z regulowaną przezroczystością), siatka, matcap
  (glina/grafit/lód), etykiety 3D 24 kluczowych części, obrys zaznaczenia (`OutlinePass`),
  poświata (`UnrealBloomPass`), 4 studia świetlne (Dzień/Noc/Neon/Mono z odbiciem podłogi),
- **pokaz automatyczny** (pętla 10 ujęć), 8 widoków kamer z płynnymi przelotami, wyszukiwarka
  i filtry części, ukrywanie/izolacja, eksport PNG, PL/EN, jasny/ciemny motyw.

Model: **„Audi R8” by wallon** (Sketchfab, CC BY 4.0) — atrybucja w UI, README i manifeście.
Manifest `ATLAS/public/data/manifest.json` generuje `node scripts/extract-manifest.mjs`;
spójność modelu, manifestu, dekodera, źródeł efektów i tabeli 94 nazw pilnuje
`node scripts/verify-model.mjs` (test główny: `node tests/atlas.mjs`).
W CI `pages.yml` buduje `ATLAS/` z `BASE=/05/ATLAS/`, kopiuje `ATLAS/dist/.` do artefaktu
i sprawdza obecność modelu, dekodera, manifestu oraz kafelka ATLAS na stronie głównej.

## BEZ STRONY — firmy bez strony WWW (schemat lead-gen)

`BEZ-STRONY/` to powtarzalny schemat znajdowania firm **bez własnej strony
internetowej** i prowadzenia oferty jej zrobienia — z użyciem narzędzi sesji
(internet → GitHub → Gmail → Vercel → Kalendarz → Drive):

- **research** (`web_search` + `fetch_page` po katalogach firm: Panorama Firm,
  pkt.pl, Aleo, Cylex…), sygnały „bez strony": szara ikona `www` w Panoramie
  Firm, brak linku `www` przy telefonie w pkt.pl, w wynikach wyszukiwarki
  tylko katalogi/Facebook,
- **weryfikacja** w drugim źródle + data sprawdzenia,
- **baza leadów** (`BEZ-STRONY/data/leads.json`: statusy `nowy` →
  `zweryfikowany` → `skontaktowany` → `follow-up` → `oferta` →
  `klient`/`odrzucony`/`nieaktualny`, źródła z URL i datą),
- **oferta** (Gmail: draft → akceptacja → wysyłka; szablony w
  `BEZ-STRONY/templates/`, cykl 1 wiadomość + 1 follow-up),
- **demo** (Vercel — link w ofercie), **follow-up** (Kalendarz, 5–7 dni).

Zasady (RODO, zakres danych, „nie na Pages") w `BEZ-STRONY/README.md` —
projekt **nie jest** publikowany na GitHub Pages (dane kontaktowe leadów).
Pierwsza analiza (2026-12-17, `BEZ-STRONY/analizy/warszawa-mechanik-50.md`):
50 warsztatów w Warszawie — 21 bez strony WWW (42%), 9 z nich z kontaktem
trafiło do bazy jako gotowe leady (po weryfikacji jeden — AJK Integrale —
wykluczony: spółka w likwidacji). Test integralności: `node tests/bez-strony.mjs`.
