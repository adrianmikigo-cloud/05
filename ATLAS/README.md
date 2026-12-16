# AUDI ATLAS — interaktywny atlas 3D Audi R8

Statyczna aplikacja (React 19 + Three.js 0.159 + Vite 8 + Tailwind 4) publikowana pod
`https://adrianmikigo-cloud.github.io/05/ATLAS/`. Model: **Audi R8** (wallon, Sketchfab, CC BY 4.0),
94 osobne części, 152 700 trójkątów, 14 materiałów, kompresja Draco (dekoder lokalnie w `public/draco/`).

## Co potrafi

| Efekt | Jak działa |
|---|---|
| **Rozkładanka** | suwak 0–100 % rozsuwa 94 części wzdłuż kierunków liczonym od środka auta; płynne tłumienie w pętli |
| **Lakier** | re-tint materiału `body` (15 paneli) — paleta 12 lakierów + własny kolor + połysk/mat (clearcoat); kolor zacisków |
| **X-ray** | nadwozie, szyby, osłony i czarne detale przechodzą w szklany `MeshPhysicalMaterial`; przezroczystość regulowana |
| **Siatka** | podgląd trójkątów (materiał `wireframe`) |
| **Etykiety 3D** | 24 kluczowe części z nazwami PL/EN rzutowanymi na ekran (DOM nad kanwą, klik = wybór) |
| **Matcap** | glina / grafit / lód — proceduralne tekstury matcap (canvas), bez plików zewnętrznych |
| **Studia** | Dzień / Noc / Neon / Mono: tło, mgła, światła, podłoga, siatka, cień kontaktowy (shader), odbicie (Reflector) |
| **Poświata** | `UnrealBloomPass` w studiach nocnych i przy X-ray |
| **Obrys zaznaczenia** | `OutlinePass` wokół wybranej części + emisja |
| **Pokaz automatyczny** | pętla 10 ujęć: widoki, rozkładanka, X-ray, siatka, matcap, obrót kamery |
| **Widoki kamer** | 3/4 przód, profil, 3/4 tył, góra, przód, tył, nisko, wnętrze + wyśrodkuj (płynne przeloty) |
| **Wyszukiwarka / filtry** | 94 części po kategorii i materiale, ukrywanie, izolacja, przybliżenie, prawy przycisk = ukryj/pokaż |
| **Eksport PNG** | zrzut kanwy z aktualnym efektem |

Skróty: `E` rozkładanka, `X` X-ray, `W` siatka, `M` matcap, `L` etykiety, `P` lakier, `Spacja` pokaz, `Esc` zamknij.
Język PL/EN i motyw jasny/ciemny zapisywane w `localStorage`.

## Pipeline obrazu

`RenderPass → OutlinePass → UnrealBloomPass → OutputPass` w `EffectComposer`
(`src/three/glow.ts`), bufor HDR `HalfFloatType` z 4× MSAA; `ACESFilmicToneMapping`.
Otoczenie PBR: `RoomEnvironment` → `PMREMGenerator` (lokalnie, bez zasobów z sieci).

## Struktura

```
ATLAS/
  public/models/audi-r8.glb     # model (983 kB, Draco)
  public/draco/                 # dekoder Draco (wasm + wrapper + js) + LICENSE-three.txt
  public/data/manifest.json     # generowany: 94 części, AABB, materiały, trójkąty
  scripts/extract-manifest.mjs  # GLB → manifest.json (bez zależności)
  scripts/verify-model.mjs      # CI: spójność modelu, manifestu, dekodera, kodu i tabeli nazw
  scripts/inspect-glb.mjs       # inspekcja struktury GLB
  src/data/names.ts             # 94 nazwy PL/EN + kategorie + materiały + etykiety (generowane ręcznie, pilnowane testem)
  src/three/glow.ts             # EffectComposer, OutlinePass, UnrealBloomPass, OutputPass
  src/three/scene.ts            # GlbCarScene: ładowanie, normalizacja, efekty, kamera, etykiety, interakcja
  src/components/Sidebar.tsx    # zakładki: Części / Efekty / Lakier
  src/App.tsx                   # stan, synchronizacja stan → scena, HUD, skróty
  src/i18n.tsx                  # PL/EN
  src/styles.css                # zmienne motywu + komponenty (Tailwind 4)
  docs/ref/                     # render.mjs + truth.json — narzędzia i pomiary użyte do identyfikacji części
```

## Polecenia

```bash
npm install
npm run dev        # http://localhost:3018
npm run build      # prebuild → manifest, vite build → dist/
npm run verify     # node scripts/verify-model.mjs
npm run typecheck  # tsc --noEmit
npm run inspect -- public/models/audi-r8.glb
```

W CI (`pages.yml`) build leci z `BASE=/05/ATLAS/`, artefakt trafia do `.pages-out/ATLAS/`,
a test `node tests/atlas.mjs` w katalogu głównym sprawdza manifest, nazwy i źródła efektów.

## Atrybucja

Model 3D: **„Audi R8” by wallon** — <https://sketchfab.com/3d-models/audi-r8-e17e438f076f4427a58d93aa779edaed> —
licencja **CC Attribution 4.0** (atrybucja w stopce UI, w `README.md` i w `copyright` manifestu).
Dekoder Draco: Google / Draco authors, licencja w `public/draco/LICENSE-three.txt`.
