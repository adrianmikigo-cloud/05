# PrawoPDF — prywatna biblioteka aktów prawnych

`index.html` jest samodzielną aplikacją do porządkowania plików PDF z aktami prawnymi. Zawiera przygotowany katalog przekazanych kodeksów i umożliwia tworzenie własnej struktury biblioteki.

## Co umożliwia aplikacja

- dodawanie kolejnych plików PDF z własnym tytułem, oznaczeniem publikacji, datą stanu prawnego, tagami i notatką;
- tworzenie dowolnych kolekcji, np. **Prawo pracy**, **Nieruchomości**, **Do nauki** lub **Sprawy firmowe**;
- przypisanie jednego aktu do wielu kolekcji;
- wyszukiwanie po tytule, oznaczeniu Dz.U., tagach, kolekcji i notatce;
- sortowanie według własnej kolejności, daty dodania, daty stanu prawnego albo alfabetu;
- zmianę własnej kolejności strzałkami na kartach dokumentów;
- otwieranie PDF bezpośrednio z biblioteki;
- eksport i import układu kolekcji oraz metadanych.

## Uruchomienie

Otwórz `index.html` przez dowolny serwer plików statycznych, np. z katalogu głównego repozytorium:

```bash
npm run dev
```

Następnie otwórz adres `http://localhost:5173/PrawoPDF/`.

Można także opublikować katalog `PrawoPDF` jako zwykłą stronę statyczną.

## Gdzie są zapisywane nowe dokumenty

PDF-y dodane przez formularz są przechowywane w **IndexedDB**, czyli lokalnej pamięci przeglądarki na danym urządzeniu i w danej przeglądarce. Nie są wysyłane na serwer ani automatycznie dodawane do repozytorium Git.

Eksport JSON zapisuje kolekcje i metadane, ale **nie zawiera lokalnie dodanych plików PDF**. Po imporcie układu do innej przeglądarki należy ponownie dołączyć własne PDF-y przez opcję „Edytuj”.

Jeżeli dokument ma zostać trwale dodany do wspólnego katalogu projektu, należy umieścić jego PDF w `PrawoPDF/` i dodać go do `INDEKS.md`.

## Zawartość startowa

W bibliotece są od razu widoczne przekazane dokumenty:

- Kodeks spółek handlowych,
- Kodeks rodzinny i opiekuńczy,
- Kodeks postępowania cywilnego,
- Kodeks cywilny (wraz z zachowaną kopią duplikatu),
- Kodeks karny.

Szczegóły każdego pliku są w [INDEKS.md](./INDEKS.md), a ścieżki temat → kodeks → przepisy startowe w [MAPA_SPRAW.md](./MAPA_SPRAW.md).

> Aplikacja służy do organizacji dokumentów. Przed wykorzystaniem przepisu należy zawsze sprawdzić aktualne brzmienie aktu, jego przepisy przejściowe oraz ewentualne regulacje szczególne.
