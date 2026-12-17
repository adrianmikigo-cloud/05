// Etap postprocessingu: RenderPass → OutlinePass (obrys zaznaczonej części)
// → UnrealBloomPass (poświata lamp i lakieru) → OutputPass (tonemapping + sRGB).
//
// Jeden kompozytor obsługuje wszystkie tryby: bloom jest po prostu wyłączany
// (pass.enabled = false), gdy użytkownik nie chce poświaty — nie tworzymy
// drugiego łańcucha renderowania.
import {
  HalfFloatType,
  UnsignedByteType,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type Scene,
  type WebGLRenderer,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutlinePass } from "three/examples/jsm/postprocessing/OutlinePass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

export interface PostStage {
  composer: EffectComposer;
  renderPass: RenderPass;
  outlinePass: OutlinePass;
  bloomPass: UnrealBloomPass;
  outputPass: OutputPass;
  resize(width: number, height: number): void;
  dispose(): void;
}

export function createPostStage(renderer: WebGLRenderer, scene: Scene, camera: Camera): PostStage {
  // Pełne HDR + 4× MSAA wygląda najlepiej na desktopie, ale jest kosztowne
  // i bywa nieobsługiwane przez mobilne GPU. Na Androidzie używamy gwarantowanego
  // bufora 8-bitowego bez MSAA; limit DPR w rendererze ogranicza zużycie pamięci.
  const mobile = window.matchMedia("(pointer: coarse), (max-width: 760px)").matches;
  const target = new WebGLRenderTarget(2, 2, {
    type: mobile ? UnsignedByteType : HalfFloatType,
    samples: mobile ? 0 : 4,
  });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(renderer.getPixelRatio());

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const outlinePass = new OutlinePass(new Vector2(1, 1), scene, camera);
  outlinePass.visibleEdgeColor.setHex(0xff2d55);
  outlinePass.hiddenEdgeColor.setHex(0x3a0a16);
  outlinePass.edgeStrength = 4.2;
  outlinePass.edgeGlow = 0.35;
  outlinePass.edgeThickness = 1.25;
  outlinePass.pulsePeriod = 0;
  outlinePass.enabled = true;
  composer.addPass(outlinePass);

  const bloomPass = new UnrealBloomPass(new Vector2(1, 1), 0.62, 0.5, 0.82);
  bloomPass.enabled = false;
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const size = renderer.getSize(new Vector2());
  composer.setSize(Math.max(1, size.x), Math.max(1, size.y));

  return {
    composer,
    renderPass,
    outlinePass,
    bloomPass,
    outputPass,
    resize(width: number, height: number) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(Math.max(1, width), Math.max(1, height));
    },
    dispose() {
      outlinePass.dispose();
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
      target.dispose();
    },
  };
}
