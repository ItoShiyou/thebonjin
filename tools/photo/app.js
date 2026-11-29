/* 写真に、枠を。 */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
let img = null, fileDate = null;
const W = 1080;
const frame = BT.chips($('frame'), draw), ratio = BT.chips($('ratio'), draw), tone = BT.chips($('tone'), draw), paper = BT.chips($('paper'), draw);
['cap','dateVal'].forEach(id => $(id).addEventListener('input', draw));
['date','tilt'].forEach(id => $(id).addEventListener('change', draw));
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
$('dateVal').value = iso(new Date());

const onFiles = async files => {
  try { img = await BT.loadImage(files[0]); } catch(e){ BT.toast(e.message); return; }
  fileDate = files[0].lastModified ? new Date(files[0].lastModified) : null;
  if (fileDate) $('dateVal').value = iso(fileDate);
  $('dropText').textContent = '別の写真にする';
  $('empty').hidden = true; cv.hidden = false; $('save').disabled = $('share').disabled = false;
  await BT.fonts(['600 40px "Klee One"', '500 40px "Cormorant Garamond"'], $('cap').value + 'あいう');
  draw();
};
BT.dropzone($('drop'), onFiles); BT.samples($('samples'), onFiles);

function dateText(){
  const v = $('dateVal').value; if (!v) return '';
  const [y, m, d] = v.split('-'); return `'${y.slice(2)}  ${+m}  ${+d}`;
}
function stampDate(x, y, s){
  const t = dateText(); if (!t) return;
  ctx.save(); ctx.font = `700 ${s}px "Courier New", ui-monospace, monospace`; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(255,120,30,.9)'; ctx.shadowBlur = s * .5; ctx.fillStyle = '#FF9A3C'; ctx.fillText(t, x, y);
  ctx.shadowBlur = 0; ctx.globalAlpha = .9; ctx.fillStyle = '#FFC27A'; ctx.fillText(t, x, y); ctx.restore();
}
function photo(x, y, w, h){
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); BT.cover(ctx, img, x, y, w, h); ctx.restore();
  BT.tone(ctx, x, y, w, h, tone.value);
}
function luminance(hex){ const n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; }

function draw(){
  if (!img) return;
  const f = frame.value, cap = $('cap').value.trim(), useDate = $('date').checked;
  const r = ratio.value === 'orig' ? img.naturalHeight / img.naturalWidth : +ratio.value;
  const bg = paper.value, inkOn = luminance(bg) < .5 ? '#F3ECDF' : '#3A2E24';
  $('bgField').style.display = f === 'polaroid' || f === 'border' ? '' : 'none';
  $('tiltRow').style.display = f === 'polaroid' ? '' : 'none';
  const card = document.createElement('canvas'), c = card.getContext('2d');
  let pw, ph, px, py, cw, ch;
  if (f === 'polaroid'){ const m = W * .06; pw = W - 2 * m; ph = pw * r; cw = W; ch = ph + m + W * .24; px = m; py = m; }
  else if (f === 'border'){ const m = W * .07; pw = W - 2 * m; ph = pw * r; cw = W; ch = ph + 2 * m + (cap ? W * .09 : 0); px = m; py = m; }
  else if (f === 'film'){ const s = W * .12; pw = W; ph = W * r; cw = W; ch = ph + 2 * s; px = 0; py = s; }
  else { pw = W; ph = W * r; cw = W; ch = ph; px = 0; py = 0; }
  // 写真は本体の ctx で描いてから、カードへ写す（tone が getImageData を使うため）
  cv.width = Math.round(cw); cv.height = Math.round(ch);
  ctx.fillStyle = f === 'film' ? '#14110F' : (f === 'none' ? '#000' : bg); ctx.fillRect(0, 0, cv.width, cv.height);
  photo(px, py, pw, ph);
  if (f === 'polaroid'){
    // 写真のふちに、ごく薄い影
    ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 2; ctx.strokeRect(px, py, pw, ph);
    if (cap){ ctx.fillStyle = inkOn; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let fs = W * .06; ctx.font = `600 ${fs}px "Klee One", "Shippori Mincho", serif`;
      const tw = ctx.measureText(cap).width; if (tw > pw * .92){ fs *= pw * .92 / tw; ctx.font = `600 ${fs}px "Klee One", "Shippori Mincho", serif`; }
      ctx.fillText(cap, W / 2, py + ph + (ch - py - ph) / 2); }
    if (useDate) stampDate(px + pw - W * .03, py + ph - W * .035, W * .045);
  } else if (f === 'border'){
    if (cap){ ctx.fillStyle = inkOn; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let fs = W * .042; ctx.font = `600 ${fs}px "Shippori Mincho", serif`;
      const tw = ctx.measureText(cap).width; if (tw > pw * .9){ fs *= pw * .9 / tw; ctx.font = `600 ${fs}px "Shippori Mincho", serif`; }
      ctx.fillText(cap, W / 2, py + ph + (ch - py - ph) / 2); }
    if (useDate) stampDate(px + pw - W * .03, py + ph - W * .035, W * .045);
  } else if (f === 'film'){
    const s = W * .12, hw = W * .036, hh = W * .05, gap = W * .072;
    ctx.fillStyle = '#F3ECDF';
    for (const yy of [s * .2, ch - s * .2 - hh * .62]) for (let x = gap * .4; x < W; x += gap) { BT.rrect(ctx, x, yy, hw, hh * .62, hw * .18); ctx.fill(); }
    ctx.fillStyle = '#E8A23A'; ctx.font = `500 ${W * .028}px "Courier New", ui-monospace, monospace`; ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillText('BONJIN 400', W * .05, s * .78); ctx.textAlign = 'right'; ctx.fillText('▸ 24', W * .95, s * .78);
    ctx.textAlign = 'left'; ctx.fillText(cap ? cap : '24A', W * .05, ch - s * .78);
    if (useDate) stampDate(W - W * .04, py + ph - W * .035, W * .045);
  } else {
    if (cap){ ctx.save(); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = W * .012; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 ${W * .048}px "Shippori Mincho", serif`; ctx.fillText(cap, W * .05, ch - W * .05); ctx.restore(); }
    if (useDate) stampDate(W - W * .04, ch - W * .04, W * .045);
  }
  if (f === 'polaroid' && $('tilt').checked){
    // 机の上に置いたように：紙の背景に少し傾けて
    c.canvas.width = Math.round(cw * 1.18); c.canvas.height = Math.round(Math.max(ch * 1.14, cw * 1.18));
    const S = c.canvas.width, T = c.canvas.height;
    const grd = c.createLinearGradient(0, 0, S, T); grd.addColorStop(0, '#E9DFCF'); grd.addColorStop(1, '#D8C9B1'); c.fillStyle = grd; c.fillRect(0, 0, S, T);
    c.translate(S / 2, T / 2); c.rotate(-.045);
    c.shadowColor = 'rgba(58,46,36,.32)'; c.shadowBlur = W * .04; c.shadowOffsetY = W * .016;
    c.drawImage(cv, -cw / 2, -ch / 2);
    cv.width = S; cv.height = T; ctx.drawImage(card, 0, 0);
  }
}
BT.out($('save'), $('share'), () => BT.toBlob(cv, 'image/jpeg', .93), 'photo');
})();
