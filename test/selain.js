// Selaintesti: NODE_PATH:ssa pitää olla playwright ja koneella PeerJS-palvelin portissa 9100 (npm i peer; PeerServer({port: 9100, host: '0.0.0.0', path: '/'})).
// Aja: python3 -m http.server 8123 & node test/selain.js [kansio kuvakaappauksille]
const {chromium, devices} = require('playwright'), assert = require('node:assert/strict'), dir = process.argv[2];
const URL = 'http://localhost:8123/', sq = q => 'abcdefgh'.indexOf(q[0]) + (q[1] - 1) * 8, bad = [];
(async () => {
  const b = await chromium.launch();
  const page = async (o, url = URL) => { const x = await b.newContext(o), p = await x.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => bad.push(e.stack)); p.on('console', m => m.type() === 'error' && bad.push(m.text())); await p.addInitScript(() => { window.VARA_PALVELUT = []; window.__peerOptions = {host: '127.0.0.1', port: 9100, path: '/', config: {iceServers: []}}; }); await p.goto(url); return p; };
  const shot = (p, n) => dir && p.screenshot({path: `${dir}/${n}.png`}), idle = p => p.waitForFunction(() => window.__pieru.G && !window.__pieru.waiting), len = (p, n) => p.waitForFunction(n => window.__pieru.G?.game.log.length === n, n);
  const tap = async (p, q, drag) => { const r = await p.locator('#board').boundingBox(), S = r.width / 8, f = await p.evaluate(() => window.__pieru.G.me < 0), xy = t => { const s = sq(t), a = s & 7, k = s >> 3; return [r.x + (f ? 7.5 - a : a + .5) * S, r.y + (f ? k + .5 : 7.5 - k) * S]; }, [A, Z] = [xy(q.slice(0, 2)), xy(q.slice(2))]; if (drag) { await p.mouse.move(...A); await p.mouse.down(); await p.mouse.move(...Z, {steps: 5}); await p.mouse.up(); } else { await p.mouse.click(...A); await p.mouse.click(...Z); } };
  const phone = devices['iPhone 13'], {defaultBrowserType, ...ph} = phone;
  const local = async () => {
  // kaksi pelaajaa samalla laitteella: matti, tornitus, ohestalyönti, korotus, peruminen
  const d = await page(ph); await d.waitForTimeout(1600); await shot(d, 'koti-puhelin'); await d.click('#toDuo');
  const run = async list => { let n = await d.evaluate(() => window.__pieru.G.game.log.length); for (const [i, m] of list.split(' ').entries()) { await idle(d); await tap(d, m.slice(0, 4), i % 2); if (m[4]) { await shot(d, 'korotus'); await d.click(`.four button:nth-child(${m[4]})`); } await len(d, ++n); } };
  await run('e2e4 d7d5 e4e5 f7f5 e5f6'); await d.waitForTimeout(620); await shot(d, 'ohesta'); await idle(d); assert.equal(await d.evaluate(() => window.__pieru.G.game.pos.b[37]), 0);
  await run('g8h6 g1f3 b8c6 f1b5 c8d7 e1g1 e7e5 f6g7 a7a6 g7h81'); await d.waitForTimeout(900); await shot(d, 'paputeho'); await idle(d); assert.equal(await d.evaluate(() => window.__pieru.G.game.pos.b[63]), 5); assert.equal(await d.evaluate(() => window.__pieru.G.game.pos.b[5]), 4);
  await d.click('#takeback'); await len(d, 14);
  await d.click('#menu'); await d.click('text=Sovitaan tasapeli'); await d.click('text=Uusi peli'); await run('f2f3 e7e5 g2g4 d8h4'); await d.waitForTimeout(2500); await shot(d, 'matti-lento'); await d.waitForSelector('#shade:not([hidden])', {timeout: 9000}); await shot(d, 'matti'); assert.match(await d.textContent('#ptitle'), /Pikselit voittivat/);
  console.log('samalla laitteella ok');
  };
  const solo = async () => {
  const s = await page({viewport: {width: 1280, height: 760}}); await s.waitForTimeout(1500); await shot(s, 'koti-iso'); await s.click('#toBots'); await shot(s, 'botit'); await s.click('.team.px'); await s.click('.bots button:nth-child(4)'); await len(s, 1); await idle(s); await tap(s, 'e7e5'); await len(s, 3); await idle(s); await shot(s, 'botti'); await s.reload(); await s.click('#resume'); await len(s, 3);
  await s.focus('#board'); await s.keyboard.press('ArrowUp'); await s.keyboard.press('Enter'); await s.waitForTimeout(100); await shot(s, 'nappaimet');
  console.log('botti ok');
  };
  const online = async () => {
  // netti: isäntä, vieras linkistä, siirrot, pieru, katkos, luovutus, revanssi
  const h = await page(ph); await h.click('#toNet'); await shot(h, 'aula'); await h.click('text=Tee peli'); const code = (await h.textContent('.code')); assert.match(code, /^[A-Z]{4}$/); await shot(h, 'huone');
  const g = await page({viewport: {width: 844, height: 390}, hasTouch: true, isMobile: true}, URL + '#peli-' + code); await len(h, 0); await len(g, 0); console.log('netti yhdistyi');
  let n = 0; for (const m of ['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3']) { const p = n % 2 ? g : h; await idle(p); await tap(p, m); n++; await len(h, n); await len(g, n); }
  await idle(g); await g.click('#toot'); await h.waitForTimeout(250); await shot(h, 'netti-puhelin'); await shot(g, 'netti-vaaka');
  const third = await page({}, URL + '#peli-' + code); await third.waitForSelector('text=Pelissä on jo kaksi pelaajaa.'); console.log('kolmas ei pääse');
  await g.reload(); await h.waitForFunction(() => !window.__pieru.net.live, null, {timeout: 25000}); await g.click('#resume'); await g.waitForFunction(() => window.__pieru.net.live, null, {timeout: 20000}); await tap(g, 'd5a5'); await len(h, 6); console.log('vieras palasi');
  await h.reload(); await h.click('#resume'); await h.waitForFunction(() => window.__pieru.net.live, null, {timeout: 60000}); await idle(h); await tap(h, 'g1f3'); await len(g, 7); console.log('isäntä palasi');
  await idle(g); await g.click('#menu'); await g.click('text=Ehdota tasapeliä'); await h.click('text=Ei käy'); await g.waitForTimeout(300); await g.click('#menu'); await g.click('text=Luovuta'); await g.click('.two >> text=Luovuta'); await h.click('#again', {timeout: 15000}); await g.click('#again', {timeout: 15000}); await len(h, 0); await len(g, 0); assert.deepEqual(await Promise.all([h, g].map(p => p.evaluate(() => window.__pieru.G.me))), [-1, 1]); await idle(g); await tap(g, 'd2d4'); await len(h, 1); console.log('revanssi');
  await g.click('#menu'); await g.click('text=Lopeta ja lähde'); await g.click('.two >> text=Lähde'); await h.waitForSelector('text=Kaveri lähti');
  };
  await Promise.all([local(), solo(), online()]);
  await b.close(); assert.deepEqual(bad, []); console.log('kaikki ok');
})().catch(e => { console.error(e, bad); process.exit(1); });
