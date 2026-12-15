# PrawoPDF — publiczna biblioteka aktów prawnych

`PrawoPDF` jest statyczną stroną WWW z katalogiem źródłowych PDF-ów, wyszukiwarką metadanych, orientacyjnymi spisami treści oraz listą aktów rekomendowanych do uzupełnienia.

> **Zakres projektu:** publiczne akty prawne i dane katalogowe. Nie należy dodawać tutaj prywatnych akt spraw, danych osobowych ani dokumentów nieprzeznaczonych do publikacji.

## Adres publikacji

Po publikacji GitHub Pages projekt jest dostępny pod adresem:

```text
https://adrianmikigo-cloud.github.io/05/PrawoPDF/
```

Aplikacja korzysta wyłącznie ze ścieżek względnych, dlatego działa również pod podścieżką GitHub Pages.

## Struktura katalogu

```text
PrawoPDF/
├── index.html              # statyczna strona katalogu
├── styles.css              # style responsywnego interfejsu
├── app.js                  # wyszukiwanie, filtry, okno szczegółów
├── data/
│   └── acts.json           # JEDYNE źródło danych katalogowych
├── INDEKS.md               # opis obecnych dokumentów
├── MAPA_SPRAW.md           # mapa zagadnień i kodeksów
├── README.md               # ta instrukcja
└── D*.pdf                  # źródłowe publiczne PDF-y
```

## Obecna biblioteka

W katalogu znajdują się teksty jednolite:

- Kodeks spółek handlowych — KSH,
- Kodeks rodzinny i opiekuńczy — KRO,
- Kodeks postępowania cywilnego — KPC,
- Kodeks cywilny — KC,
- Kodeks karny — KK.

W folderze zachowano sześć PDF-ów. `D2026000079501.pdf` jest identyczną kopią pliku `D20260795.pdf` z tekstem jednolitym Kodeksu cywilnego; katalog pokazuje go jako dodatkową kopię, nie jako szósty unikalny kodeks.

## Jak dodać kolejny publiczny akt prawny

Dodanie dokumentu jest świadomie proste i wymaga aktualizacji jednego pliku danych.

1. Umieść źródłowy, publiczny PDF w `PrawoPDF/`.
   - Zachowaj jednoznaczną nazwę pliku.
   - Nie zmieniaj nazw plików już używanych w `acts.json`.
2. Dodaj jeden obiekt do tablicy `acts` w `PrawoPDF/data/acts.json`.
3. Uzupełnij co najmniej:
   - `id`, `title`, `shortName`, `journal`,
   - `publicationDate`, `legalStateDate`, `legalStateNote`,
   - `categoryId`, `tags`, `description`,
   - `files`, `structure`, `startingArticles`, `status`.
4. W `files` oznacz główny dokument jako `"role": "primary"`.
   - Jeżeli zachowujesz identyczną kopię, dodaj ją jako `"role": "duplicate"` wraz z krótką notatką.
5. Jeżeli akt występował w planie uzupełnień, zmień jego wpis w `missingActs` na `"status": "added"` albo usuń go z tej listy po dodaniu pełnego wpisu do `acts`.
6. Uzupełnij `INDEKS.md`, jeżeli dokument ma być opisany również w wersji tekstowej.

### Kategorie

W pierwszej wersji są dostępne następujące `categoryId`:

- `civil` — Prawo cywilne,
- `family` — Prawo rodzinne,
- `procedure` — Postępowania,
- `business` — Prawo gospodarcze,
- `criminal` — Prawo karne.

W razie dodania nowej kategorii dopisz ją tylko raz w tablicy `categories` w `acts.json`; strona automatycznie utworzy filtr i przypisze nazwę do karty aktu.

## Wyszukiwarka

Wyszukiwanie działa całkowicie w przeglądarce i nie wymaga backendu. Indeksuje dane w `acts.json`:

- nazwę aktu i skrót,
- numer Dz.U.,
- kategorię i tagi,
- opis,
- tytuły oraz zakresy w strukturze aktu,
- artykuły startowe i ich temat.

Kolejny etap może rozszerzyć ten model o indeks pełnej treści PDF-ów, wyniki z cytowanym fragmentem i numerem strony. Nie należy przedstawiać takiego wyniku jako porady prawnej.

## Uruchomienie lokalne

Z katalogu głównego repozytorium:

```bash
npm ci
npm run dev
```

Następnie otwórz:

```text
http://localhost:5173/PrawoPDF/
```

Do działania katalogu potrzebny jest serwer statyczny, ponieważ strona odczytuje `data/acts.json` przez `fetch`.

## Publikacja

Workflow `.github/workflows/pages.yml` kopiuje cały katalog `PrawoPDF/` do artefaktu GitHub Pages. Nie dodawaj dokumentów poufnych: wszystko opublikowane w tym katalogu będzie publicznie dostępne.

## Informacja prawna

Materiały mają charakter informacyjny. Daty stanu prawnego są datami wskazanymi w konkretnych tekstach jednolitych PDF. Przed wykorzystaniem przepisu należy sprawdzić jego aktualne brzmienie, przepisy przejściowe oraz regulacje szczególne.
