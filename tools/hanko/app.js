/* ハンコメーカー：字を枠いっぱいに伸ばして置き、朱肉のかすれで削る */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'), S = 1000;
const FONTS = { mincho: '"Shippori Mincho B1", "Shippori Mincho", serif', fude: '"Yuji Syuku", "Shippori Mincho", serif', gothic: '"Zen Kaku Gothic New", sans-serif' };
const W8 = { mincho: 800, fude: 400, gothic: 700 };
let seed = Math.random() * 1e9;
const shape = BT.chips($('shape'), () => { $('dateField').hidden = shape.value !== 'date'; draw(); });
const font = BT.chips($('font'), draw), ink = BT.chips($('ink'), draw);
['kasure','rim','dateVal'].forEach(id => $(id).addEventListener('input', draw));
// 入れた字の書体データを読んでから描きなおす（Google Fonts は字ごとに分けて配られる）
const SPECS = ['800 40px "Shippori Mincho B1"', '400 40px "Yuji Syuku"', '700 40px "Zen Kaku Gothic New"'];
['name','top'].forEach(id => $(id).addEventListener('input', () => { draw(); BT.fonts(SPECS, $('name').value + $('top').value).then(draw); }));
$('tilt').addEventListener('change', draw);
$('again').addEventListener('click', () => { seed = Math.random() * 1e9; draw(); });
const d0 = new Date(); $('dateVal').value = `${d0.getFullYear()}-${String(d0.getMonth()+1).padStart(2,'0')}-${String(d0.getDate()).padStart(2,'0')}`;

// 決まった乱数（押しなおすまで、かすれの形を変えない）
function rng(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* 1文字を、箱 (x, y, w, h) に墨の部分がぴったり収まるように伸ばして描く */
function glyph(c, ch, x, y, w, h, f){
  c.save(); c.font = `${W8[f]} 200px ${FONTS[f]}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const m = c.measureText(ch), gw = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) || 200, gh = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) || 200;
  // 伸ばしすぎない：縦横比は 2.2 倍まで
  let sx = w / gw, sy = h / gh; if (sx / sy > 2.2) sx = sy * 2.2; if (sy / sx > 2.2) sy = sx * 2.2;
  const cx = x + w / 2, cy = y + h / 2;
  c.translate(cx, cy); c.scale(sx, sy);
  c.fillText(ch, -gw / 2 + m.actualBoundingBoxLeft, -gh / 2 + m.actualBoundingBoxAscent);
  c.restore();
}
/* 文字を並べる箱：縦書きで右の列から */
function cells(n, x, y, w, h){
  const cols = n <= 3 ? 1 : 2, per = Math.ceil(n / cols), out = [];
  for (let i = 0; i < n; i++){ const col = Math.floor(i / per), row = i % per, inCol = Math.min(per, n - col * per);
    const cw = w / cols, ch = h / inCol; out.push([x + w - (col + 1) * cw, y + row * ch, cw, ch]); }
  return out;
}

function draw(){
  const chars = [...$('name').value.replace(/\s/g, '')].slice(0, 6); if (!chars.length) chars.push('凡');
  const f = font.value, col = ink.value, rim = +$('rim').value * 2.6 / 1000 * S, sh = shape.value;
  const t = document.createElement('canvas'); t.width = t.height = S; const c = t.getContext('2d');
  c.fillStyle = col; c.strokeStyle = col; c.lineWidth = rim;
  const pad = 40, cx = S / 2, cy = S / 2, gap = rim * 1.6 + S * .03;
  if (sh === 'circle'){
    const R = S / 2 - pad; c.beginPath(); c.arc(cx, cy, R - rim / 2, 0, 6.2832); c.stroke();
    const n = chars.length, inner = R - rim - S * .045;
    if (n <= 3){ // 円に内接する縦長の箱に縦一列
      // 字ごとに、その高さで円が許す幅いっぱいまで広げる
      const hh = inner * 2 * (n === 1 ? .72 : n === 2 ? .9 : .92), ch = hh / n;
      for (let i = 0; i < n; i++){ const y0 = cy - hh / 2 + i * ch, far = Math.max(Math.abs(y0 - cy), Math.abs(y0 + ch - cy));
        const ww = n === 1 ? hh : Math.min(hh * 1.1, Math.sqrt(Math.max(0, inner * inner - (far * .82) ** 2)) * 2 * .94);
        glyph(c, chars[i], cx - ww / 2, y0 + ch * .04, ww, ch * .92, f); }
    } else { const s = inner * 2 / Math.SQRT2 * .98; cells(n, cx - s / 2, cy - s / 2, s, s).forEach((b, i) => glyph(c, chars[i], b[0] + 6, b[1] + 6, b[2] - 12, b[3] - 12, f)); }
  } else if (sh === 'square'){
    const s = S - 2 * pad; BT.rrect(c, pad + rim / 2, pad + rim / 2, s - rim, s - rim, S * .02); c.stroke();
    const g = rim + S * .04; cells(chars.length, pad + g, pad + g, s - 2 * g, s - 2 * g).forEach((b, i) => glyph(c, chars[i], b[0] + 5, b[1] + 5, b[2] - 10, b[3] - 10, f));
  } else if (sh === 'oval'){
    const rx = S * .27, ry = S / 2 - pad; c.beginPath(); c.ellipse(cx, cy, rx - rim / 2, ry - rim / 2, 0, 0, 6.2832); c.stroke();
    const n = chars.length, hh = (ry - rim) * 2 * .78, ww = (rx - rim) * 2 * .72;
    cells(Math.min(n, 3), cx - ww / 2, cy - hh / 2, ww, hh).forEach((b, i) => glyph(c, chars[i], b[0] + 4, b[1] + 4, b[2] - 8, b[3] - 8, f));
  } else { // 日付印：上の文字／日付／名前
    const R = S / 2 - pad; c.beginPath(); c.arc(cx, cy, R - rim / 2, 0, 6.2832); c.stroke();
    const band = R * .36; c.lineWidth = rim * .7;
    c.beginPath(); c.moveTo(cx - Math.sqrt(R * R - band * band) + rim, cy - band / 2 - band * .5); c.lineTo(cx + Math.sqrt(R * R - band * band) - rim, cy - band / 2 - band * .5);
    c.moveTo(cx - Math.sqrt(R * R - band * band) + rim, cy + band / 2 + band * .5); c.lineTo(cx + Math.sqrt(R * R - band * band) - rim, cy + band / 2 + band * .5); c.stroke();
    const v = $('dateVal').value.split('-'), ds = v.length === 3 ? `${v[0].slice(2)}.${+v[1]}.${+v[2]}` : '';
    const top = $('top').value.trim(), name = chars.join('');
    const line = (txt, y, h, maxW, fam, wt) => { if (!txt) return; c.save(); c.font = `${wt} ${h}px ${fam}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(txt).width; c.translate(cx, y); if (w > maxW) c.scale(maxW / w, 1); c.fillText(txt, 0, 0); c.restore(); };
    line(top, cy - band * 1.45, band * .62, R * 1.25, FONTS[f], W8[f]);
    line(ds, cy, band * .78, R * 1.6, '"Zen Kaku Gothic New", sans-serif', 700);
    line(name, cy + band * 1.45, band * .7, R * 1.2, FONTS[f], W8[f]);
  }
  // かすれ：大きなむら＋細かい粒で、墨を削る
  const k = +$('kasure').value / 100, r = rng(seed);
  if (k > 0){
    const coarse = document.createElement('canvas'); coarse.width = coarse.height = 40; const cc = coarse.getContext('2d'), ci = cc.createImageData(40, 40);
    for (let i = 0; i < ci.data.length; i += 4){ const v = r() * 255; ci.data[i] = ci.data[i+1] = ci.data[i+2] = v; ci.data[i+3] = 255; } cc.putImageData(ci, 0, 0);
    const big = document.createElement('canvas'); big.width = big.height = S; const bc = big.getContext('2d'); bc.imageSmoothingQuality = 'high'; bc.drawImage(coarse, 0, 0, S, S);
    const F = bc.getImageData(0, 0, S, S).data, im = c.getImageData(0, 0, S, S), d = im.data;
    for (let i = 0; i < d.length; i += 4){ if (!d[i+3]) continue;
      const field = F[i] / 255 * .65 + r() * .35;
      if (field < k * .55) d[i+3] = 0; else d[i+3] = d[i+3] * Math.min(1, .78 + (field - k * .55) * 1.4); }
    c.putImageData(im, 0, 0);
  }
  cv.width = cv.height = S; const x = cv.getContext('2d'); x.clearRect(0, 0, S, S);
  x.save(); x.translate(S / 2, S / 2); if ($('tilt').checked) x.rotate((r() - .5) * .14); x.drawImage(t, -S / 2, -S / 2); x.restore();
}
BT.out($('save'), $('share'), () => BT.toBlob(cv), 'hanko');
BT.fonts(['800 40px "Shippori Mincho B1"', '400 40px "Yuji Syuku"', '700 40px "Zen Kaku Gothic New"'], '凡人山田佐藤鈴木田中THEBONJIN0123456789.').then(draw);
draw();
})();
