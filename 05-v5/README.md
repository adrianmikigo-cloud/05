# PIKO 05 — animacje komputerowe

Publiczny adres po publikacji:

```text
https://adrianmikigo-cloud.github.io/05/05-v5/
```

> Katalog nazywa się `05-v5/`, ponieważ główny katalog repozytorium ma już nazwę `05` i nie można utworzyć w nim drugiego folderu o tej samej nazwie.

## Założenie

PIKO 05 to przykładowa strona studia animacji komputerowej. Wykorzystuje cztery autorskie obrazy generowane AI oraz efekty CSS, aby pokazać jednego spójnego bohatera w różnych sytuacjach:

1. **Start** — Piko pracuje przy komputerze;
2. **Bieg** — Piko porusza się przez kolorowy cyfrowy tunel;
3. **Budowa** — Piko układa panele interfejsu w przestrzeni;
4. **Sen** — Piko odpoczywa pod cyfrową zorzą.

## Zastosowane efekty

- siatka uruchomienia i świetlny skan;
- pulsujący punkt statusu;
- ślady prędkości;
- powolny ruch kamery po obrazie;
- dwie niezależne orbity;
- unoszące się karty;
- płynące wstęgi zorzy;
- migoczące iskry;
- przejścia sekcji przy przewijaniu;
- indywidualne przyciski ponownego odtworzenia sceny;
- odtwarzanie całej sekwencji w nagłówku.

Menu boczne wybiera scenę i odpowiadającą jej paletę. Wybór sceny oraz pauza ruchu są zapisywane lokalnie w przeglądarce. Strona szanuje ustawienie `prefers-reduced-motion`.

### Tryb ruchu

Przy pierwszej wizycie lekki test płynności proponuje profil efektów: **Prosta**, **Średnia** lub **Wydajna**. Pod uwagę brane są m.in. preferencja ograniczenia ruchu, oszczędzanie danych, podstawowe dane przeglądarki i krótki pomiar klatek — jest to tylko sugestia, nie blokada. Użytkownik może zawsze wybrać dowolny profil oraz zmienić go później pływającym przyciskiem **TRYB RUCHU**. Wybór jest zapisywany lokalnie osobno dla tej strony.

## Obrazy

Pliki w `assets/` są wygenerowanymi na potrzeby demonstracji ilustracjami AI. Przedstawiają autorską postać Piko. Nie są zdjęciami stockowymi ani materiałami pobranymi z zewnętrznych stron.

## Pliki

```text
05-v5/
├── assets/
│   ├── scene-01.jpg
│   ├── scene-02.jpg
│   ├── scene-03.jpg
│   └── scene-04.jpg
├── index.html
├── styles.css
├── app.js
├── motion-profile.js
└── README.md
```
