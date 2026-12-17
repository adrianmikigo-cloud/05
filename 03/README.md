# RUCH 03 — atlas 10 efektów

Autorska, statyczna strona demonstracyjna publikowana pod adresem:

```text
https://adrianmikigo-cloud.github.io/05/03/
```

## Pięć podstron, dziesięć efektów

| Podstrona | Kolor przewodni | Efekt 1 | Efekt 2 |
| --- | --- | --- | --- |
| `index.html` — Kometa | granat i limonka | kometa na orbicie | ślad cząstek / migające gwiazdy |
| `ripple.html` — Kręgi | turkus i mięta | rozszerzające się pierścienie | przesuwająca się ścieżka SVG |
| `mosaic.html` — Mozaika | żółć, błękit i koral | sekwencyjna zmiana kafelków | przesuwające się warstwy papieru |
| `aurora.html` — Aurora | morski granat i zieleń | płynące pasma gradientu | migające iskry |
| `kinetic.html` — Kinetyka | koral i pomarańcz | morfująca forma | przesuwająca się typografia |

W sumie atlas przedstawia **10 odrębnych efektów ruchu**. Dodatkowo każda zmiana podstrony jest przykrywana krótkim przejściem koloru, a sekcje ujawniają się przy przewijaniu.

## Sterowanie ruchem

Każda strona ma przycisk **Pauza ruchu / Wznów ruch**. Wybór jest zapamiętywany lokalnie w przeglądarce. Strona respektuje też systemową preferencję `prefers-reduced-motion`.

## Technologia

- zwykły HTML, CSS i JavaScript;
- brak frameworków, bibliotek, CDN-ów, obrazów i zewnętrznych fontów;
- responsywne menu dla telefonów;
- animacje CSS oraz `IntersectionObserver` dla wejść zawartości.

## Naprawa w katalogu 02

W tym samym wdrożeniu poprawiono scenę **Pryzmat** w `02/prism.html`: dodano animację pulsującego pryzmatu, niezależny ruch trzech rozszczepionych promieni oraz przesuwanie siatki tła.
