/* BONJIN TOOLS — 共通の部品
   ・入れた写真や文字は、この端末の中だけで処理する（fetch も送信もしない）
   ・保存は <a download>、共有はスマホの共有シート（navigator.share）を使う */
(() => {
'use strict';
const TOOLS = [
  ['photo',   '写真に、枠を。',       '写真フレーム'],
  ['qr',      'デザインQR',           'QRコード'],
  ['collage', '写真コラージュ',       'コラージュ'],
  ['futatsu', 'ふたつの言葉',         '動く文字'],
  ['hanko',   'ハンコメーカー',       'ハンコ'],
  ['dot',     '写真をドット絵に',     'ドット絵'],
  ['nenga',   '年賀状とカレンダー',   '年賀状・カレンダー'],
  ['text',    'テキスト整形',         '全角半角・整形'],
  ['ascii',   '動画を文字に',         'ASCII動画'],
];
const here = (location.pathname.match(/tools\/([a-z]+)\//) || [])[1] || '';

/* footer: other tools */
const others = document.getElementById('bt-others');
if (others) others.innerHTML = TOOLS.map(([slug, name], i) =>
  `<li><a href="../${slug}/"${slug === here ? ' aria-current="page"' : ''}><span>${String(i + 1).padStart(2, '0')}</span>${name}</a></li>`).join('');

/* toast */
let toastEl;
function toast(msg){
  if (!toastEl){ toastEl = document.createElement('div'); toastEl.className = 'bt-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
  toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove('on'), 2200);
}

/* canvas → blob */
const toBlob = (cv, type = 'image/png', q = .92) => new Promise(r => cv.toBlob(r, type, q));
function stamp(){ const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; }
function save(blob, name){
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000); toast('保存しました');
}
const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'], { type:'image/png' })], 'x.png', { type:'image/png' })] })); } catch(e){ return false; } };
async function share(blob, name, text){
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })){
    try { await navigator.share({ files: [file], text: text || '' }); } catch(e){ if (e.name !== 'AbortError') save(blob, name); }
  } else save(blob, name);
}
/* wire a pair of buttons (save / share) to a blob maker */
function out(saveBtn, shareBtn, make, base, text){
  const ext = b => (b.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg').split(';')[0];
  if (saveBtn) saveBtn.addEventListener('click', async () => { const b = await make(); if (b) save(b, `${base}-${stamp()}.${ext(b)}`); });
  if (shareBtn){
    if (!canShareFiles()) shareBtn.hidden = true;
    shareBtn.addEventListener('click', async () => { const b = await make(); if (b) share(b, `${base}-${stamp()}.${ext(b)}`, (typeof text === 'function' ? text() : text) || '#BONJINTOOLS'); });
  }
}

/* files → images (EXIF の向きはブラウザが直す。位置情報などは canvas に描いた時点で消える) */
function loadImage(file){
  return new Promise((res, rej) => { const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { res(img); }; img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('画像を読めませんでした')); }; img.src = url; });
}
function dropzone(el, onFiles){
  const input = el.querySelector('input[type=file]');
  input.addEventListener('change', () => { if (input.files.length) onFiles([...input.files]); input.value = ''; });
  ['dragenter','dragover'].forEach(t => el.addEventListener(t, e => { e.preventDefault(); el.classList.add('over'); }));
  ['dragleave','drop'].forEach(t => el.addEventListener(t, e => { e.preventDefault(); el.classList.remove('over'); }));
  el.addEventListener('drop', e => { const f = [...e.dataTransfer.files].filter(f => f.type.startsWith('image/')); if (f.length) onFiles(f); });
  // ページのどこに落としても受け取る
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { if (el.contains(e.target)) return; e.preventDefault(); const f = [...e.dataTransfer.files].filter(f => f.type.startsWith('image/')); if (f.length) onFiles(f); });
}

/* chips: <div class="chips" data-name="x"><button data-v="a">…</button></div> */
function chips(el, onChange){
  const btns = [...el.querySelectorAll('button')];
  const set = v => { btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); el.dataset.value = v; };
  btns.forEach(b => { b.type = 'button'; b.addEventListener('click', () => { set(b.dataset.v); onChange && onChange(b.dataset.v); }); });
  set((btns.find(b => b.getAttribute('aria-pressed') === 'true') || btns[0]).dataset.v);
  return { get value(){ return el.dataset.value; }, set };
}

/* cover-fit an image into a rect, with optional focus (0..1) */
function cover(ctx, img, x, y, w, h, fx = .5, fy = .5, zoom = 1){
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const s = Math.max(w / iw, h / ih) * zoom, sw = w / s, sh = h / s;
  const sx = Math.max(0, Math.min(iw - sw, (iw - sw) * fx)), sy = Math.max(0, Math.min(ih - sh, (ih - sh) * fy));
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
function rrect(ctx, x, y, w, h, r){ r = Math.min(r, w/2, h/2); ctx.beginPath(); ctx.moveTo(x+r, y); ctx.arcTo(x+w, y, x+w, y+h, r); ctx.arcTo(x+w, y+h, x, y+h, r); ctx.arcTo(x, y+h, x, y, r); ctx.arcTo(x, y, x+w, y, r); ctx.closePath(); }

/* fonts for canvas: wait until the face is actually there */
async function fonts(specs, text){
  if (!document.fonts || !document.fonts.load) return;
  try { await Promise.race([Promise.all(specs.map(s => document.fonts.load(s, text || 'あア亜Aa1'))), new Promise(r => setTimeout(r, 3000))]); } catch(e){}
}

/* 色味: canvas の一部の画素を直接いじる（ctx.filter は Safari で使えないことがあるため） */
function tone(ctx, x, y, w, h, kind){
  if (!kind || kind === 'none') return;
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const im = ctx.getImageData(x, y, w, h), d = im.data, cx = w / 2, cy = h / 2, rr = cx * cx + cy * cy;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){
    const k = (j * w + i) * 4; let r = d[k], g = d[k+1], b = d[k+2];
    const L = .299 * r + .587 * g + .114 * b;
    if (kind === 'mono'){ const v = Math.max(0, Math.min(255, (L - 128) * 1.18 + 128)); r = g = b = v; }
    else if (kind === 'sepia'){ const v = (L - 128) * 1.05 + 128; r = v * 1.07 + 18; g = v * .95 + 8; b = v * .78 - 4; }
    else if (kind === 'pop'){ r = L + (r - L) * 1.45; g = L + (g - L) * 1.45; b = L + (b - L) * 1.45; r = (r - 128) * 1.08 + 128; g = (g - 128) * 1.08 + 128; b = (b - 128) * 1.08 + 128; }
    else if (kind === 'film'){
      // 黒を持ち上げ、緑寄りの影と暖かいハイライト、少し褪せた彩度
      r = L + (r - L) * .82; g = L + (g - L) * .82; b = L + (b - L) * .82;
      r = 22 + r * .9 + 10 * (L / 255); g = 18 + g * .88 + 4; b = 26 + b * .76;
      const dx = i - cx, dy = j - cy, v = 1 - .34 * Math.pow((dx * dx + dy * dy) / rr, 1.4);
      const n = (Math.random() - .5) * 22; r = r * v + n; g = g * v + n; b = b * v + n;
    }
    d[k] = r; d[k+1] = g; d[k+2] = b;
  }
  ctx.putImageData(im, x, y);
}

/* 見本の写真（tools/samples/）で試すボタン */
const SAMPLES = [['sea', '海'], ['flowers', '花畑'], ['night', '夜の街'], ['mountain', '山']];
function samples(el, onFiles, many){
  el.innerHTML = '<span class="bt-label" style="margin-right:4px">見本で試す</span>' + SAMPLES.map(([k, n]) => `<button type="button" data-k="${k}">${n}</button>`).join('') + (many ? '<button type="button" data-k="*">4枚まとめて</button>' : '');
  el.classList.add('bt-samples');
  const get = async k => { const b = await (await fetch(`../samples/${k}.jpg`)).blob(); return new File([b], `${k}.jpg`, { type: 'image/jpeg' }); };
  el.querySelectorAll('button').forEach(b => b.addEventListener('click', async () => {
    onFiles(b.dataset.k === '*' ? await Promise.all(SAMPLES.map(s => get(s[0]))) : [await get(b.dataset.k)]); }));
}

window.BT = { samples, tone, TOOLS, toast, toBlob, save, share, out, loadImage, dropzone, chips, cover, rrect, fonts, stamp, canShareFiles };
})();
