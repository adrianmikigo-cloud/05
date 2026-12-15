# AUTO — źródła danych

Katalog `AUTO/` zbiera w jednym miejscu otwarte bazy wiedzy o awariach samochodowych
i sposobie działania samochodu. **Żadne z tych danych nie są instrukcją serwisową
producenta** — to otwarte, licencjonowane zbiory (CC0 / CC BY 4.0 / CC BY-SA 4.0)
i linki do projektów.

## Pliki w tym katalogu

| Plik | Co to jest | Licencja | Pochodzenie |
| --- | --- | --- | --- |
| `automotive_faults_aktc_obike_et_al.json` | 99 rekordów „objaw → kroki diagnozy → możliwe wyniki” w 13 kategoriach (układy auta); 143 objawy, 190 kroków, 290 wyników | **CC BY 4.0** | Zenodo 15626055, DOI [10.5281/zenodo.15626055](https://doi.org/10.5281/zenodo.15626055), autor danych: Peter Obike (2025) |
| `pl/cats-subs.json` | polskie nazwy 13 kategorii i 98 podkategorii | — | tłumaczenie własne (ten projekt) |
| `pl/symptoms.json` | polskie nazwy 143 objawów | — | tłumaczenie własne |
| `pl/steps.json` | polskie nazwy 190 kroków diagnozy | — | tłumaczenie własne |
| `pl/results.json` | polskie nazwy 290 możliwych wyników | — | tłumaczenie własne |

Suma kontrolna pliku JSON (kopia 1:1 z Zenodo):
`md5 cb44431ef6b32f6ea9cf00dbe35f020c`, 61 270 B, CRLF jak w oryginale.
Sprawdzenie: `md5sum AUTO/source/automotive_faults_aktc_obike_et_al.json`.

## Skąd pochodzi reszta danych AUTO

- **Kody błędów OBD-II (P/B/C/U)** — [foerbsnavi/OBDex](https://github.com/foerbsnavi/OBDex)
  (dane **CC0 1.0**): 9 533 kody generyczne SAE J2012, każdy z opisem, przyczynami,
  objawami, naprawą i źródłami. W `AUTO/data/` leżą skompresowane (`.json.gz`), bez zmian
  treści; skrót commita OBDex jest w `AUTO/data/index.json`. Skrypt: `node scripts/build-auto-data.mjs --obdex <kopia obdex>`.
- **Katalog projektów** — `AUTO/projects.json` → `AUTO/data/projects.js`; opis w `AUTO/PROJEKTY.md`.
  To tylko odnośniki — treść tych projektów nie jest kopiowana.

## Uwaga o jakości

- OBDex: *„Diagnostic trouble codes describe symptoms, not definitive faults”* —
  kod to trop, nie diagnoza; każdy wpis ma źródła w repo OBDex.
- Dataset Zenodo: 99 rekordów, angielski, ogólne kroki (bez marek i modeli);
  przetłumaczony na polski w `AUTO/data/faults.js`, z angielskim oryginałem
  w każdym wpisie.
