// Botti laskee omassa säikeessään, jotta pierut eivät nyi.
import {pseudo, make, undo, inCheck, legal, key, Game, from, to, promo, P, Q, K} from './shakki.js';
const VAL = [0, 100, 320, 330, 500, 900, 0];
// Ruutujen arvot valkoisen silmin, ylin rivi on 8. rivi
const T = [null,
  [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]];
const mid = s => { const f = Math.abs((s & 7) - 3.5), r = Math.abs((s >> 3) - 3.5); return 30 - 10 * (f + r); };
function score(p) {
  const b = p.b; let v = 0, big = 0, wk = 0, bk = 0;
  for (let s = 0; s < 64; s++) { const x = b[s]; if (!x) continue; const a = x > 0 ? x : -x; if (a > P && a < K) big += VAL[a]; if (a === K) { if (x > 0) wk = s; else bk = s; continue; } v += x > 0 ? VAL[a] + T[a][s ^ 56] : -VAL[a] - T[a][s]; }
  if (big > 2600) v += T[K][wk ^ 56] - T[K][bk];
  else { // loppupeli: kuninkaat keskelle ja häviävä kuningas nurkkaan
    v += mid(wk) - mid(bk); const near = 14 - Math.abs((wk & 7) - (bk & 7)) - Math.abs((wk >> 3) - (bk >> 3));
    if (v > 300) v += near * 4 - mid(bk) * 2; else if (v < -300) v -= near * 4 - mid(wk) * 2;
  }
  return v * p.turn;
}
let stop = 0, nodes = 0;
class Late extends Error {}
const rank = (p, ms, best) => { const b = p.b, w = m => m === best ? 1e6 : (b[to(m)] ? 1e4 + VAL[Math.abs(b[to(m)])] * 10 - VAL[Math.abs(b[from(m)])] : 0) + (promo(m) === Q ? 9e3 : 0); return ms.map(m => [w(m), m]).sort((a, c) => c[0] - a[0]).map(q => q[1]); };
function quiet(p, a, z, left) {
  if ((++nodes & 1023) === 0 && performance.now() > stop) throw new Late();
  const s = score(p); if (s >= z || !left) return s; if (s > a) a = s;
  for (const m of rank(p, pseudo(p, true))) { const u = make(p, m); if (inCheck(p, -p.turn)) { undo(p, u); continue; } let v; try { v = -quiet(p, -z, -a, left - 1); } finally { undo(p, u); } if (v >= z) return v; if (v > a) a = v; }
  return a;
}
function search(p, d, a, z, ply) {
  if ((++nodes & 1023) === 0 && performance.now() > stop) throw new Late();
  if (p.half >= 100) return 0;
  const check = inCheck(p); if (check && ply < 12) d++;
  if (d <= 0) return quiet(p, a, z, 8);
  let any = false;
  for (const m of rank(p, pseudo(p))) { const u = make(p, m); if (inCheck(p, -p.turn)) { undo(p, u); continue; } any = true; let v; try { v = -search(p, d - 1, -z, -a, ply + 1); } finally { undo(p, u); } if (v >= z) return v; if (v > a) a = v; }
  return any ? a : check ? ply - 30000 : 0;
}
// syvyys, aikaraja (ms), arvioinnin hutilointi (sadasosasotilasta) ja kuinka usein siirto on ihan arvottu
export const LEVELS = [
  {d: 1, ms: 300, slop: 260, wild: .35}, {d: 1, ms: 300, slop: 110, wild: .1}, {d: 2, ms: 500, slop: 60, wild: .03},
  {d: 3, ms: 900, slop: 25, wild: 0}, {d: 4, ms: 1400, slop: 8, wild: 0}, {d: 30, ms: 2200, slop: 0, wild: 0}
];
export function think(game, level, rnd = Math.random) {
  const L = LEVELS[level], p = game.pos; let ms = legal(p), best = ms[0];
  if (rnd() < L.wild) return ms[rnd() * ms.length | 0];
  ms = ms.map(m => [rnd(), m]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  const seen = new Set(ms.filter(m => { const u = make(p, m), k = key(p); undo(p, u); return game.keys.includes(k); })), slop = new Map(ms.map(m => [m, (rnd() - .5) * 2 * L.slop]));
  stop = performance.now() + L.ms; nodes = 0;
  try {
    for (let d = 1; d <= L.d; d++) {
      let top = -Infinity, pick = 0;
      for (const m of rank(p, ms, best)) {
        const n = slop.get(m), u = make(p, m); let v; // toiston arvo on 0, jotta voitolla oleva botti ei jää pyörimään
        try { v = (seen.has(m) ? 0 : -search(p, d - 1, -32000, -(top - n), 1)) + n; } finally { undo(p, u); }
        if (v > top) { top = v; pick = m; }
      }
      best = pick; if (top > 29000) break;
    }
  } catch (e) { if (!(e instanceof Late)) throw e; }
  return best;
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => { const g = Game.replay(e.data.moves); postMessage({id: e.data.id, m: think(g, e.data.level)}); };
