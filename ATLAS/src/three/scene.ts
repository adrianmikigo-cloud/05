// Scena 3D Audi R8: ładowanie GLB (Draco), rozkładanka, X-ray, siatka, etykiety,
// lakier, matcap, studia świetlne, obrys zaznaczenia, poświata i pokaz automatyczny.
//
// Cały stan wizualny trzymany jest w obiekcie `ViewState`, a `update()` tylko go
// zapamiętuje — płynne przejścia (amount, xrayMix, wireMix, matcapMix, kolor
// lakieru, kamera) liczone są w pętli `animate()` z tłumieniem wykładniczym.
//
// Pipeline obrazu: RenderPass → OutlinePass (obrys zaznaczenia) → UnrealBloomPass
// (poświata w studiach nocnych) → OutputPass (ACES + sRGB) — patrz ./glow.ts,
// gdzie żyje EffectComposer, OutlinePass, OutputPass i UnrealBloomPass.
import * as T from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { LABEL_PICKS, MATERIALS, NODES } from "../data/names";
import { createPostStage, type PostStage } from "./glow";

export type Studio = "day" | "night" | "neon" | "mono";
export type MatcapKind = "clay" | "graphite" | "ice";
export type ViewName = "34f" | "side" | "34r" | "top" | "front" | "back" | "low" | "cabin";

export interface PartInfo {
  id: string;
  /** Surowa nazwa węzła z GLB (klucz w manifeście i w tabeli NODES). */
  node: string;
  mesh: T.Mesh;
  category: string;
  material: string;
  tris: number;
  verts: number;
  /** Pozycja spoczynkowa (po normalizacji). */
  base: T.Vector3;
  size: T.Vector3;
  center: T.Vector3;
  /** Kierunek rozkładania (jednostkowy) i indywidualny mnożnik odległości. */
  dir: T.Vector3;
  boost: number;
}

export interface ModelStats {
  parts: number;
  tris: number;
  verts: number;
}

export interface ViewState {
  selected: string | null;
  hidden: Set<string>;
  isolate: boolean;
  explode: number;
  xray: boolean;
  wireframe: boolean;
  labels: boolean;
  showcase: boolean;
  matcap: boolean;
  matcapKind: MatcapKind;
  studio: Studio;
  envIntensity: number;
  autoRotate: boolean;
  turntable: boolean;
  paint: string;
  paintFinish: "gloss" | "matte";
  caliper: string | null;
  ghostOpacity: number;
}

export interface SceneCallbacks {
  onLoaded(parts: PartInfo[], stats: ModelStats): void;
  onProgress(ratio: number): void;
  onError(err: unknown): void;
  onSelect(id: string | null): void;
  onLabelClick?(id: string): void;
}

/** Nazwy zdarzeń okna wysyłane z wnętrza sceny do UI (React). */
export const EVT_SHOWCASE_STATE = "atlas:showcase-state";
export const EVT_SHOWCASE_END = "atlas:showcase-end";
export const EVT_TOGGLE_PART = "atlas:toggle-part";

const EXPLODE_DIST = 2.35;
const TARGET_SIZE = 4.6;
const FLOOR_Y = 0;

/** Oryginalny lakier (sRGB) — baseColorFactor materiału body to ≈ #9c612b. */
export const ORIGINAL_PAINT = "#9c612b";
export const ORIGINAL_CALIPER = "#983232";

interface StudioCfg {
  bg: number;
  fogNear: number;
  fogFar: number;
  hemiSky: number;
  hemiGround: number;
  hemi: number;
  key: number;
  keyColor: number;
  fill: number;
  fillColor: number;
  rim: number;
  rimColor: number;
  exposure: number;
  env: number;
  bloom: number;
  floor: number;
  floorOpacity: number;
  grid: number;
  gridOpacity: number;
  shadow: number;
  reflector: number | null;
}

const STUDIOS: Record<Studio, StudioCfg> = {
  day: {
    bg: 0xdfe7ef,
    fogNear: 17,
    fogFar: 64,
    hemiSky: 0xffffff,
    hemiGround: 0xa2acb9,
    hemi: 0.6,
    key: 1.5,
    keyColor: 0xfff3e2,
    fill: 0.45,
    fillColor: 0xbdd2ff,
    rim: 0.35,
    rimColor: 0xffffff,
    exposure: 1.0,
    env: 1.0,
    bloom: 0,
    floor: 0xc7d0da,
    floorOpacity: 0.5,
    grid: 0x93a2b4,
    gridOpacity: 0.32,
    shadow: 0.5,
    reflector: null,
  },
  night: {
    bg: 0x070b13,
    fogNear: 15,
    fogFar: 50,
    hemiSky: 0x8fb0ff,
    hemiGround: 0x04060b,
    hemi: 0.3,
    key: 1.0,
    keyColor: 0xdbe6ff,
    fill: 0.3,
    fillColor: 0x6d8dff,
    rim: 0.95,
    rimColor: 0xff5c7a,
    exposure: 1.05,
    env: 0.5,
    bloom: 0.55,
    floor: 0x0d131f,
    floorOpacity: 0.72,
    grid: 0x2b3a55,
    gridOpacity: 0.38,
    shadow: 0.8,
    reflector: 0x5a6478,
  },
  neon: {
    bg: 0x0a0418,
    fogNear: 13,
    fogFar: 46,
    hemiSky: 0xb07bff,
    hemiGround: 0x0a0418,
    hemi: 0.42,
    key: 0.9,
    keyColor: 0x9df3ff,
    fill: 0.75,
    fillColor: 0xff4fa3,
    rim: 1.45,
    rimColor: 0xff2d95,
    exposure: 1.1,
    env: 0.42,
    bloom: 0.95,
    floor: 0x120a26,
    floorOpacity: 0.76,
    grid: 0xff2d95,
    gridOpacity: 0.45,
    shadow: 0.8,
    reflector: 0x4a2a66,
  },
  mono: {
    bg: 0x15171a,
    fogNear: 15,
    fogFar: 52,
    hemiSky: 0xffffff,
    hemiGround: 0x1a1c20,
    hemi: 0.52,
    key: 1.55,
    keyColor: 0xffffff,
    fill: 0.5,
    fillColor: 0xffffff,
    rim: 0.65,
    rimColor: 0xffffff,
    exposure: 0.95,
    env: 0.18,
    bloom: 0.3,
    floor: 0x1d2025,
    floorOpacity: 0.82,
    grid: 0x3c414a,
    gridOpacity: 0.3,
    shadow: 0.65,
    reflector: null,
  },
};

export const VIEW_SPECS: Record<ViewName, { eye: [number, number, number]; target: [number, number, number] }> = {
  "34f": { eye: [4.4, 2.05, 5.2], target: [0, 0.62, 0.15] },
  side: { eye: [7.4, 1.05, 0.0], target: [0, 0.6, 0] },
  "34r": { eye: [-4.4, 2.2, -5.2], target: [0, 0.6, -0.15] },
  top: { eye: [0.02, 8.2, 0.02], target: [0, 0.3, 0] },
  front: { eye: [0, 1.15, 7.2], target: [0, 0.55, 0.4] },
  back: { eye: [0, 1.15, -7.2], target: [0, 0.55, -0.4] },
  low: { eye: [3.6, 0.32, 4.9], target: [0, 0.5, 0.25] },
  cabin: { eye: [2.3, 1.55, 1.7], target: [0.1, 0.75, 0.35] },
};

interface ShowcaseStep {
  view: ViewName;
  explode: number;
  xray: boolean;
  wireframe: boolean;
  matcap: boolean;
  dur: number;
  orbit?: boolean;
}

/** Scenariusz pokazu automatycznego (pętla). */
const SHOWCASE: ShowcaseStep[] = [
  { view: "34f", explode: 0, xray: false, wireframe: false, matcap: false, dur: 5.0, orbit: true },
  { view: "side", explode: 0, xray: false, wireframe: false, matcap: false, dur: 3.4 },
  { view: "34f", explode: 0.6, xray: false, wireframe: false, matcap: false, dur: 5.4, orbit: true },
  { view: "top", explode: 1, xray: false, wireframe: false, matcap: false, dur: 5.2 },
  { view: "34r", explode: 1, xray: true, wireframe: false, matcap: false, dur: 5.2, orbit: true },
  { view: "side", explode: 0, xray: true, wireframe: false, matcap: false, dur: 3.8 },
  { view: "34f", explode: 0, xray: false, wireframe: true, matcap: false, dur: 3.8 },
  { view: "low", explode: 0, xray: false, wireframe: false, matcap: false, dur: 3.4 },
  { view: "34f", explode: 0.9, xray: false, wireframe: false, matcap: true, dur: 5.4, orbit: true },
  { view: "front", explode: 0, xray: false, wireframe: false, matcap: false, dur: 3.4 },
];

/** GLTFLoader „sanitizuje” nazwy węzłów (białe znaki → _, usuwa [].:/) — mapa zapasowa. */
const SANITIZED: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const k of Object.keys(NODES)) {
    m[k.replace(/\s/g, "_").replace(/[\[\].:\/]/g, "")] = k;
  }
  return m;
})();

function resolveNodeName(o: T.Object3D): string {
  const raw = (o.userData && typeof o.userData.name === "string" && o.userData.name) || "";
  if (raw && NODES[raw]) return raw;
  if (raw) return raw;
  const n = o.name || "";
  return SANITIZED[n] ?? n;
}

function hash01(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return ((h >>> 0) % 1000) / 1000;
}

function dampTo(cur: number, target: number, lambda: number, dt: number, eps: number): number {
  const next = T.MathUtils.damp(cur, target, lambda, dt);
  return Math.abs(next - target) < eps ? target : next;
}

/** Proceduralna tekstura matcap (oświetlona sfera) — bez zewnętrznych plików. */
function makeMatcapTexture(kind: MatcapKind): T.CanvasTexture {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(S, S);
  const pal: Record<MatcapKind, { base: [number, number, number]; hi: [number, number, number]; rim: [number, number, number] }> = {
    clay: { base: [168, 128, 106], hi: [255, 240, 226], rim: [66, 48, 42] },
    graphite: { base: [64, 68, 78], hi: [225, 232, 244], rim: [14, 16, 20] },
    ice: { base: [140, 190, 224], hi: [255, 255, 255], rim: [36, 70, 106] },
  };
  const p = pal[kind];
  const L = new T.Vector3(-0.45, 0.55, 0.7).normalize();
  const H = new T.Vector3(-0.25, 0.35, 0.9).normalize();
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = ((x + 0.5) / S) * 2 - 1;
      const v = ((y + 0.5) / S) * 2 - 1;
      const r2 = u * u + v * v;
      const k = (y * S + x) * 4;
      if (r2 >= 1) {
        img.data[k] = p.rim[0];
        img.data[k + 1] = p.rim[1];
        img.data[k + 2] = p.rim[2];
        img.data[k + 3] = 255;
        continue;
      }
      const n = new T.Vector3(u, -v, Math.sqrt(Math.max(0, 1 - r2)));
      const diff = Math.max(0, n.dot(L));
      const spec = Math.pow(Math.max(0, n.dot(H)), 40);
      const rim = Math.pow(1 - n.z, 2.6) * 0.6;
      const t = Math.min(1, 0.22 + diff * 0.78);
      for (let ch = 0; ch < 3; ch++) {
        let val = p.base[ch] + (p.hi[ch] - p.base[ch]) * Math.pow(t, 1.5);
        val += spec * 235;
        val = val * (1 - rim) + p.rim[ch] * rim;
        img.data[k + ch] = Math.max(0, Math.min(255, val));
      }
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class GlbCarScene {
  private container: HTMLElement;
  private cb: SceneCallbacks;
  private renderer: T.WebGLRenderer;
  private scene: T.Scene;
  private camera: T.PerspectiveCamera;
  private controls: OrbitControls;
  private post: PostStage;
  private modelRoot: T.Group = new T.Group();
  private partsGroup: T.Group = new T.Group();
  private parts: PartInfo[] = [];
  private partById = new Map<string, PartInfo>();
  private latest: ViewState;
  private frame = 0;
  private clock = new T.Clock();
  private raycaster = new T.Raycaster();
  private pointer = new T.Vector2();
  private tooltip: HTMLDivElement;
  private observer: ResizeObserver;
  private down: { x: number; y: number; t: number; button: number } | null = null;
  private loader: GLTFLoader;
  private draco: DRACOLoader;
  private currentUrl: string | null = null;
  private loaded = false;

  // światła i otoczenie
  private hemi!: T.HemisphereLight;
  private key!: T.DirectionalLight;
  private fill!: T.DirectionalLight;
  private rim!: T.DirectionalLight;
  private envRT: T.WebGLRenderTarget | null = null;
  private envScene: RoomEnvironment | null = null;
  private studioEnv = 1;
  private envSlot = 1;
  private envBaseByNode = new Map<string, number>();

  // podłoga
  private floor!: T.Mesh;
  private floorMat!: T.MeshBasicMaterial;
  private grid!: T.GridHelper;
  private shadow!: T.Mesh;
  private shadowMat!: T.ShaderMaterial;
  private reflector: Reflector | null = null;
  private fog!: T.Fog;

  // materiały
  private origMat = new Map<string, T.MeshStandardMaterial>();
  private xrayMat!: T.MeshPhysicalMaterial;
  private wireMat!: T.MeshBasicMaterial;
  private matcapMats!: Record<MatcapKind, T.MeshMatcapMaterial>;

  // etykiety DOM
  private labelElsWrap: HTMLDivElement;
  private labelEls = new Map<string, HTMLButtonElement>();
  private labelItems: { id: string; el: HTMLButtonElement }[] = [];

  // wartości animowane
  private amount = 0;
  private xrayMix = 0;
  private wireMix = 0;
  private matcapMix = 0;
  private matcapWeight: Record<MatcapKind, number> = { clay: 0, graphite: 0, ice: 0 };
  private ghost = 0.35;
  private paintColor = new T.Color(ORIGINAL_PAINT);
  private paintTarget = new T.Color(ORIGINAL_PAINT);
  private paintFinish = 0; // 0 = połysk, 1 = mat
  private paintFinishT = 0;
  private caliperColor = new T.Color(ORIGINAL_CALIPER);
  private caliperTarget = new T.Color(ORIGINAL_CALIPER);
  private turntable = 0;
  private turntableTarget = 0;
  private spin = 0;
  private camTween: { fromPos: T.Vector3; fromTgt: T.Vector3; toPos: T.Vector3; toTgt: T.Vector3; t: number; dur: number } | null = null;
  private showcaseOn = false;
  private showcaseIdx = 0;
  private showcaseT = 0;

  constructor(container: HTMLElement, initial: ViewState, cb: SceneCallbacks) {
    this.container = container;
    this.cb = cb;
    this.latest = initial;
    this.ghost = initial.ghostOpacity;
    this.paintColor.set(initial.paint);
    this.paintTarget.set(initial.paint);
    this.caliperColor.set(initial.caliper ?? ORIGINAL_CALIPER);
    this.caliperTarget.set(initial.caliper ?? ORIGINAL_CALIPER);
    this.paintFinish = initial.paintFinish === "matte" ? 1 : 0;
    this.paintFinishT = this.paintFinish;

    // —— renderer ——
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.domElement.style.touchAction = "none";
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.setAttribute("aria-label", "Widok 3D Audi R8");
    container.appendChild(this.renderer.domElement);

    // —— scena / kamera ——
    this.scene = new T.Scene();
    this.scene.background = new T.Color(STUDIOS.day.bg);
    this.fog = new T.Fog(STUDIOS.day.bg, STUDIOS.day.fogNear, STUDIOS.day.fogFar);
    this.scene.fog = this.fog;

    this.camera = new T.PerspectiveCamera(38, 1, 0.08, 180);
    this.camera.position.set(...VIEW_SPECS["34f"].eye);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...VIEW_SPECS["34f"].target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = 0.85;
    this.controls.zoomSpeed = 0.9;
    this.controls.panSpeed = 0.7;
    this.controls.minDistance = 1.6;
    this.controls.maxDistance = 26;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minPolarAngle = 0.02;
    this.controls.autoRotateSpeed = 0.9;
    this.controls.addEventListener("start", () => {
      this.camTween = null;
    });

    // —— środowisko PBR (PMREM z RoomEnvironment, w pełni lokalne) ——
    const pmrem = new T.PMREMGenerator(this.renderer);
    this.envScene = new RoomEnvironment(this.renderer);
    this.envRT = pmrem.fromScene(this.envScene, 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // —— światła ——
    this.hemi = new T.HemisphereLight(STUDIOS.day.hemiSky, STUDIOS.day.hemiGround, STUDIOS.day.hemi);
    this.scene.add(this.hemi);
    this.key = new T.DirectionalLight(STUDIOS.day.keyColor, STUDIOS.day.key);
    this.key.position.set(5.5, 8.5, 4.5);
    this.scene.add(this.key);
    this.fill = new T.DirectionalLight(STUDIOS.day.fillColor, STUDIOS.day.fill);
    this.fill.position.set(-6.5, 4.2, -2.5);
    this.scene.add(this.fill);
    this.rim = new T.DirectionalLight(STUDIOS.day.rimColor, STUDIOS.day.rim);
    this.rim.position.set(-2.5, 3.2, -7.5);
    this.scene.add(this.rim);

    // —— podłoga: cień kontaktowy (shader), siatka, opcjonalne odbicie (Reflector) ——
    this.floorMat = new T.MeshBasicMaterial({ color: STUDIOS.day.floor, transparent: true, opacity: STUDIOS.day.floorOpacity, depthWrite: false });
    this.floor = new T.Mesh(new T.CircleGeometry(42, 64), this.floorMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = FLOOR_Y - 0.002;
    this.floor.renderOrder = -2;
    this.scene.add(this.floor);

    this.shadowMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uColor: { value: new T.Color(0x000000) }, uStrength: { value: STUDIOS.day.shadow } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform vec3 uColor;
        uniform float uStrength;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float body = exp(-pow(p.x * 1.12, 2.0) * 2.4 - pow(p.y * 2.0, 2.0) * 5.2);
          float wide = exp(-pow(p.x, 2.0) * 1.3 - pow(p.y, 2.0) * 1.7);
          float a = clamp(body * 0.85 + wide * 0.32, 0.0, 1.0) * uStrength;
          gl_FragColor = vec4(uColor, a);
        }
      `,
    });
    this.shadow = new T.Mesh(new T.PlaneGeometry(7.8, 4.6), this.shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = FLOOR_Y + 0.001;
    this.shadow.renderOrder = -1;
    this.scene.add(this.shadow);

    this.grid = new T.GridHelper(42, 84, STUDIOS.day.grid, STUDIOS.day.grid);
    this.grid.position.y = FLOOR_Y;
    const gm = this.grid.material as T.Material;
    gm.transparent = true;
    gm.opacity = STUDIOS.day.gridOpacity;
    gm.depthWrite = false;
    this.grid.renderOrder = -0.5;
    this.scene.add(this.grid);

    // —— postprocessing (EffectComposer + OutlinePass + OutputPass w glow.ts) ——
    this.post = createPostStage(this.renderer, this.scene, this.camera);

    // —— materiały zastępcze ——
    this.xrayMat = new T.MeshPhysicalMaterial({
      color: new T.Color(0x9fdcff),
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.2,
      side: T.DoubleSide,
      depthWrite: false,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.5,
    });
    this.wireMat = new T.MeshBasicMaterial({ color: 0x2fd6ad, wireframe: true, transparent: true, opacity: 0.85 });
    this.matcapMats = {
      clay: new T.MeshMatcapMaterial({ matcap: makeMatcapTexture("clay") }),
      graphite: new T.MeshMatcapMaterial({ matcap: makeMatcapTexture("graphite") }),
      ice: new T.MeshMatcapMaterial({ matcap: makeMatcapTexture("ice") }),
    };

    // —— etykiety DOM nad canvasem ——
    this.labelElsWrap = document.createElement("div");
    this.labelElsWrap.className = "atlas-labels";
    this.labelElsWrap.style.display = initial.labels ? "" : "none";
    container.appendChild(this.labelElsWrap);

    // —— tooltip ——
    this.tooltip = document.createElement("div");
    this.tooltip.className = "atlas-tooltip";
    this.tooltip.hidden = true;
    this.tooltip.innerHTML = `<b></b><span></span><em></em>`;
    container.appendChild(this.tooltip);

    // —— wskaźnik ——
    const el = this.renderer.domElement;
    el.addEventListener("pointerdown", this.onDown);
    el.addEventListener("pointermove", this.onMove);
    el.addEventListener("pointerup", this.onUp);
    el.addEventListener("pointerleave", this.onLeave);
    el.addEventListener("contextmenu", this.onContext);

    // —— loader z lokalnym dekoderem Draco (bez CDN) ——
    this.draco = new DRACOLoader();
    this.draco.setDecoderPath(`${import.meta.env.BASE_URL}draco/`);
    this.draco.setDecoderConfig({ type: "wasm" });
    this.loader = new GLTFLoader();
    this.loader.setDRACOLoader(this.draco);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(container);
    this.resize();
    this.setStudio(initial.studio, true);
    this.setEnvIntensity(initial.envIntensity, true);
    this.animate();
  }

  // ——————————————————————————————————————————————— publiczne API

  loadModel(url: string) {
    if (this.currentUrl === url) return;
    this.currentUrl = url;
    this.disposeModel();
    this.loader.load(
      url,
      (gltf) => {
        if (this.currentUrl !== url) return;
        try {
          this.prepareModel(gltf);
          this.loaded = true;
          this.applySelection();
          this.applyVisibility();
          this.buildLabels();
          const stats: ModelStats = {
            parts: this.parts.length,
            tris: this.parts.reduce((s, p) => s + p.tris, 0),
            verts: this.parts.reduce((s, p) => s + p.verts, 0),
          };
          this.cb.onLoaded(this.parts, stats);
        } catch (err) {
          this.cb.onError(err);
        }
      },
      (ev) => {
        if (ev.total > 0) this.cb.onProgress(Math.min(1, ev.loaded / ev.total));
      },
      (err) => this.cb.onError(err),
    );
  }

  /** Ponowne wczytanie tego samego modelu (przycisk „spróbuj ponownie”). */
  reload() {
    const url = this.currentUrl;
    this.currentUrl = null;
    if (url) this.loadModel(url);
  }

  /** Zapisuje stan; natychmiast synchronizuje to, co nie może czekać na pętlę. */
  update(state: ViewState) {
    const prev = this.latest;
    this.latest = state;
    if (prev.selected !== state.selected || prev.isolate !== state.isolate) {
      this.applySelection();
      this.applyVisibility();
    }
    if (prev.hidden !== state.hidden || prev.isolate !== state.isolate || prev.selected !== state.selected) {
      this.applyVisibility();
    }
    if (state.studio !== prev.studio) this.setStudio(state.studio);
    if (prev.envIntensity !== state.envIntensity) this.setEnvIntensity(state.envIntensity);
    if (prev.labels !== state.labels) this.labelElsWrap.style.display = state.labels ? "" : "none";
    if (prev.paint !== state.paint) this.paintTarget.set(state.paint);
    if (prev.paintFinish !== state.paintFinish) {
      this.latest.paintFinish = state.paintFinish;
      this.paintFinish = state.paintFinish === "matte" ? 1 : 0;
    }
    if (prev.caliper !== state.caliper) this.caliperTarget.set(state.caliper ?? ORIGINAL_CALIPER);
    if (prev.ghostOpacity !== state.ghostOpacity) this.ghost = state.ghostOpacity;
    if (prev.turntable !== state.turntable) this.turntableTarget = state.turntable ? 1 : 0;
    if (state.showcase) {
      this.controls.autoRotate = !!SHOWCASE[this.showcaseIdx]?.orbit;
      if (!prev.showcase) this.startShowcase();
    } else {
      this.controls.autoRotate = state.autoRotate;
      if (prev.showcase) this.stopShowcase(false);
    }
  }

  getState() {
    return this.latest;
  }

  setPaint(hex: string) {
    this.latest.paint = hex;
    this.paintTarget.set(hex);
  }
  setXray(on: boolean) {
    this.latest.xray = on;
  }
  setWireframe(on: boolean) {
    this.latest.wireframe = on;
  }
  setExplode(v: number) {
    this.latest.explode = Math.max(0, Math.min(1, v));
  }
  setLabels(on: boolean) {
    this.latest.labels = on;
    this.labelElsWrap.style.display = on ? "" : "none";
  }
  setShowcase(on: boolean) {
    this.latest.showcase = on;
    if (on) this.startShowcase();
    else this.stopShowcase(false);
  }
  setMatcap(on: boolean, kind?: MatcapKind) {
    this.latest.matcap = on;
    if (kind) this.latest.matcapKind = kind;
  }
  setMatcapKind(kind: MatcapKind) {
    this.latest.matcapKind = kind;
  }
  setStudio(studio: Studio, instant = false) {
    this.latest.studio = studio;
    const s = STUDIOS[studio];
    (this.scene.background as T.Color).setHex(s.bg);
    this.fog.color.setHex(s.bg);
    this.fog.near = s.fogNear;
    this.fog.far = s.fogFar;
    this.hemi.color.setHex(s.hemiSky);
    this.hemi.groundColor.setHex(s.hemiGround);
    this.hemi.intensity = s.hemi;
    this.key.intensity = s.key;
    this.key.color.setHex(s.keyColor);
    this.fill.intensity = s.fill;
    this.fill.color.setHex(s.fillColor);
    this.rim.intensity = s.rim;
    this.rim.color.setHex(s.rimColor);
    this.renderer.toneMappingExposure = s.exposure;
    this.studioEnv = s.env;
    this.applyEnv();
    this.floorMat.color.setHex(s.floor);
    this.floorMat.opacity = s.floorOpacity;
    const oldGridMat = this.grid.material as T.Material;
    oldGridMat.dispose();
    this.grid.material = new T.LineBasicMaterial({ color: s.grid, transparent: true, opacity: s.gridOpacity, depthWrite: false });
    this.shadowMat.uniforms.uStrength.value = s.shadow;
    const wantReflector = s.reflector !== null;
    if (wantReflector && !this.reflector) {
      const refl = new Reflector(new T.PlaneGeometry(30, 30), {
        color: s.reflector as number,
        textureWidth: 1024,
        textureHeight: 1024,
        clipBias: 0.003,
        multisample: 2,
      });
      refl.rotation.x = -Math.PI / 2;
      refl.position.y = FLOOR_Y - 0.004;
      refl.renderOrder = -3;
      this.scene.add(refl);
      this.reflector = refl;
    } else if (this.reflector) {
      if (wantReflector) {
        (this.reflector.material as T.ShaderMaterial).uniforms.color.value.setHex(s.reflector as number);
      } else {
        this.scene.remove(this.reflector);
        this.disposeObject(this.reflector);
        this.reflector = null;
      }
    }
    this.grid.visible = studio !== "mono";
    void instant;
  }
  setEnvIntensity(v: number, instant = false) {
    this.latest.envIntensity = v;
    this.envSlot = T.MathUtils.clamp(v, 0, 2.5);
    this.applyEnv();
    void instant;
  }
  setTurntable(on: boolean) {
    this.latest.turntable = on;
    this.turntableTarget = on ? 1 : 0;
  }
  setAutoRotate(on: boolean) {
    this.latest.autoRotate = on;
    this.controls.autoRotate = on && !this.latest.showcase;
  }
  setGhostOpacity(v: number) {
    this.latest.ghostOpacity = v;
    this.ghost = v;
  }
  setCaliperColor(hex: string | null) {
    this.latest.caliper = hex;
    this.caliperTarget.set(hex ?? ORIGINAL_CALIPER);
  }
  setPaintFinish(f: "gloss" | "matte") {
    this.latest.paintFinish = f;
    this.paintFinish = f === "matte" ? 1 : 0;
  }
  setSelected(id: string | null) {
    this.latest.selected = id;
    this.applySelection();
    this.applyVisibility();
  }
  setHidden(hidden: Set<string>) {
    this.latest.hidden = hidden;
    this.applyVisibility();
  }
  setIsolate(on: boolean) {
    this.latest.isolate = on;
    this.applySelection();
    this.applyVisibility();
  }

  /** Bieżąca pozycja kamery (do zapisania / przywrócenia). */
  getView(): { pos: [number, number, number]; target: [number, number, number] } {
    return {
      pos: [this.camera.position.x, this.camera.position.y, this.camera.position.z],
      target: [this.controls.target.x, this.controls.target.y, this.controls.target.z],
    };
  }

  /** Płynny przelot kamery do zapisanego widoku. */
  setView(view: { pos: [number, number, number]; target: [number, number, number] }, dur = 0.9) {
    this.flyTo(view.pos, view.target, dur);
  }

  /** Płynny przelot do nazwanego widoku. */
  gotoView(name: ViewName, dur = 0.85) {
    const v = VIEW_SPECS[name];
    this.flyTo(v.eye, v.target, dur);
  }

  /** Przybliża kamerę na wskazaną część. */
  focusPart(id: string) {
    const p = this.partById.get(id);
    if (!p) return;
    const target = p.center.clone();
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    const dist = T.MathUtils.clamp(Math.max(p.size.x, p.size.y, p.size.z) * 2.7 + 1.7, 1.9, 9.5);
    const pos = target.clone().addScaledVector(dir, dist);
    this.flyTo([pos.x, pos.y, pos.z], [target.x, target.y, target.z], 0.75);
  }

  fitView() {
    this.gotoView("34f", 0.8);
  }

  /** Zrzut kanwy jako PNG data URL (do pobrania). */
  snapshot(): string {
    this.post.composer.render();
    return this.renderer.domElement.toDataURL("image/png");
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener("pointerdown", this.onDown);
    el.removeEventListener("pointermove", this.onMove);
    el.removeEventListener("pointerup", this.onUp);
    el.removeEventListener("pointerleave", this.onLeave);
    el.removeEventListener("contextmenu", this.onContext);
    this.controls.dispose();
    this.disposeModel();
    if (this.reflector) this.disposeObject(this.reflector);
    this.post.dispose();
    this.envRT?.dispose();
    this.envScene?.dispose();
    this.xrayMat.dispose();
    this.wireMat.dispose();
    (Object.keys(this.matcapMats) as MatcapKind[]).forEach((k) => {
      this.matcapMats[k].matcap?.dispose();
      this.matcapMats[k].dispose();
    });
    this.shadowMat.dispose();
    this.floorMat.dispose();
    this.shadow.geometry.dispose();
    this.floor.geometry.dispose();
    this.grid.geometry.dispose();
    (this.grid.material as T.Material).dispose();
    this.tooltip.remove();
    this.labelElsWrap.remove();
    this.draco.dispose();
    this.renderer.dispose();
    el.remove();
  }

  // ——————————————————————————————————————————————— model

  private disposeObject(root: T.Object3D) {
    root.traverse((o) => {
      const mesh = o as T.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const m of mats) m.dispose();
    });
  }

  private disposeModel() {
    this.loaded = false;
    for (const m of this.origMat.values()) {
      for (const v of Object.values(m)) {
        if (v instanceof T.Texture) v.dispose();
      }
      m.dispose();
    }
    this.origMat.clear();
    this.envBaseByNode.clear();
    for (const el of this.labelEls.values()) el.remove();
    this.labelEls.clear();
    this.labelItems = [];
    this.parts = [];
    this.partById.clear();
    if (this.modelRoot.parent) this.scene.remove(this.modelRoot);
    this.disposeObject(this.modelRoot);
    this.modelRoot = new T.Group();
    this.partsGroup = new T.Group();
    this.modelRoot.add(this.partsGroup);
    this.scene.add(this.modelRoot);
  }

  private prepareModel(gltf: GLTF) {
    const root = gltf.scene;
    // 1. normalizacja: skala do 4.6 m długości, środek na XZ, spód na y=0
    root.updateMatrixWorld(true);
    const rawBox = new T.Box3().setFromObject(root);
    const rawSize = rawBox.getSize(new T.Vector3());
    const scale = TARGET_SIZE / Math.max(rawSize.x, rawSize.z, 0.001);
    root.scale.multiplyScalar(scale);
    root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(root);
    const c = box.getCenter(new T.Vector3());
    root.position.x -= c.x;
    root.position.z -= c.z;
    root.position.y -= box.min.y;
    root.updateMatrixWorld(true);

    this.modelRoot.add(root);
    this.partsGroup = new T.Group();
    this.modelRoot.add(this.partsGroup);

    const carBox = new T.Box3().setFromObject(root);
    const carCenter = carBox.getCenter(new T.Vector3());
    const carSize = carBox.getSize(new T.Vector3());

    const rawName = resolveNodeName;

    const meshes: T.Mesh[] = [];
    root.traverse((o) => {
      if ((o as T.Mesh).isMesh) meshes.push(o as T.Mesh);
    });

    for (const mesh of meshes) {
      const geo = mesh.geometry as T.BufferGeometry;
      const pos = geo.getAttribute("position");
      const verts = pos ? pos.count : 0;
      const tris = geo.index ? Math.round(geo.index.count / 3) : Math.round(verts / 3);
      const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as T.MeshStandardMaterial;
      const matName = mat?.name ?? "";
      const key = rawName(mesh);
      const info = NODES[key];
      let clone: T.MeshStandardMaterial | null = null;
      if (mat) {
        // Klonujemy materiał, żeby móc niezależnie sterować każdą częścią
        // (emisja zaznaczenia, X-ray, kolor lakieru, siatka).
        clone = mat.clone() as T.MeshStandardMaterial;
        clone.name = matName;
        this.origMat.set(key, clone);
        mesh.material = clone;
      }
      this.partsGroup.attach(mesh);
      mesh.userData.partId = key;
      const pb = new T.Box3().setFromObject(mesh);
      const size = pb.getSize(new T.Vector3());
      const center = pb.getCenter(new T.Vector3());
      const dir = center.clone().sub(carCenter);
      dir.x /= carSize.x * 0.5;
      dir.y /= carSize.y;
      dir.z /= carSize.z * 0.5;
      const horiz = Math.hypot(dir.x, dir.z);
      if (horiz < 0.18) {
        // części centralne (podłoga, przegroda) — delikatnie w górę, nie wbijamy w podłogę
        dir.set(dir.x * 0.5, 0.6, dir.z * 0.5);
      } else if (dir.y < 0) {
        // nic nie leci pod podłogę — dolne części rozchodzą się na boki i lekko w górę
        dir.y = Math.abs(dir.y) * 0.35;
      }
      if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
      dir.normalize();
      const part: PartInfo = {
        id: key,
        node: key,
        mesh,
        category: info?.cat ?? "trim",
        material: matName,
        tris,
        verts,
        base: mesh.position.clone(),
        size,
        center,
        dir,
        boost: 0.62 + 0.38 * hash01(key),
      };
      this.parts.push(part);
      this.partById.set(part.id, part);
    }

    this.tuneMaterials();
    this.applySelection();
    this.applyVisibility();
  }

  private tuneMaterials() {
    for (const mat of this.origMat.values()) {
      const m = mat as T.MeshPhysicalMaterial;
      switch (m.name) {
        case "glass":
          m.transparent = true;
          m.opacity = 0.48;
          m.depthWrite = false;
          m.roughness = 0.04;
          m.side = T.DoubleSide;
          break;
        case "chrome":
          m.metalness = 1;
          m.roughness = 0.12;
          m.color.setHex(0xd9dfe8);
          break;
        case "body":
          m.clearcoat = 1;
          m.clearcoatRoughness = 0.03;
          m.metalness = 0.12;
          break;
        case "white_lights":
          m.emissiveIntensity = 1.7;
          break;
        case "red_lights":
          m.emissiveIntensity = 2.0;
          break;
        default:
          break;
      }
    }
    // bazowe wartości odbić środowiska (mnożone przez studio × suwak)
    for (const [node, mat] of this.origMat) {
      const base = mat.name === "glass" ? 1.6 : mat.name === "chrome" ? 1.5 : mat.name === "body" ? 1.25 : mat.name === "tire" ? 0.6 : 1.0;
      this.envBaseByNode.set(node, base);
      mat.envMapIntensity = base;
    }
    this.applyEnv();
  }

  // ——————————————————————————————————————————————— selekcja / widoczność

  private applySelection() {
    const sel = this.latest.selected;
    for (const p of this.parts) {
      const m = this.origMat.get(p.id);
      if (!m) continue;
      if (p.id === sel) {
        if (this.matcapMix < 0.5) {
          m.emissive.setHex(0xff2d55);
          m.emissiveIntensity = 0.28;
        }
      } else {
        this.restoreEmissive(m);
      }
    }
    this.post.outlinePass.selectedObjects = sel && this.partById.has(sel) ? [this.partById.get(sel)!.mesh] : [];
    for (const [id, el] of this.labelEls) el.classList.toggle("is-selected", id === sel);
  }

  private restoreEmissive(m: T.MeshStandardMaterial) {
    if (m.name === "white_lights") {
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = 1.7;
    } else if (m.name === "red_lights") {
      m.emissive.setHex(0xff0000);
      m.emissiveIntensity = 2.0;
    } else {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 1;
    }
  }

  private applyVisibility() {
    const { selected, isolate, hidden } = this.latest;
    for (const p of this.parts) {
      p.mesh.visible = !hidden.has(p.id) && (!isolate || p.id === selected);
    }
  }

  // ——————————————————————————————————————————————— materiały: X-ray / siatka / matcap

  private isXrayable(p: PartInfo): boolean {
    const m = this.origMat.get(p.id);
    if (!m) return false;
    if (m.name === "glass" || m.name === "carbon_fiber" || m.name === "license_plate") return true;
    if (m.name === "body") return true;
    // ciemne osłony dachu / ramy szyb / czarne detale też prześwitują,
    // żeby „rentgen” naprawdę odsłaniał środek auta
    return m.name === "pure_black" || m.name === "matte_black" || m.name === "black";
  }

  private applyStateToMaterials() {
    if (!this.loaded) return;
    const x = this.xrayMix;
    const w = this.wireMix;
    const mc = this.matcapMix;
    const wantXray = x > 0.002;
    const wantWire = w > 0.5;
    const useMatcap = mc > 0.98;
    let matcapKind: MatcapKind = "clay";
    if (useMatcap) {
      let best = -1;
      for (const k of Object.keys(this.matcapWeight) as MatcapKind[]) {
        if (this.matcapWeight[k] > best) {
          best = this.matcapWeight[k];
          matcapKind = k;
        }
      }
    }
    this.xrayMat.opacity = Math.max(0.02, Math.min(0.95, x * this.ghost));
    this.xrayMat.color.setHex(this.latest.studio === "day" ? 0x86d2ff : 0x8fd3ff);

    for (const p of this.parts) {
      const orig = this.origMat.get(p.id);
      if (!orig) continue;
      let mat: T.Material = orig;
      if (wantXray && this.isXrayable(p)) mat = this.xrayMat;
      if (wantWire) mat = this.wireMat;
      else if (useMatcap) mat = this.matcapMats[matcapKind];
      if (p.mesh.material !== mat) p.mesh.material = mat;
      // wybrana część w X-ray lekko promienieje — nie ginie w tle
      const isSel = p.id === this.latest.selected;
      if (wantXray && this.isXrayable(p) && isSel && !wantWire) {
        // nie podmieniamy materiału ponownie — obrys robi OutlinePass
      }
    }

  }

  // ——————————————————————————————————————————————— lakier / środowisko

  private applyPaint(instant = false) {
    if (instant) {
      this.paintColor.copy(this.paintTarget);
      this.paintFinishT = this.paintFinish;
    }
    const c = this.paintColor;
    const fin = this.paintFinishT;
    for (const p of this.parts) {
      const m = this.origMat.get(p.id) as T.MeshPhysicalMaterial | undefined;
      if (!m) continue;
      if (m.name === "body") {
        m.color.copy(c);
        m.roughness = T.MathUtils.lerp(0.34, 0.78, fin);
        m.clearcoat = T.MathUtils.lerp(1, 0.12, fin);
        m.clearcoatRoughness = T.MathUtils.lerp(0.03, 0.62, fin);
        m.metalness = T.MathUtils.lerp(0.14, 0.0, fin);
      } else if (m.name === "calipers") {
        m.color.copy(this.caliperColor);
      }
    }
  }

  private applyEnv() {
    const k = this.studioEnv * this.envSlot;
    for (const [node, mat] of this.origMat) {
      const base = this.envBaseByNode.get(node) ?? 1;
      mat.envMapIntensity = base * k;
    }
    this.xrayMat.envMapIntensity = 1.5 * k;
  }

  private flyTo(pos: [number, number, number], target: [number, number, number], dur: number) {
    this.camTween = {
      fromPos: this.camera.position.clone(),
      fromTgt: this.controls.target.clone(),
      toPos: new T.Vector3(...pos),
      toTgt: new T.Vector3(...target),
      t: 0,
      dur,
    };
  }

  // ——————————————————————————————————————————————— pokaz automatyczny

  private startShowcase() {
    this.showcaseOn = true;
    this.showcaseIdx = 0;
    this.showcaseT = 0;
    this.applyShowcase(0);
  }

  private applyShowcase(i: number) {
    const s = SHOWCASE[i];
    if (!s) return;
    // nowy obiekt stanu (nie mutujemy obiektu trzymanego w stanie Reacta)
    this.latest = {
      ...this.latest,
      explode: s.explode,
      xray: s.xray,
      wireframe: s.wireframe,
      matcap: s.matcap,
    };
    this.controls.autoRotate = !!s.orbit;
    this.gotoView(s.view, 1.15);
    window.dispatchEvent(
      new CustomEvent(EVT_SHOWCASE_STATE, {
        detail: { explode: s.explode, xray: s.xray, wireframe: s.wireframe, matcap: s.matcap, step: i },
      }),
    );
  }

  /**
   * Zatrzymuje pokaz. `reset = true` (kliknięcie w scenę) przywraca domyślne
   * efekty i powiadamia UI; `reset = false` (decyzja UI) zostawia stan z Reacta.
   */
  private stopShowcase(reset = true) {
    if (!this.showcaseOn) return;
    this.showcaseOn = false;
    this.controls.autoRotate = this.latest.autoRotate;
    if (reset) {
      this.latest = { ...this.latest, showcase: false, xray: false, wireframe: false, matcap: false, explode: 0 };
      window.dispatchEvent(new CustomEvent(EVT_SHOWCASE_END));
    }
  }

  // ——————————————————————————————————————————————— etykiety 3D

  private buildLabels() {
    this.labelElsWrap.innerHTML = "";
    this.labelEls.clear();
    this.labelItems = [];
    const lang = document.documentElement.lang === "en" ? "en" : "pl";
    const picks = LABEL_PICKS.filter((id) => this.partById.has(id));
    for (const id of picks) {
      const info = NODES[id];
      const el = document.createElement("button");
      el.type = "button";
      el.className = "atlas-label";
      el.dataset.part = id;
      el.innerHTML = `<span class="atlas-label-dot"></span><span class="atlas-label-text"></span>`;
      (el.querySelector(".atlas-label-text") as HTMLElement).textContent = info ? info[lang] : id;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        this.cb.onLabelClick?.(id);
      });
      el.addEventListener("pointerdown", (e) => e.stopPropagation());
      this.labelElsWrap.appendChild(el);
      this.labelEls.set(id, el);
      this.labelItems.push({ id, el });
    }
    this.labelElsWrap.style.display = this.latest.labels ? "" : "none";
  }

  /** Odświeża teksty etykiet po zmianie języka. */
  refreshLabelTexts(lang: "pl" | "en") {
    for (const [id, el] of this.labelEls) {
      const t = el.querySelector<HTMLElement>(".atlas-label-text");
      if (t) t.textContent = NODES[id] ? NODES[id][lang] : id;
    }
  }

  private updateLabels() {
    if (!this.latest.labels || this.labelItems.length === 0) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const v = new T.Vector3();
    for (const l of this.labelItems) {
      const part = this.partById.get(l.id);
      if (!part) continue;
      part.mesh.getWorldPosition(v);
      v.y += part.size.y * 0.5 + 0.08;
      v.project(this.camera);
      const onScreen = v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.25 && Math.abs(v.y) < 1.25;
      if (!onScreen || this.latest.hidden.has(l.id)) {
        l.el.style.opacity = "0";
        l.el.style.pointerEvents = "none";
        continue;
      }
      const x = (v.x * 0.5 + 0.5) * w;
      const y = (-v.y * 0.5 + 0.5) * h;
      l.el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      l.el.style.opacity = "1";
      l.el.style.pointerEvents = "auto";
    }
  }

  // ——————————————————————————————————————————————— interakcja

  private pick(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets: T.Mesh[] = [];
    for (const p of this.parts) if (p.mesh.visible) targets.push(p.mesh);
    const hits = this.raycaster.intersectObjects(targets, false);
    return hits.length ? ((hits[0].object.userData.partId as string) ?? null) : null;
  }

  private onContext = (e: Event) => {
    e.preventDefault();
  };

  private onDown = (e: PointerEvent) => {
    this.tooltip.hidden = true;
    this.down = { x: e.clientX, y: e.clientY, t: performance.now(), button: e.button };
    if (this.showcaseOn) {
      // kliknięcie w scenę zatrzymuje pokaz
      this.stopShowcase(true);
    }
  };

  private onMove = (e: PointerEvent) => {
    if (e.buttons || this.down) {
      this.tooltip.hidden = true;
      return;
    }
    if (!this.loaded) return;
    const id = this.pick(e.clientX, e.clientY);
    this.tooltip.hidden = !id;
    this.renderer.domElement.style.cursor = id ? "pointer" : "grab";
    if (id) {
      const rect = this.container.getBoundingClientRect();
      const part = this.partById.get(id);
      const info = NODES[id];
      const lang = document.documentElement.lang === "en" ? "en" : "pl";
      const b = this.tooltip.querySelector("b") as HTMLElement;
      const em = this.tooltip.querySelector("em") as HTMLElement;
      const sp = this.tooltip.querySelector("span") as HTMLElement;
      if (b && em && sp && part) {
        b.textContent = info ? info[lang] : id;
        em.textContent = MATERIALS[part.material]?.[lang] ?? part.material;
        sp.textContent = `${part.tris.toLocaleString(lang === "pl" ? "pl-PL" : "en-US")} △`;
      }
      const tx = e.clientX - rect.left;
      const ty = e.clientY - rect.top;
      this.tooltip.style.left = Math.min(tx + 16, Math.max(4, rect.width - 230)) + "px";
      this.tooltip.style.top = Math.min(ty + 18, Math.max(4, rect.height - 70)) + "px";
    }
  };

  private onUp = (e: PointerEvent) => {
    const d = this.down;
    this.down = null;
    if (!d) return;
    const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    const elapsed = performance.now() - d.t;
    if (moved > 7 || elapsed > 450) return;
    if (!this.loaded) return;
    const id = this.pick(e.clientX, e.clientY);
    if (d.button === 2 || e.button === 2) {
      if (id) window.dispatchEvent(new CustomEvent(EVT_TOGGLE_PART, { detail: id }));
      return;
    }
    this.cb.onSelect(id);
  };

  private onLeave = () => {
    this.down = null;
    this.tooltip.hidden = true;
  };

  private resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.post.resize(w, h);
  }

  // ——————————————————————————————————————————————— pętla

  private animate = () => {
    this.frame = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);

    // —— pokaz automatyczny: przełączanie slajdów ——
    if (this.showcaseOn) {
      this.showcaseT += dt;
      const cur = SHOWCASE[this.showcaseIdx];
      if (cur && this.showcaseT >= cur.dur) {
        this.showcaseT = 0;
        this.showcaseIdx = (this.showcaseIdx + 1) % SHOWCASE.length;
        this.applyShowcase(this.showcaseIdx);
      }
    }

    // —— animowane wartości ——
    const target = this.latest;
    this.amount = dampTo(this.amount, target.explode, 5.5, dt, 0.0004);
    this.xrayMix = dampTo(this.xrayMix, target.xray ? 1 : 0, 7, dt, 0.0005);
    this.wireMix = dampTo(this.wireMix, target.wireframe ? 1 : 0, 11, dt, 0.0005);
    this.matcapMix = dampTo(this.matcapMix, target.matcap ? 1 : 0, 6, dt, 0.0005);
    for (const k of Object.keys(this.matcapWeight) as MatcapKind[]) {
      this.matcapWeight[k] = dampTo(this.matcapWeight[k], target.matcap && target.matcapKind === k ? 1 : 0, 6, dt, 0.0005);
    }
    this.turntable = dampTo(this.turntable, this.turntableTarget, 5, dt, 0.0005);
    this.paintColor.lerp(this.paintTarget, 1 - Math.exp(-8 * dt));
    this.paintFinishT = dampTo(this.paintFinishT, this.paintFinish, 8, dt, 0.0005);
    this.caliperColor.lerp(this.caliperTarget, 1 - Math.exp(-8 * dt));
    this.applyPaint();
    this.applyStateToMaterials();

    // —— poświata (bloom) zależna od studia ——
    const bloomBase = STUDIOS[target.studio].bloom;
    const bloom = bloomBase + (target.xray ? 0.18 : 0) + (this.matcapMix > 0.5 ? 0.12 : 0);
    this.post.bloomPass.strength = bloom;
    this.post.bloomPass.radius = target.studio === "neon" ? 0.62 : 0.48;
    this.post.bloomPass.threshold = target.studio === "day" ? 0.92 : 0.78;
    this.post.bloomPass.enabled = bloom > 0.01;

    // —— obrót sceny (turntable) ——
    if (this.turntable > 0.001) this.spin += this.turntable * dt * 0.38;
    this.modelRoot.rotation.y = this.spin;

    // —— przelot kamery ——
    if (this.camTween) {
      const tw = this.camTween;
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      this.camera.position.lerpVectors(tw.fromPos, tw.toPos, e);
      this.controls.target.lerpVectors(tw.fromTgt, tw.toTgt, e);
      if (k >= 1) this.camTween = null;
    }
    this.controls.update(dt);

    // —— rozkładanka ——
    if (this.amount > 0.0001) {
      for (const p of this.parts) {
        p.mesh.position.copy(p.base).addScaledVector(p.dir, this.amount * EXPLODE_DIST * p.boost);
      }
    } else if (this.parts.length) {
      for (const p of this.parts) p.mesh.position.copy(p.base);
    }

    // —— render (kompozytor: Render → Outline → Bloom → Output) ——
    this.post.composer.render();

    // —— etykiety (projekcja na ekran) ——
    this.updateLabels();
  };
}
