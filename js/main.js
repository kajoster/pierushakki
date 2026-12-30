import {Game, from, to, promo, name, P, N, B, R, Q, K} from './shakki.js';
import * as V from './kuvat.js';
import {fart, sfx, sound, unlock, sleep, toggle, setTune} from './aanet.js';
import * as W from './verkko.js';
const {net} = W, $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const SITE = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : 'https://kajoster.github.io/pierushakki/', here = () => SITE;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const TEAM = {1: 'Tussit', '-1': 'Pikselit'}, WORTH = [0, 1, 3, 3, 5, 9, 0];
const NAMES = [, 'sotilas', 'ratsu', 'lähetti', 'torni', 'kuningatar', 'kuningas'];
const BOTS = [['Tuhnu', 'Nukkuu puolet pelistä'], ['Hernerokka', 'Osaa jo siirtää'], ['Papupoika', 'Huomaa ilmaiset nappulat'], ['Kaalikääryle', 'Laskee pari siirtoa eteenpäin'], ['Pierukeisari', 'Tästä pitää jo tapella'], ['Suurmestari Möräys', 'Miettii pitkään ja haisee pahalle']];
const store = { get(k) { try { return JSON.parse(localStorage.getItem('pierushakki-' + k)); } catch { return null; } }, set(k, v) { try { if (v == null) localStorage.removeItem('pierushakki-' + k); else localStorage.setItem('pierushakki-' + k, JSON.stringify(v)); } catch { /* yksityinen selaus */ } } };

// --- Pelin tila ---
// mode: solo, duo tai net. me = oma joukkue (1 Tussit, -1 Pikselit, 0 molemmat). quit = {why, win}, kun peli loppui muuten kuin laudalla.
let G = null, screen = 'home', sel = -1, cur = -1, keys = false, bot = null, botJob = 0, thinking = false;
const ended = () => G && (G.game.end || G.quit), mine = () => G && !ended() && (G.me ? G.game.turn === G.me : true) && (G.mode !== 'net' || net.role);

// --- Näkymä: nappulat, hiukkaset ja animaatiot ---
const fx = $('#fx'), c = fx.getContext('2d'), back = $('#back'); let vw = 0, vh = 0, dpr = 1, geo = {x: 0, y: 0, S: 40}, flip = false;
let men = [], puffs = [], words = [], tweens = [], shake = 0, now = 0, line = Promise.resolve(), waiting = 0, epoch = 0, drag = null, stink = 0, idle = 9;
const spot = s => { const f = s & 7, r = s >> 3; return flip ? {x: 7.5 - f, y: r + .5} : {x: f + .5, y: 7.5 - r}; };
const px = p => geo.x + p.x * geo.S, py = p => geo.y + p.y * geo.S;
const man = (team, t, s) => ({team, t, s, ...spot(s), rot: 0, k: 1, h: 0, sx: 1, mood: 'ok', sick: false});
function setMen() { men = []; const b = G.game.pos.b; for (let s = 0; s < 64; s++) if (b[s]) men.push(man(Math.sign(b[s]), Math.abs(b[s]), s)); }
const at = s => men.find(m => m.s === s && !m.gone);
const ease = k => k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, out = k => 1 - (1 - k) ** 3;
const tween = (ms, f) => new Promise(ok => tweens.push({t: 0, d: ms / 1000, f, ok}));
const hold = ms => tween(ms, () => {});
function gas(team, x, y, dx, dy, o = {}) { // pikselikoordinaateissa
  if (puffs.length > 260) return; const S = geo.S;
  puffs.push({team, x, y, vx: dx * S, vy: dy * S, r: S * (o.r || .16) * rand(.8, 1.25), grow: S * (o.grow ?? .35), life: 0, d: (o.d || .8) * rand(.8, 1.2), col: pick(team > 0 ? V.GAS : V.PXGAS)});
}
function cone(m, dx, dy, n, power) { for (let i = 0; i < n; i++) { const a = Math.atan2(dy, dx) + rand(-.42, .42), v = power * rand(.35, 1.1); gas(m.team, px(m) + dx * geo.S * .4, py(m) - m.h * geo.S + dy * geo.S * .4, Math.cos(a) * v, Math.sin(a) * v, {r: rand(.16, .34), grow: .6, d: 1.1}); } }
function yell(team, text, x, y, size = .8, d = 1) { const w = text.length * geo.S * size * .42; x = Math.max(Math.min(w, vw / 2), Math.min(vw - Math.min(w, vw / 2), x)); words.push({team, text, x, y: Math.max(geo.S * .7, y), size: geo.S * size, rot: rand(-.16, .16), life: 0, d}); }
const SMALL = ['Pim!', 'Piip!', 'Tsut!', 'Prt!', 'Fiuu!', 'Puh!'], LOUD = ['PRÖÖT!', 'TUUUT!', 'PRÄÄÄT!', 'BRAAP!', 'PLÖRÖ!', 'FLURPS!', 'PRRRRT!', 'MÖRÄYS!'];
const VOICE = [, ['short', 'squeak', 'hiccup', 'duck'], ['motorboat', 'machine'], ['ghost', 'yodel', 'question'], ['tuba', 'door'], ['elephant', 'alien', 'zipper'], ['whale', 'wet', 'classic']];

async function fly(m, X, Y, o = {}) { // nappula lentää pierun voimalla
  const x = m.x, y = m.y, far = Math.hypot(X - x, Y - y), ms = (o.ms || 190) + far * 75, dx = (X - x) / (far || 1), dy = (Y - y) / (far || 1); let n = 0;
  m.top = true;
  await tween(ms, k => { const e = ease(k); m.x = x + (X - x) * e; m.y = y + (Y - y) * e; m.h = Math.sin(k * Math.PI) * (o.jump || .16); m.sx = 1 + Math.sin(k * Math.PI) * .08; m.lean = dx * .22 * Math.sin(k * Math.PI);
    if (!o.dry && ++n % 2) gas(m.team, px(m) - dx * geo.S * .3, py(m) - m.h * geo.S + geo.S * .25 - dy * geo.S * .2, -dx * 2 + rand(-.5, .5), -dy * 2 + rand(-.2, .7), {r: .13 + (o.power || 0) * .06, d: .7}); });
  m.h = m.lean = 0; m.sx = 1; m.top = false;
}
function launch(v, dx, dy) { // syöty nappula lentää ulos ruudusta
  v.gone = true; v.top = true; v.mood = 'iik'; v.sick = true; const sp = rand(9, 12), spin = rand(9, 15) * (dx < 0 ? -1 : 1), a = {x: v.x, y: v.y}, up = rand(2, 5);
  tween(1300, k => { const t = k * 1.3; v.x = a.x + dx * sp * t; v.y = a.y + dy * sp * t - up * t + 5 * t * t; v.rot = calm ? 0 : spin * t; v.k = 1 + k * .9; if (Math.random() < .4) gas(v.team, px(v), py(v), 0, 0, {r: .12}); }).then(() => { men = men.filter(q => q !== v); });
}
async function animate(u, turnBefore, quiet) {
  const a = from(u.m), z = to(u.m), m = at(a), v = u.hit ? at(u.at) : null, t = Math.abs(u.x), T = spot(z); if (!m) return;
  m.s = z; m.mood = 'puhti';
  if (v) {
    v.s = -1; const E = spot(u.at), far = Math.hypot(E.x - m.x, E.y - m.y), dx = (E.x - m.x) / far, dy = (E.y - m.y) / far, big = WORTH[Math.abs(u.hit)];
    fart(.2, .6, pick(VOICE[t])); if (far > 1.5) await fly(m, E.x - dx * .98, E.y - dy * .98, {jump: t === N ? .8 : .16});
    // peppu kohti uhria, punnerrus ja PRÖÖT
    let turn = Math.atan2(dy, dx) - Math.PI / 2; while (turn < -Math.PI) turn += 2 * Math.PI; m.top = true; v.mood = 'iik';
    await tween(170, k => { m.rot = turn * out(k); });
    const X = m.x, Y = m.y; await tween(270, k => { m.sx = 1 + k * .22; m.x = X + (calm ? 0 : Math.sin(k * 55) * .035); v.x = E.x + (calm ? 0 : Math.sin(k * 70) * .03); }); m.x = X; v.x = E.x;
    fart(.5 + big * .055, 1, 'any'); if (big > 2) sfx.boom(); shake = calm ? 0 : .12 + big * .05; cone(m, dx, dy, 12 + big * 2, 6); yell(m.team, pick(LOUD), px(E), py(E) - geo.S * .5, .75 + big * .05, 1.15); launch(v, dx, dy);
    await tween(230, k => { const e = Math.sin(k * Math.PI) * .3; m.x = X - dx * e; m.y = Y - dy * e; m.sx = 1.22 - .22 * k; }); m.x = X; m.y = Y;
    const x = m.x, y = m.y; await tween(260, k => { const e = ease(k); m.rot = turn * (1 - e); m.x = x + (T.x - x) * e; m.y = y + (T.y - y) * e; m.h = Math.sin(k * Math.PI) * .25; }); m.rot = m.h = 0; m.top = false;
  } else if (t === K && Math.abs(z - a) === 2) { // tornitus: kaksi pierua yhtä aikaa
    const k = z > a, r = at(k ? z + 1 : z - 2), rs = k ? z - 1 : z + 1, E = spot(rs); fart(.4, .8, 'tuba'); yell(m.team, 'TUPLATUUT!', px(T), py(T) - geo.S * .6, .6);
    r.s = rs; r.mood = 'puhti'; await Promise.all([fly(m, T.x, T.y, {power: 1}), fly(r, E.x, E.y, {jump: .9, power: 1, ms: 260})]); r.mood = 'ok';
  } else {
    if (!quiet) { fart([0, .1, .4, .35, .5, .6, .7][t], .75, pick(VOICE[t])); if (Math.random() < .35) yell(m.team, pick(SMALL), px(m), py(m) - geo.S * .3, .42, .7); }
    await fly(m, T.x, T.y, {jump: t === N ? .95 : .16, power: t > 3 ? 1 : 0});
  }
  m.x = T.x; m.y = T.y; m.mood = 'ok'; sfx.step();
  if (promo(u.m)) { // papuannos: sotilas paisuu ja räjähtää upseeriksi
    m.mood = 'puhti'; await tween(520, k => { m.k = 1 + k * .55; m.rot = calm ? 0 : Math.sin(k * 40) * .12; }); fart(1, 1, 'balloon'); sfx.boom(); shake = calm ? 0 : .3;
    for (let i = 0; i < 26; i++) { const q = i / 26 * V.TAU; gas(m.team, px(m), py(m), Math.cos(q) * rand(2, 6), Math.sin(q) * rand(2, 6), {r: .3}); }
    m.t = promo(u.m); m.mood = 'ok'; m.rot = 0; yell(m.team, 'PAPUTEHO!', px(m), py(m) - geo.S * .7, .75); await tween(260, k => { m.k = 1.55 - .55 * out(k); }); m.k = 1;
  }
}
async function finale(e, my) { // hävinnyt kuningas täyttyy kaasulla ja lentää kuin ilmapallo
  if (!e.win) { fart(.3, .8, 'question'); for (const m of men) if (m.t === K) { m.mood = 'iik'; cone(m, 0, 1, 5, 1.5); } await hold(900); return; }
  const m = men.find(q => q.t === K && q.team === -e.win); if (!m) return; m.sick = true; m.mood = 'puhti'; m.top = true; fart(.6, 1, 'door');
  await tween(1100, k => { m.k = 1 + k * 1.3; m.sx = 1 + k * .25; m.rot = calm ? 0 : Math.sin(k * 45) * .1; });
  if (my !== epoch) return; m.mood = 'iik'; m.gone = true; m.s = -1; fart(1, 1, 'balloon'); sfx.boom(); shake = calm ? 0 : .5; yell(e.win, 'HAJOSI!', px(m), py(m) - geo.S, .9, 1.3);
  for (const w of men) if (w.team === e.win) { const d = rand(0, 1400); tween(2200, k => { const t = k * 2200 - d; w.h = t > 0 && t < 750 ? Math.abs(Math.sin(t / 750 * Math.PI * 2)) * .4 : 0; if (t > 0 && Math.random() < .03) cone(w, 0, 1, 2, 1.5); }).then(() => { w.h = 0; }); }
  let a = -Math.PI / 2 + rand(-.6, .6), n = 0; const lo = {x: -geo.x / geo.S + .6, y: -geo.y / geo.S + .6}, hi = {x: (vw - geo.x) / geo.S - .6, y: (vh - geo.y) / geo.S - .6};
  let last = 0; await tween(calm ? 900 : 2300, k => {
    const dt = (k - last) * 2.3; last = k; a += Math.sin(k * 23) * dt * 9 + dt * 3; m.x += Math.cos(a) * 13 * dt; m.y += Math.sin(a) * 13 * dt; if (m.x < lo.x || m.x > hi.x) { a = Math.PI - a; m.x = Math.max(lo.x, Math.min(hi.x, m.x)); } if (m.y < lo.y || m.y > hi.y) { a = -a; m.y = Math.max(lo.y, Math.min(hi.y, m.y)); }
    m.rot = a + Math.PI / 2; m.k = 2.3 - k * 1.7; m.sx = 1.25 - k * .25; if (++n % 2) gas(m.team, px(m), py(m), -Math.cos(a) * 3, -Math.sin(a) * 3, {r: .26, d: 1}); if (k > .5 && n % 45 === 0) fart(.4, .8, 'any');
  });
  yell(m.team, 'pim.', px(m), py(m), .5, .8); men = men.filter(q => q !== m); await hold(500);
}
// Siirrot näytetään jonossa. Jos epoch vaihtuu (uusi peli, peruminen), vanhat animaatiot jätetään kesken.
function queue(job) { const my = epoch; waiting++; line = line.then(async () => { if (my === epoch) await job(my); }).catch(e => console.error(e)).then(() => { if (my === epoch) { waiting--; hud(); } }); }
function reset() { epoch++; waiting = 0; tweens = []; line = Promise.resolve(); drag = null; sel = -1; if (G) setMen(); }

function draw(dt) {
  now += dt; const S = geo.S; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, vw, vh); c.imageSmoothingEnabled = true;
  for (const t of [...tweens]) { t.t += dt; const k = Math.min(1, t.t / t.d); t.f(k); if (k === 1) { tweens = tweens.filter(q => q !== t); t.ok(); } }
  if (shake > 0) { shake -= dt; c.translate(rand(-1, 1) * S * .12, rand(-1, 1) * S * .12); }
  if (screen === 'home') hero(dt); else if (G) table(dt);
  puffs = puffs.filter(p => (p.life += dt) < p.d);
  for (const p of puffs) { const k = p.life / p.d; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.6 * dt; p.vy *= 1 - 2.6 * dt; V.puff(c, p.team, p.x, p.y, p.r + p.grow * k, p.col, Math.min(.92, 2.4 * (1 - k))); }
  words = words.filter(w => (w.life += dt) < w.d);
  for (const w of words) { const k = w.life / w.d; V.shout(c, w.team, w.text, w.x, w.y - k * S * .5, w.size * (calm ? 1 : Math.min(1, .3 + k * 7) * (1 + .12 * Math.sin(k * 30) * (1 - k))), w.rot, Math.min(1, 3 * (1 - k))); }
}
function sprite(m, x, y, S = geo.S) {
  const bob = m.top || calm ? 0 : Math.sin(now * 2.2 + m.s * 1.7) * .012, w = S * 1.3; c.save(); c.translate(x, y - (m.h || 0) * S); c.rotate((m.rot || 0) + (m.lean || 0)); c.scale(m.k * m.sx * (1 - bob), m.k / Math.sqrt(m.sx) * (1 + bob));
  c.imageSmoothingEnabled = m.team > 0 || !!m.rot; c.drawImage(V.piece(S * dpr, m.team, m.t, m.mood, m.sick), -w / 2, -w / 2, w, w); c.restore();
}
function shadow(m, x, y) { const S = geo.S, k = 1 - Math.min(.6, (m.h || 0) * .5); c.fillStyle = '#08081838'; c.beginPath(); c.ellipse(x, y + S * .42, S * .3 * k, S * .085 * k, 0, 0, 7); c.fill(); }
function table(dt) {
  const S = geo.S, tile = (s, col) => { const q = spot(s); c.fillStyle = col; c.fillRect(geo.x + (q.x - .5) * S, geo.y + (q.y - .5) * S, S, S); }, u = G.game.log.at(-1);
  if (u && !waiting) { tile(from(u.m), '#ffd23c8c'); tile(to(u.m), '#ffd23cb8'); }
  const king = G.game.check && !waiting && men.find(m => m.t === K && m.team === G.game.turn && !m.gone);
  if (king) { tile(king.s, '#f0304ea0'); if ((stink -= dt) < 0) { stink = .16; gas(-king.team, px(king) + rand(-.4, .4) * S, py(king) + S * .3, rand(-.3, .3), -1.2, {r: .11, d: .9}); } }
  for (const m of men) if (m.t === K && !m.top) { m.sick = m === king; m.mood = m === king ? 'iik' : 'ok'; }
  if (sel >= 0) { tile(sel, '#6cc24ad0'); for (const s of new Set(G.game.legal.filter(m => from(m) === sel).map(to))) { const q = spot(s), x = px(q), y = py(q), foe = at(s); if (foe) { c.strokeStyle = '#3f9b3a'; c.lineWidth = S * .09; c.strokeRect(x - S * .44, y - S * .44, S * .88, S * .88); } else V.puff(c, G.game.turn, x, y + S * .04, S * (.17 + (calm ? 0 : Math.sin(now * 5 + s) * .015)), '#6cc24a', .92); } }
  if (keys && cur >= 0) { const q = spot(cur); c.strokeStyle = '#ffb300'; c.lineWidth = S * .1; c.strokeRect(px(q) - S * .45, py(q) - S * .45, S * .9, S * .9); }
  const held = drag?.on && at(drag.s), list = men.filter(m => m !== held).sort((a, b) => (a.top ? 1 : 0) - (b.top ? 1 : 0) || a.y - b.y);
  for (const m of list) if (!m.gone && !m.rot) shadow(m, px(m), py(m));
  for (const m of list) sprite(m, px(m), py(m));
  if (held) { shadow(held, drag.x, drag.y); sprite({...held, top: true, k: 1.25, mood: 'iik'}, drag.x, drag.y - S * .3); }
  if (!waiting && !ended() && (idle -= dt) < 0) { idle = rand(9, 20); const m = pick(men.filter(q => !q.top)); if (m && !document.hidden) { fart(.08, .22, 'short'); cone(m, pick([-1, 1]), .3, 2, 1.2); } } // joku ei jaksa pidättää
}

// --- Kaikki siirrot kulkevat tästä ---
function play(m, far) {
  const g = G.game, side = g.turn, u = g.push(m); if (!u) return false; sel = -1; const n = g.log.length, end = g.end, check = g.check;
  if (G.mode === 'net' && !far) W.send({t: 'mv', g: G.no, n: n - 1, m});
  save(); if (end?.win && G.mode === 'solo' && end.win === G.me) { window.tilasto?.(`voitto, ${BOTS[G.level][0]}`); const w = store.get('voitot') || []; if (!w.includes(G.level)) store.set('voitot', [...w, G.level]); }
  queue(async my => {
    if (waiting > 3) { setMen(); return; } // jäätiin jälkeen (puhelin oli kiinni): hypätään tilanteeseen
    await animate(u, side); if (my !== epoch) return;
    if (check && !end) { sfx.check(); const k = men.find(q => q.t === K && q.team === -side); if (k) yell(side, 'SHAKKI!', geo.x + geo.S * 4, geo.y + geo.S * 4, 1.05, 1.1); }
    if (end) { await finale(end, my); if (my === epoch) over(); }
  });
  $('#say').textContent = `${NAMES[Math.abs(u.x)]} ${name(from(m))} ${name(to(m))}${u.hit ? ', söi: ' + NAMES[Math.abs(u.hit)] : ''}${end?.why === 'matti' ? ', shakkimatti' : check ? ', shakki' : ''}`;
  hud(); ask(); return true;
}
function quit(e, far) { // luovutus tai sovittu tasapeli
  if (ended()) return; G.quit = e; if (G.mode === 'net' && !far) W.send({t: 'end', g: G.no, e}); botJob++; thinking = false; sel = -1; save(); hud(); shut(true);
  queue(async my => { await finale(e, my); if (my === epoch) over(); });
}
function ask() { // botin vuoro
  if (!G || G.mode !== 'solo' || ended() || G.game.turn === G.me) return; const id = ++botJob, moves = G.game.moves, level = G.level, t0 = performance.now(); thinking = true; hud();
  const done = m => { if (id !== botJob) return; const go = () => { if (id !== botJob || !G) return; if (waiting) return line.then(go); thinking = false; play(m); }; setTimeout(go, Math.max(0, 450 - (performance.now() - t0))); };
  const slow = async () => { const {think} = await import('./botti.js'); line.then(() => { if (id === botJob) done(think(Game.replay(moves), level)); }); };
  try { if (!bot) { bot = new Worker(new URL('./botti.js', import.meta.url), {type: 'module'}); bot.onerror = () => { bot = {postMessage: () => slow()}; ask(); }; } bot.onmessage = e => { if (e.data.id === id) done(e.data.m); }; bot.postMessage({id, moves, level}); } catch { slow(); }
}
function save() {
  if (!G) return; const base = {mode: G.mode, me: G.me, level: G.level, moves: G.game.moves, quit: G.quit};
  store.set('peli', G.mode === 'net' ? (net.role ? {...base, no: G.no, role: net.role, code: net.code, key: G.key, friend: G.friend} : null) : ended() || !base.moves.length ? null : base);
}
function begin(o) { // uusi tai jatkuva peli
  if (!o.moves?.length) window.tilasto?.(o.mode === 'net' ? 'kaverin kanssa netissä' : o.mode === 'duo' ? 'kaksi samalla laitteella' : `bottia vastaan, ${BOTS[o.level || 0][0]}`);
  botJob++; thinking = false; G = {no: 1, quit: null, level: 0, ...o, game: Game.replay(o.moves || []) || new Game()}; flip = G.me < 0; cur = -1; idle = 12; puffs = []; words = []; reset(); go('play'); if (!G.game.log.length) sfx.bell(); hud(); ask(); if (ended()) over();
}
function go(s) { screen = s; document.body.dataset.screen = s; setTune(s === 'home' ? 'walk' : ''); layout(); if (s === 'home') { puffs = []; words = []; const p = store.get('peli'); $('#resume').hidden = !p; $('#resume').textContent = p?.mode === 'net' ? 'Jatka netissä: ' + p.code : 'Jatka peliä'; } }
function leave() { if (net.role) W.close(true); store.set('peli', G?.mode === 'net' || ended() ? null : store.get('peli')); botJob++; thinking = false; G = null; reset(); shut(true); go('home'); }

// --- Tekstit laudan ympärillä ---
function hud() {
  if (!G) return; const e = ended();
  for (const [id, team] of [['#me', flip ? -1 : 1], ['#foe', flip ? 1 : -1]]) {
    const box = $(id), turn = !e && G.game.turn === team, own = G.me === team; box.className = `side t${team}${turn ? ' turn' : ''}`; box.querySelector('b').textContent = TEAM[team];
    const who = G.mode === 'duo' ? '' : own ? 'Sinä' : G.mode === 'solo' ? BOTS[G.level][0] : 'Kaveri';
    let s = turn ? own ? 'Sinun vuorosi' : G.mode === 'duo' ? 'Teidän vuoronne' : G.mode === 'solo' ? who + ' miettii' : 'Kaverin vuoro' : who || 'Odottaa';
    if (e) s = e.win === team ? 'Voitto!' : e.win ? 'Tappio' : 'Tasapeli'; else if (turn && G.game.check) s += ', shakki!';
    if (G.mode === 'net' && !own && !net.live && !e) s = 'Yhteys pätkii, odota hetki'; box.querySelector('span').textContent = s;
    const lost = G.game.lost(-team), more = lost.reduce((a, t) => a + WORTH[t], 0) - G.game.lost(team).reduce((a, t) => a + WORTH[t], 0), key = lost.join() + more + dpr, bag = box.querySelector('.lost');
    if (bag.dataset.k !== team + key) { bag.dataset.k = team + key; bag.replaceChildren(...lost.map(t => icon(-team, t, 30, 'iik', true))); if (more > 0) bag.append(el('i', '', '+' + more)); }
  }
  $('#takeback').hidden = G.mode === 'net'; $('#takeback').disabled = !G.game.log.length || waiting > 0 || thinking; $('#board').style.cursor = mine() ? 'pointer' : 'default';
}
function icon(team, t, size, mood = 'ok', sick = false) { const cv = el('canvas'), k = Math.min(3, window.devicePixelRatio || 1), w = Math.round(size * k); cv.width = cv.height = w; const q = cv.getContext('2d'), S = geo.S * dpr, im = V.piece(S, team, t, mood, sick); q.imageSmoothingEnabled = true; const cut = im.width * .11; q.drawImage(im, cut, cut, im.width - cut * 2, im.height - cut * 2, 0, 0, w, w); return cv; }
const muteIcon = () => { for (const b of document.querySelectorAll('.mute')) { b.innerHTML = `<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10v6h4l6 5V5L7 10z" fill="currentColor"/>${sound.on ? '<path d="M17 9q3 4 0 8M21 6q5 7 0 14"/>' : '<path d="M18 10l6 6M24 10l-6 6"/>'}</svg>`; b.setAttribute('aria-label', sound.on ? 'Äänet pois' : 'Äänet päälle'); } };

// --- Ikkunat ---
let onShut = null;
function open(title, kids, o = {}) { onShut = o.shut || null; $('#ptitle').textContent = title; $('#pbody').replaceChildren(...kids.filter(Boolean)); $('#pclose').hidden = !!o.stay; $('#pclose').textContent = o.close || 'Sulje'; $('#shade').hidden = false; const f = $('#pbody').querySelector('button,input'); if (f && !matchMedia('(pointer:coarse)').matches) f.focus(); }
function shut(silent) { if ($('#shade').hidden) return; $('#shade').hidden = true; const f = onShut; onShut = null; if (!silent) f?.(); }
const btn = (text, f, cls = 'big') => { const b = el('button', cls, text); b.onclick = f; return b; }, para = t => el('p', '', t), duo = (...k) => { const d = el('div', 'two'); d.append(...k); return d; };
const sure = (title, text, yes, f) => open(title, [para(text), duo(btn(yes, () => { shut(true); f(); }), btn('Takaisin peliin', () => shut(), 'big green'))]);
function qr(text) { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); const d = el('div', 'qr'); d.innerHTML = q.createSvgTag({cellSize: 4, margin: 12, scalable: true}); d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'QR-koodi'); return d; }

function over() {
  const e = ended(); if (!e || !G) return; const won = G.me ? e.win === G.me : !!e.win; if (e.win) won ? sfx.win() : sfx.lose();
  const title = !e.win ? 'Tasapeli' : G.me ? won ? 'Sinä voitit!' : 'Hävisit' : TEAM[e.win] + ' voittivat!', loser = TEAM[-e.win]?.replace(/t$/, '') || '';
  const text = {matti: `Shakkimatti! ${won || !G.me ? 'Hävinnyt kuningas tyhjeni kuin ilmapallo.' : 'Kuninkaasi tyhjeni kuin ilmapallo.'}`, patti: 'Patti: siirtoja ei ole, mutta ei shakkiakaan.', 'vähän': 'Kummallakaan ei ole tarpeeksi nappuloita mattiin.', 50: '50 siirtoa ilman syöntiä tai sotilaan siirtoa.', toisto: 'Sama asema tuli kolme kertaa.', luovutus: G.me ? won ? 'Vastustaja luovutti.' : 'Luovutit pelin.' : loser + 't luovuttivat.', sopu: 'Sovitte tasapelin. Kaikki haisevat yhtä paljon.'}[e.why];
  const pic = icon(e.win || 1, K, 200, e.win ? 'ok' : 'iik'), home = btn('Alkuun', leave), next = G.mode === 'solo' && won && G.level < 5;
  const more = G.mode === 'net' ? btn(G.they ? 'Kaveri haluaa revanssin: pelaa!' : 'Revanssi', () => rematch(), 'big green') : btn(next ? 'Seuraava botti' : 'Uusi peli', () => { shut(true); begin(G.mode === 'solo' ? {mode: 'solo', me: G.me, level: G.level + (next ? 1 : 0)} : {mode: 'duo', me: 0}); }, 'big green');
  if (G.mode === 'net') { more.id = 'again'; if (G.want) { more.disabled = true; more.textContent = 'Odotetaan kaveria…'; } if (!net.role) more.hidden = true; }
  open(title, [pic, para(text), more, home], {close: 'Katso lautaa'}); hud();
}
function promote(ms, done) { // korotus: valitaan ruokalistalta
  const d = el('div', 'four'); for (const t of [Q, R, B, N]) { const b = btn('', () => { shut(true); done(ms.find(m => promo(m) === t)); }, ''); b.append(icon(G.game.turn, t, 80)); b.setAttribute('aria-label', NAMES[t]); d.append(b); }
  open('Paputeho!', [para('Sotilas söi pavut. Miksi se paisuu?'), d], {close: 'Peru'});
}
function bots() {
  let me = store.get('joukkue') === -1 ? -1 : 1; const won = store.get('voitot') || [], teams = el('div', 'two'), list = el('div', 'bots');
  for (const t of [1, -1]) { const b = btn('', () => { me = t; store.set('joukkue', t); for (const q of teams.children) q.setAttribute('aria-pressed', q === b); }, 'team' + (t < 0 ? ' px' : '')); b.append(icon(t, K, 64), el('span', '', TEAM[t] + (t > 0 ? ' (aloittaa)' : ''))); b.setAttribute('aria-pressed', t === me); teams.append(b); }
  BOTS.forEach(([n, info], i) => { const b = btn('', () => { shut(true); begin({mode: 'solo', me, level: i}); }, ''); b.append(el('i', '', i + 1), el('span', '', n), el('small', '', info)); if (won.includes(i)) b.append(el('em', '', 'Voitettu')); list.append(b); });
  open('Bottia vastaan', [el('h3', '', 'Oma joukkue'), teams, el('h3', '', 'Vastustaja'), list]);
}
function menu() {
  if (!G) return; const out = btn(G.mode === 'net' ? 'Lopeta ja lähde' : 'Alkuun', () => G.mode === 'net' && !ended() ? sure('Lähdetäänkö?', 'Peli loppuu kummaltakin.', 'Lähde', leave) : leave());
  if (ended()) return over();
  const side = G.me || G.game.turn, give = btn('Luovuta', () => sure('Luovutetaanko?', 'Kuninkaasi täyttyy kaasulla ja lentää pois.', 'Luovuta', () => quit({why: 'luovutus', win: -side})));
  const draw = G.mode === 'net' ? btn('Ehdota tasapeliä', () => { G.asked = true; W.send({t: 'draw'}); shut(); yell(G.me, 'TASAPELI?', vw / 2, vh / 2, .7, 1.2); }) : G.mode === 'duo' ? btn('Sovitaan tasapeli', () => quit({why: 'sopu', win: 0})) : btn('Aloita alusta', () => { shut(true); begin({mode: 'solo', me: G.me, level: G.level}); });
  if (G.mode === 'net') draw.disabled = give.disabled = !net.live;
  const help = el('p', '', 'Napauta nappulaa ja sitten vihreää pilveä, tai raahaa nappula perille. Säännöt ovat oikean shakin. PIERAISE! häiritsee vastustajaa, mutta ei muuta peliä.');
  open('Valikko', [btn('Jatka', () => shut(), 'big green'), draw, give, out, help]);
}

// --- Moninpeli ---
const valid = s => s && typeof s === 'object' && Number.isInteger(s.no) && s.no > 0 && (s.host === 1 || s.host === -1) && Array.isArray(s.m) && s.m.length < 1200 && s.m.every(Number.isInteger) ? s : null;
const okEnd = e => e && ['luovutus', 'sopu'].includes(e.why) && [0, 1, -1].includes(e.win) && (e.why === 'sopu') === !e.win ? {why: e.why, win: e.win} : null;
const state = () => G?.mode === 'net' ? {no: G.no, host: net.role === 'host' ? G.me : -G.me, m: G.game.moves, q: G.quit} : null;
function sync(raw) { // Katkoksen jälkeen pidempi yhteinen siirtolista voittaa. Vain isäntä aloittaa uuden erän.
  const s = valid(raw), have = state(); if (!s) return;
  if (have && (s.no < have.no || (s.no === have.no && (s.m.length < have.m.length || have.m.some((m, i) => s.m[i] !== m))))) return;
  if (have && s.no === have.no) { for (const m of s.m.slice(have.m.length)) if (!play(m, true)) return; const q = okEnd(s.q); if (q) quit(q, true); return; }
  if (net.role === 'host' && have) return; if (!Game.replay(s.m)) return;
  shut(true); begin({mode: 'net', me: net.role === 'host' ? s.host : -s.host, no: s.no, moves: s.m, quit: okEnd(s.q), key: K1, friend: G?.friend}); save();
}
let K1 = '';
const hooks = {
  state, ready: code => { if (screen === 'home') room(code); },
  up(first, s, friend) { if (net.role === 'host') { if (!G) { begin({mode: 'net', me: 1, key: K1, friend}); W.send({t: 'state', s: state()}); } G.friend = friend; if ($('#ptitle').textContent === 'Moninpeli') shut(true); } sync(s); if (G) { save(); hud(); if (!first) yell(-G.me, 'TAKAISIN!', vw / 2, geo.y + geo.S * 2, .7, 1.2); if (G.want) W.send({t: 'again', g: G.no}); } },
  down() { hud(); }, fail(text) { if (screen === 'play') { open('Yhteys poikki', [para(text), btn('Alkuun', () => { G = null; reset(); shut(true); go('home'); })], {stay: true}); } else lobby(text); },
  left() { if (screen !== 'play') return lobby('Kaveri lähti pelistä.'); store.set('peli', null); const done = ended(); hud(); if (done && $('#again')) { $('#again').disabled = true; $('#again').textContent = 'Kaveri lähti'; } else open('Kaveri lähti', [para('Peli loppui kesken. Ehkä haju oli liikaa.'), btn('Alkuun', leave)], {stay: true}); },
  data(d) {
    if (d.t === 'state') return sync(d.s); if (!G) return;
    if (d.t === 'mv') { if (d.g !== G.no || !Number.isInteger(d.m)) return W.send({t: 'state?'}); if (d.n < G.game.log.length) return; if (d.n !== G.game.log.length || G.game.turn === G.me || !play(d.m, true)) W.send({t: 'state?'}); }
    if (d.t === 'state?') W.send({t: 'state', s: state()});
    if (d.t === 'end' && d.g === G.no) { const e = okEnd(d.e); if (e && (e.win === G.me || (e.why === 'sopu' && G.asked))) quit(e, true); }
    if (d.t === 'toot') toot(-G.me, true);
    if (d.t === 'draw' && !ended()) open('Tasapeli?', [para('Kaveri ehdottaa tasapeliä.'), duo(btn('Sovitaan', () => quit({why: 'sopu', win: 0}), 'big green'), btn('Ei käy', () => shut()))], {shut: () => W.send({t: 'nodraw'})});
    if (d.t === 'nodraw') G.asked = false, yell(-G.me, 'EI KÄY!', vw / 2, vh / 2, .8, 1.2);
    if (d.t === 'again' && d.g === G.no && ended()) { G.they = true; if (G.want) renew(); else { const b = $('#again'); if (b && !$('#shade').hidden) b.textContent = 'Kaveri haluaa revanssin: pelaa!'; else yell(-G.me, 'REVANSSI?', vw / 2, vh / 2, .7, 1.4); } }
  }
};
function rematch() { G.want = true; W.send({t: 'again', g: G.no}); const b = $('#again'); if (b) { b.disabled = true; b.textContent = 'Odotetaan kaveria…'; } if (G.they) renew(); }
function renew() { if (net.role !== 'host') return; const o = {mode: 'net', me: -G.me, no: G.no + 1, key: G.key, friend: G.friend}; shut(true); begin(o); save(); W.send({t: 'state', s: state()}); }
const cancel = () => { W.close(true); };
function lobby(err) {
  const inp = el('input'); inp.maxLength = 4; inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'characters'); inp.spellcheck = false; inp.enterKeyHint = 'go'; const lab = el('label', '', 'Kaverin koodi'); lab.append(inp);
  const enter = () => { const k = W.clean(inp.value); if (k.length === 4) join(k); else { sfx.no(); inp.focus(); } }; inp.onkeydown = e => { if (e.key === 'Enter') enter(); };
  open('Moninpeli', [el('p', 'err', err || ''), btn('Tee peli', () => { wait('Tehdään peliä…'); K1 = W.letters(12); W.host(hooks, {me: K1}); }, 'big green'), para('Saat koodin ja QR-koodin kaverille. Sinä aloitat Tusseilla.'), el('h3', '', 'Liity peliin'), lab, btn('Liity', enter)]);
}
const wait = text => open('Moninpeli', [para(text), btn('Peru', () => { cancel(); lobby(); })], {shut: cancel, close: 'Peru'});
function join(code) { unlock(); wait('Etsitään kaverin peliä ' + code + '…'); K1 = W.letters(12); W.join(code, hooks, {me: K1}); }
function room(code) {
  const url = here() + '#peli-' + code, share = btn(navigator.share ? 'Lähetä linkki' : 'Kopioi linkki', async () => { try { if (navigator.share) await navigator.share({title: 'Pierushakki', text: 'Tule pelaamaan Pierushakkia! Koodi: ' + code, url}); else { await navigator.clipboard.writeText(url); share.textContent = 'Linkki kopioitu'; } } catch { /* peruttiin */ } });
  open('Moninpeli', [el('div', 'code', code), qr(url), para('Kaveri kuvaa koodin puhelimella tai kirjoittaa kirjaimet. Peli alkaa heti, kun hän liittyy.'), share], {shut: cancel, close: 'Peru'});
}
function resume() {
  const p = store.get('peli'); if (!p || !Array.isArray(p.moves)) return go('home');
  if (p.mode !== 'net') return begin(p); K1 = p.key; begin(p); const o = {me: p.key, code: p.code, friend: p.friend, resume: true}; if (p.role === 'host') W.host(hooks, o); else W.join(p.code, hooks, o); hud();
}

// --- Pieraisunappi: kuningas päästää ja vastustajan joukot huojuvat ---
let lastToot = 0;
function toot(team, far) {
  if (!G || performance.now() - lastToot < 600) return; lastToot = performance.now(); if (G.mode === 'net' && !far) W.send({t: 'toot'});
  const k = men.find(m => m.t === K && m.team === team && !m.gone); if (!k) return; const dir = (team > 0) === !flip ? -1 : 1; fart(rand(.3, 1), 1, 'any'); shake = calm ? 0 : .15;
  cone(k, 0, dir, 18, 9); yell(team, pick(LOUD), px(k), py(k) + dir * geo.S * .9, .8, 1);
  for (const m of men) if (m.team === -team && !m.gone && !m.top) { const wait = Math.abs(m.y - k.y) * 60, d = rand(-1, 1); tween(wait + 700, q => { const t = q * (wait + 700) - wait; m.lean = t > 0 && !calm ? Math.sin(t / 700 * Math.PI * 4) * .3 * (1 - t / 700) * Math.sign(d) : 0; }).then(() => { m.lean = 0; }); }
}

// --- Ohjaus ---
const square = e => { const x = Math.floor((e.clientX - geo.x) / geo.S), y = Math.floor((e.clientY - geo.y) / geo.S); return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : flip ? y * 8 + 7 - x : (7 - y) * 8 + x; };
function tryMove(a, z) { const ms = G.game.legal.filter(m => from(m) === a && to(m) === z); if (!ms.length) return false; if (ms.length > 1) promote(ms, m => play(m)); else play(ms[0]); return true; }
const own = s => s >= 0 && G.game.pos.b[s] * G.game.turn > 0;
function touch(s) { if (!mine() || waiting || s < 0) return; if (sel >= 0 && s !== sel && tryMove(sel, s)) return; if (own(s) && s !== sel) { sel = s; sfx.pick(); } else sel = -1; }
const bd = $('#board');
bd.onpointerdown = e => { keys = false; if (!mine() || waiting) return; const s = square(e); drag = null; if (own(s)) { const was = sel === s; sel = s; if (!was) sfx.pick(); drag = {s, was, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, on: false}; try { bd.setPointerCapture(e.pointerId); } catch { /* ei haittaa */ } } else touch(s); };
bd.onpointermove = e => { if (!drag) return; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 9) drag.on = true; };
bd.onpointerup = e => { const d = drag; drag = null; if (!d || !mine()) return; if (!d.on) { if (d.was) sel = -1; return; } const s = square(e), m = at(d.s); if (s !== d.s && m) { const was = {x: m.x, y: m.y}; m.x = (e.clientX - geo.x) / geo.S; m.y = (e.clientY - geo.y) / geo.S; if (!tryMove(d.s, s) || !$('#shade').hidden) { Object.assign(m, was); } } };
bd.onpointercancel = () => { drag = null; };
bd.onkeydown = e => {
  const d = {ArrowUp: 8, ArrowDown: -8, ArrowLeft: -1, ArrowRight: 1}[e.key]; if (d) { e.preventDefault(); keys = true; if (cur < 0) { cur = G.me < 0 ? 52 : 12; return; } const q = flip ? -d : d, f = (cur & 7) + (Math.abs(q) === 1 ? q : 0), r = (cur >> 3) + (Math.abs(q) === 8 ? q / 8 : 0); if (f >= 0 && f < 8 && r >= 0 && r < 8) cur = r * 8 + f; $('#say').textContent = name(cur) + (G.game.pos.b[cur] ? ' ' + NAMES[Math.abs(G.game.pos.b[cur])] : ''); }
  if ((e.key === 'Enter' || e.key === ' ') && cur >= 0) { e.preventDefault(); touch(cur); }
};
$('#toNet').onclick = () => lobby(); $('#toDuo').onclick = () => begin({mode: 'duo', me: 0}); $('#toBots').onclick = bots; $('#resume').onclick = resume; $('#menu').onclick = menu; $('#pclose').onclick = () => shut();
$('#toot').onclick = () => toot(G.me || G.game.turn);
$('#takeback').onclick = () => { if (waiting || thinking || !G?.game.log.length) return; G.quit = null; G.game.pop(); if (G.mode === 'solo' && G.game.turn !== G.me) G.game.pop(); save(); reset(); fart(.2, .6, 'zipper'); hud(); ask(); };
$('#site').onclick = () => open('Pelaa puhelimella', [qr(here()), para('Kuvaa koodi puhelimen kameralla, niin peli aukeaa.')]);
for (const b of document.querySelectorAll('.mute')) b.onclick = () => { unlock(); toggle(); muteIcon(); };
addEventListener('pointerdown', unlock, true); addEventListener('pointerup', unlock, true); addEventListener('keydown', e => { unlock(); if (e.key === 'Escape' && !$('#pclose').hidden) shut(); });
document.addEventListener('visibilitychange', () => sleep(document.hidden));

// --- Aloitusruutu: kuninkaat pieraisevat vuorotellen toisiaan päin ---
let duel = 0, side = 1, fired = false;
$('#stage').onclick = () => { duel = 1.15; fired = false; side = -side; };
function hero(dt) {
  const b = $('#stage').getBoundingClientRect(), S = Math.min(b.height * .72, b.width * .36), y = b.top + b.height * .56, x = t => b.left + b.width * (t > 0 ? .24 : .76); geo = {...geo, S: S * .55}; duel += dt;
  if (duel > 3.4) { duel = 0; side = -side; fired = false; }
  const push = duel > 1.2 && duel < 2.4 ? Math.sin(Math.min(1, (duel - 1.2) / 1.2) * Math.PI) : 0;
  if (duel > 1.2 && !fired) { fired = true; fart(rand(.3, .9), .8, 'any'); words.push({team: side, text: pick(LOUD), x: b.left + b.width / 2, y: b.top + S * .2, size: S * .3, rot: rand(-.12, .12), life: 0, d: 1.2}); }
  if (duel > 1.2 && duel < 1.75) for (let i = 0; i < 2; i++) gas(side, x(side) + side * S * .33, y + S * .2, side * rand(5, 9), rand(-1.6, .6), {r: rand(.16, .3), grow: .5, d: .9});
  for (const t of [1, -1]) { const me = t === side, wind = me && duel > .5 && duel < 1.2; c.fillStyle = '#08081838'; c.beginPath(); const X = x(t) + (me ? 0 : t < 0 ? push * b.width * .1 : -push * b.width * .1); c.ellipse(X, y + S * .43, S * .32, S * .08, 0, 0, 7); c.fill();
    c.save(); c.translate(X, y); c.rotate(me ? (wind || push ? -t * .28 : 0) : (t < 0 ? 1 : -1) * push * .5); const k = wind ? 1 + (duel - .5) * .2 : 1; c.scale(k, 1); c.imageSmoothingEnabled = t > 0; const w = S * 1.3; c.drawImage(V.piece(S * dpr, t, K, me && (wind || push) ? 'puhti' : push ? 'iik' : 'ok', !me && push > .3), -w / 2, -w / 2, w, w); c.restore(); }
}

// --- Koko ja kello ---
function layout() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1); for (const cv of [fx, back]) { cv.width = vw * dpr; cv.height = vh * dpr; }
  const b = back.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (screen === 'play') { const q = bd.getBoundingClientRect(); geo = {x: q.left, y: q.top, S: q.width / 8}; V.backdrop(b, vw, vh, Math.round(q.top + q.height / 2), flip ? -1 : 1); V.board(b, geo.x, geo.y, geo.S, flip); hud(); }
  else V.backdrop(b, vw, vh, Math.round(vh * .6), -1);
}
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 200));
let last = 0; const loop = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; try { draw(dt); } catch (e) { console.error(e); } requestAnimationFrame(loop); };
$('#site').append(qr(SITE)); muteIcon(); go('home'); requestAnimationFrame(loop);
Promise.all(['"Permanent Marker"', '"Press Start 2P"', '"Patrick Hand"'].map(f => document.fonts.load('20px ' + f, 'aÖ'))).then(layout, () => {});
const invite = location.hash.match(/^#peli-([A-Za-z]{4})$/); if (invite) { history.replaceState(null, '', location.pathname + location.search); join(W.clean(invite[1])); }
if (/^(localhost|127\.)/.test(location.hostname)) window.__pieru = {get G() { return G; }, get waiting() { return waiting; }, play, net, begin};
