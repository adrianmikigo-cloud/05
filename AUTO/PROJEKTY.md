# AUTO — projekty i bazy wiedzy o awariach samochodowych

Stan sprawdzony **2026-12-15** (gwiazdki GitHuba, licencja, ostatni push) — dane w `projects.json`,
z których strona generuje `data/projects.js`. To katalog odnośników: treść wymienionych
projektów nie jest kopiowana do tego repo (poza OBDex, datasetem Zenodo i nazwami kodów AI ELM — patrz `source/README.md`).

**Wniosek w skrócie:** jednego repo „wszystko o awariach każdego samochodu” nie ma.
Bazy kodów OBD-II są dobre (OBDex: 9 533 kody z przyczynami i źródłami; dtc-database:
9 390 kodów markowych, w tym 413 FORD), zbiory „objaw → przyczyna” są małe i ogólne
(dataset Zenodo: 99 rekordów; mechragnic: RAG po wątkach warsztatowych), a instrukcje
`jak działa auto` to modele dydaktyczne. Instrukcji serwisowej producenta w otwartych
repo nie ma — dla Ford Galaxy / S-Max odpowiednikiem jest `../SMAX/`.

## Kody błędów OBD-II

_Bazy kodów diagnostycznych: opis, przyczyny, objawy, naprawa._

| Projekt | ★ | Licencja | Push | Co zawiera | Uwagi |
| --- | --- | --- | --- | --- | --- |
| [foerbsnavi/OBDex](https://github.com/foerbsnavi/OBDex) | 23 | CC0 1.0 (dane) / MIT (kod) | 2026-11-07 | 9 533 kody generyczne SAE J2012 (P0, P2, P3, B0, C0, U0, U3), każdy z opisem EN+DE, przyczynami z prawdopodobieństwem, objawami, kosztem i czasem naprawy, powiązanymi kodami i źródłami. 132 PID-y (Mode 01/09). | Kody generyczne — markowe (P1xxx itd.) są poza zakresem. Każdy kod ma źródła w repo. Zbiór zbudowany przez AI i „reviewed”, ale z odnośnikami do regulacji (CARB 13 CCR 1968.2) i dokumentacji producentów. |
| [Wal33D/dtc-database](https://github.com/Wal33D/dtc-database) | 66 | MIT | 2026-02-16 | SQLite z 18 805 definicjami: 9 415 generycznych + 9 390 markowych dla 33 marek (m.in. FORD 413 kodów, MAZDA 233, VW 528, BMW 250) + wrappery Python/Java/Android/TypeScript. | Opisy krótkie (śr. 45 znaków), angielskie. Marka w kolumnie manufacturer; kody FORD/MAZDA pasują do S-MAX (silniki Duratec/Duratec-HE 2,3 l to konstrukcje Ford/Mazda). |
| [tekseport/obd2-codes](https://github.com/tekseport/obd2-codes) | 0 | wolne z atrybucją (OBD Codes List) | 2026-10-06 | 9 414 kodów generycznych w CSV (1 MB) i JSON (1,6 MB): kod, krótki opis, kategoria, lampka. | Tylko krótkie opisy, bez przyczyn. Licencja: atrybucja wobec obdcodeslist.com. |
| [anetesa/obd2-fault-codes](https://github.com/anetesa/obd2-fault-codes) | 0 | CC BY 4.0 | 2026-12-15 | 298 najczęstszych kodów generycznych: nazwa w 12 językach (w tym polskim `names.pl`), system, pilność (niska/średnia/wysoka — czy można jechać). JSON i CSV. | Wszystkie 298 kodów są już w OBDex; ten zbiór dodaje polskie nazwy i pilność. Nazwy własne AI ELM, nie kopiowane ze standardu; wymagana atrybucja „Fault code names: AI ELM (aielm.online), CC BY 4.0”. |

## Objaw → przyczyna

_Zbiory „co się dzieje → co sprawdzić → co to może być”._

| Projekt | ★ | Licencja | Push | Co zawiera | Uwagi |
| --- | --- | --- | --- | --- | --- |
| [Automotive Faults Dataset (Zenodo 15626055) — zbiór użyty w AUTO](https://zenodo.org/records/15626055) | — | CC BY 4.0 | 2025-06-09 | 99 rekordów w 13 kategoriach: objawy → kroki diagnozy (step + 2 możliwe wyniki). 143 objawy, 190 kroków, 290 wyników. Do tego 4 schematy blokowe (hamulce, elektryka, przegrzewanie silnika, skrzynia). Autor danych: Peter Obike, DOI 10.5281/zenodo.15626055. | Angielski, ogólny (bez marek i modeli); kroki proste (np. „Pressure test cooling system”). Brak pola naprawy. W AUTO przetłumaczony na polski. |
| [ABdohenedi19/Car-Fault-Diagnosis-Expert-System](https://github.com/ABdohenedi19/Car-Fault-Diagnosis-Expert-System) | 0 | brak pliku licencji (kod autora; dane CC BY 4.0 z Zenodo) | 2026-12-12 | Ontologia OWL (RDFLib → WebProtégé) nad tym samym datasetem Zenodo: VehicleSystem → Component → Symptom / DiagnosticProcedure → DiagnosticResult; pliki CSV i skrypty konwersji. | Projekt studencki w toku (logiczne ograniczenia i wnioskowanie „next stages”). Przydatny jako wzór modelu danych, nie jako źródło. |
| [CTMarin/mechragnic](https://github.com/CTMarin/mechragnic) | 0 | MIT (kod; treść z mechanics.stackexchange.com — CC BY-SA 4.0) | 2026-10-26 | RAG po wątkach Motor Vehicle Maintenance & Repair Stack Exchange: objaw → przypadki (objawy, przyczyna, rozwiązanie). 521 przypadków, recall@5 = 0,81, MRR = 0,614 (wg autora). | Prawdziwe historie warsztatowe, angielski; wymaga Postgresa z pgvector i Ollamy (lokalny LLM) do pełnego pipeline’u. |
| [Sakshamgupta90/AutoDiagnoseAI](https://github.com/Sakshamgupta90/AutoDiagnoseAI) | 0 | MIT | 2026-09-27 | Kopilot diagnostyczny (AWS Bedrock, RAG nad datasetem Zenodo + schematy blokowe, VIN przez NHTSA vPIC, zdjęcia, historia serwisowa). | Przykład architektury, nie baza wiedzy. Wymaga AWS. |

## Jak działa samochód

_Interaktywne modele i wyjaśnienia budowy oraz zasady działania układów._

| Projekt | ★ | Licencja | Push | Co zawiera | Uwagi |
| --- | --- | --- | --- | --- | --- |
| [ctbot000/how-a-car-works](https://github.com/ctbot000/how-a-car-works) | 0 | brak pliku licencji | 2026-09-18 | Interaktywny „teardown” auta: 7 układów jako działające modele (silnik 4-suw, napęd, hamulce, kierownica z geometrią Ackermanna, zawieszenie ćwierćwozowe, chłodzenie: pompa–płaszcz–termostat–chłodnica–wentylator, elektryka/paliwo). Czyste ES modules, zero zależności. | Model dydaktyczny (wartości typowe dla auta klasy średniej), nie instrukcja serwisowa. |
| [neelbaronia/cars](https://github.com/neelbaronia/cars) | 0 | brak pliku licencji | 2026-12-11 | Interaktywny przewodnik „first principles”: energia z paliwa, cykl 720°, skrzynia, opony, kierownica, zawieszenie, hamulce + symulator jazdy (Vite). | Angielski; wymaga Node 20+ do lokalnego uruchomienia. |
| [0xQuez/car-explain](https://github.com/0xQuez/car-explain) | 0 | brak pliku licencji (treść z Wikipedii CC BY-SA i TM 9-8000 — domena publiczna) | 2026-12-10 | Baza wiedzy (12 systemów, 60 części, chunki JSONL z licencją i ścieżką nagłówków, wyszukiwanie BM25 na SQLite FTS5) pod aplikację 3D z agentem. | Sam ocenia pokrycie: B (72%), corroboracja D (39%) — 98% tekstu z jednego źródła (Wikipedia, 215 z 219 artykułów). |
| [Stunspot/stunspots-guide-to-automotive-systems](https://github.com/Stunspot/stunspots-guide-to-automotive-systems) | 6 | CC BY-NC-SA 4.0 (uwaga: NC) | 2026-08-02 | Markdown pod RAG: fizyka pojazdu, cykl życia, ekonomia napraw, diagnostyka awarii, „praktyczna ocena”. | Licencja zakazuje użycia komercyjnego (NC) — do użytku niekomercyjnego OK. |
| [RashidiA/Automotive-Knowledge-Hub](https://github.com/RashidiA/Automotive-Knowledge-Hub) | 1 | brak pliku licencji | 2026-12-11 | Hub edukacyjny dla studentów: 6 symulatorów (m.in. Car Anatomy Lab 3D z 6 układami), słownik 12 pojęć, quiz. | Materiał dydaktyczny (spawanie, ergonomia, Cpk) — tylko część motoryzacyjna. |

## Naprawa i procedury

_Serwisy, bazy procedur, specyfikacje i przypadki napraw._

| Projekt | ★ | Licencja | Push | Co zawiera | Uwagi |
| --- | --- | --- | --- | --- | --- |
| [Common Manual (xsvdevelopment/commonmanual)](https://commonmanual.netlify.app/) | — | MIT (kod) / CC BY-SA 4.0 (dane) | 2026-12 | Baza napraw 1960–dziś: TSB, akcje serwisowe NHTSA, skargi właścicieli, procedury i specyfikacje z przypisami (każdy fakt ma źródło). Demo: commonmanual.netlify.app. | Repo na GitHubie zwracało 404 przez API (niepubliczne lub przeniesione) — działa strona; dane z NHTSA/EPA są public domain. |
| [openshopmanual/cardata](https://github.com/openshopmanual/cardata) | 0 | MIT (kod) / CC BY-SA 4.0 (treść) | 2026-12-04 | Społecznościowy „Haynes”: procedury krok po kroku, momenty dokręcania, płyny, kody, VIN; YAML/Markdown + API JSON + serwer MCP. | Na razie mało treści (Civic i Camry zweryfikowane wobec instrukcji). |
| [ItsLimitlezz/944-Hub](https://github.com/ItsLimitlezz/944-Hub) | 0 | CC BY-SA 4.0 (treść) / MIT (kod) | 2026-09-25 | Wzorcowa wiki jednego modelu (Porsche 944): 177 artykułów z Clark’s Garage, 6 układów, diagnostyka typowych awarii. | Przykład formatu dla jednego modelu — u nas odpowiednikiem jest SMAX dla Ford Galaxy / S-Max. |
| [tmonka7/car-repair-doc](https://github.com/tmonka7/car-repair-doc) | 0 | brak pliku licencji | 2026-10-02 | Markdowny z przypadkami awarii per marka (Toyota/Lexus, Ford/Lincoln, VW, Mercedes, Tesla, BYD…), 25–35 przypadków na markę, także HEV/BEV. | Treść bez jasnego pochodzenia — traktować jako szkic/inspirację, nie źródło. |

## Narzędzia i dane

_Narzędzia diagnostyczne, API i zbiory sygnałów._

| Projekt | ★ | Licencja | Push | Co zawiera | Uwagi |
| --- | --- | --- | --- | --- | --- |
| [OBDb (organizacja; w tym OBDb/Ford-S-Max)](https://github.com/OBDb) | 0 | CC BY-SA 4.0 | 2026-12-15 | 942 repo: społecznościowe definicje sygnałów ECU i kodów per marka/model (np. Ford-S-Max: 160 komend, 165 sygnałów — m.in. temperatura płynu S_MAX_ECT, temperatura głowicy, ciśnienie oleju, temperatury EGR/DPF). | Uwaga z README: przed budową produktu z tych danych OBDb prosi o kontakt (obdb@clutch.engineering); dane na licencji CC BY-SA 4.0 (atrybucja + share-alike). |
| [speed785/open-mechanic](https://github.com/speed785/open-mechanic) | 72 | MIT | 2026-08-29 | Diagnostyka OBD-II z adapterem (OBDLink EX, obsługa Ford MS-CAN/HS-CAN): odczyt kodów i parametrów na żywo, diagnoza przez Claude API, logowanie sesji w SQLite. | Wymaga adaptera i klucza API. Nie jest bazą wiedzy — narzędzie. |
| [commaai/opendbc](https://github.com/commaai/opendbc) | 3653 | MIT | 2026-12-15 | Python API do magistral CAN setek modeli (definicje DBC, sygnały, kodowanie ramek) — fundament openpilot. | To nie baza awarii, tylko definicje sygnałów sieci CAN. Przydatne przy diagnostyce z magistrali, ale wiedza o awariach — pośrednia. |

## Co jest w AUTO

- **OBDex** (CC0) — skopiowane: 9 533 kody generyczne w `data/codes-*.json.gz`; z ich pól `symptoms` zbudowany indeks 16 465 objawów → 26 762 powiązań w `data/symptoms.json.gz` (+ 126 polskich nazw objawów w `source/pl/symptoms-top.json`).
- **Automotive Faults Dataset** (CC BY 4.0) — skopiowane: `source/automotive_faults_aktc_obike_et_al.json` (1:1) → `data/faults.js`; 4 schematy blokowe `source/flowcharts/*.png` (1:1, md5 z Zenodo) → `data/flowcharts/`, drzewa decyzyjne PL/EN w `source/flowcharts.json` → `data/flowcharts.js`.
- **anetesa/obd2-fault-codes (AI ELM)** (CC BY 4.0) — skopiowane: `source/obd2-fault-codes.json` (299 438 B, 1:1) → `data/codes-pl.js` (298 polskich nazw + pilność).
- Pozostałe — tylko linki. W szczególności:
  - **OBDb/Ford-S-Max** (CC BY-SA 4.0) — istnieje profil 160 komend / 165 sygnałów dla Ford S-Max
    (temperatura płynu `S_MAX_ECT`, głowica, olej, EGR, DPF). OBDb prosi o kontakt przed
    publikacją produktu z ich danymi.
  - **Wal33D/dtc-database** (MIT) — 413 kodów FORD; dobre uzupełnienie kodów producenta.
  - **Common Manual** — strona `commonmanual.netlify.app`; repo przez API GitHuba zwracało 404.
  - **ctbot000/how-a-car-works** — działający model układu chłodzenia (pompa, termostat, chłodnica, wentylator) — dobry do nauki „skąd dym spod maski”.
