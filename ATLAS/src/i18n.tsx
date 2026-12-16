import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

// Dwujęzyczny interfejs: PL (domyślny) / EN. Katalog danych trzyma pola `pl`/`en`.
export type Lang = "pl" | "en";

/** Tekst dwujęzyczny (dane: nazwy części, materiałów, kategorii). */
export interface L10n {
  pl: string;
  en: string;
}

/** Zwraca pole wg bieżącego języka. */
export function tr(v: L10n, lang: Lang): string {
  return lang === "pl" ? v.pl : v.en;
}

const pl = {
  brand: "AUDI ATLAS",
  appSubtitle: "Interaktywny atlas 3D Audi R8",
  partsButton: "☰ Części",
  toDark: "Przełącz na tryb nocny",
  toLight: "Przełącz na tryb dzienny",
  themeLight: "☀️ Dzień",
  themeDark: "🌙 Noc",
  toEn: "Switch to English",
  toPl: "Przełącz na polski",
  loadingModel: "Wczytywanie modelu…",
  loadingHint: "Model GLB (Draco) — pierwsze wczytanie chwilę trwa",
  loadFailed: "Nie udało się wczytać modelu",
  loadRetry: "Spróbuj ponownie",
  webglMissing: "Twoja przeglądarka nie obsługuje WebGL 2 — atlas 3D nie może zostać wyświetlony.",
  explode: "Rozkładanka",
  explodeHint: "Rozsuwa 94 części w przestrzeni",
  explodeAria: "Stopień rozłożenia części",
  collapse: "Złóż auto",
  closePanel: "Zamknij panel",
  vehicle: "Samochód",
  loadingPct: "Wczytywanie {pct}%",
  partsCount: "{n} części · {tris} trójkątów",
  searchPlaceholder: "Szukaj części…",
  noMatch: "Brak pasujących części",
  searchResults: "{n} pasujących części",
  showGroup: "Pokaż grupę",
  hideGroup: "Ukryj grupę",
  showPart: "Pokaż część",
  hidePart: "Ukryj część",
  hiddenPart: "Ukryta",
  footerHelp:
    "Kliknij część, aby ją wybrać · prawy przycisk ukrywa · przeciągnij, aby obrócić · suwak u dołu rozkłada auto",
  closeDetail: "Zamknij szczegóły",
  tris: "Trójkąty",
  verts: "Wierzchołki",
  material: "Materiał",
  category: "Kategoria",
  nodeName: "Węzeł modelu",
  source: "Źródło: {credit} · {license}",
  isolateOn: "Wyłącz izolację",
  isolateOff: "Pokaż tylko tę część",
  noPart: "Nie wybrano części",
  noPartHint: "Kliknij dowolną część w widoku 3D albo skorzystaj z wyszukiwania po lewej.",
  tabs: "Zakładki",
  tabParts: "Części",
  tabEffects: "Efekty",
  tabPaint: "Lakier",
  paint: "Lakier",
  xray: "Prześwietlenie (X-ray)",
  xrayHint: "Nadwozie staje się szkłem — widać silnik i hamulce",
  wireframe: "Siatka (wireframe)",
  wireframeHint: "Pokaż trójkąty geometrii",
  labels: "Etykiety",
  labelsHint: "Nazwy kluczowych części na modelu",
  autoRotate: "Obrót kamery",
  autoRotateHint: "Kamera krąży wokół auta",
  turntable: "Obrót sceny (turntable)",
  turntableHint: "Auto obraca się na obrotnicy",
  showcase: "Pokaz automatyczny",
  showcaseHint: "Kamera i efekty krążą po scenie — kliknij, aby zatrzymać",
  bloom: "Poświata (bloom)",
  bloomHint: "Świecenie lamp i lakieru",
  matcap: "Matcap (glina)",
  matcapHint: "Rzeźbiarska glina zamiast lakieru",
  matcapClay: "Glina",
  matcapGraphite: "Grafit",
  matcapIce: "Lód",
  studio: "Studio",
  studioHint: "Tło, podłoga i światło",
  studioDay: "Dzień",
  studioNight: "Noc",
  studioNeon: "Neon",
  studioMono: "Mono",
  envIntensity: "Siła odbić",
  ghostOpacity: "Przezroczystość nadwozia",
  ghostAria: "Krycie bryły po prześwietleniu",
  paintTitle: "Lakier nadwozia",
  paintHint: "Zmienia kolor 15 paneli karoserii (materiał body).",
  paintOriginal: "Oryginał",
  paintCustom: "Własny kolor",
  paintPresets: "Gotowe lakiery",
  paintFinish: "Wykończenie",
  paintGloss: "Połysk",
  paintMatte: "Mat",
  paintCaliper: "Kolor zacisków",
  views: "Widoki kamer",
  view34: "3/4 przód",
  viewSide: "Profil",
  viewRear: "3/4 tył",
  viewTop: "Z góry",
  viewFront: "Przód",
  viewBack: "Tył",
  viewLow: "Nisko",
  viewCabin: "Wnętrze",
  fitView: "Wyśrodkuj",
  resetAll: "Reset",
  exportPng: "Zapisz PNG",
  allCategories: "Wszystkie",
  sortCategory: "Kategorie",
  sortSize: "Najcięższe",
  sortName: "Nazwa",
  focusPart: "Przybliż",
  attribution: "Model 3D: „Audi R8” by wallon · CC BY 4.0 (Sketchfab)",
  builtAt: "Kompilacja {time} · {sha}",
  hudExplode: "Rozkładanka {pct}%",
  hudXray: "X-ray",
  hudWire: "Siatka",
  hudMatcap: "Matcap",
  hudBloom: "Bloom",
  hudShowcase: "Pokaz",
  keysHint: "Skróty: E rozkładanka · X X-ray · W siatka · L etykiety · Esc zamknij",
  counted: "Widoczne: {n} / {all}",
  showAll: "Pokaż wszystkie",
  onlyHide: "Ukryj grupę",
} as const;

type Key = keyof typeof pl;

const en: Record<Key, string> = {
  brand: "AUDI ATLAS",
  appSubtitle: "Interactive Audi R8 3D atlas",
  partsButton: "☰ Parts",
  toDark: "Switch to dark mode",
  toLight: "Switch to light mode",
  themeLight: "☀️ Day",
  themeDark: "🌙 Night",
  toEn: "Switch to English",
  toPl: "Switch to Polish",
  loadingModel: "Loading model…",
  loadingHint: "GLB model (Draco) — the first load takes a moment",
  loadFailed: "Failed to load the model",
  loadRetry: "Try again",
  webglMissing: "Your browser does not support WebGL 2 — the 3D atlas cannot be shown.",
  explode: "Explode",
  explodeHint: "Spreads the 94 parts out in space",
  explodeAria: "Explosion level",
  collapse: "Collapse car",
  closePanel: "Close panel",
  vehicle: "Car",
  loadingPct: "Loading {pct}%",
  partsCount: "{n} parts · {tris} triangles",
  searchPlaceholder: "Search parts…",
  noMatch: "No matching parts",
  searchResults: "{n} matching parts",
  showGroup: "Show group",
  hideGroup: "Hide group",
  showPart: "Show part",
  hidePart: "Hide part",
  hiddenPart: "Hidden",
  footerHelp:
    "Click a part to select it · right-click hides it · drag to rotate · the bottom slider explodes the car",
  closeDetail: "Close details",
  tris: "Triangles",
  verts: "Vertices",
  material: "Material",
  category: "Category",
  nodeName: "Model node",
  source: "Source: {credit} · {license}",
  isolateOn: "Exit isolation",
  isolateOff: "Show only this part",
  noPart: "No part selected",
  noPartHint: "Click any part in the 3D view or use the search on the left.",
  tabs: "Tabs",
  tabParts: "Parts",
  tabEffects: "Effects",
  tabPaint: "Paint",
  paint: "Paint",
  xray: "X-ray",
  xrayHint: "The body turns to glass — engine and brakes show through",
  wireframe: "Wireframe",
  wireframeHint: "Show the geometry triangles",
  labels: "Labels",
  labelsHint: "Names of key parts on the model",
  autoRotate: "Camera orbit",
  autoRotateHint: "The camera circles around the car",
  turntable: "Turntable spin",
  turntableHint: "The car spins on a turntable",
  showcase: "Auto showcase",
  showcaseHint: "Camera and effects tour the stage — click to stop",
  bloom: "Bloom glow",
  bloomHint: "Lights and paint glow",
  matcap: "Matcap (clay)",
  matcapHint: "Sculptor's clay instead of paint",
  matcapClay: "Clay",
  matcapGraphite: "Graphite",
  matcapIce: "Ice",
  studio: "Studio",
  studioHint: "Background, floor and lights",
  studioDay: "Day",
  studioNight: "Night",
  studioNeon: "Neon",
  studioMono: "Mono",
  envIntensity: "Reflection strength",
  ghostOpacity: "Body transparency",
  ghostAria: "Body opacity in X-ray",
  paintTitle: "Body paint",
  paintHint: "Recolours 15 body panels (body material).",
  paintOriginal: "Original",
  paintCustom: "Custom colour",
  paintPresets: "Paint presets",
  paintFinish: "Finish",
  paintGloss: "Gloss",
  paintMatte: "Matte",
  paintCaliper: "Caliper colour",
  views: "Camera views",
  view34: "3/4 front",
  viewSide: "Side",
  viewRear: "3/4 rear",
  viewTop: "Top",
  viewFront: "Front",
  viewBack: "Rear",
  viewLow: "Low",
  viewCabin: "Cabin",
  fitView: "Center",
  resetAll: "Reset",
  exportPng: "Save PNG",
  allCategories: "All",
  sortCategory: "Category",
  sortSize: "Heaviest",
  sortName: "Name",
  focusPart: "Zoom to",
  attribution: "3D model: “Audi R8” by wallon · CC BY 4.0 (Sketchfab)",
  builtAt: "Build {time} · {sha}",
  hudExplode: "Explode {pct}%",
  hudXray: "X-ray",
  hudWire: "Wireframe",
  hudMatcap: "Matcap",
  hudBloom: "Bloom",
  hudShowcase: "Showcase",
  keysHint: "Keys: E explode · X X-ray · W wireframe · L labels · Esc close",
  counted: "Visible: {n} / {all}",
  showAll: "Show all",
  onlyHide: "Hide group",
};

const DICT: Record<Lang, Record<Key, string>> = { pl, en };

const STORAGE_KEY = "audi-atlas-lang";

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "pl" || saved === "en") return saved;
  } catch {
    // brak dostępu do localStorage — zostaje domyślny polski
  }
  const nav = typeof navigator !== "undefined" ? navigator.language.toLowerCase() : "pl";
  return nav.startsWith("en") ? "en" : "pl";
}

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  /** Tekst UI; placeholdery {x} podstawiane z params. */
  t: (key: Key, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(detectLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === "pl"
        ? "AUDI ATLAS — atlas 3D Audi R8 (rozkładanka, lakier, X-ray)"
        : "AUDI ATLAS — Audi R8 3D atlas (exploded view, paint, X-ray)";
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignorujemy błąd zapisu
    }
  }, [lang]);

  const value = useMemo<I18n>(
    () => ({
      lang,
      setLang,
      toggleLang: () => setLang((l) => (l === "pl" ? "en" : "pl")),
      t(key, params) {
        let s: string = DICT[lang][key];
        if (params) {
          for (const [k, v] of Object.entries(params)) {
            s = s.split(`{${k}}`).join(String(v));
          }
        }
        return s;
      },
    }),
    [lang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n musi być użyte wewnątrz I18nProvider");
  return ctx;
}
