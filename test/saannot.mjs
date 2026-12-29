// Aja: node test/saannot.mjs. Laskee siirtopuita ja vertaa niitä shakkiohjelmien tunnettuihin perft-lukuihin.
import assert from 'node:assert/strict';
import {parse, legal, make, undo, Game, START, from, to, name} from '../js/shakki.js';
import {think} from '../js/botti.js';
const perft = (p, d) => { const ms = legal(p); if (d === 1) return ms.length; let n = 0; for (const m of ms) { const u = make(p, m); n += perft(p, d - 1); undo(p, u); } return n; };
for (const [fen, d, n] of [
  [START, 4, 197281], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 5, 674624], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 4, 422333],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379]
]) { assert.equal(perft(parse(fen), d), n, fen); console.log('ok', d, n); }
const play = (g, s) => s.split(' ').forEach(q => assert.ok(g.push(g.legal.find(m => name(from(m)) + name(to(m)) === q)), q));
let g = new Game(); play(g, 'f2f3 e7e5 g2g4 d8h4'); assert.deepEqual(g.end, {why: 'matti', win: -1});
g = new Game(); play(g, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'); assert.equal(g.end.why, 'toisto');
assert.equal(new Game('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').end.why, 'patti'); assert.equal(new Game('7k/8/6K1/8/8/8/8/6B1 b - - 0 1').end.why, 'vähän');
assert.equal(new Game('7k/8/6K1/8/8/8/8/6R1 b - - 100 1').end.why, '50');
g = new Game(); play(g, 'e2e4 d7d5 e4d5'); while (g.pop()); assert.deepEqual(g.pos, parse(START));
for (let l = 0; l < 6; l++) { g = new Game('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1'); const m = think(g, l, () => .5); assert.ok(g.push(m)); if (l > 1) assert.equal(g.end?.why, 'matti', 'taso ' + l); }
// Vahvempi botti voittaa heikomman
g = new Game(); while (!g.end && g.log.length < 160) g.push(think(g, g.turn > 0 ? 3 : 0)); console.log('taso 4 vastaan taso 1:', g.end, g.log.length, 'siirtoa'); assert.equal(g.end?.win, 1);
console.log('kaikki ok');
