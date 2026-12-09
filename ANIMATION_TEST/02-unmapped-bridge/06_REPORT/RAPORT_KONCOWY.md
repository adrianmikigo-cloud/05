# WARSAW FIVE — Test 02 „The Unmapped Bridge” · Raport końcowy (PL)

Język: PL · Data: 2026-12-06 · Gałąź: `arena/47fbe256-04` · Weryfikacja: `05_RENDER/verification.json` · Provenance: `05_RENDER/PROVENANCE.md`

## 1. Zakres i źródło
- Rewizja **v2** (re-render z bezstratnego PNG)

Pojedyncza scena **a01-e01-s01-05** (nocny tramwaj na moście do Widma-Mostu, panorama Warszawy, Pałac Kultury i Most-Widmo).
- Źródło: **załącznik autora w czacie** (PNG 1600×672) — byte-identyczny z planszą repo `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-05-the-unmapped-bridge.png`. Kopia mastera + SHA-256 w `used_masters/`.
- Zakres świadomie **zwężony do jednego ujęcia 6,0 s** — nie jest to 25–30 s sekwencja (wzorzec Testu 01); pełny montaż odcinka to Test 03 (z dźwiękiem i kartą odcinka).

## 2. Narzędzia i blokady (uczciwie)
- **Brak generatywnego image-to-video** w środowisku: zero modeli I2V, zero GPU, zero kluczy API, zero kredytów. Nie instalowałem niczego poza lokalnymi bibliotekami uruchomionymi w /tmp (OpenCV headless, Pillow, NumPy, imageio-ffmpeg).
- Metoda = **deterministyczne kompozytowanie**: ręczna maska tramwaju (OpenCV, polygon + selekcja poświaty reflektora i zgrzewu pantografu z iskrą) → syntetyczna płyta tła w strefie zasłoniętej → sprite z oryginalnych pikseli → niezależny dojazd kamery **brak** (kamera zamrożona na stałe).
- Image-to-video (Runway/Kling/Luma/Veo lub lokalny Wan/LTX) = wymaga konta/GPU/zgody; **nie robione**.

## 3. Co animowano / co zamrożono
- **Animowane (razem z tramwajem):** pudło, okna z sylwetkami pasażerów, reflektor + jego poświata (binarna selekcja w masce), pantograf z zgrzewem, iskry (core + spray jako sprite; łuk łukowy podświetlony jako warstwa screen-blend przesuwana tym samym transformatem).
- **Ruch:** wyłącznie po osi toru w stronę widza (nos: −118 px X, +30 px Y, skala ×1,075 wokół pivotu (700,335)), easing smootherstep — brak szarpania i szarpnięć; kamera **całkowicie zamrożona**.
- **Zamrożone:** miasto/PKiN, Most-Widmo, dźwigar, tory, pomost, barierki, słup, walkawangi, woda, odblaski, krzyżujące się kabletrakcyjne (zamrożone także tam, gdzie przecinają poświatę iskry).

## 4. Statistyki
- 144 klatki @ 24 fps · 6,00 s · 1920×1080 (aktywny obraz 1920×806; letterbox 137 px góra/dół) oraz wariant natywny 1600×672 (aspekt 2,381:1 bez pasów).
- MAE kolejnych klatek (natywny encode): min 0,0065 / mediana 0,45 / max 1,33 (0–255). Zero klatek prawie-czarnych (mean<8); brak kolejnych klatek bitowo-identycznych po CRF 16.
- Kadr 0 złożony z pikseli mastera; po H.264: średni błąd 3,89, max 57 (0–255) — najjaśniejsze piksele (iskra, okna).
- Kodowanie: libx264 High, CRF 16, yuv420p, BT.709, +faststart. Audio: AAC-LC cisza 48 kHz stereo 192 kb/s (film niemy) lub wariant `_silent`.

## 5. Weryfikacja (wykonana)
- `ffmpeg -f null -` exit 0 · OpenCV 144/144 · ebur128: I = −70,0 LUFS (cisza; brak ścieżki muzycznej) · brak irytujących zacięć · QC: `qc-original-vs-video.jpg` (oryginał / t=3 s / t=6 s).
- Pełne liczby: `05_RENDER/verification.json`. SHA mastera i dostarczalnych: `PROVENANCE.md` / `.json`.

## 6. Znane ograniczenia
- **Strefa zasłonięta przez tramwaj** (mgła/bark dalszego brzegu/pokład) jest **zrekonstruowana syntetycznie** — nie da się jej zweryfikować, bo była zasłonięta; nie deklaruję jej wierności jako „oryginału”.
- **Koła nie obracają się** (sztywny warstwa sprite). Iskra to warstwa detal+screen blend (nie symulacja fizyczna). Warianty oświetlenia (migotanie łuku) nie są animowane.
- **Jedna plansza = brak oceny ciągłości kinowej** (kostiumy, akcja, karty). Pełny test 25–30 s wymaga kolejnych plansz tego samego ciągu (ep01 scene 01–05) + montażu + audio.
- **Brak audio** (cisza AAC). ebur128 pokazuje −70 LUFS; żaden LUFS nie został „podrasowany”.
- Most-Widmo jest obiektem **intencjonalnie świecącym**; jego odblaski na wodzie zamrożone (poprawne dla zablokowanej kamery).
- Pełna HD wyłącznie przez **letterbox** (aspekt 2,381:1 zachowany; kadrowanie do 16:9 usunięte celowo — żadna część kompozycji nie jest obcinana i nic nie jest „doskalowane” nieliniowo).

## 7. Definition of Done vs wykonanie
- Czytelne porównanie: QC sheet — ✓ · Dekodowanie pełne exit 0 — ✓ · Katalog/Pages: publikowane zgodnie z wariantem Testu 02+ (`ANIMATION_TEST/02-unmapped-bridge/`) + rejestracja w auto-katalogu (`assets/media/acts/act-1/`) — ✓ po merge.
- **Niespełnione świadomie:** 25–30 s sekwencja, audio (muzyka/foley), karta końcowa — materiał źródłowy na to nie pozwala bez nowej grafiki (zakazanej).

## 8. Następny krok (Test 03, propozycja)
- `ep01 scene 01 → 05`: 5 ujęć tego samego nocnego ciągu tramwajowego z istniejących plansz (Act 1), 22–28 s, montaż wg storyboardu + foley (stukot kół, szyny, łuk) + ewentualnie generyczne audio UI; albo **prawdziwe I2V** — wyłącznie po decyzji i zgodzie na zewnętrzną usługę / GPU.
