# KINEMATIC STUDIO 13 — fullscreen z prostymi napisami

`13/` to pełnoekranowy pokaz komedii z dziesięcioma odrębnymi ilustracjami dopasowanymi do kolejnych kwestii lektora i prostymi napisami filmowymi.

## Dziesięć unikalnych kadrów

Każda z dziesięciu kwestii ma własną ilustrację panoramiczną: śniadanie, obietnicę, mrugający przycisk, rogaliki z konfetti, klaszczącą lampę, poszukiwanie stopu, taniec, balonik, niespodziankę i finałową zasadę. Grafiki zachowują wspólny styl plastelinowej animacji poklatkowej.

## Zwykła czcionka filmowa

Napisy używają wyłącznie lokalnego, systemowego stosu:

```text
Arial → Helvetica → sans-serif
```

To zwykły, uniwersalny krój znany z czytelnych napisów filmowych. Tekst jest biały, lekko podniesiony nad dolną krawędź kadru i ma normalną grubość. Zwiększyłem jego rozmiar na dużych ekranach i telefonach; pojedynczy, delikatny cień pomaga czytać napisy na jasnych scenach. Nie ma obrysu, efektu rozciągnięcia, panelu, ramki ani dekoracyjnych warstw.

## Odtwarzanie

Po wyborze profilu ruchu i kliknięciu startu pokaz przechodzi do pełnego ekranu. W trakcie widoczne są wyłącznie animacja oraz aktualna kwestia lektora. Następny z dziesięciu kadrów pojawia się dopiero po pełnym zakończeniu kwestii i krótkiej pauzie na puentę.

## Technologia

Czyste HTML, CSS i JavaScript. Wszystkie obrazy oraz dziesięć plików audio znajdują się lokalnie w `13/assets/`. Bez backendu, CDN, płatnych API i kluczy.

## Film MP4 Full HD

Do projektu dołączony jest powtarzalny renderer `render_video.py`. Składa on te same lokalne obrazy, dziesięć nagrań lektora, 700-milisekundowe pauzy, proste napisy sans-serif i powolny ruch kamery w jeden plik **1920 × 1080 MP4**.

```bash
python3 -m venv .render-venv
.render-venv/bin/pip install -r 13/video-requirements.txt
.render-venv/bin/python 13/render_video.py
```

Gotowy plik pojawia się lokalnie jako `13/output/kinematic-studio-13-full-hd.mp4`. Folder wyjściowy jest celowo ignorowany przez Git, ponieważ zawiera wygenerowane wideo.

## Publikacja strony

```text
https://adrianmikigo-cloud.github.io/05/13/
```
