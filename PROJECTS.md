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
| **SMAX** | *Instrukcja Ford Galaxy / S-MAX* | `SMAX/` | NARZĘDZIA | Przeszukiwarka instrukcji obsługi (PDF 304 strony) z analizą problemów |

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
