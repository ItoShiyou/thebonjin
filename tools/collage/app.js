/* 写真コラージュ */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const W = 1080, MAX = 9;
let imgs = [], layoutI = 0, sel = -1, rects = [];

/* layouts: rectangles in a unit box */
const rows = (...counts) => { const out = [], h = 1 / counts.length; counts.forEach((n, j) => { for (let i = 0; i < n; i++) out.push([i / n, j * h, 1 / n, h]); }); return out; };
const cols = (...counts) => rows(...counts).map(([x, y, w, h]) => [y, x, h, w]);
const LAYOUTS = {
  1: [rows(1)],
  2: [rows(2), rows(1, 1)],
  3: [[[0, 0, .6, 1], [.6, 0, .4, .5], [.6, .5, .4, .5]], rows(3), [[0, 0, 1, .6], [0, .6, .5, .4], [.5, .6, .5, .4]], rows(1, 1, 1)],
  4: [rows(2, 2), [[0, 0, 1, .62], [0, .62, 1/3, .38], [1/3, .62, 1/3, .38], [2/3, .62, 1/3, .38]], [[0, 0, .62, 1], [.62, 0, .38, 1/3], [.62, 1/3, .38, 1/3], [.62, 2/3, .38, 1/3]], rows(4)],
  5: [rows(2, 3), cols(2, 3), [[0, 0, .6, .6], [.6, 0, .4, .3], [.6, .3, .4, .3], [0, .6, .5, .4], [.5, .6, .5, .4]]],
  6: [rows(3, 3), rows(2, 2, 2), [[0, 0, 2/3, 2/3], [2/3, 0, 1/3, 1/3], [2/3, 1/3, 1/3, 1/3], [0, 2/3, 1/3, 1/3], [1/3, 2/3, 1/3, 1/3], [2/3, 2/3, 1/3, 1/3]]],
  7: [rows(3, 4), rows(2, 3, 2), cols(3, 4)],
  8: [rows(4, 4), rows(2, 2, 2, 2), rows(3, 2, 3)],
  9: [rows(3, 3, 3)],
};
LAYOUTS[9][1] = [[0, 0, .5, .5], [.5, 0, .25, .25], [.75, 0, .25, .25], [.5, .25, .25, .25], [.75, .25, .25, .25], [0, .5, .25, .25], [.25, .5, .25, .25], [0, .75, .5, .25], [.5, .5, .5, .5]];

const ratio = BT.chips($('ratio'), draw), bg = BT.chips($('bg'), draw), tone = BT.chips($('tone'), draw);
['gap','radius'].forEach(id => $(id).addEventListener('input', draw));

async function add(files){
  const room = MAX - imgs.length; if (room <= 0){ BT.toast('9枚までです'); return; }
  for (const f of files.slice(0, room)){ try { imgs.push({ img: await BT.loadImage(f), url: URL.createObjectURL(f) }); } catch(e){} }
  if (files.length > room) BT.toast('9枚までです');
  layoutI = 0; sel = -1; refresh();
}
BT.dropzone($('drop'), add); BT.samples($('samples'), add, true);

function refresh(){
  $('thumbs').innerHTML = imgs.map((o, i) => `<div><img src="${o.url}" alt=""><button type="button" data-i="${i}" aria-label="外す">×</button></div>`).join('');
  $('thumbs').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { imgs.splice(+b.dataset.i, 1); layoutI = 0; sel = -1; refresh(); }));
  const has = imgs.length > 0; $('empty').hidden = has; cv.hidden = !has; $('save').disabled = $('share').disabled = !has;
  const L = LAYOUTS[imgs.length] || [];
  $('layouts').innerHTML = L.map((l, i) => `<button type="button" aria-pressed="${i === layoutI}" data-i="${i}" aria-label="並べ方${i + 1}"><svg viewBox="0 0 40 40">${l.map(([x, y, w, h]) => `<rect x="${x * 40 + 1}" y="${y * 40 + 1}" width="${w * 40 - 2}" height="${h * 40 - 2}" rx="1.5" fill="#8C5E3C" opacity=".75"/>`).join('')}</svg></button>`).join('');
  $('layouts').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { layoutI = +b.dataset.i; refresh(); }));
  draw();
}

function render(target, showSel){
  const c = target.getContext('2d'), H = Math.round(W * +ratio.value);
  target.width = W; target.height = H;
  c.fillStyle = bg.value; c.fillRect(0, 0, W, H);
  const L = (LAYOUTS[imgs.length] || [])[layoutI] || [];
  const g = +$('gap').value * W / 1080, r = +$('radius').value * W / 1080;
  rects = L.map(([x, y, w, h]) => [g + x * (W - g) , g + y * (H - g), w * (W - g) - g, h * (H - g) - g]);
  rects.forEach(([x, y, w, h], i) => {
    const o = imgs[i]; if (!o) return;
    const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(w)); t.height = Math.max(1, Math.round(h));
    const tc = t.getContext('2d'); BT.cover(tc, o.img, 0, 0, t.width, t.height); BT.tone(tc, 0, 0, t.width, t.height, tone.value);
    c.save(); BT.rrect(c, x, y, w, h, r); c.clip(); c.drawImage(t, x, y, w, h); c.restore();
    if (showSel && i === sel){ c.save(); c.lineWidth = 8; c.strokeStyle = '#B8432F'; BT.rrect(c, x + 4, y + 4, w - 8, h - 8, Math.max(0, r - 4)); c.stroke(); c.restore(); }
  });
}
function draw(){ if (imgs.length) render(cv, true); }

cv.addEventListener('click', e => {
  const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * cv.width / b.width, y = (e.clientY - b.top) * cv.height / b.height;
  const i = rects.findIndex(([rx, ry, rw, rh]) => x >= rx && x <= rx + rw && y >= ry && y <= ry + rh);
  if (i < 0 || i >= imgs.length) return;
  if (sel < 0){ sel = i; } else { if (sel !== i){ [imgs[sel], imgs[i]] = [imgs[i], imgs[sel]]; } sel = -1; refresh(); return; }
  draw();
});
BT.out($('save'), $('share'), () => { const o = document.createElement('canvas'); render(o, false); return BT.toBlob(o, 'image/jpeg', .93); }, 'collage');
})();
