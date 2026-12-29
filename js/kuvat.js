// Kaikki kuvat piirretään koodilla. Tussit (valkoiset) ovat Pierupelin tussityyliä, Pikselit (mustat) Kick Boxingin pikselityyliä.
export const INK = '#20306b', BLACK = '#080818', TAU = Math.PI * 2;
export const GAS = ['#a9e07e', '#6cc24a', '#c5e85a'], PXGAS = ['#58f858', '#00a800', '#b8f818'];
const path = (c, pts, close) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (close) c.closePath(); };
const poly = (c, pts, fill, stroke = INK, lw = 5) => { path(c, pts, true); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
const oval = (c, x, y, rx, ry, fill, stroke = INK, lw = 5) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
const line = (c, pts, stroke = INK, lw = 5) => { path(c, pts); c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); };

// --- Tussit: yksikkö 100 × 100, origo jalkojen välissä ---
const SKIN = '#ffd23c', PINK = '#e65ad2', PALE = '#fff6dd', RED = '#f0304e';
function face(c, x, y, s, mood) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (mood === 'puhti') { for (const k of [-1, 1]) line(c, [[k * 14, -7], [k * 6, -2], [k * 14, 2]], INK, 4); line(c, [[-8, 12], [-4, 9], [0, 12], [4, 9], [8, 12]], INK, 4); for (const k of [-1, 1]) oval(c, k * 16, 9, 5, 4, '#ff8a7a', null); }
  else if (mood === 'iik') { for (const k of [-1, 1]) { oval(c, k * 9, -4, 7, 8, '#fff', INK, 3.5); oval(c, k * 9, -3, 2.5, 3, INK, null); } oval(c, 0, 13, 6, 7, RED, INK, 3.5); }
  else { c.fillStyle = INK; c.fillRect(-11, -8, 6, 9); c.fillRect(5, -8, 6, 9); c.beginPath(); c.arc(0, 5, 8, .15, Math.PI - .15); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); }
  c.restore();
}
const feet = (c, w) => { for (const k of [-1, 1]) oval(c, k * w, -5, 11, 6, '#fff', INK, 4.5); };
const TUSSI = {
  1(c, m) { feet(c, 12); poly(c, [[-15, -28], [14, -29], [18, -8], [-18, -8]], PINK); poly(c, [[-19, -62], [20, -63], [19, -27], [-20, -26]], SKIN); face(c, 0, -45, 1, m); line(c, [[-6, -63], [-9, -73]], INK, 5); line(c, [[2, -64], [4, -75]], INK, 5); },
  2(c, m) {
    feet(c, 16); poly(c, [[-22, -10], [-15, -34], [-4, -44], [-26, -36], [-39, -41], [-39, -54], [-15, -74], [-11, -88], [0, -76], [18, -66], [26, -40], [24, -9]], SKIN);
    poly(c, [[-2, -77], [12, -84], [15, -72], [28, -72], [27, -58], [37, -52], [30, -42], [35, -28], [23, -26], [19, -52], [10, -66]], PINK, INK, 4.5);
    oval(c, -32, -49, 2.5, 3, INK, null);
    if (m === 'puhti') line(c, [[-17, -65], [-9, -61], [-17, -57]], INK, 4); else { oval(c, -12, -61, m === 'iik' ? 8 : 5.5, m === 'iik' ? 9 : 6.5, '#fff', INK, 3.5); oval(c, -13, -60, 2.5, 3, INK, null); }
  },
  3(c, m) { feet(c, 13); poly(c, [[-14, -42], [14, -42], [23, -9], [-23, -9]], PALE); line(c, [[0, -28], [0, -14]], PINK, 6); line(c, [[-6, -23], [6, -23]], PINK, 6); poly(c, [[-18, -64], [18, -64], [18, -38], [-18, -38]], SKIN); face(c, 0, -51, .85, m); poly(c, [[-20, -62], [-17, -80], [0, -99], [17, -80], [20, -62]], PINK); line(c, [[2, -84], [11, -72]], '#fff', 5); },
  4(c, m) { // huussitorni
    poly(c, [[-27, -8], [-23, -66], [23, -66], [27, -8]], PALE); poly(c, [[-31, -64], [-31, -90], [-17, -90], [-17, -79], [-7, -79], [-7, -91], [7, -91], [7, -79], [17, -79], [17, -90], [31, -90], [31, -64]], PINK);
    poly(c, [[-32, -11], [32, -11], [33, 0], [-33, 0]], PINK); face(c, 0, -46, 1.05, m);
    c.beginPath(); c.moveTo(0, -14); c.bezierCurveTo(-15, -24, -8, -33, 0, -25); c.bezierCurveTo(8, -33, 15, -24, 0, -14); c.fillStyle = RED; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
  },
  5(c, m) {
    poly(c, [[-23, -70], [23, -70], [28, -36], [14, -32], [-14, -32], [-28, -36]], '#ff9a3c'); poly(c, [[-9, -40], [9, -40], [29, -4], [-29, -4]], PINK); for (const x of [-15, 0, 15]) oval(c, x, -8, 4.5, 4.5, '#fff', null);
    poly(c, [[-17, -69], [17, -69], [16, -37], [-16, -37]], SKIN); face(c, 0, -52, .85, m); if (m !== 'puhti') for (const k of [-1, 1]) line(c, [[k * 11, -61], [k * 16, -65]], INK, 3.5);
    poly(c, [[-21, -68], [-28, -90], [-13, -79], [0, -96], [13, -79], [28, -90], [21, -68]], '#fff3a0'); for (const [x, y] of [[-28, -91], [0, -97], [28, -91]]) oval(c, x, y, 4.5, 4.5, RED, INK, 3.5);
  },
  6(c, m) {
    feet(c, 14); poly(c, [[-24, -44], [24, -44], [29, -8], [-29, -8]], PINK); poly(c, [[-10, -44], [10, -44], [13, -8], [-13, -8]], PALE, INK, 4); for (const y of [-31, -19]) oval(c, 0, y, 2.5, 2.5, INK, null);
    poly(c, [[-22, -73], [22, -73], [21, -37], [-21, -37]], SKIN); face(c, 0, -55, 1.05, m);
    poly(c, [[-25, -70], [-25, -86], [-12, -80], [0, -88], [12, -80], [25, -86], [25, -70]], '#fff3a0'); line(c, [[0, -88], [0, -106]], INK, 9); line(c, [[-8, -99], [8, -99]], INK, 9); line(c, [[0, -88], [0, -105]], '#fff3a0', 3); line(c, [[-6, -99], [6, -99]], '#fff3a0', 3);
  }
};
// --- Pikselit: 24 × 28 ruutua, ääriviiva lasketaan itse ---
const PW = 24, PH = 28, FACE = '#fcbc94', RD = '#e40028', DK = '#980018', GD = '#f8b800', WH = '#fcfcfc';
const pix = document.createElement('canvas'); pix.width = PW; pix.height = PH; const pc = pix.getContext('2d', {willReadFrequently: true});
const r = (x, y, w, h, col) => { pc.fillStyle = col; pc.fillRect(x, y, w, h); }, s = (x, y, w, h, col) => { r(x, y, w, h, col); r(PW - x - w, y, w, h, col); };
function pface(y, m) {
  if (m === 'puhti') { s(8, y, 3, 1, BLACK); s(9, y + 1, 1, 1, BLACK); r(10, y + 4, 4, 1, BLACK); s(7, y + 2, 1, 2, '#fc7460'); }
  else if (m === 'iik') { s(8, y - 1, 3, 3, WH); s(9, y, 1, 1, BLACK); r(11, y + 3, 2, 3, BLACK); }
  else { s(9, y, 1, 2, BLACK); r(10, y + 4, 4, 1, BLACK); }
}
const shoes = () => s(7, 25, 4, 2, WH);
const PIKSELI = {
  1(m) { shoes(); s(8, 20, 4, 5, RD); r(8, 23, 8, 1, WH); s(7, 12, 5, 8, FACE); s(7, 10, 5, 3, RD); s(6, 11, 6, 2, RD); r(10, 11, 4, 1, WH); pface(15, m); s(5, 20, 3, 3, DK); },
  2(m) {
    shoes(); r(7, 19, 11, 6, RD); r(9, 13, 9, 7, RD); r(9, 7, 7, 7, RD); r(4, 9, 6, 5, RD); r(3, 10, 2, 4, '#fc7888'); r(10, 4, 2, 3, RD); r(4, 11, 1, 1, BLACK);
    r(13, 5, 3, 3, GD); r(15, 7, 3, 4, GD); r(17, 10, 3, 6, GD); r(18, 15, 2, 5, GD); r(7, 21, 11, 1, WH);
    if (m === 'puhti') r(8, 9, 3, 1, BLACK); else if (m === 'iik') { r(8, 8, 3, 3, WH); r(9, 9, 1, 1, BLACK); } else { r(8, 8, 2, 2, WH); r(8, 9, 1, 1, BLACK); }
  },
  3(m) { shoes(); s(6, 20, 6, 5, RD); s(7, 17, 5, 3, RD); r(11, 19, 2, 5, GD); r(10, 20, 4, 1, GD); s(8, 11, 4, 7, FACE); s(7, 7, 5, 4, RD); s(8, 5, 4, 2, RD); s(9, 3, 3, 2, RD); s(11, 1, 1, 2, RD); r(13, 5, 1, 2, BLACK); r(14, 7, 1, 1, BLACK); s(7, 10, 5, 1, GD); pface(13, m); },
  4(m) { s(5, 24, 7, 3, DK); s(6, 10, 6, 14, RD); s(4, 3, 3, 7, RD); s(9, 3, 3, 7, RD); s(4, 6, 8, 4, RD); s(4, 9, 8, 1, DK); pface(13, m); r(10, 20, 4, 2, GD); r(11, 22, 2, 1, GD); r(11, 20, 2, 1, RD); s(6, 13, 1, 4, DK); s(6, 20, 2, 1, DK); },
  5(m) { s(5, 24, 7, 3, RD); s(6, 21, 6, 3, RD); s(8, 18, 4, 3, RD); s(5, 25, 1, 1, GD); s(8, 25, 1, 1, GD); s(11, 25, 1, 1, GD); s(6, 9, 6, 9, '#703800'); s(8, 10, 4, 8, FACE); s(6, 6, 6, 3, GD); s(5, 3, 1, 5, GD); s(11, 2, 1, 5, GD); s(8, 5, 2, 2, GD); s(5, 2, 1, 1, WH); s(11, 1, 1, 1, WH); r(11, 7, 2, 1, RD); pface(12, m); },
  6(m) { shoes(); s(5, 17, 7, 8, RD); r(10, 17, 4, 8, WH); r(11, 19, 2, 1, BLACK); r(11, 22, 2, 1, BLACK); s(7, 8, 5, 10, FACE); s(6, 6, 6, 3, GD); s(6, 4, 2, 2, GD); s(9, 5, 3, 1, GD); r(11, 0, 2, 5, GD); r(10, 1, 4, 1, GD); pface(11, m); s(5, 20, 1, 4, DK); }
};
function pixelPiece(t, m) {
  pc.clearRect(0, 0, PW, PH); PIKSELI[t](m);
  const d = pc.getImageData(0, 0, PW, PH), a = d.data, solid = new Uint8Array(PW * PH); for (let i = 0; i < solid.length; i++) solid[i] = a[i * 4 + 3] ? 1 : 0;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = y * PW + x; if (!solid[i] && ((x && solid[i - 1]) || (x < PW - 1 && solid[i + 1]) || (y && solid[i - PW]) || (y < PH - 1 && solid[i + PW]))) { a[i * 4] = 8; a[i * 4 + 1] = 8; a[i * 4 + 2] = 24; a[i * 4 + 3] = 255; } }
  pc.putImageData(d, 0, 0); return pix;
}
// Valmiit kuvat muistissa: size = ruudun koko laitepikseleinä. Kuva on 1,3 × 1,3 ruutua ja nappula seisoo sen keskellä.
let cache = new Map(), at = 0;
export function piece(size, team, t, mood = 'ok', sick = false) {
  size = Math.round(size); if (size !== at) { cache = new Map(); at = size; }
  const k = team + '/' + t + mood + sick; if (cache.has(k)) return cache.get(k);
  const cv = document.createElement('canvas'), w = cv.width = cv.height = Math.round(size * 1.3), c = cv.getContext('2d');
  if (team > 0) { c.save(); c.translate(w / 2, w / 2 + size * .43); c.scale(size / 118, size / 118); c.lineJoin = c.lineCap = 'round'; TUSSI[t](c, mood); c.restore(); }
  else { const q = size * .94 / PH; c.imageSmoothingEnabled = false; c.drawImage(pixelPiece(t, mood), Math.round(w / 2 - PW / 2 * q), Math.round(w / 2 + size * .45 - PH * q), Math.round(PW * q), Math.round(PH * q)); }
  if (sick) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#4fc02a99'; c.fillRect(0, 0, w, w); }
  cache.set(k, cv); return cv;
}
export function puff(c, team, x, y, q, col, a) {
  c.globalAlpha = a;
  if (team > 0) {
    c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = Math.max(1.5, q * .1); c.beginPath();
    c.arc(x - q * .5, y + q * .1, q * .55, TAU * .25, TAU * .72); c.arc(x, y - q * .35, q * .55, TAU * .55, TAU * .98); c.arc(x + q * .5, y + q * .1, q * .55, TAU * .8, TAU * .28); c.closePath(); c.fill(); c.stroke();
  } else { // pikselipilvi
    const u = Math.max(2, Math.round(q / 4)), X = Math.round(x / u) * u, Y = Math.round(y / u) * u, b = (i, j, w, h) => c.fillRect(X + i * u, Y + j * u, w * u, h * u);
    c.fillStyle = BLACK; b(-3, -4, 6, 7); b(-5, -2, 10, 5); b(-4, -3, 8, 6); c.fillStyle = col; b(-2, -3, 4, 5); b(-4, -1, 8, 3); b(-3, -2, 6, 4); c.fillStyle = '#fcfcfc'; b(-2, -2, 2, 1); b(-3, -1, 1, 1);
  }
  c.globalAlpha = 1;
}
export const FONT = team => team > 0 ? '"Permanent Marker","Comic Sans MS",cursive' : '"Press Start 2P",monospace';
export function shout(c, team, text, x, y, size, rot, a) {
  c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(team > 0 ? rot : 0); if (team < 0) size *= .72;
  c.font = `${size}px ${FONT(team)}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = team > 0 ? 'round' : 'miter';
  if (team > 0) { c.strokeStyle = INK; c.lineWidth = size * .3; c.strokeText(text, 0, 0); c.fillStyle = '#c5e85a'; } else { c.fillStyle = BLACK; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [2, 2]]) c.fillText(text, i * size * .11, j * size * .11); c.fillStyle = '#58f858'; }
  c.fillText(text, 0, 0); c.restore();
}

// --- Tausta: kaksi maailmaa, joiden raja kulkee keskeltä ---
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function sky(c, w, y0, y1, low) {
  const h = y1 - y0, u = Math.min(1.1, Math.max(.6, w / 700)); c.save(); c.beginPath(); c.rect(0, y0, w, h); c.clip(); c.lineCap = c.lineJoin = 'round'; c.fillStyle = '#7acdfa'; c.fillRect(0, y0, w, h); seed = 77;
  const sx = w - 62 * u, sy = y0 + 58 * u; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(c, [[sx + Math.cos(a) * 44 * u, sy + Math.sin(a) * 44 * u], [sx + Math.cos(a) * 60 * u, sy + Math.sin(a) * 60 * u]], '#f5a623', 5 * u); } oval(c, sx, sy, 33 * u, 33 * u, '#ffe04a', '#f5a623', 5 * u);
  for (let i = 0; i < w * h / 42000 + 2; i++) { const x = rnd() * w, y = y0 + 30 + rnd() * h * .8, q = (26 + rnd() * 24) * u; c.save(); c.translate(x, y); c.scale(1.5, 1); puff(c, 1, 0, 0, q, '#fff', .95); c.restore(); }
  if (low) { const g = 46 * u, top = y1 - g; c.fillStyle = '#f7a8ea'; c.fillRect(0, top, w, g); for (let x = -g; x < w; x += 13) line(c, [[x, y1], [x + g, top]], '#e07ad0', 4); line(c, Array.from({length: Math.ceil(w / 60) + 1}, (_, i) => [i * 60, top + rnd() * 4]), '#c935b5', 5); }
  c.restore();
}
function crowd(c, w, y0, y1, low) {
  const u = Math.max(2, Math.round(Math.min(w, 900) / 230)), h = y1 - y0; c.save(); c.beginPath(); c.rect(0, y0, w, h); c.clip(); c.fillStyle = '#0000a8'; c.fillRect(0, y0, w, h);
  const cols = ['#0038c8', '#2050d8', '#1830b0', '#4878f0'], tops = ['#e40028', '#00a800', '#f8b800', '#fcfcfc', '#0088fc'], skins = ['#fcbc94', '#c87840', '#885020'], B = (x, y, a, b, col) => { c.fillStyle = col; c.fillRect(x * u, y0 + y * u, a * u, b * u); };
  const rows = Math.ceil(h / u / 13) + 2, W = Math.ceil(w / u);
  for (let k = 0; k < rows; k++) for (let i = -1; i < W / 13 + 1; i++) {
    const n = i * 37 + k * 91 + i * i * 7 & 255, x = i * 13 + (k % 2 ? 6 : 0), y = k * 13 + (n % 3 ? 0 : -2), near = k === (low ? rows - 2 : 0);
    B(x, y, 11, 14, BLACK); B(x + 1, y + 1, 9, 13, near ? tops[n % 5] : cols[n % 4]); B(x + 2, y - 8, 7, 8, BLACK); B(x + 3, y - 7, 5, 7, near ? skins[n % 3] : cols[(n + 1) % 4]); B(x + 3, y - 7, 5, 2, n % 2 ? BLACK : near ? '#703800' : BLACK);
  }
  c.restore();
}
export function backdrop(c, w, h, y, bottom) { // bottom = kumman joukkueen maailma on alhaalla
  if (bottom > 0) { crowd(c, w, 0, y); sky(c, w, y, h, true); } else { sky(c, w, 0, y); crowd(c, w, y, h, true); }
  const up = bottom > 0 ? -1 : 1; seed = 9; // tussimaailman revitty paperireuna
  const e = Array.from({length: Math.ceil(w / 16) + 2}, (_, i) => [i * 16, y + up * (5 + rnd() * 9)]); poly(c, [[-9, y - up * 3], ...e, [w + 30, y - up * 3]], '#fff', null); line(c, e, INK, 3);
}
export function board(c, x, y, S, flip) {
  const L = S * 8, half = flip ? -1 : 1, paper = '#fff6d8', blue = '#6db7f2'; seed = 5;
  // kehyksestä kumpikin puolisko omalla tyylillään
  const f = Math.max(4, S * .13); c.fillStyle = BLACK; c.fillRect(x - f, y - f, L + 2 * f, L + 2 * f);
  for (const k of [0, 1]) { const tussi = (k ? 1 : -1) === half, yy = k ? y + L / 2 : y - f; c.fillStyle = tussi ? '#c935b5' : '#e40028'; c.fillRect(x - f + 2, yy + (k ? 0 : 2), L + 2 * f - 4, L / 2 + f - 2); }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const a = x + i * S, b = y + j * S, dark = (i + j) % 2, tussi = (j > 3 ? 1 : -1) === half; c.fillStyle = dark ? blue : paper; c.fillRect(a, b, S + .5, S + .5);
    if (dark && tussi) { c.save(); c.beginPath(); c.rect(a, b, S, S); c.clip(); c.lineCap = 'round'; for (let q = -S; q < S; q += S / 5.5) line(c, [[a + q + rnd() * 3, b + S], [a + q + S, b + rnd() * 3]], '#4ea3ea', S * .055); c.restore(); }
    if (dark && !tussi) { const q = S / 12; c.fillStyle = '#4e9fe8'; for (let v = 1; v < 12; v += 3) for (let u = 1 + (v % 2) * 1.5; u < 12; u += 3) c.fillRect(a + u * q, b + v * q, q, q); }
  }
  c.strokeStyle = BLACK; c.lineWidth = 2; c.strokeRect(x, y, L, L);
  for (let i = 0; i < 8; i++) for (const [t, a, b, al] of [['abcdefgh'[flip ? 7 - i : i], x + (i + .96) * S, y + L - S * .05, 'right'], [String(flip ? i + 1 : 8 - i), x + S * .05, y + (i + .22) * S, 'left']]) { c.font = `${Math.max(9, S * .2)}px "Patrick Hand",sans-serif`; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillStyle = INK; c.fillText(t, a, b); }
}
