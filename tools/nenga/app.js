/* 年賀状とカレンダー */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
let nPhoto = null, cPhoto = null;
const MIN = '"Shippori Mincho", serif', GO = '"Zen Kaku Gothic New", sans-serif', EN = '"Cormorant Garamond", serif', FUDE = '"Yuji Syuku", "Shippori Mincho", serif';
const draw = () => mode.value === 'nenga' ? nenga() : calendar();
const mode = BT.chips($('mode'), () => { $('nengaPanel').hidden = mode.value !== 'nenga'; $('calPanel').hidden = mode.value !== 'cal'; draw(); });
const tpl = BT.chips($('tpl'), draw), theme = BT.chips($('theme'), draw), nsize = BT.chips($('nsize'), draw);
const span = BT.chips($('span'), draw), csize = BT.chips($('csize'), draw), wk = BT.chips($('wk'), draw), ctheme = BT.chips($('ctheme'), draw);
['msg','from','ctitle'].forEach(id => $(id).addEventListener('input', () => { draw(); BT.fonts(SPECS, $(id).value).then(draw); }));
['year','month','holName'].forEach(id => $(id).addEventListener('change', draw));
for (let y = 2026; y <= 2030; y++) $('year').insertAdjacentHTML('beforeend', `<option value="${y}"${y === 2027 ? ' selected' : ''}>${y}年</option>`);
for (let m = 1; m <= 12; m++) $('month').insertAdjacentHTML('beforeend', `<option value="${m}">${m}月</option>`);
const onN = async f => { try { nPhoto = await BT.loadImage(f[0]); $('nDropText').textContent = '別の写真にする'; tpl.set('photo'); draw(); } catch(e){ BT.toast(e.message); } };
const onC = async f => { try { cPhoto = await BT.loadImage(f[0]); $('cDropText').textContent = '別の写真にする'; draw(); } catch(e){ BT.toast(e.message); } };
BT.dropzone($('nDrop'), onN); BT.samples($('nSamples'), onN); BT.dropzone($('cDrop'), onC); BT.samples($('cSamples'), onC);

/* ── 文字 ── */
function text(s, x, y, size, font, color, align = 'center', base = 'middle', maxW = 0){
  // font は 'ウェイト|書体' でも書ける
  const [wt, fam] = font.includes('|') ? font.split('|') : ['', font], F = z => `${wt ? wt + ' ' : ''}${z}px ${fam}`;
  ctx.save(); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base; ctx.font = F(size);
  if (maxW){ const w = ctx.measureText(s).width; if (w > maxW){ ctx.font = F(size * maxW / w); } }
  ctx.fillText(s, x, y); ctx.restore();
}
function vtext(s, x, y, size, font, color, gap = 1.05){ // 縦書き（上から下へ）
  [...s].forEach((ch, i) => { const rot = 'ー〜…―'.includes(ch);
    ctx.save(); ctx.translate(x, y + (i + .5) * size * gap); if (rot) ctx.rotate(Math.PI / 2);
    const [wt, fam] = font.includes('|') ? font.split('|') : ['', font];
    ctx.fillStyle = color; ctx.font = `${wt} ${size}px ${fam}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch, 0, 0); ctx.restore(); });
}

/* ── ひつじ ── */
function sheep(x, y, s, wool, faceC, cheek){
  ctx.save(); ctx.translate(x, y);
  // あし
  ctx.fillStyle = faceC; [[-.32, .3], [-.1, .34], [.14, .34], [.34, .3]].forEach(([a, b]) => { BT.rrect(ctx, a * s - s * .045, b * s, s * .09, s * .2, s * .04); ctx.fill(); });
  // もこもこの体
  ctx.fillStyle = wool; ctx.strokeStyle = 'rgba(58,46,36,.18)'; ctx.lineWidth = s * .012;
  const puffs = []; for (let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2; puffs.push([Math.cos(a) * s * .44, Math.sin(a) * s * .27, s * .17]); }
  puffs.forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(a, b, r, 0, 6.2832); ctx.fill(); ctx.stroke(); });
  ctx.beginPath(); ctx.ellipse(0, 0, s * .45, s * .28, 0, 0, 6.2832); ctx.fill();
  // 顔
  const hx = -s * .48, hy = -s * .12;
  ctx.fillStyle = faceC; ctx.beginPath(); ctx.ellipse(hx - s * .13, hy - s * .02, s * .1, s * .045, -.5, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx + s * .12, hy - s * .05, s * .1, s * .045, .5, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx, hy + s * .03, s * .14, s * .17, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = wool; [[-.07, -.13, .07], [.02, -.15, .075], [.1, -.12, .065]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(hx + a * s, hy + b * s, r * s, 0, 6.2832); ctx.fill(); });
  ctx.fillStyle = '#FFFFFF'; [[-.055, .0], [.055, .0]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(hx + a * s, hy + b * s, s * .022, 0, 6.2832); ctx.fill(); });
  ctx.fillStyle = cheek; [[-.08, .07], [.08, .07]].forEach(([a, b]) => { ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(hx + a * s, hy + b * s, s * .028, 0, 6.2832); ctx.fill(); });
  ctx.restore();
}

/* ── 年賀状 ── */
const THEMES = {
  paper:  { bg: '#F3ECDF', ink: '#3A2E24', acc: '#B8432F', wool: '#FFFFFF', face: '#3A2E24', sub: '#7A6755' },
  kohaku: { bg: '#FFFFFF', ink: '#2A2422', acc: '#C8322B', wool: '#FFFFFF', face: '#2A2422', sub: '#6E6460' },
  night:  { bg: '#1D1A2A', ink: '#F3ECDF', acc: '#E0B04A', wool: '#F7F3EA', face: '#5A4A3E', sub: '#B9B0C9' },
  sakura: { bg: '#F8E3E0', ink: '#4A3434', acc: '#D2563F', wool: '#FFFFFF', face: '#4A3434', sub: '#8E6E6A' },
};
const SIZES = { hagaki: [1000, 1480], square: [1080, 1080], story: [1080, 1920], a4: [1240, 1754], phone: [1179, 2556], desk: [1920, 1080] };

function nenga(){
  const [W, H] = SIZES[nsize.value], T = THEMES[theme.value], t = tpl.value;
  cv.width = W; cv.height = H; const u = Math.min(W, H * .72);
  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
  if (theme.value === 'kohaku'){ ctx.fillStyle = T.acc; ctx.fillRect(0, 0, W, H * .018); ctx.fillRect(0, H - H * .018, W, H * .018); }
  if (theme.value === 'night'){ const r = mulberry(7); ctx.fillStyle = '#F3ECDF'; for (let i = 0; i < 90; i++){ ctx.globalAlpha = .2 + r() * .6; ctx.beginPath(); ctx.arc(r() * W, r() * H * .7, r() * 2.2 + .6, 0, 6.2832); ctx.fill(); } ctx.globalAlpha = 1; }
  const msg = $('msg').value.split('\n').map(s => s.trim()).filter(Boolean), from = $('from').value.trim();
  const footer = (yTop) => { // ひとこと・日付・差出人
    let y = yTop; const fs = u * .036;
    msg.forEach(l => { text(l, W / 2, y, fs, MIN, T.ink, 'center', 'middle', W * .84); y += fs * 1.75; });
    y += fs * .5; text('令和九年　元旦', W / 2, y, fs * .82, MIN, T.sub); y += fs * 1.9;
    if (from) text(from, W / 2, y, fs * 1.05, MIN, T.ink, 'center', 'middle', W * .8);
  };
  const tall = H / W > 1.2, foot = H - (msg.length * 1.75 + 4.2) * u * .036 - H * .06;
  if (t === 'kinga'){
    const fs = tall ? u * .15 : u * .13;
    vtext('謹賀新年', W * (tall ? .76 : .78), H * .07, fs, '800|' + MIN, T.acc, 1.06);
    sheep(W * .4, tall ? H * .42 : H * .42, u * (tall ? .5 : .44), T.wool, T.face, T.acc);
    text('2027', W * .4, tall ? H * .2 : H * .17, u * .09, EN, T.ink, 'center', 'middle');
    footer(foot);
  } else if (t === 'hny'){
    italic('Happy New Year', W / 2, H * (tall ? .12 : .11), u * .105, T.ink, W * .9);
    text('2027', W / 2, H * (tall ? .23 : .25), u * .2, '800|' + MIN, T.acc);
    sheep(W * .52, H * (tall ? .48 : .55), u * .42, T.wool, T.face, T.acc);
    footer(foot);
  } else if (t === 'ichiji'){
    text('未', W / 2, H * (tall ? .33 : .36), u * (tall ? .62 : .5), FUDE, T.ink);
    // 朱の落款
    const s = u * .13, x = W / 2 + u * (tall ? .25 : .22), y = H * (tall ? .5 : .52);
    ctx.fillStyle = T.acc; BT.rrect(ctx, x - s / 2, y - s / 2, s, s, s * .08); ctx.fill();
    ctx.fillStyle = T.bg; ctx.font = `700 ${s * .3}px ${MIN}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('二〇', x, y - s * .19); ctx.fillText('二七', x, y + s * .19);
    text('ひつじ年', W / 2 - u * (tall ? .3 : .26), H * (tall ? .5 : .55), u * .04, MIN, T.sub);
    footer(foot);
  } else { // photo
    const m = W * .07, pw = W - 2 * m, ph = Math.min(H * .5, pw * (tall ? 1.05 : .62));
    ctx.save(); BT.rrect(ctx, m, m, pw, ph, u * .02); ctx.clip();
    if (nPhoto) BT.cover(ctx, nPhoto, m, m, pw, ph); else { ctx.fillStyle = T.sub; ctx.globalAlpha = .18; ctx.fillRect(m, m, pw, ph); ctx.globalAlpha = 1; text('写真を選ぶと、ここに入ります', W / 2, m + ph / 2, u * .035, GO, T.sub); }
    ctx.restore();
    const y0 = m + ph + u * .1;
    text('あけましておめでとうございます', W / 2, y0, u * .058, '700|' + MIN, T.ink, 'center', 'middle', W * .86);
    sheep(W - m - u * .1, m + ph - u * .02, u * .16, T.wool, T.face, T.acc);
    footer(Math.max(y0 + u * .1, foot));
  }
}
function italic(s, x, y, size, color, maxW){ ctx.save(); ctx.font = `italic 500 ${size}px ${EN}`; const w = ctx.measureText(s).width; if (w > maxW) ctx.font = `italic 500 ${size * maxW / w}px ${EN}`;
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore(); }
function mulberry(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ── カレンダー ── */
const CT = { paper: { bg: '#F3ECDF', ink: '#3A2E24', sub: '#7A6755', sun: '#B8432F', sat: '#3F5F8A', line: '#D5C6AE' },
             white: { bg: '#FFFFFF', ink: '#222222', sub: '#888888', sun: '#D0402F', sat: '#2F62A8', line: '#E4E4E4' },
             night: { bg: '#211C18', ink: '#F3ECDF', sub: '#A99A88', sun: '#F07A5E', sat: '#8FB2E8', line: '#3E3530' } };
const EN_M = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
function month(y, m, x, top, w, h, C, big){
  const ws = +wk.value, hol = HOL.of(y), names = $('holName').checked && big;
  const headH = big ? h * .2 : h * .2;
  if (big){ text(String(m), x, top + headH * .5, headH * .8, '600|' + MIN, C.ink, 'left', 'middle');
    ctx.save(); ctx.font = `600 ${headH * .8}px ${MIN}`; const nw = ctx.measureText(String(m)).width; ctx.restore();
    text(EN_M[m - 1], x + nw + headH * .25, top + headH * .38, headH * .2, EN, C.ink, 'left', 'middle');
    text(`${y}　${['睦月','如月','弥生','卯月','皐月','水無月','文月','葉月','長月','神無月','霜月','師走'][m - 1]}`, x + nw + headH * .25, top + headH * .66, headH * .16, MIN, C.sub, 'left', 'middle'); }
  else text(`${m}月`, x + w / 2, top + headH * .45, headH * .55, MIN, C.ink);
  const dows = ['日','月','火','水','木','金','土'], gridTop = top + headH, rowH0 = (h - headH) / 7, cw = w / 7;
  for (let i = 0; i < 7; i++){ const d = (i + ws) % 7; text(big ? dows[d] : dows[d], x + cw * (i + .5), gridTop + rowH0 * .5, rowH0 * (big ? .34 : .5), GO, d === 0 ? C.sun : d === 6 ? C.sat : C.sub); }
  if (big){ ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, gridTop + rowH0); ctx.lineTo(x + w, gridTop + rowH0); ctx.stroke(); }
  const first = (new Date(y, m - 1, 1).getDay() - ws + 7) % 7, days = new Date(y, m, 0).getDate(), rows = Math.ceil((first + days) / 7);
  const rowH = (h - headH - rowH0) / Math.max(5, rows);
  for (let d = 1; d <= days; d++){
    const i = first + d - 1, r = Math.floor(i / 7), c = i % 7, dow = (c + ws) % 7, hn = hol.get(`${m}-${d}`);
    const cx = x + cw * (c + .5), cy = gridTop + rowH0 + rowH * (r + .42);
    const col = hn || dow === 0 ? C.sun : dow === 6 ? C.sat : C.ink;
    text(String(d), cx, cy, rowH * (big ? .36 : .58), big ? '500|' + MIN : GO, col);
    if (names && hn) text(hn, cx, cy + rowH * .36, Math.min(rowH * .16, cw * .16), GO, C.sun, 'center', 'middle', cw * .94);
    if (big && r < rows - 1){ ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, gridTop + rowH0 + rowH * (r + 1)); ctx.lineTo(x + w, gridTop + rowH0 + rowH * (r + 1)); ctx.stroke(); }
  }
}
function calendar(){
  const [W, H] = SIZES[csize.value], C = CT[ctheme.value], y = +$('year').value, m0 = +$('month').value, title = $('ctitle').value.trim();
  cv.width = W; cv.height = H; ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  const pad = Math.min(W, H) * .06, land = W > H;
  if (span.value === '1'){
    let top = pad, gx = pad, gw = W - 2 * pad, gh;
    if (land){ // 横長：左に写真、右に暦
      const pw = cPhoto ? W * .5 : 0;
      if (cPhoto){ ctx.save(); ctx.beginPath(); ctx.rect(0, 0, pw, H); ctx.clip(); BT.cover(ctx, cPhoto, 0, 0, pw, H); ctx.restore(); }
      gx = pw + pad; gw = W - pw - 2 * pad;
      if (title){ text(title, gx, H - pad * .8, H * .03, MIN, C.sub, 'left', 'middle', gw); }
      month(y, m0, gx, pad, gw, H - pad * (title ? 2.4 : 2), C, true); return;
    }
    if (cPhoto){ const ph = H * (csize.value === 'phone' ? .5 : .46); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, ph); ctx.clip(); BT.cover(ctx, cPhoto, 0, 0, W, ph); ctx.restore(); top = ph + pad * .8; }
    else if (csize.value === 'phone') top = H * .3; // ロック画面の時計を避ける
    if (title){ text(title, W / 2, top + pad * .3, Math.min(W, H) * .035, MIN, C.ink, 'center', 'middle', gw); top += pad * 1.1; }
    gh = H - top - pad; month(y, m0, gx, top, gw, gh, C, true);
  } else {
    let top = pad;
    if (cPhoto){ const ph = H * .22; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, ph); ctx.clip(); BT.cover(ctx, cPhoto, 0, 0, W, ph); ctx.restore(); top = ph + pad * .6; }
    text(String(y), W / 2, top + pad * .7, Math.min(W, H) * .065, '600|' + MIN, C.ink);
    text(`令和${y - 2018}年${title ? '　' + title : ''}`, W / 2, top + pad * 1.55, Math.min(W, H) * .022, MIN, C.sub, 'center', 'middle', W * .8);
    top += pad * 2.2;
    const cols = land ? 4 : 3, rows = 12 / cols, gw = (W - 2 * pad) / cols, gh = (H - top - pad) / rows;
    for (let i = 0; i < 12; i++){ const mm = (m0 - 1 + i) % 12 + 1, yy = y + Math.floor((m0 - 1 + i) / 12);
      month(yy, mm, pad + (i % cols) * gw + gw * .06, top + Math.floor(i / cols) * gh, gw * .88, gh * .92, C, false); }
  }
}
const SPECS = ['500 40px "Shippori Mincho"', '800 40px "Shippori Mincho"', '400 40px "Yuji Syuku"', '500 40px "Zen Kaku Gothic New"', 'italic 500 40px "Cormorant Garamond"', '600 40px "Cormorant Garamond"'];
BT.out($('save'), $('share'), () => BT.toBlob(cv), 'nenga');
BT.fonts(SPECS, '謹賀新年未ひつじ年令和九元旦あけましておめでとうございます旧年中は大変お世話になりました本年もどうぞよろしくお願いいたします凡人太郎二〇七日月火水木金土睦如弥生卯皐無文葉長神霜師走Happy New Year 0123456789').then(draw);
draw();
})();
