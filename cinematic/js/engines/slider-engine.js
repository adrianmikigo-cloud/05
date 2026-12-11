import { getSceneImage } from './scene-engine.js?v=6';
import { media } from '../data.js?v=11';
import { SWIPE } from './controls-engine.js?v=1';
export class SliderEngine {
  constructor(elements, onAdvance) { this.el = elements; this.onAdvance = onAdvance; this.active = 0; this.sequence = 0; this.autoTimer = 0; this.down = null; this.el.video.addEventListener('error', () => { this.el.video.classList.remove('is-active'); this.el.status.textContent = 'Wideo niedostępne — wyświetlamy kadr statyczny.'; this.el.status.hidden = false; }); }
  setScene(scene, state, mission) {
    const image = getSceneImage(scene);
    const video = scene?.video ? media.video(scene.video) : '';
    this.el.video.poster = image || '';
    if (video) {
      if (this.el.video.dataset.src !== video) { this.el.video.src = video; this.el.video.dataset.src = video; }
      this.el.video.classList.add('is-active'); this.el.video.play().catch(() => {});
    } else { this.el.video.pause(); this.el.video.classList.remove('is-active'); }
    // Always load the authored still underneath the video: it is both the
    // transition frame and a reliable fallback if the video cannot play.
    if (image && this.el.images[this.active].dataset.src !== image) {
      const targetIndex = 1 - this.active, target = this.el.images[targetIndex], request = ++this.sequence, preload = new Image();
      preload.onload = () => { if (request !== this.sequence) return; target.style.backgroundImage = `url("${image}")`; target.dataset.src = image; target.classList.add('is-active'); this.el.images[this.active].classList.remove('is-active'); this.active = targetIndex; };
      preload.onerror = () => { this.el.status.textContent = `Nie można wczytać obrazu sceny: ${image}`; this.el.status.hidden = false; };
      preload.src = image; if (preload.complete && preload.naturalWidth) preload.onload();
    }
    const sceneNumber = String(state.sceneIndex + 1).padStart(2, '0');
    this.el.sceneCounter.textContent = `${sceneNumber} / ${String(mission.scenes.length).padStart(2, '0')}`;
    this.el.progressFill.style.width = `${((state.sceneIndex + 1) / mission.scenes.length) * 100}%`;
    this.el.storyProgressLabel.textContent = `${sceneNumber} — ${String(mission.scenes.length).padStart(2, '0')}`;
    this.el.sceneCaption.classList.remove('is-entering');
    void this.el.sceneCaption.offsetWidth;
    this.el.sceneCaption.classList.add('is-entering');
    this.el.narrative.classList.remove('is-entering');
    void this.el.narrative.offsetWidth;
    this.el.narrative.classList.add('is-entering');
  }
  setAuto(enabled, delay = 11000) { clearTimeout(this.autoTimer); if (enabled) this.autoTimer = setTimeout(() => this.onAdvance(), delay); }
  stopAuto() { clearTimeout(this.autoTimer); }
  bindGestures(stage, previous, next) {
    stage.addEventListener('pointerdown', event => { if (event.target.closest('button,aside,a,select')) return; this.down = { x: event.clientX, y: event.clientY }; });
    stage.addEventListener('pointerup', event => { if (!this.down) return; const dx = event.clientX - this.down.x, dy = event.clientY - this.down.y; this.down = null; if (Math.abs(dx) >= SWIPE.minPx && Math.abs(dx) > Math.abs(dy) * SWIPE.slope) (dx < 0 ? next : previous)(); });
    stage.addEventListener('pointercancel', () => { this.down = null; });
    stage.addEventListener('pointermove', event => { if (matchMedia('(prefers-reduced-motion: reduce)').matches || innerWidth < 700) return; const x = (event.clientX / innerWidth - .5) * 5, y = (event.clientY / innerHeight - .5) * 3; stage.style.setProperty('--parallax-x', `${x}px`); stage.style.setProperty('--parallax-y', `${y}px`); });
  }
}
