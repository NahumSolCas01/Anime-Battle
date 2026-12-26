// Recorre el juego en un navegador real. Uso: node tests/e2e.js (necesita Playwright)
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const T = {
  async 'gestos: tocar, deslizar, dos dedos y minijuegos'(p) {
    await p.evaluate(() => { Save.d.tut = true; const u = (id) => ({ id, lvl: 20, promo: 0, power: 3 }); Scene.start({ a: ['kairo', 'teo', 'leo'].map(u), b: ['ogaro', 'gor', 'nico'].map(u), ai: 0, stage: 'ring', onEnd() {} }); Scene.f.s[1].brain.wait = 1e9; Scene.f.s[1].brain.ai = -1; window.seen = []; const e = Scene.f.emit.bind(Scene.f); Scene.f.emit = (t, o) => { seen.push(t + ':' + (o.move || '')); e(t, o); }; });
    const cdp = await p.context().newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    await p.waitForTimeout(1200); for (let i = 0; i < 4; i++) { await touch('touchStart', [[400, 200]]); await touch('touchEnd', []); await p.waitForTimeout(170); }
    await touch('touchStart', [[300, 200]]); await touch('touchMove', [[360, 200]]); await touch('touchEnd', []); await p.waitForTimeout(900);
    const seen = await p.evaluate(() => seen); assert(seen.includes('swing:light'), seen); assert(seen.includes('swing:ender') || seen.includes('swing:heavy'), seen.join());
    await touch('touchStart', [[300, 200], [500, 200]]); await p.waitForFunction(() => Scene.f.s[0].st === 'block'); await touch('touchEnd', []); await p.waitForFunction(() => Scene.f.s[0].st === 'idle');
    await p.click('[data-tag="1"]'); await p.waitForFunction(() => Scene.f.s[0].act === 1 && Scene.f.s[0].st === 'idle');
    await p.click('[data-sp="1"]'); await p.waitForTimeout(150); const rot = await p.$$eval('.arrows i', (e) => e.map((x) => parseInt(x.style.getPropertyValue('--r')) / 90)); assert.equal(rot.length, 5);
    for (const d of rot) { const [x, y] = [[60, 0], [0, 60], [-60, 0], [0, -60]][d]; await touch('touchStart', [[420, 200]]); await touch('touchMove', [[420 + x, 200 + y]]); await touch('touchEnd', []); await p.waitForTimeout(40); }
    assert.equal(await p.evaluate(() => Scene.f.cine.score), 1); await p.waitForFunction(() => !Scene.f.cine);
    await p.evaluate(() => { Scene.f.s[0].team[1].power = 3; }); await p.waitForFunction(() => Scene.f.canSpecial(Scene.f.s[0], 0)); await p.keyboard.press('1'); await p.waitForTimeout(400); assert(await p.evaluate(() => !!Scene.f.cine), 'el especial por teclado no salió');
    await p.keyboard.press('Escape'); assert(await p.isVisible('#pause')); await p.click('#quit'); assert(await p.isVisible('#app'));
  },
  async 'historia: ganar, cobrar y pasar a la siguiente; perder no da nada'(p) {
    await p.evaluate(() => { Save.d.tut = true; }); await p.click('[data-do=story]'); await p.click('[data-do=tower]'); await p.click('[data-do=fightStory]'); await p.click('[data-do=begin]'); await p.waitForTimeout(1200);
    await p.evaluate(() => Scene.f.s[1].team.forEach((f) => { f.hp = 1; })); for (let i = 0; i < 60 && await p.isHidden('#modal'); i++) { await p.keyboard.press('j'); await p.waitForTimeout(150); }
    assert.match(await p.textContent('#modal h2'), /Victoria/); let d = await p.evaluate(() => Save.d); assert.equal(d.coins, 300); assert.equal(d.story[0], 1); assert.equal(d.f.justo.lvl, 2); assert.equal(d.f.justo.en, 9);
    await p.click('#nx'); await p.click('[data-do=begin]'); await p.waitForTimeout(300); await p.click('#pauseBtn'); await p.click('#quit'); assert.match(await p.textContent('#modal h2'), /Derrota/); d = await p.evaluate(() => Save.d); assert.equal(d.coins, 300); assert.equal(d.story[0], 1); assert.equal(d.f.justo.en, 8);
    await p.click('#ok'); await p.reload(); assert.equal(await p.evaluate(() => Save.d.coins), 300);
  },
  async 'survivor: la vida pasa de ronda, cobrar y perder'(p) {
    const win = async (w) => { await p.waitForTimeout(200); await p.evaluate((w) => { Scene.f.s[0].team[0].hp *= .5; Scene.finish(w); }, w); }; await p.evaluate(() => { Save.d.tut = true; });
    await p.click('[data-do=survivor]'); await p.click('[data-do=begin]'); await win(true); await p.click('[data-h="2"]'); assert(await p.evaluate(() => { const f = Scene.f.s[0].team[0]; return f.hp <= f.max * .5 + 1 && f.power === 1; })); await win(true); await p.click('#cash'); assert.match(await p.textContent('#modal h2'), /invicto/); assert.equal(await p.evaluate(() => Save.d.coins), 900); await p.click('#ok');
    await p.click('[data-do=survivor]'); await p.click('[data-do=begin]'); await win(true); await p.click('[data-h="0"]'); await win(false); assert.match(await p.textContent('#modal h2'), /Fin/); assert.equal(await p.evaluate(() => Save.d.coins), 900);
  },
  async 'desafío: última pelea entrega a Hagon y sube la dificultad'(p) {
    await p.evaluate(() => { Save.d.tut = true; Save.d.chal = { diff: 0, m: 4, i: 9 }; UI.home(); }); await p.click('[data-do=challenge]'); await p.click('.bout.next'); await p.click('[data-do=begin]'); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => Scene.f.s[1].team[2].id), 'gael'); await p.evaluate(() => Scene.finish(true)); await p.click('#ok'); assert.match(await p.textContent('#modal h2'), /Hagon se une/); await p.click('#modal .btn'); const d = await p.evaluate(() => Save.d); assert(d.f.gael); assert.deepEqual(d.chal, { diff: 1, m: 0, i: 0 });
  },
  async 'tienda, fichas de los 36 y botón Atrás'(p) {
    await p.evaluate(() => { Save.d.coins = 1e6; UI.home(); }); await p.click('[data-do=shop]'); for (const k of 'bsgce') { await p.click(`[data-do=buyP][data-v=${k}]`); await p.click('#modal .btn'); } await p.click('[data-v=solo]'); await p.click('[data-do=sheet][data-v=kairo]'); await p.click('[data-do=buyF]'); await p.click('#yes'); await p.click('#modal .btn'); assert(await p.evaluate(() => !!Save.d.f.kairo));
    for (const id of await p.evaluate(() => FIGHTERS.map((f) => f.id))) { await p.evaluate((i) => UI.sheet(i), id); await p.waitForTimeout(30); } await p.evaluate(() => { UI.home(); UI.shop(); }); assert.equal(await p.evaluate(() => androidBack()), true); assert.equal(await p.evaluate(() => androidBack()), false);
  },
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all(Object.entries(T).map(async ([n, f]) => { const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }), p = await c.newPage(), errs = []; p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(e.stack)); try { await p.goto(url); await f(p); assert.deepEqual(errs, []); console.log('ok  ' + n); } catch (e) { bad++; console.log('MAL ' + n + '\n' + e.stack + '\n' + errs.join('\n')); } await c.close(); }));
  await b.close(); process.exit(bad ? 1 : 0);
})();
