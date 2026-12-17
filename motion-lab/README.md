# Motion Lab — strona demonstracyjna

Autorska, statyczna strona demonstracyjna dostępna po publikacji pod:

```text
https://adrianmikigo-cloud.github.io/05/motion-lab/
```

## Cel

Projekt jest prezentacją kierunku interfejsu inspirowanego współczesnymi technologicznymi landing page'ami. Nie kopiuje nazwy, tekstów, kodu, logo, obrazów ani zasobów zewnętrznej strony referencyjnej.

## Użyte efekty

- **Poświata kursora** — łagodne światło za wskaźnikiem na urządzeniach z precyzyjnym kursorem.
- **Wizualizacja sygnału** — CSS-owa siatka perspektywiczna, okręgi, połączenia i karty; reaguje na przesunięcie kursora.
- **Animowane połączenia i pulsujące punkty** — budują wrażenie przepływu między elementami.
- **Ticker** — płynnie przesuwający się pasek z cechami demonstracji.
- **Ujawnianie sekcji przy przewijaniu** — `IntersectionObserver` dodaje klasę animującą widoczne elementy.
- **Delikatny efekt 3D kart** — reakcja na położenie kursora w obrębie karty.
- **Animowane liczniki** — uruchamiają się dopiero po wejściu do sekcji podsumowania.
- **Przycisk „Pauza ruchu”** — umożliwia zatrzymanie animacji bez przeładowywania strony.
- **Tryb ograniczonego ruchu** — strona respektuje ustawienie `prefers-reduced-motion` przeglądarki.

## Technologia

- `index.html` — semantyczna struktura strony,
- `styles.css` — układ, responsywność, efekty CSS i animacje,
- `app.js` — mikrointerakcje, obserwacja przewijania i sterowanie ruchem.

Nie używa frameworków, bibliotek, fontów z CDN, obrazów ani zewnętrznych assetów. Nadaje się do publikacji jako zwykła strona statyczna GitHub Pages.
