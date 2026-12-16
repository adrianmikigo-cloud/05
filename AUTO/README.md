# AUTO — awarie samochodowe i jak działa samochód

Otwarta baza wiedzy o diagnozie samochodu w jednej stronie statycznej:

- **Kody OBD-II** — 9 533 kody generyczne SAE J2012 (P0, P2, P3, B0, C0, U0, U3)
  z opisem, najczęstszymi przyczynami (z prawdopodobieństwem), objawami,
  orientacyjnym kosztem/czasem naprawy, flagami (MIL, emisje, cykl jazdy, limp)
  i powiązanymi kodami. Szukanie po kodzie (`P0420`, `P0128`) albo po słowie —
  po polsku lub angielsku (słownik polskich słów → angielskie opisy OBDex).
  Dla 298 najczęstszych kodów jest **polska nazwa i pilność**
  („można jechać” / „do warsztatu wkrótce” / „nie jechać”).
- **Objawy z OBDex** — indeks **16 465 objawów → kody** (26 762 powiązania,
  9 532 kody): wpisz objaw po angielsku (`rough idle`, `limp mode`, `white smoke`)
  albo po polsku (`nierówna praca`, `tryb awaryjny`, `biały dym`, `szarpanie`),
  a strona pokaże pasujące objawy (126 najczęstszych z polską nazwą) i kody,
  w których występują. Wyszukiwanie kodów idzie po kodzie, tytule, kategorii,
  polskiej nazwie i właśnie objawach.
- **Awarie: objaw → kroki** — 99 przypadków w 13 układach auta (z datasetu
  „Automotive Faults Dataset”, Zenodo 15626055, CC BY 4.0), przetłumaczone
  na polski (oryginał angielski w szczegółach).
- **Schematy blokowe** — 4 schematy z tego samego datasetu (hamulce, elektryka,
  skrzynia biegów, przegrzewanie silnika) jako oryginalne PNG **i** tekstowe
  drzewa decyzyjne po polsku z angielskimi etykietami z diagramu — czytelne
  na telefonie i w czytnikach ekranu.
- **Jak działa samochód** — 10 układów: do czego służą, z czego się składają,
  co zwykle zawodzi; przyciski prowadzą do przypadków awarii i kodów.
- **Projekty i bazy** — katalog 20 otwartych projektów (bazy kodów, zbiory
  „objaw → przyczyna”, modele „jak działa”, serwisy naprawcze) ze stanem na
  2026-12-15: gwiazdki, licencja, ostatni push, uwagi.

**Adres:** [`/05/AUTO/`](https://adrianmikigo-cloud.github.io/05/AUTO/)

## Co jest w środku

| Plik | Odpowiada za |
| --- | --- |
| `index.html` | cała strona: zakładki, wyszukiwanie kodów i objawów (z rozpakowaniem `.json.gz` w przeglądarce), lista i szczegóły kodów (z polską nazwą i pilnością), objawy → kody, awarie, schematy blokowe (PNG + drzewo PL), „jak działa”, katalog projektów |
| `data/index.json` | indeks 9 533 kodów `[kod, tytuł EN, rodzina, kategoria]` + metadane źródła |
| `data/codes-P0/P2/P3/B0/C0/U0/U3.json.gz` | pełne dane kodów per rodzina (JSON w gzipie): tytuł, opis EN, przyczyny, objawy, naprawa, flagi, powiązane kody, podzespoły |
| `data/symptoms.json.gz` | indeks objawów OBDex: `list` `[[objaw EN, [kody…]]…]` (16 465 pozycji, posortowane po liczbie kodów) + `pl` (126 polskich nazw) |
| `data/codes-pl.js` | 298 kodów: polska nazwa, pilność (`sev`: low/medium/high), system |
| `data/flowcharts.js` | 4 schematy: tytuły, wymiary, md5 i drzewa decyzyjne PL/EN (`branches` → `q` → `br` → `l`/`q`/`a`) |
| `data/flowcharts/*.png` | 4 schematy blokowe 1:1 z Zenodo (md5 zgodne z metadanymi) |
| `data/faults.js` | 99 przypadków „objaw → kroki” po polsku (+ oryginał EN) |
| `data/projects.js` | katalog projektów (z `projects.json`) |
| `projects.json` | ręcznie sprawdzane wpisy katalogu (edytuj tu, potem `scripts/build-auto-data.mjs`) |
| `PROJEKTY.md` | katalog projektów w formie czytelnej (tabele) |
| `source/` | kopie 1:1: dataset Zenodo (JSON + 4 PNG), `obd2-fault-codes.json` (AI ELM), drzewa `flowcharts.json`, polskie słowniki (`source/pl/`, w tym `symptoms-top.json`) — patrz `source/README.md` |

Dane generuje `node scripts/build-auto-data.mjs --obdex <kopia foerbsnavi/OBDex>`
(wymaga pakietu `yaml`; źródeł OBDex nie kopiujemy do repo — w repo leży wynik).
Test integralności: `node tests/auto.mjs`. W CI `pages.yml` kopiuje `AUTO/index.html`
i `AUTO/data/` do artefaktu, a strona główna dostaje kafelek AUTO.

## Licencje

- Kody OBD-II: **OBDex** — dane CC0 1.0, kod MIT; atrybucja dobrowolna (w stopce strony).
- Przypadki awarii i schematy blokowe: **Automotive Faults Dataset**, Peter Obike (2025),
  DOI 10.5281/zenodo.15626055, **CC BY 4.0** (atrybucja wymagana — jest w stopce i w szczegółach).
  Drzewa decyzyjne są tłumaczeniem własnym (etykiety angielskie z diagramów).
- Polskie nazwy kodów i pilność: **AI ELM (aielm.online)** przez
  [anetesa/obd2-fault-codes](https://github.com/anetesa/obd2-fault-codes), **CC BY 4.0**;
  wymagana atrybucja „Fault code names: AI ELM (aielm.online), CC BY 4.0” — jest w stopce,
  w szczegółach kodu i w `codes-pl.js` (`meta.attribution`). Polskie nazwy objawów (`source/pl/symptoms-top.json`)
  to tłumaczenie własne tego projektu.
- Katalog projektów: linki i opis własny; treść projektów pozostaje własnością ich autorów.
