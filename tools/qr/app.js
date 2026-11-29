/* デザインQR */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv');
let logo = null;
const kind = BT.chips($('kind'), () => { $('urlField').hidden = kind.value !== 'url'; $('wifiField').hidden = kind.value !== 'wifi'; draw(); });
const preset = BT.chips($('preset'), v => { const [f, b] = v.split(','); $('fg').value = f; $('bgc').value = b; draw(); });
const dot = BT.chips($('dot'), draw), eye = BT.chips($('eye'), draw), card = BT.chips($('card'), () => { $('titleField').hidden = card.value !== 'card'; draw(); });
const center = BT.chips($('center'), () => { $('emoji').hidden = center.value !== 'emoji'; $('logoDrop').hidden = center.value !== 'image'; draw(); });
['text','ssid','wpass','emoji','title','sub','fg','bgc'].forEach(id => $(id).addEventListener('input', draw));
BT.dropzone($('logoDrop'), async f => { try { logo = await BT.loadImage(f[0]); draw(); } catch(e){ BT.toast(e.message); } });

const esc = s => s.replace(/([\\;,:"])/g, '\\$1');
function content(){
  if (kind.value === 'wifi'){ const s = $('ssid').value, p = $('wpass').value; return `WIFI:T:${p ? 'WPA' : 'nopass'};S:${esc(s)};${p ? `P:${esc(p)};` : ''};`; }
  return $('text').value.trim() || ' ';
}
const lum = h => { const n = parseInt(h.slice(1), 16); return .299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255); };

/* 描画のしくみを、canvas と SVG で共有する */
function canvasPen(ctx){ return {
  fill(c){ ctx.fillStyle = c; },
  circle(x, y, r){ ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); },
  rect(x, y, w, h, r = [0, 0, 0, 0]){ const [a, b, c, d] = r; ctx.beginPath(); ctx.moveTo(x + a, y); ctx.lineTo(x + w - b, y); ctx.arcTo(x + w, y, x + w, y + b, b); ctx.lineTo(x + w, y + h - c); ctx.arcTo(x + w, y + h, x + w - c, y + h, c); ctx.lineTo(x + d, y + h); ctx.arcTo(x, y + h, x, y + h - d, d); ctx.lineTo(x, y + a); ctx.arcTo(x, y, x + a, y, a); ctx.closePath(); ctx.fill(); },
  poly(pts){ ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); },
}; }
function svgPen(out){ let col = '#000'; const f = n => +n.toFixed(2); return {
  fill(c){ col = c; },
  circle(x, y, r){ out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${col}"/>`); },
  rect(x, y, w, h, r = [0, 0, 0, 0]){ const [a, b, c, d] = r.map(f); x = f(x); y = f(y); w = f(w); h = f(h);
    out.push(`<path fill="${col}" d="M${x + a} ${y}H${f(x + w - b)}A${b} ${b} 0 0 1 ${f(x + w)} ${f(y + b)}V${f(y + h - c)}A${c} ${c} 0 0 1 ${f(x + w - c)} ${f(y + h)}H${f(x + d)}A${d} ${d} 0 0 1 ${x} ${f(y + h - d)}V${f(y + a)}A${a} ${a} 0 0 1 ${f(x + a)} ${y}Z"/>`); },
  poly(pts){ out.push(`<path fill="${col}" d="M${pts.map(p => p.map(f).join(' ')).join('L')}Z"/>`); },
}; }

/* QR を (ox, oy) から、1マス m で描く */
function paintQR(pen, q, ox, oy, m, fg, bg){
  // 細かいQRでは、丸・ひし形の点は読み取りにくいので、つながる角丸に切り替える
  const S = q.size, st = q.version > 12 && (dot.value === 'round' || dot.value === 'diamond') ? 'soft' : dot.value;
  pen.fill(fg);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
    if (!q.get(x, y) || q.isFinder(x, y) || hole(q, x, y)) continue;
    const X = ox + x * m, Y = oy + y * m;
    if (st === 'square') pen.rect(X, Y, m, m);
    else if (st === 'round') pen.circle(X + m / 2, Y + m / 2, m * .46);
    else if (st === 'diamond') pen.poly([[X + m / 2, Y - m * .02], [X + m * 1.02, Y + m / 2], [X + m / 2, Y + m * 1.02], [X - m * .02, Y + m / 2]]);
    else { // soft: 隣どうしをつないだ丸
      pen.circle(X + m / 2, Y + m / 2, m / 2);
      const ok = (a, b) => q.get(a, b) && !q.isFinder(a, b) && !hole(q, a, b);
      if (ok(x + 1, y)) pen.rect(X + m / 2, Y, m, m);
      if (ok(x, y + 1)) pen.rect(X, Y + m / 2, m, m);
    }
  }
  // 角の目
  for (const [ex, ey] of [[0, 0], [S - 7, 0], [0, S - 7]]){
    const X = ox + ex * m, Y = oy + ey * m, e = eye.value;
    const R = e === 'square' ? [0, 0, 0, 0] : e === 'circle' ? [3.5, 3.5, 3.5, 3.5] : e === 'leaf' ? [3, .6, 3, .6] : [1.8, 1.8, 1.8, 1.8];
    const r5 = R.map(r => Math.max(0, r - 1)), r3 = e === 'circle' ? [1.5, 1.5, 1.5, 1.5] : R.map(r => Math.max(0, r * .55));
    pen.fill(fg); pen.rect(X, Y, 7 * m, 7 * m, R.map(r => r * m));
    pen.fill(bg); pen.rect(X + m, Y + m, 5 * m, 5 * m, r5.map(r => r * m));
    pen.fill(fg); pen.rect(X + 2 * m, Y + 2 * m, 3 * m, 3 * m, r3.map(r => r * m));
  }
}
let holeN = 0;
const hole = (q, x, y) => { if (!holeN) return false; const c = (q.size - 1) / 2, h = holeN / 2; return Math.abs(x - c) <= h && Math.abs(y - c) <= h; };

let lastQ = null;
function layout(q){
  const plain = card.value === 'plain', S = q.size;
  if (plain){ const m = Math.max(10, Math.floor(1080 / (S + 8))); return { W: (S + 8) * m, H: (S + 8) * m, ox: 4 * m, oy: 4 * m, m, plain }; }
  // 1マスは最低10px：細かいQRほど、画像ごと大きくする
  const m = Math.max(10, Math.floor(720 / S)), qw = m * S, k = Math.max(1, qw / 720), W = Math.round(1080 * k), title = $('title').value.trim(), sub = $('sub').value.trim();
  const top = (title ? 210 : 120) * k, bottom = (sub ? 190 : 120) * k, H = Math.round(top + qw + bottom);
  return { W, H, ox: (W - qw) / 2, oy: top, m, plain, title, sub, qw, k };
}
function draw(){
  const fg = $('fg').value, bg = $('bgc').value; $('warn').hidden = lum(fg) < lum(bg) - 40;
  const useCenter = center.value !== 'none' && (center.value === 'emoji' ? $('emoji').value.trim() : logo);
  let q; try { q = QR.make(content(), useCenter ? 'H' : 'M'); } catch(e){ $('info').textContent = e.message; return; }
  lastQ = q;
  // 真ん中の穴：小さいQRでは大きめ、細かいQRでは控えめに（読み取りやすさのため）
  holeN = useCenter ? Math.max(5, Math.round(q.size * (q.version <= 6 ? .26 : q.version <= 12 ? .2 : .14)) | 1) : 0;
  const L = layout(q), ctx = cv.getContext('2d');
  cv.width = L.W; cv.height = L.H;
  ctx.clearRect(0, 0, L.W, L.H);
  if (!L.plain){ ctx.fillStyle = bg; BT.rrect(ctx, 0, 0, L.W, L.H, 56 * L.k); ctx.fill(); } else { ctx.fillStyle = bg; ctx.fillRect(0, 0, L.W, L.H); }
  paintQR(canvasPen(ctx), q, L.ox, L.oy, L.m, fg, bg);
  if (useCenter){ const c = L.ox + q.size * L.m / 2, cy = L.oy + q.size * L.m / 2, s = (holeN - 1) * L.m;
    if (center.value === 'emoji'){ ctx.font = `${s * .82}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Zen Kaku Gothic New",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fg; ctx.fillText($('emoji').value.trim(), c, cy + s * .04); }
    else { ctx.save(); BT.rrect(ctx, c - s / 2, cy - s / 2, s, s, s * .18); ctx.clip(); BT.cover(ctx, logo, c - s / 2, cy - s / 2, s, s); ctx.restore(); } }
  if (!L.plain){
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (L.title){ let fs = 64 * L.k; ctx.font = `700 ${fs}px "Shippori Mincho", serif`; const w = ctx.measureText(L.title).width; if (w > 920 * L.k){ fs *= 920 * L.k / w; ctx.font = `700 ${fs}px "Shippori Mincho", serif`; } ctx.fillText(L.title, L.W / 2, 118 * L.k); }
    if (L.sub){ let fs = 40 * L.k; ctx.font = `500 ${fs}px "Zen Kaku Gothic New", sans-serif`; const w = ctx.measureText(L.sub).width; if (w > 920 * L.k){ fs *= 920 * L.k / w; ctx.font = `500 ${fs}px "Zen Kaku Gothic New", sans-serif`; } ctx.fillText(L.sub, L.W / 2, L.oy + L.qw + 96 * L.k); }
  }
  $('info').textContent = `${q.size}×${q.size}マス（型番 ${q.version}・誤り訂正 ${useCenter ? 'H' : 'M'}）` + (q.version > 12 && (dot.value === 'round' || dot.value === 'diamond') ? '　中身が長いので、点は「つながる角丸」で描いています。' : '');
}
function svg(){
  const q = lastQ; if (!q) return null;
  const fg = $('fg').value, bg = $('bgc').value, m = 10, S = (q.size + 8) * m, out = [];
  out.push(`<rect width="${S}" height="${S}" fill="${bg}"/>`);
  paintQR(svgPen(out), q, 4 * m, 4 * m, m, fg, bg);
  if (holeN && center.value === 'emoji'){ const c = S / 2, s = (holeN - 1) * m; out.push(`<text x="${c}" y="${c}" font-size="${(s * .82).toFixed(1)}" text-anchor="middle" dominant-baseline="central" fill="${fg}">${$('emoji').value.trim().replace(/[<&>]/g, '')}</text>`); }
  if (holeN && center.value === 'image' && logo){ const c = S / 2, s = (holeN - 1) * m, t = document.createElement('canvas'); t.width = t.height = 256; BT.cover(t.getContext('2d'), logo, 0, 0, 256, 256);
    out.push(`<image x="${c - s / 2}" y="${c - s / 2}" width="${s}" height="${s}" href="${t.toDataURL('image/png')}"/>`); }
  return new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S * 3}" height="${S * 3}">${out.join('')}</svg>`], { type: 'image/svg+xml' });
}
BT.out($('save'), $('share'), () => BT.toBlob(cv), 'qr');
BT.out($('svg'), null, async () => svg(), 'qr');
BT.fonts(['700 40px "Shippori Mincho"', '500 40px "Zen Kaku Gothic New"'], 'BONJIN TOOLS スキャンしてね').then(draw);
draw();
})();
