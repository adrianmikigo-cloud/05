// Video export.
//
// Records the live canvas — already showing whatever background you picked —
// together with the music, then hands back a WebM (or MP4 where the browser
// supports it). No server, no ffmpeg: MediaRecorder does the work.

/**
 * @param {HTMLCanvasElement} canvas  the stage canvas
 * @param {AudioContext} ctx          the live audio context
 * @param {MediaStreamAudioDestinationNode} audioDest  master tap for recording
 * @param {{ seconds?: number, fps?: number, onProgress?: (t:number)=>void }} options
 * @returns {Promise<{ blob: Blob, extension: string, mime: string }>}
 */
export async function recordCanvas(canvas, ctx, audioDest, { seconds = 20, fps = 60, onProgress } = {}) {
  if (typeof MediaRecorder === 'undefined') throw new Error('MediaRecorder nie jest dostępny w tej przeglądarce');
  if (!canvas.captureStream) throw new Error('Ta przeglądarka nie pozwala nagrywać canvasu');

  const videoStream = canvas.captureStream(fps);
  const tracks = [...videoStream.getVideoTracks()];
  if (audioDest) tracks.push(...audioDest.stream.getAudioTracks());

  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
  ];
  const mime = candidates.find((type) => MediaRecorder.isTypeSupported?.(type)) ?? '';
  const extension = mime.startsWith('video/mp4') ? 'mp4' : 'webm';

  const stream = new MediaStream(tracks);
  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 8_000_000 } : undefined);
  const chunks = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };

  const finished = new Promise((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mime || 'video/webm' }));
    recorder.onerror = (event) => reject(event.error ?? new Error('Nagrywanie przerwane'));
  });

  recorder.start(250);
  const started = performance.now();
  await new Promise((resolve) => {
    const tick = () => {
      const elapsed = (performance.now() - started) / 1000;
      onProgress?.(Math.min(1, elapsed / seconds));
      if (elapsed >= seconds) resolve();
      else window.setTimeout(tick, 100);
    };
    tick();
  });
  recorder.stop();
  tracks.forEach((track) => track.stop());
  const elapsed = (performance.now() - started) / 1000;
  const blob = await finished;
  onProgress?.(1);
  return { blob, extension, mime: mime || 'video/webm', seconds: elapsed };
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 6000);
}
