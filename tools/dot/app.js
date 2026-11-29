/* 写真をドット絵に */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
let img = null, small = null;
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const PALS = {
  game: ['#000000','#FCFCFC','#7C7C7C','#BCBCBC','#A80020','#F83800','#FCA044','#F8B800','#00A800','#58D854','#0058F8','#3CBCFC','#6844FC','#D800CC','#F878F8','#AC7C00','#503000','#F0D0B0'].map(hex),
  green: ['#0F380F','#306230','#8BAC0F','#9BBC0F'].map(hex),
  sepia: ['#2A1E16','#5A4030','#8C5E3C','#C49A6C','#EADFCB','#FBF8F1'].map(hex),
  pastel: ['#3A2E24','#F6D9D3','#F3B5A8','#FCE7A8','#BFE3C6','#B9D7EA','#D6C8EE','#FFFFFF','#9C8577'].map(hex),
  mono: ['#111111','#F5F5F0'].map(hex),
};
const pal = BT.chips($('pal'), draw), ratio = BT.chips($('ratio'), () => { prep(); draw(); });
['size','count'].forEach(id => $(id).addEventListener('input', () => { if (id === 'size') prep(); draw(); }));
['dither','grid'].forEach(id => $(id).addEventListener('change', draw));

const onFiles = async files => {
  try { img = await BT.loadImage(files[0]); } catch(e){ BT.toast(e.message); return; }
  $('dropText').textContent = '別の写真にする'; $('empty').hidden = true; cv.hidden = false; $('save').disabled = $('share').disabled = false;
  prep(); draw();
};
BT.dropzone($('drop'), onFiles); BT.samples($('samples'), onFiles);

/* 写真を、ドットの数まで縮める（縮めるときに平均がとれるよう、段階的に） */
function prep(){
  if (!img) return;
  const n = +$('size').value; $('sizeV').textContent = `${n}`;
  const r = ratio.value === '1' ? 1 : img.naturalHeight / img.naturalWidth;
  const w = n, h = Math.max(4, Math.round(n * r));
  let src = document.createElement('canvas'); src.width = Math.min(img.naturalWidth, w * 8); src.height = Math.round(src.width * r);
  BT.cover(src.getContext('2d'), img, 0, 0, src.width, src.height);
  while (src.width / 2 >= w){ const t = document.createElement('canvas'); t.width = Math.max(w, src.width >> 1); t.height = Math.max(h, src.height >> 1); const c = t.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, t.width, t.height); src = t; }
  const s = document.createElement('canvas'); s.width = w; s.height = h; const c = s.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, w, h);
  small = c.getImageData(0, 0, w, h);
}

/* 写真から色を選ぶ：k-means（初期値は明るさの順に散らす） */
function kmeans(data, k){
  const px = []; for (let i = 0; i < data.length; i += 4) px.push([data[i], data[i+1], data[i+2]]);
  const sorted = px.slice().sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  let cen = Array.from({ length: k }, (_, i) => sorted[Math.floor((i + .5) / k * sorted.length)].slice());
  for (let it = 0; it < 12; it++){
    const sum = cen.map(() => [0, 0, 0, 0]);
    for (const p of px){ let bi = 0, bd = 1e9; for (let j = 0; j < k; j++){ const c = cen[j], d = (p[0]-c[0])**2 + (p[1]-c[1])**2 + (p[2]-c[2])**2; if (d < bd){ bd = d; bi = j; } } const s = sum[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
    cen = cen.map((c, j) => sum[j][3] ? [sum[j][0] / sum[j][3], sum[j][1] / sum[j][3], sum[j][2] / sum[j][3]] : c);
  }
  // 少しだけ鮮やかに：ドット絵らしく
  return cen.map(c => { const L = (c[0] + c[1] + c[2]) / 3; return c.map(v => Math.max(0, Math.min(255, L + (v - L) * 1.2))); });
}
// redmean：人の目に近い色の差
const near = (P, r, g, b) => { let bi = 0, bd = 1e12; for (let j = 0; j < P.length; j++){ const c = P[j], rm = (r + c[0]) / 2, dr = r-c[0], dg = g-c[1], db = b-c[2];
  const d = (2 + rm/256)*dr*dr + 4*dg*dg + (2 + (255-rm)/256)*db*db; if (d < bd){ bd = d; bi = j; } } return P[bi]; };
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

function draw(){
  if (!small) return;
  const auto = pal.value === 'auto'; $('countField').style.display = auto ? '' : 'none';
  const k = +$('count').value; $('countV').textContent = auto ? `${k}` : '';
  const P = auto ? kmeans(small.data, k) : PALS[pal.value];
  $('palView').innerHTML = P.map(c => `<i style="background:rgb(${c.map(Math.round).join(',')})"></i>`).join('');
  const { width: w, height: h } = small, d = small.data, out = new Uint8ClampedArray(d.length), dither = $('dither').checked;
  const spread = 255 / Math.max(2, P.length) * .9;
  // 緑・セピア・白黒は明るさだけで選ぶ。ゲーム機風・パステルは、写真を鮮やかにしてから近い色へ
  const byL = ['green', 'sepia', 'mono'].includes(pal.value), sat = auto ? 1 : 1.7;
  const PL = byL ? P.slice().sort((a, b) => (a[0]*.3 + a[1]*.59 + a[2]*.11) - (b[0]*.3 + b[1]*.59 + b[2]*.11)) : P;
  let lo = 255, hi = 0; if (!auto) for (let i = 0; i < d.length; i += 4){ const L = d[i]*.3 + d[i+1]*.59 + d[i+2]*.11; lo = Math.min(lo, L); hi = Math.max(hi, L); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    const i = (y * w + x) * 4, t = dither ? (BAYER[y & 3][x & 3] / 16 - .5) * spread : 0;
    let c;
    if (byL){ const L = ((d[i]*.3 + d[i+1]*.59 + d[i+2]*.11) - lo) / Math.max(1, hi - lo) * 255 + t; c = PL[Math.max(0, Math.min(PL.length - 1, Math.floor(L / 256 * PL.length)))]; }
    else { const k = auto ? 1 : 255 / Math.max(1, hi - lo), o = auto ? 0 : lo, r = (d[i] - o) * k, g = (d[i+1] - o) * k, b = (d[i+2] - o) * k, L = (r + g + b) / 3;
      c = near(P, L + (r - L) * sat + t, L + (g - L) * sat + t, L + (b - L) * sat + t); }
    out[i] = c[0]; out[i+1] = c[1]; out[i+2] = c[2]; out[i+3] = 255;
  }
  const S = Math.max(1, Math.floor(1080 / w)) || 1, gridOn = $('grid').checked;
  cv.width = w * S; cv.height = h * S;
  const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(new ImageData(out, w, h), 0, 0);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(t, 0, 0, cv.width, cv.height);
  if (gridOn && S >= 6){ ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x <= w; x++){ ctx.moveTo(x * S + .5, 0); ctx.lineTo(x * S + .5, cv.height); }
    for (let y = 0; y <= h; y++){ ctx.moveTo(0, y * S + .5); ctx.lineTo(cv.width, y * S + .5); } ctx.stroke(); }
}
BT.out($('save'), $('share'), () => BT.toBlob(cv), 'dot');
})();
