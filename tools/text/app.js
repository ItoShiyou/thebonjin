/* テキスト整形 */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const run = () => { $('out').value = fix($('in').value); count(); };
const alnum = BT.chips($('alnum'), run), kana = BT.chips($('kana'), run), sym = BT.chips($('sym'), run), hira = BT.chips($('hira'), run);
['zsp','msp','trim','nosp','blank','join','dedupe','sort'].forEach(id => $(id).addEventListener('change', run));
$('in').addEventListener('input', run);

/* 半角カナ ⇄ 全角カナ */
const HK = 'ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ｡｢｣､･';
const FK = 'ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン。「」、・';
const DK = 'カキクケコサシスセソタチツテトハヒフヘホ', DKV = 'ガギグゲゴザジズゼゾダヂヅデドバビブベボ', HKV = 'パピプペポ', HKB = 'ハヒフヘホ';
function kanaFull(s){
  return s.replace(/([ｦ-ﾝ｡-･])([ﾞﾟ]?)/g, (m, c, mark) => { const i = HK.indexOf(c); let f = i >= 0 ? FK[i] : c;
    if (mark === 'ﾞ'){ const j = DK.indexOf(f); if (j >= 0) return DKV[j]; if (f === 'ウ') return 'ヴ'; return f + '゛'; }
    if (mark === 'ﾟ'){ const j = HKB.indexOf(f); if (j >= 0) return HKV[j]; return f + '゜'; }
    return f; });
}
function kanaHalf(s){
  // 句読点やかぎかっこは全角のまま（カタカナだけを半角に）
  return s.replace(/[ァ-ヴー゛゜]/g, c => {
    let j = DKV.indexOf(c); if (j >= 0) return HK[FK.indexOf(DK[j])] + 'ﾞ';
    j = HKV.indexOf(c); if (j >= 0) return HK[FK.indexOf(HKB[j])] + 'ﾟ';
    if (c === 'ヴ') return 'ｳﾞ'; if (c === '゛') return 'ﾞ'; if (c === '゜') return 'ﾟ';
    const i = FK.indexOf(c); return i >= 0 ? HK[i] : c; });
}
const isAlnum = c => /[0-9A-Za-z]/.test(c);
function width(s, mode, test){
  if (mode === 'half') return s.replace(/[！-～]/g, c => { const h = String.fromCharCode(c.charCodeAt(0) - 0xFEE0); return test(h) ? h : c; });
  if (mode === 'full') return s.replace(/[\x21-\x7E]/g, c => test(c) ? String.fromCharCode(c.charCodeAt(0) + 0xFEE0) : c);
  return s;
}
function fix(s){
  s = s.replace(/\r\n?/g, '\n');
  s = width(s, alnum.value, isAlnum);
  // 数字のあいだのハイフン（電話番号・郵便番号など）は、英数字に合わせる
  if (alnum.value === 'half') s = s.replace(/([0-9])[－‐―−ー]([0-9])/g, '$1-$2').replace(/([0-9])[－‐―−ー]([0-9])/g, '$1-$2');
  if (alnum.value === 'full') s = s.replace(/([０-９])-([０-９])/g, '$1－$2').replace(/([０-９])-([０-９])/g, '$1－$2');
  // 記号：〜（波）と ー（長音）は変えない。日本語の「」、。は記号の変換の対象外
  s = width(s, sym.value, c => !isAlnum(c));
  if (sym.value === 'half') s = s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  if (kana.value === 'full') s = kanaFull(s); else if (kana.value === 'half') s = kanaHalf(s);
  if (hira.value === 'kata') s = s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  if (hira.value === 'hira') s = s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  if ($('zsp').checked) s = s.replace(/　/g, ' ');
  if ($('nosp').checked) s = s.replace(/[ \t　]/g, '');
  if ($('msp').checked) s = s.replace(/[ \t]{2,}/g, ' ');
  let lines = s.split('\n');
  if ($('trim').checked) lines = lines.map(l => l.replace(/^[ \t　]+|[ \t　]+$/g, ''));
  if ($('blank').checked) lines = lines.filter(l => l.trim() !== '');
  if ($('dedupe').checked){ const seen = new Set(); lines = lines.filter(l => { if (l.trim() === '') return true; if (seen.has(l)) return false; seen.add(l); return true; }); }
  if ($('sort').checked) lines.sort((a, b) => a.localeCompare(b, 'ja'));
  return $('join').checked ? lines.join('') : lines.join('\n');
}
const len = s => [...s.replace(/\n/g, '')].length, lineN = s => s ? s.split('\n').length : 0;
function count(){ const a = $('in').value, b = $('out').value;
  $('inCount').textContent = `${len(a)}文字・${lineN(a)}行`; $('outCount').textContent = `${len(b)}文字・${lineN(b)}行`; }
$('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('out').value); BT.toast('コピーしました'); } catch(e){ $('out').select(); document.execCommand('copy'); BT.toast('コピーしました'); } });
$('back').addEventListener('click', () => { $('in').value = $('out').value; run(); });
$('clear').addEventListener('click', () => { $('in').value = ''; run(); $('in').focus(); });
run();
})();
