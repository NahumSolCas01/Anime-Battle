// Recorre el juego en un navegador real. Uso: node tests/e2e.js (necesita Playwright)
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const v1 = process.env.V1_URL || 'file://' + path.join(__dirname, '..', '..', 'Anime-Battle-v1', 'index.html');
const T = {
  async 'gestos: tocar, deslizar, dos dedos y minijuegos'(p) {
    await p.evaluate(() => { Save.d.tut = true; const u = (id) => ({ id, lvl: 20, promo: 0, power: 3 }); Scene.start({ a: ['kairo', 'teo', 'leo'].map(u), b: ['ogaro', 'gor', 'nico'].map(u), ai: 0, stage: 'ring', onEnd() {} }); Scene.f.s[1].brain.wait = 1e9; Scene.f.s[1].brain.ai = -1; window.seen = []; const e = Scene.f.emit.bind(Scene.f); Scene.f.emit = (t, o) => { seen.push(t + ':' + (o.move || '')); e(t, o); }; });
    const cdp = await p.context().newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    await p.waitForFunction(() => !Scene.warm); await p.waitForTimeout(1200); for (let i = 0; i < 4; i++) { await touch('touchStart', [[400, 200]]); await touch('touchEnd', []); await p.waitForTimeout(170); }
    await touch('touchStart', [[300, 200]]); await touch('touchMove', [[360, 200]]); await touch('touchEnd', []); await p.waitForTimeout(900);
    const seen = await p.evaluate(() => seen); assert(seen.includes('swing:light'), seen); assert(seen.includes('swing:ender') || seen.includes('swing:heavy'), seen.join());
    await touch('touchStart', [[300, 200], [500, 200]]); await p.waitForFunction(() => Scene.f.s[0].st === 'block'); await touch('touchEnd', []); await p.waitForFunction(() => Scene.f.s[0].st === 'idle');
    await p.click('[data-tag="1"]'); await p.waitForFunction(() => Scene.f.s[0].act === 1 && Scene.f.s[0].st === 'idle');
    await p.click('[data-sp="1"]'); await p.waitForSelector('.arrows i'); const rot = await p.$$eval('.arrows i', (e) => e.map((x) => parseInt(x.style.getPropertyValue('--r')) / 90)); assert.equal(rot.length, 5);
    for (const d of rot) { const [x, y] = [[60, 0], [0, 60], [-60, 0], [0, -60]][d]; await touch('touchStart', [[420, 200]]); await touch('touchMove', [[420 + x, 200 + y]]); await touch('touchEnd', []); await p.waitForTimeout(40); }
    assert.equal(await p.evaluate(() => Scene.f.cine.score), 1); await p.waitForFunction(() => !Scene.f.cine);
    await p.evaluate(() => { Scene.f.s[0].team[1].power = 3; }); await p.waitForFunction(() => Scene.f.canSpecial(Scene.f.s[0], 0)); await p.keyboard.press('1'); await p.waitForTimeout(400); assert(await p.evaluate(() => !!Scene.f.cine), 'el especial por teclado no salió');
    await p.keyboard.press('Escape'); assert(await p.isVisible('#pause')); await p.click('#quit'); assert(await p.isVisible('#app'));
  },
  async 'historia: ganar, cobrar y pasar a la siguiente; perder no da nada'(p) {
    await p.evaluate(() => { Save.d.tut = true; }); await p.click('[data-do=story]'); await p.click('.tower'); await p.click('[data-do=fightStory]'); await p.click('[data-do=begin]'); await p.waitForFunction(() => !Scene.warm); await p.waitForTimeout(1200);
    await p.evaluate(() => Scene.f.s[1].team.forEach((f) => { f.hp = 1; })); for (let i = 0; i < 60 && await p.isHidden('#modal'); i++) { await p.keyboard.press('j'); await p.waitForTimeout(150); }
    assert.match(await p.textContent('#modal h2'), /Victoria/); let d = await p.evaluate(() => Save.d); assert.equal(d.coins, 300); assert.equal(d.story[0], 1); assert.equal(d.f.justo.lvl, 2); assert.equal(d.f.justo.en, 9);
    await p.click('#nx'); await p.click('[data-do=begin]'); await p.waitForFunction(() => !Scene.warm); await p.click('#pauseBtn'); await p.click('#quit'); assert.match(await p.textContent('#modal h2'), /Derrota/); d = await p.evaluate(() => Save.d); assert.equal(d.coins, 300); assert.equal(d.story[0], 1); assert.equal(d.f.justo.en, 8);
    await p.click('#ok'); await p.reload(); await p.click('#portada'); assert.equal(await p.evaluate(() => Save.d.coins), 300);
  },
  async 'survivor: la vida pasa de ronda, cobrar y perder'(p) {
    const win = async (w) => { await p.waitForTimeout(200); await p.evaluate((w) => { Scene.f.s[0].team[0].hp *= .5; Scene.finish(w); }, w); }; await p.evaluate(() => { Save.d.tut = true; });
    await p.click('[data-do=survivor]'); await p.click('[data-do=begin]'); await win(true); await p.click('[data-h="2"]'); assert(await p.evaluate(() => { const f = Scene.f.s[0].team[0]; return f.hp <= f.max * .5 + 1 && f.power === 1; })); await win(true); await p.click('#cash'); assert.match(await p.textContent('#modal h2'), /invicto/); assert.equal(await p.evaluate(() => Save.d.coins), 900); await p.click('#ok');
    await p.click('[data-do=survivor]'); await p.click('[data-do=begin]'); await win(true); await p.click('[data-h="0"]'); await win(false); assert.match(await p.textContent('#modal h2'), /Fin/); assert.equal(await p.evaluate(() => Save.d.coins), 900);
  },
  async 'desafío: última pelea entrega a Hagon y sube la dificultad'(p) {
    await p.evaluate(() => { Save.d.tut = true; Save.d.chal = { diff: 0, m: 4, i: 9 }; UI.home(); }); await p.click('[data-do=challenge]'); await p.click('.bout.next'); await p.click('[data-do=begin]'); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => Scene.f.s[1].team[2].id), 'gael'); await p.evaluate(() => Scene.finish(true)); await p.click('#ok'); assert.match(await p.textContent('#modal h2'), /Hagon se une/); await p.click('#modal .btn'); const d = await p.evaluate(() => Save.d); assert(d.f.gael); assert.deepEqual(d.chal, { diff: 1, m: 0, i: 0 });
  },
  async 'antes de pelear: solo 3 contra 3, recargar y cambiar equipo'(p) {
    await p.evaluate(() => { for (const i of ['kairo', 'gael', 'nico']) Save.addFighter(i); Save.d.team = ['pepo', 'justo', 'beto']; Save.d.f.pepo.en = 0; Save.d.f.pepo.t = Date.now(); Save.d.en = 1; Save.d.coins = 10000; ACT.fightStory('0,0'); });
    assert.equal(await p.locator('#app .carta').count(), 6); assert(await p.isDisabled('.pelear'));
    await p.click('[data-do=recharge]'); await p.click('[data-r=pepo]'); assert.deepEqual(await p.evaluate(() => [Save.d.f.pepo.en, Save.d.en]), [10, 0]); await p.click('[data-r=buy]'); assert.deepEqual(await p.evaluate(() => [Save.d.coins, Save.d.en]), [0, 5]); await p.click('#modal #ok'); assert(await p.isEnabled('.pelear'));
    await p.click('[data-do=edit][data-v="1"]'); assert.equal(await p.locator('.grid .carta').count(), 6); assert.equal(await p.getAttribute('.puesto:nth-of-type(2)', 'aria-pressed'), 'true'); await p.click('[data-do=put][data-v=kairo]'); assert.deepEqual(await p.evaluate(() => Save.d.team), ['pepo', 'kairo', 'beto']); await p.click('[data-do=put][data-v=pepo]'); assert.deepEqual(await p.evaluate(() => Save.d.team), ['beto', 'kairo', 'pepo']);
    await p.click('[data-do=ready]'); await p.click('.pelear'); assert.deepEqual(await p.evaluate(() => Scene.f.s[0].team.map((f) => f.id)), ['beto', 'kairo', 'pepo']);
  },
  async 'actualizar desde la versión 1: aviso, comparación y todo conservado'(p) {
    // Partida creada por el propio juego de la versión 1, en el mismo navegador
    await p.goto(v1); await p.evaluate(() => { localStorage.clear(); Save.load(); Save.d.coins = 54321; for (const f of FIGHTERS) Save.addFighter(f.id); for (let i = 0; i < 7; i++) Save.addFighter('kairo'); Save.addXp('kairo', 90000); Save.d.story[0] = 7; Save.d.sp = { 'kairo:0': 2 }; Save.d.team = ['kairo', 'gael', 'nico']; Save.write(); }); const old = await p.evaluate(() => localStorage.getItem('anime-battle-1')), o = JSON.parse(old);
    await p.goto(url); await p.click('#portada'); assert.match(await p.textContent('#modal'), /versión 2.*36 peleadores.*54,321/); await p.click('#modal #ok'); assert.equal(await p.locator('.cambio').count(), 36); assert.match(await p.textContent('.cambio'), /Kairo.*Kokun.*Promoción 7/);
    assert(await p.evaluate(() => [...document.querySelectorAll('[data-old]')].every((c) => c.getContext('2d').getImageData(0, 0, 180, 240).data.some((v, i) => i % 4 === 3 && v > 0))), 'falta un diseño anterior');
    const d = await p.evaluate(() => Save.d); for (const k of ['sp', 'coins', 'story', 'team']) assert.deepEqual(d[k], o[k], k);
    assert.deepEqual(Object.keys(d.f).sort(), Object.keys(o.f).sort()); for (const id in o.f) for (const c of new Set([...Object.keys(o.f[id]), ...Object.keys(d.f[id])])) if (c === 't') assert.equal(o.f[id].en, 10, 'el reloj de energía solo puede avanzar si ya estaba llena'); else assert.deepEqual(d.f[id][c], o.f[id][c], `${id}.${c}`); assert.equal(await p.evaluate(() => localStorage.getItem('anime-battle-1')), old); await p.reload(); await p.click('#portada'); assert(await p.isHidden('#modal')); assert.equal(await p.evaluate(() => Save.d.coins), 54321);
  },
  async 'venta automática y código de partida'(p) {
    await p.evaluate(() => { Save.d.coins = 100000; for (const f of FIGHTERS) Save.d.f[f.id] = { lvl: 30, xp: 0, promo: 7, sp: [10, 10, 10], en: 10, t: 0 }; UI.shop(); }); await p.click('[data-do=buyP][data-v=g]'); assert.equal(await p.locator('.sello').count(), 3); const c = await p.evaluate(() => Save.d.coins); assert(c >= 230000 * .75 + 1000, c); await p.click('#modal .btn');
    await p.evaluate(() => UI.settings()); await p.click('[data-do=export]'); const code = await p.inputValue('#modal textarea'); await p.click('#no'); await p.click('[data-do=wipe]'); await p.click('#yes'); assert.equal(await p.evaluate(() => Save.d.coins), 0); await p.evaluate(() => UI.settings()); await p.click('[data-do=import]'); await p.fill('#modal textarea', 'nada'); await p.click('#yes'); assert(await p.isVisible('#modal')); await p.fill('#modal textarea', code); await p.click('#yes'); assert.equal(await p.evaluate(() => Save.d.coins), c);
  },
  async 'sin WebGL se juega con el dibujo plano'(p) {
    await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }); await p.reload(); await p.click('#portada'); assert.equal(await p.evaluate(() => GL3.ok), false); await p.evaluate(() => { Save.d.tut = true; UI.sheet('pepo'); ACT.fightStory('0,0'); }); await p.click('.pelear'); await p.waitForFunction(() => !Scene.warm && Scene.T > .3);
  },
  async 'tienda, fichas de los 36 y botón Atrás'(p) {
    await p.evaluate(() => { Save.d.coins = 1e6; UI.home(); }); await p.click('[data-do=shop]'); for (const k of 'bsgce') { await p.click(`[data-do=buyP][data-v=${k}]`); await p.click('#modal .btn'); } await p.click('[data-v=solo]'); await p.click('[data-do=sheet][data-v=kairo]'); await p.click('[data-do=buyF]'); await p.click('#yes'); await p.click('#modal .btn'); assert(await p.evaluate(() => !!Save.d.f.kairo));
    for (const id of await p.evaluate(() => FIGHTERS.map((f) => f.id))) { await p.evaluate((i) => UI.sheet(i), id); await p.waitForTimeout(30); } await p.evaluate(() => { UI.home(); UI.shop(); }); assert.equal(await p.evaluate(() => androidBack()), true); assert.equal(await p.evaluate(() => androidBack()), false);
    const roto = await p.evaluate(async () => { const u = FIGHTERS.flatMap((f) => [cardArt(f.id), faceArt(f.id)]).concat(Object.keys(STAGES).flatMap((k) => ['f', 'm', 'p'].map((l) => `img/${k}-${l}.webp`))); const r = await Promise.all(u.map((s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(''); i.onerror = () => ok(s); i.src = s; }))); return r.filter(Boolean); }); assert.deepEqual(roto, []);
  },
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  const only = process.argv[2]; await Promise.all(Object.entries(T).filter(([n]) => !only || n.includes(only)).map(async ([n, f]) => { const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }), p = await c.newPage(), errs = []; p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(e.stack)); try { await p.goto(url); await p.click('#portada'); await f(p); assert.deepEqual(errs, []); console.log('ok  ' + n); } catch (e) { bad++; console.log('MAL ' + n + '\n' + e.stack + '\n' + errs.join('\n')); } await c.close(); }));
  await b.close(); process.exit(bad ? 1 : 0);
})();
