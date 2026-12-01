import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

// Single-thread core: works without COOP/COEP headers, so any static server is fine.
const CORE_BASE = 'https://unpkg.com/@ffmpeg/core@0.12.10/dist/esm';

let ffmpeg = null;
let seq = 0;

function getFFmpeg(onLog) {
  if (ffmpeg) return ffmpeg;
  ffmpeg = new FFmpeg();
  if (onLog) ffmpeg.on('log', ({ message }) => onLog(message));
  return ffmpeg;
}

export async function loadFFmpeg() {
  const ff = getFFmpeg();
  await ff.load({
    coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm'),
  });
  return ff;
}

// Probe whether the browser can decode the source directly (informational:
// H.264-in-MOV often plays natively, HEVC/ProRes never do).
export function probeNative(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    const done = (ok) => { URL.revokeObjectURL(url); resolve(ok); };
    v.addEventListener('loadeddata', () => done(true), { once: true });
    v.addEventListener('error', () => done(false), { once: true });
    setTimeout(() => done(false), 4000);
    v.preload = 'auto';
    v.src = url;
  });
}

function sizeOf(ff, name) {
  return ff.readFile(name).then((d) => d.length).catch(() => 0);
}

export async function convertToMp4(file, { onProgress, onLog }) {
  const ff = getFFmpeg(onLog);
  const id = seq++;
  const input = `in-${id}.mov`;
  const remux = `remux-${id}.mp4`;
  const full = `full-${id}.mp4`;

  if (onProgress) onProgress(0);
  ff.on('progress', ({ progress }) => onProgress && onProgress(progress));
  await ff.writeFile(input, await fetchFile(file));

  // Fast path: if the MOV already holds H.264/AAC, just remux into MP4.
  let code = await ff.exec(['-i', input, '-c', 'copy', '-movflags', '+faststart', remux]);
  let output = remux;
  if (code !== 0 || (await sizeOf(ff, remux)) === 0) {
    // Fallback: transcode to H.264 + AAC (handles HEVC / ProRes / anything).
    code = await ff.exec([
      '-i', input, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
      '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k',
      '-movflags', '+faststart', full,
    ]);
    output = full;
    if (code !== 0) throw new Error(`ffmpeg 退出码 ${code}`);
  }

  const data = await ff.readFile(output);
  await Promise.all([input, remux, full].map((n) => ff.deleteFile(n).catch(() => {})));
  const blob = new Blob([data.buffer], { type: 'video/mp4' });
  return blob;
}