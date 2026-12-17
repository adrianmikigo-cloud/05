# KOLOR 02 — wielokolorowa strona demonstracyjna

Statyczna, autorska strona demonstracyjna opublikowana po wdrożeniu pod adresem:

```text
https://adrianmikigo-cloud.github.io/05/02/
```

## Podstrony

| Plik | Tytuł | Kolor i efekt |
| --- | --- | --- |
| `index.html` | Światło | Koralowo-morelowa scena z obracającymi się promieniami. |
| `flow.html` | Przepływ | Błękitna kompozycja z pływającymi, półprzezroczystymi formami i falami SVG. |
| `bloom.html` | Rozkwit | Różowo-fioletowa scena z pulsującymi płatkami. |
| `prism.html` | Pryzmat | Granatowe tło i pryzmat rozszczepiający światło na kolorowe promienie. |

## Zastosowane rozwiązania

- oddzielna paleta, scena i styl dla każdej podstrony;
- krótkie przenikanie koloru przy przejściu między stronami;
- wejście sekcji podczas przewijania przy użyciu `IntersectionObserver`;
- ustawienie **Wstrzymaj ruch / Wznów ruch**, zapamiętywane lokalnie w przeglądarce;
- respektowanie systemowej preferencji `prefers-reduced-motion`;
- responsywne menu na telefonach;
- brak frameworków, bibliotek, CDN-ów, obrazów i zewnętrznych fontów.

## Pliki

```text
02/
├── index.html
├── flow.html
├── bloom.html
├── prism.html
├── styles.css
├── app.js
└── README.md
```

Projekt jest publikowany jako katalog statyczny przez istniejący workflow GitHub Pages.
