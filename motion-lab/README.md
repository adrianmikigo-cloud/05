# NEXUS — demonstracja 8 layoutów

Autorska, statyczna strona demonstracyjna opublikowana pod adresem:

```text
https://adrianmikigo-cloud.github.io/05/motion-lab/
```

## Założenie

Projekt korzysta z ogólnego kierunku współczesnego technologicznego landing page: ciemna scena, wyrazista typografia, cienkie połączenia, przestrzeń i subtelne interakcje. Nie wykorzystuje kodu, nazwy, logo, tekstów, obrazów ani innych zasobów strony referencyjnej.

## Osiem layoutów

Layout wybiera się z menu bocznego. Wybór zapisuje się lokalnie w przeglądarce (`localStorage`), więc przy kolejnym otwarciu strony zostaje aktywny ostatnio wybrany widok.

1. **Scena** — perspektywiczny plan, obiekty i wspólna siatka.
2. **Orbita** — elementy rozmieszczone wokół centralnego punktu.
3. **Siatka** — struktura modułowa i geometryczny porządek.
4. **Podział** — dwie kontrastujące strefy: treść i scena.
5. **Szyna** — poziomy kierunek oraz kolejne punkty procesu.
6. **Warstwy** — nakładające się płaszczyzny i widoczna głębia.
7. **Sygnał** — mocniejsze impulsy, linie i ruch połączeń.
8. **Minimum** — ograniczona liczba elementów i skupienie na jednym punkcie.

## Użyte efekty

- responsywne menu boczne z ośmioma wariantami;
- scena CSS z siatką perspektywiczną, orbitami, kartami i animowanymi połączeniami;
- poświata reagująca na pozycję kursora;
- subtelne pochylenie sceny myszką;
- płynne ujawnianie treści podczas przewijania przy użyciu `IntersectionObserver`;
- animowany pasek z cechami demonstracji;
- liczniki aktywowane po przewinięciu do sekcji podsumowania;
- przycisk zatrzymywania oraz wznawiania animacji;
- respektowanie systemowego ustawienia `prefers-reduced-motion`.

## Pliki

```text
motion-lab/
├── index.html   # struktura i treść
├── styles.css   # osiem wariantów layoutu, ruch i responsywność
├── app.js       # wybór layoutów i mikrointerakcje
└── README.md    # opis projektu
```

Projekt nie używa frameworków, bibliotek, CDN-ów, obrazów ani zewnętrznych fontów. Jest publikowany przez istniejący workflow GitHub Pages jako zwykła strona statyczna.
