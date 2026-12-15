# AUTO — awarie samochodowe i jak działa samochód

Otwarta baza wiedzy o diagnozie samochodu w jednej stronie statycznej:

- **Kody OBD-II** — 9 533 kody generyczne SAE J2012 (P0, P2, P3, B0, C0, U0, U3)
  z opisem, najczęstszymi przyczynami (z prawdopodobieństwem), objawami,
  orientacyjnym kosztem/czasem naprawy, flagami (MIL, emisje, cykl jazdy, limp)
  i powiązanymi kodami. Szukanie po kodzie (`P0420`, `P0128`) albo po słowie —
  po polsku lub angielsku (słownik polskich słów → angielskie opisy OBDex).
- **Awarie: objaw → kroki** — 99 przypadków w 13 układach auta (z datasetu
  „Automotive Faults Dataset”, Zenodo 15626055, CC BY 4.0), przetłumaczone
  na polski (oryginał angielski w szczegółach).
- **Jak działa samochód** — 10 układów: do czego służą, z czego się składają,
  co zwykle zawodzi; przyciski prowadzą do przypadków awarii i kodów.
- **Projekty i bazy** — katalog 19 otwartych projektów (bazy kodów, zbiory
  „objaw → przyczyna”, modele „jak działa”, serwisy naprawcze) ze stanem na
  2026-12-15: gwiazdki, licencja, ostatni push, uwagi.

**Adres:** [`/05/AUTO/`](https://adrianmikigo-cloud.github.io/05/AUTO/)

## Co jest w środku

| Plik | Odpowiada za |
| --- | --- |
| `index.html` | cała strona: zakładki, wyszukiwanie kodów (z rozpakowaniem `.json.gz` w przeglądarce), lista i szczegóły kodów, awarie, „jak działa”, katalog projektów |
| `data/index.json` | indeks 9 533 kodów `[kod, tytuł EN, rodzina, kategoria]` + metadane źródła |
| `data/codes-P0/P2/P3/B0/C0/U0/U3.json.gz` | pełne dane kodów per rodzina (JSON w gzipie): tytuł, opis EN, przyczyny, objawy, naprawa, flagi, powiązane kody, podzespoły |
| `data/faults.js` | 99 przypadków „objaw → kroki” po polsku (+ oryginał EN) |
| `data/projects.js` | katalog projektów (z `projects.json`) |
| `projects.json` | ręcznie sprawdzane wpisy katalogu (edytuj tu, potem `scripts/build-auto-data.mjs`) |
| `PROJEKTY.md` | katalog projektów w formie czytelnej (tabele) |
| `source/` | kopia 1:1 datasetu Zenodo + polskie słowniki tłumaczeń (`source/pl/`) |

Dane generuje `node scripts/build-auto-data.mjs --obdex <kopia foerbsnavi/OBDex>`
(wymaga pakietu `yaml`; źródeł OBDex nie kopiujemy do repo — w repo leży wynik).
Test integralności: `node tests/auto.mjs`. W CI `pages.yml` kopiuje `AUTO/index.html`
i `AUTO/data/` do artefaktu, a strona główna dostaje kafelek AUTO.

## Licencje

- Kody OBD-II: **OBDex** — dane CC0 1.0, kod MIT; atrybucja dobrowolna (w stopce strony).
- Przypadki awarii: **Automotive Faults Dataset**, Peter Obike (2025),
  DOI 10.5281/zenodo.15626055, **CC BY 4.0** (atrybucja wymagana — jest w stopce i w szczegółach).
- Katalog projektów: linki i opis własny; treść projektów pozostaje własnością ich autorów.
