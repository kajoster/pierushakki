// Kahden pelaajan yhteys kuten Kick Boxingissa: PeerJS:n ilmainen palvelu esittelee laitteet toisilleen koodin avulla, sitten ne juttelevat suoraan (WebRTC).
// Shakkierä kestää kauan ja puhelin nukahtaa välillä, joten katkennut yhteys kootaan itsestään uudelleen samalla koodilla.
const PRE = 'pierushakki-', ABC = 'ABCDEFGHJKLMNPRSTUVXYZ', V = 1;
export const letters = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => ABC[v % ABC.length]).join('');
export const clean = s => String(s).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
export const net = {role: null, code: '', live: false};
const NOLINE = 'Yhteyspalvelimeen ei saada yhteyttä. Tarkista netti.';
const MSG = {'peer-unavailable': 'Koodilla ei löydy peliä. Tarkista koodi ja että kaverin peli on auki.', 'browser-incompatible': 'Tämä selain ei tue moninpeliä.'};
let peer = null, conn = null, gen = 0, h = {}, me = '', friend = '', seen = 0, tick = null, again = null, met = false, tries = 0, began = 0;
const opts = () => ({debug: 0, ...(window.__peerOptions || {})});
export const send = m => { if (net.live) try { conn.send(m); } catch { /* katkos huomataan muualla */ } };

function clear() { clearInterval(tick); clearTimeout(again); const c = conn, p = peer; conn = peer = null; net.live = false; return [c, p]; }
export function close(bye) {
  if (bye) send({t: 'bye'}); gen++; const [c, p] = clear(); Object.assign(net, {role: null, code: ''});
  setTimeout(() => { try { c?.close(); } catch { /* jo kiinni */ } try { p?.destroy(); } catch { /* jo kiinni */ } }, 200); // hyvästit ehtivät perille
}
function fail(text) { close(); h.fail?.(text); }
function down() { if (!net.live) return; clearInterval(tick); net.live = false; const c = conn; conn = null; try { c?.close(); } catch { /* jo kiinni */ } h.down?.(); if (net.role === 'guest') retry(800); }
function retry(ms) { clearTimeout(again); const my = gen; again = setTimeout(() => { if (my === gen && !net.live) open(); }, ms); }

function use(c) { // tervehdys ensin: vasta siitä tiedetään, kuka soittaa
  const my = gen; let hi = false; const mine = () => my === gen;
  const greet = () => { try { c.send({t: 'hi', v: V, k: me, s: h.state?.()}); } catch { /* katkesi */ } };
  c.on('open', () => { if (!mine()) return c.close(); if (net.role === 'guest') greet(); setTimeout(() => { if (!hi) c.close(); }, 10000); });
  c.on('data', d => {
    if (!mine() || !d || typeof d !== 'object') return;
    if (!hi) {
      if (d.t === 'full') return fail('Pelissä on jo kaksi pelaajaa.');
      if (d.t === 'old') return fail('Teillä on pelistä eri versiot. Päivittäkää sivu molemmilla.');
      if (d.t !== 'hi') return;
      const no = t => { try { c.send({t}); } catch { /* katkesi */ } setTimeout(() => c.close(), 500); };
      if (d.v !== V) { no('old'); if (net.role === 'guest') fail('Teillä on pelistä eri versiot. Päivittäkää sivu molemmilla.'); return; }
      if (net.role === 'host') { if (friend && friend !== d.k) return no('full'); friend = String(d.k); greet(); }
      hi = true; if (conn && conn !== c) { const old = conn; conn = null; try { old.close(); } catch { /* jo kiinni */ } }
      conn = c; net.live = true; tries = 0; seen = Date.now(); clearInterval(tick);
      let last = Date.now(); tick = setInterval(() => { const now = Date.now(); if (now - last > 9000) seen = now; last = now; send({t: 'ping'}); if (now - seen > 16000) down(); }, 3000);
      const first = !met; met = true; h.up?.(first, d.s, friend); return;
    }
    if (conn !== c) return; seen = Date.now();
    if (d.t === 'ping') return send({t: 'pong'}); if (d.t === 'pong') return;
    if (d.t === 'bye') { close(); return h.left?.(); }
    h.data?.(d);
  });
  c.on('close', () => { if (mine() && conn === c) down(); }); c.on('error', () => { if (mine() && conn === c) down(); });
}
function open() {
  if (!window.RTCPeerConnection || !window.Peer) return fail(MSG['browser-incompatible']);
  const my = gen, old = peer; peer = null; try { old?.destroy(); } catch { /* jo kiinni */ }
  const host = net.role === 'host', p = peer = new window.Peer(host ? PRE + net.code : PRE + 'g-' + letters(12), opts()), mine = () => my === gen && peer === p;
  // Uusi yhteysyritys harvenee, ja kymmenen minuutin jälkeen luovutetaan.
  const later = type => { if (!mine() || net.live) return; if (!met && !host) return fail(MSG[type] || NOLINE); if (type === 'browser-incompatible') return fail(MSG[type]); if (Date.now() - began > 6e5 && !host) return fail('Kaveria ei löytynyt enää. Peli jäi talteen.'); if (!met && host && type !== 'unavailable-id' && tries > 2) return fail(NOLINE); retry(Math.min(8000, 1200 * 1.5 ** tries++)); };
  if (host) {
    p.on('open', () => { if (mine()) { tries = 0; h.ready?.(net.code); } }); p.on('connection', c => { if (mine()) use(c); });
    p.on('disconnected', () => setTimeout(() => { if (mine() && !p.destroyed && p.disconnected) try { p.reconnect(); } catch { later(); } }, 1500));
  } else {
    p.on('open', () => { if (mine() && !net.live) use(p.connect(PRE + net.code, {serialization: 'json', reliable: true})); });
    again = setTimeout(() => { if (mine() && !net.live) { if (met) retry(0); else fail('Kaverin peliin ei saatu yhteyttä. Kokeilkaa samassa wifissä.'); } }, 22000);
  }
  p.on('error', e => { if (e.type !== 'webrtc') later(e.type); });
}
function start(role, code, handlers, o) { close(); h = handlers; me = o.me; friend = o.friend || ''; met = !!o.resume; tries = 0; began = Date.now(); Object.assign(net, {role, code}); open(); }
export const host = (handlers, o) => start('host', o.code || letters(4), handlers, o);
export const join = (code, handlers, o) => start('guest', code, handlers, o);
// Puhelin heräsi: kokeillaan heti eikä vasta seuraavalla yrityksellä.
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !net.role) return; began = Date.now(); tries = 0;
  if (net.role === 'host') { if (peer?.destroyed) retry(0); else if (peer?.disconnected) try { peer.reconnect(); } catch { retry(500); } } else if (!net.live) retry(300);
});
