# GALERIA GRAFIK — wszystkie grafiki z repozytorium

Jeden indeks **524 grafik** z pięciu projektów: FRIGHT WORLD, REKSIO PROMS,
XDZAPER, ONE LOVE ORCHESTRA i FIVE VOICES.

- siatka z miniaturami 480 px (WebP, `loading="lazy"`)
- podgląd 1600 px w lightboxie (strzałki ← →, Esc)
- każda karta linkuje do **oryginału** w pełnej rozdzielczości + `pobierz`
- filtry po projekcie, filtr wektorów SVG i wyszukiwarka po nazwie
- `manifest.json` — pełna lista z rozmiarem, wymiarami i ścieżką

## Regeneracja

```bash
node scripts/build-gallery.mjs           # dodaje brakujące miniatury
node scripts/build-gallery.mjs --clean   # przebudowuje wszystkie
```

Skrypt skanuje repo i pomija tylko: `node_modules`, build-y (`dist`, `out`),
robocze źródła `_src*` (203 MB zdjęć wejściowych), pycache oraz wygenerowane
duplikaty miniatur (`FrightWorld/media/thumbs`, `FrightWorld/media/web`).

Miniatury i podglądy są commitowane, więc GitHub Pages nie musi nic renderować —
publikacja to zwykłe `cp -R`.
