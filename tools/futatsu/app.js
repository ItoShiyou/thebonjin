/* ふたつの言葉 — 九十度／一滴のエンジンを iframe で動かし、
   その canvas を 2D の canvas に写して透かしを入れ、MediaRecorder で動画にする。 */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const frame = $('frame'), box = $('box'), stage = $('stage');
const st = { mode:'kyujudo', a:'凡人', b:'THE Bonjin', shape:'1:1', tone:'sepia', drop:false };
const mode = BT.chips($('mode'), v => { st.mode = v; syncMode(); load(); });
const shape = BT.chips($('shape'), v => { st.shape = v; size(); load(); });
const tone = BT.chips($('tone'), v => { st.tone = v; load(); });
$('drop').addEventListener('change', e => { st.drop = e.target.checked; load(); });

function syncMode(){
  $('dropRow').style.display = st.mode === 'kyujudo' ? '' : 'none';
  $('bHint').style.display = st.mode === 'kyujudo' ? '' : 'none';
  if (st.mode === 'itteki' && $('b').value === 'THE Bonjin'){ $('b').value = '途中'; }
  if (st.mode === 'kyujudo' && $('b').value === '途中'){ $('b').value = 'THE Bonjin'; }
}
function size(){
  const [w, h] = st.shape.split(':').map(Number);
  const maxW = Math.min(stage.clientWidth - 28, 640), maxH = Math.min(innerHeight * .7, 640);
  let cw = maxW, ch = cw * h / w; if (ch > maxH){ ch = maxH; cw = ch * w / h; }
  frame.style.width = Math.round(cw) + 'px'; frame.style.height = Math.round(ch) + 'px';
}
function url(){
  const p = new URLSearchParams({ a: st.a, b: st.b, tone: st.tone, res: '1080' });
  if (st.mode === 'kyujudo' && st.drop) p.set('drop', '1');
  return `${st.mode}.html?${p}`;
}
let loaded = '';
function load(force){
  st.a = $('a').value.trim() || '凡人'; st.b = $('b').value.trim() || (st.mode === 'itteki' ? '途中' : 'THE Bonjin');
  const u = url(); if (u === loaded && !force) return; loaded = u;
  hideResult(); frame.src = u;
}
$('apply').addEventListener('click', () => load(true));
['a','b'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); load(); } }));
$('ex').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { $('a').value = b.dataset.a; $('b').value = b.dataset.b; load(); }));
addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 150); });

/* ── recording ── */
const MIMES = ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
const pickMime = () => (window.MediaRecorder && MIMES.find(m => MediaRecorder.isTypeSupported(m))) || '';
let blob = null, recording = false;
function hideResult(){ $('result').classList.remove('on'); blob = null; }
const art = () => { try { return frame.contentWindow.__art; } catch(e){ return null; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function record(){
  if (recording) return;
  const mime = pickMime();
  if (!mime){ BT.toast('このブラウザは動画の書き出しに対応していません'); return; }
  let A = art(); let wait = 0;
  while ((!A || !A.ready) && wait < 60){ await sleep(100); A = art(); wait++; }
  if (!A){ BT.toast(frame.contentWindow && frame.contentWindow.__nogl ? 'この端末では WebGL2 が使えません' : '準備ができていません'); return; }
  const src = A.canvas, W = src.width, H = src.height;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const dark = st.tone === 'night';
  const fs = Math.round(Math.min(W, H) * .022);
  const mark = () => { g.drawImage(src, 0, 0);
    g.font = `500 ${fs}px "Cormorant Garamond", serif`; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
    g.fillStyle = dark ? 'rgba(243,236,223,.55)' : 'rgba(58,46,36,.5)'; g.fillText('BONJIN TOOLS', W - fs * 1.4, H - fs * 1.4); };
  const len = st.mode === 'kyujudo' ? (A.INTRO + A.PERIOD) : A.clipLength;
  recording = true; $('rec').disabled = true; $('apply').disabled = true; hideResult();
  $('recBadge').classList.add('on');
  A.restart(); await sleep(60); mark();
  const stream = cv.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8e6 });
  const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const done = new Promise(r => rec.onstop = r);
  rec.start(500);
  const t0 = performance.now();
  await new Promise(res => { const tick = () => { const t = (performance.now() - t0) / 1000;
      mark(); $('bar').style.width = Math.min(100, t / len * 100) + '%'; $('recText').textContent = `録画中 ${Math.ceil(Math.max(0, len - t))}秒`;
      if (t >= len) return res(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  rec.stop(); await done; stream.getTracks().forEach(t => t.stop());
  blob = new Blob(chunks, { type: mime.split(';')[0] });
  recording = false; $('rec').disabled = false; $('apply').disabled = false; $('recBadge').classList.remove('on'); $('bar').style.width = '0';
  const v = $('video'); if (v.src) URL.revokeObjectURL(v.src); v.src = URL.createObjectURL(blob); v.play().catch(() => {});
  $('fmt').textContent = `${blob.type.includes('mp4') ? 'MP4' : 'WebM'}・${W}×${H}・${(blob.size / 1048576).toFixed(1)}MB`;
  $('result').classList.add('on'); $('result').scrollIntoView({ behavior:'smooth', block:'nearest' });
}
$('rec').addEventListener('click', record);
BT.out($('save'), $('share'), async () => blob, 'futatsu', () => `${st.a} ⇄ ${st.b} #BONJINTOOLS`);

syncMode(); size(); load(true);
})();
