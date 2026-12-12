// Offline render to WAV.
//
// The same sequencer that plays live renders into an OfflineAudioContext — a
// few bars of the current track, with reverb tails and a fade — then the buffer
// is encoded as a 16-bit PCM WAV and downloaded. No server involved.

import { createRig, Player } from './sequencer.js';
import { TRACK_BY_ID } from './tracks.js';

function encodeWav(buffer) {
  const channels = buffer.numberOfChannels;
  const frames = buffer.length;
  const rate = buffer.sampleRate;
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = frames * blockAlign;
  const output = new ArrayBuffer(44 + dataSize);
  const view = new DataView(output);

  const writeText = (offset, text) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeText(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, dataSize, true);

  const data = [];
  for (let channel = 0; channel < channels; channel++) data.push(buffer.getChannelData(channel));

  let offset = 44;
  for (let frame = 0; frame < frames; frame++) {
    for (let channel = 0; channel < channels; channel++) {
      const sample = Math.max(-1, Math.min(1, data[channel][frame]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([output], { type: 'audio/wav' });
}

/**
 * Renders `bars` bars of `trackId` offline.
 *
 * Pass the seed (and switches) you were listening to and the file contains
 * exactly that take — generated melody, humanised groove and all.
 *
 * @returns {Promise<Blob>} a WAV file
 */
export async function renderTrack(trackId, { bars = 4, sampleRate = 44100, seed, improvise = true, vary = true, humanise = true } = {}) {
  const track = TRACK_BY_ID[trackId] ?? TRACK_BY_ID.roots;
  const beats = (track.steps / 16) * bars;
  const seconds = (beats * 60) / track.bpm + 1.6; // room for the reverb tail
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Offline) throw new Error('OfflineAudioContext is not available');

  const ctx = new Offline(2, Math.ceil(sampleRate * seconds), sampleRate);
  const rig = await createRig(ctx, { deterministicReverb: true });
  const player = new Player(ctx, rig, trackId, { seed, improvise, vary });
  player.track = { ...player.track, humanise: humanise ? 1 : 0 };
  player.nextTime = 0.05;
  const totalSteps = track.steps * bars;
  for (let step = 0; step < totalSteps; step++) {
    player.schedule(step, player.nextTime);
    player.nextTime += player.stepTime;
    player.step = (step + 1) % track.steps;
  }

  // fade the last second so the file never ends on a click
  const fade = ctx.createGain();
  fade.gain.setValueAtTime(1, 0);
  fade.gain.setValueAtTime(1, Math.max(0, seconds - 1));
  fade.gain.linearRampToValueAtTime(0.0001, seconds);
  fade.connect(rig.compressor);
  rig.reconnect(fade);

  const rendered = await ctx.startRendering();
  return encodeWav(rendered);
}

/** Download helper that works in every browser that runs the page. */
export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
