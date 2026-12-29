// Shakin säännöt. Ruudut 0–63: a1 = 0, h1 = 7, a8 = 56. Nappulat 1–6 = P N B R Q K, valkoiset (Tussit) plussaa, mustat (Pikselit) miinusta.
// Siirto on yksi luku: lähtö | kohde << 6 | korotus << 12.
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
export const from = m => m & 63, to = m => m >> 6 & 63, promo = m => m >> 12;
export const name = s => 'abcdefgh'[s & 7] + ((s >> 3) + 1);
const move = (a, b, p = 0) => a | b << 6 | p << 12;

const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = [...ORTH, ...DIAG];
const steps = ds => Array.from({length: 64}, (_, s) => ds.map(([x, y]) => [(s & 7) + x, (s >> 3) + y]).filter(([x, y]) => x >= 0 && x < 8 && y >= 0 && y < 8).map(([x, y]) => y * 8 + x));
const rays = ds => Array.from({length: 64}, (_, s) => ds.map(([x, y]) => { const r = []; for (let f = (s & 7) + x, k = (s >> 3) + y; f >= 0 && f < 8 && k >= 0 && k < 8; f += x, k += y) r.push(k * 8 + f); return r; }).filter(r => r.length));
const KNIGHT = steps(KN), KING = steps(ALL), RD = rays(DIAG), RO = rays(ORTH), RA = rays(ALL);
// Tornitusoikeudet: 1 = valkoisen lyhyt, 2 = pitkä, 4 = mustan lyhyt, 8 = pitkä. Oikeus katoaa, kun ruudusta lähdetään tai siihen lyödään.
const KEEP = new Uint8Array(64).fill(15); KEEP[4] = 12; KEEP[7] = 14; KEEP[0] = 13; KEEP[60] = 3; KEEP[63] = 11; KEEP[56] = 7;
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function parse(fen) {
  const [rows, t, c, ep, half] = fen.split(' '), b = new Int8Array(64);
  rows.split('/').forEach((row, i) => { let f = 0; for (const ch of row) { if (ch > '0' && ch < '9') { f += +ch; continue; } const p = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1; b[(7 - i) * 8 + f++] = ch === ch.toLowerCase() ? -p : p; } });
  return {b, turn: t === 'b' ? -1 : 1, castle: [...'KQkq'].reduce((s, ch, i) => s | (c.includes(ch) ? 1 << i : 0), 0), ep: ep && ep !== '-' ? 'abcdefgh'.indexOf(ep[0]) + (ep[1] - 1) * 8 : -1, half: +half || 0};
}
export function attacked(b, s, by) { // uhkaako puoli "by" ruutua s
  const f = s & 7, r = (s >> 3) - by;
  if (r >= 0 && r < 8) { if (f > 0 && b[r * 8 + f - 1] === by * P) return true; if (f < 7 && b[r * 8 + f + 1] === by * P) return true; }
  for (const q of KNIGHT[s]) if (b[q] === by * N) return true;
  for (const q of KING[s]) if (b[q] === by * K) return true;
  for (const ray of RD[s]) for (const q of ray) if (b[q]) { if (b[q] === by * B || b[q] === by * Q) return true; break; }
  for (const ray of RO[s]) for (const q of ray) if (b[q]) { if (b[q] === by * R || b[q] === by * Q) return true; break; }
  return false;
}
export const inCheck = (p, side = p.turn) => attacked(p.b, p.b.indexOf(side * K), -side);

export function pseudo(p, caps) { // siirrot ennen kuin tarkistetaan, jääkö oma kuningas shakkiin
  const {b, turn: t} = p, out = [];
  const pawn = (a, z) => { if (z >> 3 === (t > 0 ? 7 : 0)) out.push(move(a, z, Q), move(a, z, N), move(a, z, R), move(a, z, B)); else out.push(move(a, z)); };
  for (let s = 0; s < 64; s++) {
    const x = b[s] * t; if (x <= 0) continue;
    if (x === P) {
      const f = s & 7, one = s + 8 * t, last = one >> 3 === (t > 0 ? 7 : 0);
      if (!b[one] && (!caps || last)) { pawn(s, one); if (!caps && s >> 3 === (t > 0 ? 1 : 6) && !b[one + 8 * t]) out.push(move(s, one + 8 * t)); }
      for (const d of [-1, 1]) if (f + d >= 0 && f + d < 8) { const z = one + d; if (b[z] * t < 0 || z === p.ep) pawn(s, z); }
    } else if (x === N || x === K) { for (const z of (x === N ? KNIGHT : KING)[s]) if (b[z] * t < 0 || (!caps && !b[z])) out.push(move(s, z)); } else {
      for (const ray of (x === B ? RD : x === R ? RO : RA)[s]) for (const z of ray) { if (!b[z]) { if (!caps) out.push(move(s, z)); continue; } if (b[z] * t < 0) out.push(move(s, z)); break; }
    }
    if (x === K && !caps && s === (t > 0 ? 4 : 60)) {
      const c = t > 0 ? p.castle : p.castle >> 2;
      if (c & 1 && !b[s + 1] && !b[s + 2] && !attacked(b, s, -t) && !attacked(b, s + 1, -t)) out.push(move(s, s + 2));
      if (c & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && !attacked(b, s, -t) && !attacked(b, s - 1, -t)) out.push(move(s, s - 2));
    }
  }
  return out;
}
export function make(p, m) { // tekee siirron ja palauttaa tiedot sen perumiseen
  const {b, turn: t} = p, a = from(m), z = to(m), x = b[a], u = {m, x, hit: b[z], at: z, castle: p.castle, ep: p.ep, half: p.half};
  b[a] = 0;
  if (x === t * P && z === p.ep) { u.at = z - 8 * t; u.hit = b[u.at]; b[u.at] = 0; }
  b[z] = promo(m) ? t * promo(m) : x;
  if (x === t * K && Math.abs(z - a) === 2) { const k = z > a; b[k ? z + 1 : z - 2] = 0; b[k ? z - 1 : z + 1] = t * R; }
  p.castle &= KEEP[a] & KEEP[z]; p.ep = x === t * P && Math.abs(z - a) === 16 ? (a + z) / 2 : -1;
  p.half = u.hit || x === t * P ? 0 : p.half + 1; p.turn = -t; return u;
}
export function undo(p, u) {
  const b = p.b, a = from(u.m), z = to(u.m), t = p.turn = -p.turn;
  b[z] = 0; b[a] = u.x; if (u.hit) b[u.at] = u.hit;
  if (u.x === t * K && Math.abs(z - a) === 2) { const k = z > a; b[k ? z - 1 : z + 1] = 0; b[k ? z + 1 : z - 2] = t * R; }
  p.castle = u.castle; p.ep = u.ep; p.half = u.half;
}
export function legal(p) {
  return pseudo(p).filter(m => { const u = make(p, m), ok = !inCheck(p, -p.turn); undo(p, u); return ok; });
}
export function key(p) { // sama asema = sama avain. Ohestalyönti lasketaan vain, jos se on oikeasti mahdollinen.
  let ep = -1;
  if (p.ep >= 0 && legal(p).some(m => to(m) === p.ep && Math.abs(p.b[from(m)]) === P)) ep = p.ep;
  return p.b.join('') + p.turn + '/' + p.castle + '/' + ep;
}
function bare(b) { // liian vähän nappuloita mattiin
  const m = []; for (let s = 0; s < 64; s++) { const x = Math.abs(b[s]); if (x && x !== K) m.push([x, (s ^ s >> 3) & 1]); }
  if (!m.length) return true; if (m.some(([x]) => x !== N && x !== B)) return false;
  return m.length === 1 || m.every(([x, c]) => x === B && c === m[0][1]);
}

export class Game {
  constructor(fen = START) { this.pos = parse(fen); this.log = []; this.keys = [key(this.pos)]; this.refresh(); }
  static replay(moves) { const g = new Game(); for (const m of moves) if (!g.push(m)) return null; return g; }
  get turn() { return this.pos.turn; }
  get moves() { return this.log.map(u => u.m); }
  refresh() {
    this.legal = legal(this.pos); this.check = inCheck(this.pos); this.end = null;
    const k = this.keys.at(-1);
    if (!this.legal.length) this.end = this.check ? {why: 'matti', win: -this.turn} : {why: 'patti', win: 0};
    else if (bare(this.pos.b)) this.end = {why: 'vähän', win: 0};
    else if (this.pos.half >= 100) this.end = {why: '50', win: 0};
    else if (this.keys.filter(q => q === k).length >= 3) this.end = {why: 'toisto', win: 0};
  }
  push(m) { if (this.end || !this.legal.includes(m)) return null; const u = make(this.pos, m); this.log.push(u); this.keys.push(key(this.pos)); this.refresh(); return u; }
  pop() { const u = this.log.pop(); if (u) { undo(this.pos, u); this.keys.pop(); this.refresh(); } return u; }
  lost(side) { return this.log.filter(u => u.hit * side > 0).map(u => Math.abs(u.hit)).sort((a, b) => b - a); } // puolelta syödyt nappulat
}
