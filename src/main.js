import { loadFFmpeg, convertToMp4, probeNative } from './converter.js';

const $ = (id) => document.getElementById(id);
const drop = $('drop');
const fileInput = $('file');
const fileName = $('fileName');
const convertBtn = $('convert');
const statusEl = $('status');
const preview = $('preview');
const download = $('download');

let current = null;
let loaded = false;

function setStatus(text, kind = '') {
  statusEl.textContent = text;
  statusEl.className = 'status' + (kind ? ' ' + kind : '');
}

function select(file) {
  current = file;
  fileName.textContent = `${file.name} · ${(file.size / 1024).toFixed(1)} KB`;
  convertBtn.disabled = false;
  preview.hidden = true;
  download.hidden = true;
  setStatus('');
}

$('pick').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => fileInput.files[0] && select(fileInput.files[0]));

['dragenter', 'dragover'].forEach((e) =>
  drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach((e) =>
  drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', (ev) => ev.dataTransfer.files[0] && select(ev.dataTransfer.files[0]));

convertBtn.addEventListener('click', async () => {
  if (!current) return;
  convertBtn.disabled = true;
  try {
    if (!loaded) {
      setStatus('首次加载 ffmpeg.wasm（约 30MB，请稍候）…');
      await loadFFmpeg();
      loaded = true;
    }
    const native = await probeNative(current);
    setStatus(native ? '浏览器可原生解码，仍转换为通用 MP4…' : '需要转码（HEVC/ProRes 等）…');

    const blob = await convertToMp4(current, {
      onProgress: (p) => setStatus(`转换中 ${Math.round((p || 0) * 100)}%`),
    });

    const url = URL.createObjectURL(blob);
    preview.src = url;
    preview.hidden = false;
    download.href = url;
    download.download = current.name.replace(/\.mov$/i, '') + '.mp4';
    download.hidden = false;
    setStatus('完成 ✓', 'done');
  } catch (err) {
    console.error(err);
    setStatus('转换失败：' + err.message, 'error');
  } finally {
    convertBtn.disabled = false;
  }
});