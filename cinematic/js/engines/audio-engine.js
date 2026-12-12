import { media } from '../data.js?v=15';
export class AudioEngine {
  constructor(audio) { this.audio = audio; this.enabled = false; this.currentPath = ''; }
  // `src` is optional: per-scene narration clips resolve through a different folder than
  // the mission recordings, so the caller can pass a finished URL.
  async play(path, src = media.audio(path)) {
    if (!path) return false;
    // `audio.error` po nieudanym wczytaniu (sieć/404) blokował odtwarzanie tego
    // samego pliku do końca sesji — przy błędzie przeładowujemy źródło od nowa.
    if (this.currentPath !== path || this.audio.error) { this.currentPath = path; this.audio.src = src; this.audio.currentTime = 0; }
    try { await this.audio.play(); this.enabled = true; return true; } catch { this.enabled = false; return false; }
  }
  async toggle(path, src = media.audio(path)) {
    if (!path) return false;
    if (this.enabled && this.currentPath === path && !this.audio.paused) { this.audio.pause(); this.enabled = false; return false; }
    return this.play(path, src);
  }
  pause() { this.audio.pause(); this.enabled = false; }
  stop() { this.pause(); this.audio.removeAttribute('src'); this.audio.load(); this.currentPath = ''; }
}
