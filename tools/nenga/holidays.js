/* 日本の祝日（2020年以降の決まりで計算）。春分・秋分は計算式による（2099年まで有効）。
   HOL.of(year) → Map('M-D' → 名前) */
(() => {
'use strict';
const nth = (y, m, k, wd) => { const first = new Date(y, m - 1, 1).getDay(); return 1 + (wd - first + 7) % 7 + (k - 1) * 7; };
const shunbun = y => Math.floor(20.8431 + .242194 * (y - 1980) - Math.floor((y - 1980) / 4));
const shubun = y => Math.floor(23.2488 + .242194 * (y - 1980) - Math.floor((y - 1980) / 4));
const cache = {};
function of(y){
  if (cache[y]) return cache[y];
  const H = new Map(), add = (m, d, n) => H.set(`${m}-${d}`, n);
  add(1, 1, '元日'); add(1, nth(y, 1, 2, 1), '成人の日'); add(2, 11, '建国記念の日'); add(2, 23, '天皇誕生日');
  add(3, shunbun(y), '春分の日'); add(4, 29, '昭和の日'); add(5, 3, '憲法記念日'); add(5, 4, 'みどりの日'); add(5, 5, 'こどもの日');
  add(7, nth(y, 7, 3, 1), '海の日'); add(8, 11, '山の日'); add(9, nth(y, 9, 3, 1), '敬老の日'); add(9, shubun(y), '秋分の日');
  add(10, nth(y, 10, 2, 1), 'スポーツの日'); add(11, 3, '文化の日'); add(11, 23, '勤労感謝の日');
  // 国民の休日：祝日にはさまれた平日
  for (let t = new Date(y, 0, 2); t.getFullYear() === y; t.setDate(t.getDate() + 1)){
    const k = `${t.getMonth() + 1}-${t.getDate()}`; if (H.has(k) || t.getDay() === 0) continue;
    const a = new Date(t), b = new Date(t); a.setDate(a.getDate() - 1); b.setDate(b.getDate() + 1);
    if (H.has(`${a.getMonth() + 1}-${a.getDate()}`) && H.has(`${b.getMonth() + 1}-${b.getDate()}`) && a.getFullYear() === y && b.getFullYear() === y) H.set(k, '国民の休日');
  }
  // 振替休日：日曜の祝日の次の、祝日でない日
  for (const k of [...H.keys()]){ const [m, d] = k.split('-').map(Number), t = new Date(y, m - 1, d);
    if (t.getDay() !== 0) continue;
    const n = new Date(t); do { n.setDate(n.getDate() + 1); } while (H.has(`${n.getMonth() + 1}-${n.getDate()}`));
    if (n.getFullYear() === y) H.set(`${n.getMonth() + 1}-${n.getDate()}`, '振替休日'); }
  return cache[y] = H;
}
window.HOL = { of };
})();
