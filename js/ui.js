// Pantallas del juego. Cada función dibuja una pantalla completa en #app.
'use strict';
const app = $('#app'), num = (n) => Math.round(n).toLocaleString('es-MX'), COIN = '<i class="coin"></i>', BOLT = '<i class="bolt"></i>';
let screen = null, homeRaf = 0, prep = null;
const img = (id) => `<img src="${portrait(id)}" alt="">`;
const promo = (n) => `<span class="promo" role="img" aria-label="Promoción ${n} de ${RULES.maxPromo}">${Array.from({ length: RULES.maxPromo }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
const mins = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (e.hidden = true), 2600); }
function modal(html, wide) { const m = $('#modal'); m.innerHTML = `<div class="box ${wide ? 'wide' : ''}">${html}</div>`; m.hidden = false; const b = $('.btn', m); if (b) b.focus({ preventScroll: true }); return m; }
const closeModal = () => { $('#modal').hidden = true; };
const head = (title, extra = '') => `<header><button class="back" data-back aria-label="Volver"></button><h1>${title}</h1>${extra}<div class="purse">${COIN}${num(Save.d.coins)}</div></header>`;
/** Muestra una pantalla. `back` es la función a la que regresa el botón Volver. */
function show(render, back, keep) { const sc = keep && $('.scroll', app) ? $('.scroll', app).scrollTop : 0; cancelAnimationFrame(homeRaf); screen = { render, back }; app.innerHTML = render(); const s = $('.scroll', app); if (s) s.scrollTop = sc; if (screen.after) screen.after(); }
const refresh = () => { const { render, back, after } = screen; const sc = $('.scroll', app)?.scrollTop || 0; cancelAnimationFrame(homeRaf); app.innerHTML = render(); screen = { render, back, after }; if ($('.scroll', app)) $('.scroll', app).scrollTop = sc; if (after) after(); };
const on = (after) => { screen.after = after; after(); };
app.addEventListener('click', (e) => { Sfx.init(); const b = e.target.closest('button'); if (!b || b.disabled) return; Sfx.play('tap'); if ('back' in b.dataset) return goBack(); if (b.dataset.do) ACT[b.dataset.do](b.dataset.v, b); });
function goBack() { if (!$('#modal').hidden) { closeModal(); return true; } if (screen && screen.back) { screen.back(); return true; } return false; }

const UI = {
  home() {
    const c = Save.d.chal, done = c.diff >= 3, tot = Save.d.story.reduce((a, b) => a + b, 0);
    show(() => `<div class="home"><div class="poster"><h1>ANIME BATTLE</h1><canvas aria-hidden="true"></canvas></div><nav class="menu"><div class="purse">${COIN}${num(Save.d.coins)}</div>
      <button class="go main" data-do="story"><b>Historia</b><span>${tot} de 105 peleas ganadas</span></button>
      <button class="go" data-do="challenge"><b>Desafío: Gael</b><span>${done ? 'Completado 3 de 3 veces' : `Dificultad ${DIFFS[c.diff].toLowerCase()}, módulo ${c.m + 1} de 5`}</span></button>
      <button class="go" data-do="survivor"><b>Survivor</b><span>${Save.d.surv ? 'Mejor racha: ' + Save.d.surv : 'Aguanta todas las rondas que puedas'}</span></button>
      <div class="row"><button class="go" data-do="roster"><b>Peleadores</b></button><button class="go" data-do="shop"><b>Tienda</b></button></div><button class="btn alt" data-do="settings">Ajustes y controles</button></nav></div>`, null);
    on(() => { const cv = $('.poster canvas'), x = cv.getContext('2d'), t0 = performance.now(), team = Save.d.team.filter((i) => Save.d.f[i]); const draw = (t) => { homeRaf = requestAnimationFrame(draw); const r = Math.min(2, devicePixelRatio), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); const s = h / 262; [[0, .19, .94], [2, .81, .94], [1, .5, 1.04]].forEach(([i, px, k]) => { const id = team[i]; if (!id) return; x.save(); x.translate(w * px - 10 * s, h * .97); x.scale(s * k * (i === 2 ? -1 : 1), s * k); drawFighter(x, BY_ID[id], { pose: POSES[BY_ID[id].look.st], t: (t - t0) / 1000 + i }); x.restore(); }); }; homeRaf = requestAnimationFrame(draw); });
  },
  story(ch) {
    ch = ch != null ? +ch : Math.min(2, Math.floor(TOWERS.findIndex((t) => Save.d.story[t.n] < 7) / 5)); if (ch < 0) ch = 2;
    show(() => head('Historia') + `<div class="tabs">${CHAPTERS.map((n, i) => `<button data-do="chapter" data-v="${i}" aria-pressed="${i === ch}">Capítulo ${i + 1}: ${n}</button>`).join('')}</div><div class="scroll"><div class="towers">${TOWERS.filter((t) => t.chapter === ch).map((t) => { const p = Save.d.story[t.n], open = Save.towerOpen(t.n); return `<button class="tower" data-do="tower" data-v="${t.n}" ${open ? '' : 'disabled'}><h3>${t.name}</h3><div class="floors">${[6, 5, 4, 3, 2, 1, 0].map((i) => `<i class="${i < p ? 'done' : open && i === p ? 'next' : ''}"></i>`).join('')}</div><p>${open ? (p >= 7 ? 'Conquistada' : `Pelea ${p + 1} de 7`) : 'Gana la torre anterior'}<br>${BOLT} ${t.energy} por pelea</p></button>`; }).join('')}</div></div>`, UI.home);
  },
  tower(n) {
    const t = TOWERS[n], p = Save.d.story[n]; show(() => head(t.name) + `<div class="scroll"><div class="fights">${t.fights.map((f, i) => UI.bout(f, i, i < p ? 'done' : i === p ? 'next' : 'locked', 'fightStory', `${n},${i}`)).join('')}</div></div>`, () => UI.story(t.chapter));
    const nx = app.querySelectorAll('.bout')[Math.max(0, Math.min(6, p) - 1)]; if (nx) nx.scrollIntoView();
  },
  bout: (f, i, st, act, v) => `<button class="bout ${st}" data-do="${act}" data-v="${v}" ${st === 'locked' ? 'disabled' : ''}><h3>Pelea ${i + 1}</h3><div class="trio">${f.team.map((u) => `<span class="t-${BY_ID[u.id].tier}">${img(u.id)}</span>`).join('')}</div><div>${f.team.map((u) => BY_ID[u.id].name).join(', ')}<br>Nivel ${f.team[0].lvl}${f.team.some((u) => u.promo) ? ', promoción ' + Math.max(...f.team.map((u) => u.promo)) : ''}${st === 'done' ? '. Ganada' : ''}</div><div class="prize"><b>${num(f.exp)}</b> EXP<br>${COIN} <b>${num(f.coins)}</b></div></button>`,

  // ---- preparación: elegir equipo
  prep(o) {
    prep = o; let team = Save.d.team.filter((id) => Save.d.f[id]); const f = o.fight, own = Object.keys(Save.d.f).sort((a, b) => 'bsg'.indexOf(BY_ID[b].tier) - 'bsg'.indexOf(BY_ID[a].tier) || Save.d.f[b].lvl - Save.d.f[a].lvl);
    ACT.pick = (id) => { if (team.includes(id)) team = team.filter((x) => x !== id); else if (team.length < 3) team.push(id); else return toast('Tu equipo ya tiene 3 peleadores. Toca uno para quitarlo.'); refresh(); };
    ACT.refill = (id) => { if (Save.useEnergy(id)) { toast(`${BY_ID[id].name} tiene la energía llena`); refresh(); } };
    ACT.begin = () => { if (!Save.spend(team, f.energy)) return toast('A tu equipo le falta energía'); Save.d.team = [...team]; Save.write(); o.go(team); };
    show(() => { const low = team.filter((id) => Save.energy(id) < f.energy); return head(o.title, `<div class="purse">${BOLT} Cartas: ${Save.d.en}</div>`) + `<div class="prep"><aside class="side"><h3>${o.vs || 'Rivales'}</h3><div class="trio">${f.team.map((u) => `<div class="t-${BY_ID[u.id].tier}">${img(u.id)}${BY_ID[u.id].name}<br>Nv ${u.lvl}${u.promo ? ' +' + u.promo : ''}</div>`).join('')}</div><h3>Tu equipo</h3><div class="trio">${[0, 1, 2].map((i) => (team[i] ? `<div class="t-${BY_ID[team[i]].tier}">${img(team[i])}</div>` : '<div></div>')).join('')}</div>${low.length ? `<p>Sin energía: ${low.map((i) => BY_ID[i].name).join(', ')}. +1 barra cada ${RULES.energyMinutes} min.</p>` : o.note ? `<p>${o.note}</p>` : `<p>${num(f.exp)} EXP y ${num(f.coins)} monedas</p>`}
      ${low.length && Save.d.en ? `<button class="btn" data-do="refill" data-v="${low[0]}">Usar carta<small>Llena a ${BY_ID[low[0]].name}</small></button>` : `<button class="btn" data-do="begin" ${team.length && !low.length ? '' : 'disabled'}>Pelear<small>Gasta ${f.energy} ${f.energy === 1 ? 'barra' : 'barras'} de energía</small></button>`}</aside><div class="scroll"><div class="grid" style="padding:.3rem">${own.map((id) => UI.card(id, `data-do="pick" data-v="${id}" aria-pressed="${team.includes(id)}"`, 1)).join('')}</div></div></div>`; }, o.back);
  },
  card(id, attr = '', en) { const f = BY_ID[id], o = Save.d.f[id], e = o && Save.energy(id); return `<button class="card t-${f.tier} ${o ? '' : 'no'}" ${attr}>${img(id)}<b>${f.name}</b><span>${o ? `Nivel ${o.lvl}${o.promo ? ', promo ' + o.promo : ''}` : 'No lo tienes'}</span>${en && o ? `<div class="en" role="img" aria-label="${e} de 10 barras de energía">${Array.from({ length: 10 }, (_, i) => `<i class="${i < e ? 'f' : ''}"></i>`).join('')}</div>` : ''}${o && o.sp.some((l, k) => l && l < 10 && Save.d.sp[id + ':' + k]) ? '<span class="tag">Mejora</span>' : ''}</button>`; },
  roster(filter = '') {
    filter = filter || ''; show(() => head('Peleadores', `<div class="purse">${Object.keys(Save.d.f).length} de ${FIGHTERS.length}</div>`) + `<div class="tabs">${[['', 'Todos'], ['g', 'Oro'], ['s', 'Plata'], ['b', 'Bronce']].map(([k, n]) => `<button data-do="filter" data-v="${k}" aria-pressed="${k === filter}">${n}</button>`).join('')}</div><div class="scroll"><div class="grid">${FIGHTERS.filter((f) => !filter || f.tier === filter).sort((a, b) => !!Save.d.f[b.id] - !!Save.d.f[a.id] || 'bsg'.indexOf(b.tier) - 'bsg'.indexOf(a.tier)).map((f) => UI.card(f.id, `data-do="sheet" data-v="${f.id}"`, 1)).join('')}</div></div>`, UI.home); UI.sheetBack = () => UI.roster(filter);
  },
  sheet(id) {
    const f = BY_ID[id];
    ACT.up = (k) => { if (Save.useSpecial(id, +k)) { Sfx.play('good'); toast(`${f.sp[k][0]} sube a nivel ${Save.d.f[id].sp[k]}`); refresh(); } };
    ACT.charge = () => { if (Save.useEnergy(id)) refresh(); };
    show(() => { const o = Save.d.f[id], l = o ? o.lvl : 1, p = o ? o.promo : 0, st = Fighter.stats(id, l, p), cost = LEVEL_COST[f.tier][l], e = o ? Save.energy(id) : 0; const kinds = { taps: 'toques rápidos', timing: 'puntería', swipes: 'flechas' };
      return head('Ficha') + `<div class="sheet t-${f.tier}"><div class="art"><canvas></canvas></div><div class="info"><div><h2>${f.name}</h2><p>${f.title}. ${FACTIONS[f.fac].name}, ${TIERS[f.tier].name.toLowerCase()}.</p></div><div class="stats"><div>Nivel<b>${l} / ${RULES.maxLevel}</b></div><div>Vida<b>${num(st.hp)}</b></div><div>Ataque<b>${num(st.atk)}</b></div><div>Promoción<b>${promo(p)}</b></div><div>Energía<b>${o ? `${e} / 10` : '10'}</b>${o && e < 10 ? `+1 en ${mins(Save.nextEnergyMs(id))}` : ''}</div></div>${o ? (l < RULES.maxLevel ? `<div><div class="meter"><i style="width:${(100 * o.xp) / cost}%"></i></div>${num(o.xp)} de ${num(cost)} EXP para el nivel ${l + 1}</div>` : '<p>Nivel máximo alcanzado</p>') : ''}<p><strong>Pasiva.</strong> ${f.passive[2]}</p>
      <div>${f.sp.map((sp, k) => { const lv = o ? o.sp[k] : 0, n = Save.d.sp[id + ':' + k] || 0; return `<div class="skill"><div><b>${sp[0]}</b><br>${lv ? `Nivel ${lv} de ${RULES.maxSpecial}` : o || k ? `Se desbloquea en el nivel ${RULES.specialUnlock[k]}` : 'Nivel 1'}. Cuesta ${k + 1} ${k ? 'barras' : 'barra'} de poder, minijuego de ${kinds[sp[2]]}.</div>${lv && lv < RULES.maxSpecial && n ? `<button class="btn" data-do="up" data-v="${k}">Mejorar (${n} ${n > 1 ? 'cartas' : 'carta'})</button>` : ''}</div>`; }).join('')}</div>
      <div class="acts">${f.price && p < RULES.maxPromo ? `<button class="btn" data-do="buyF" data-v="${id}" ${Save.d.coins >= f.price ? '' : 'disabled'}>${o ? 'Promover' : 'Comprar'} por ${COIN} ${num(f.price)}</button>` : f.price ? '' : '<p>Solo se consigue completando su desafío.</p>'}${o && e < 10 && Save.d.en ? `<button class="btn alt" data-do="charge">Llenar energía (cartas: ${Save.d.en})</button>` : ''}</div></div></div>`; }, () => (UI.sheetBack || UI.roster)());
    on(() => { const cv = $('.art canvas'), x = cv.getContext('2d'), draw = (t) => { homeRaf = requestAnimationFrame(draw); const r = Math.min(2, devicePixelRatio), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } x.setTransform(r, 0, 0, r, 0, 0); x.fillStyle = f.look.au; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(26,16,36,.8)'; x.fillRect(0, h * .86, w, h); const s = Math.min(w / 190, h / 310); x.save(); x.translate(w * .46, h * .91); x.scale(s, s); drawFighter(x, f, { pose: POSES[f.look.st], t: t / 1000 }); x.restore(); }; homeRaf = requestAnimationFrame(draw); });
  },
  shop(tab = 'packs') {
    const foil = { b: ['#C4743F', 'Bronce'], s: ['#C3D0DD', 'Plata'], g: ['#F0B400', 'Oro'], c: ['#FF5C8A', 'Consu-<br>mibles'], e: ['#45B3F5', 'Energía'] };
    show(() => head('Tienda') + `<div class="tabs"><button data-do="shop" data-v="packs" aria-pressed="${tab === 'packs'}">Sobres</button><button data-do="shop" data-v="solo" aria-pressed="${tab === 'solo'}">Peleadores</button></div><div class="scroll">${tab === 'packs' ? `<div class="packs">${Object.entries(RULES.packs).map(([k, p]) => `<div class="pack"><div class="foil" style="background:${foil[k][0]}">${foil[k][1]}</div><h3>${p.name}</h3><p>${p.desc}</p><button class="btn" data-do="buyP" data-v="${k}" ${Save.d.coins >= p.price ? '' : 'disabled'}>${COIN} ${num(p.price)}</button></div>`).join('')}</div>` : `<div class="grid">${FIGHTERS.filter((f) => f.price).sort((a, b) => a.price - b.price).map((f) => { const o = Save.d.f[f.id]; return `<button class="card t-${f.tier}" data-do="sheet" data-v="${f.id}">${img(f.id)}<b>${f.name}</b><span>${o && o.promo >= 7 ? 'Promoción máxima' : `${COIN} ${num(f.price)}`}</span>${o ? '<span class="tag">Tuyo</span>' : ''}</button>`; }).join('')}</div>`}</div>`, UI.home); UI.sheetBack = () => UI.shop('solo');
  },
  reveal(items, title) {
    Sfx.play('card'); const it = (r, i) => { const s = `style="--i:${i}"`; if (r.kind === 'coins') return `<div class="plain" ${s}>${COIN} ${num(r.coins)}<small>${r.id ? BY_ID[r.id].name + ' ya está al máximo' : 'monedas'}</small></div>`; if (r.kind === 'en') return `<div class="plain" ${s}>${BOLT}Carta de energía</div>`; const f = BY_ID[r.id]; return `<div class="card t-${f.tier}" ${s}>${img(r.id)}<b>${f.name}</b><span>${r.kind === 'new' ? 'Nuevo peleador' : r.kind === 'promo' ? `Sube a promoción ${r.promo}` : `Mejora: ${f.sp[r.k][0]}`}</span></div>`; };
    const m = modal(`<h2>${title}</h2><div class="reveal">${items.map(it).join('')}</div><button class="btn">Continuar</button>`, 1); return new Promise((ok) => { $('.btn', m).onclick = () => { closeModal(); ok(); }; });
  },

  // ---- desafío
  challenge(m) {
    const c = Save.d.chal; if (c.diff >= 3) return show(() => head('Desafío: Gael') + `<div class="panel"><h2>Desafío completado</h2><p>Ya ganaste las 3 dificultades. Gael está en tu equipo con promoción ${Save.d.f.gael?.promo || 0}.</p></div>`, UI.home);
    m = m != null ? +m : c.m; const D = CHALLENGE.diffs[c.diff], M = D.modules[m], at = (i) => (m < c.m || (m === c.m && i < c.i) ? 'done' : m === c.m && i === c.i ? 'next' : 'locked');
    show(() => head(`Desafío: Gael, ${D.name.toLowerCase()}`) + `<div class="tabs">${D.modules.map((x) => `<button data-do="challenge" data-v="${x.m}" aria-pressed="${x.m === m}">Módulo ${x.m + 1}</button>`).join('')}</div><div class="scroll"><p style="margin-bottom:.6rem">${c.diff ? 'Al completarlo, Gael sube una promoción.' : 'Complétalo para ganar a Gael, el último discípulo.'} Cada pelea de este módulo cuesta ${M.energy} ${M.energy > 1 ? 'barras' : 'barra'} de energía. Quedan ${3 - c.diff} de 3 veces.</p><div class="fights">${M.fights.map((f, i) => UI.bout(f, i, at(i), 'fightChal', `${m},${i}`)).join('')}</div></div>`, UI.home);
    app.querySelectorAll('.bout.done').forEach((b) => (b.disabled = true)); const nx = $('.bout.next', app); if (nx && c.i > 2) nx.scrollIntoView({ block: 'center' });
  },
  // ---- survivor
  survivor() {
    const r = SURVIVOR.round(1); UI.prep({ title: 'Survivor', vs: 'Primera ronda', back: UI.home, fight: { ...r, energy: SURVIVOR.energy }, note: 'La vida no se recupera entre rondas. Retírate cuando quieras para cobrar lo acumulado: si pierdes, no te llevas nada.', go: (team) => runSurvivor({ n: 1, team, units: team.map((id) => Save.unit(id)), exp: 0, coins: 0, cards: 0, fight: r }) });
  },
  settings() {
    const s = Save.d.set, row = (k, n) => `<div class="setting"><span>${n}</span><button class="btn ${s[k] ? '' : 'alt'}" data-do="toggle" data-v="${k}" aria-pressed="${s[k]}">${s[k] ? 'Activado' : 'Apagado'}</button></div>`;
    show(() => head('Ajustes y controles') + `<div class="scroll"><div class="cols"><div class="panel"><h2>Controles</h2><p><strong>Tocar:</strong> golpe ligero, hasta 4 seguidos.<br><strong>Deslizar:</strong> golpe fuerte. Tras 3 o 4 ligeros, remata el combo.<br><strong>Dos dedos o Bloquear:</strong> defensa.<br><strong>Retratos:</strong> cambiar de peleador.<br><strong>Botones 1, 2 y 3:</strong> especiales.</p><p><strong>Teclado:</strong> J ligero, K fuerte, L o espacio bloquear, 1 a 3 especiales, Q y E cambiar, flechas en los minijuegos, Esc pausa.</p></div><div class="panel"><h2>Ajustes</h2>${row('sfx', 'Efectos de sonido')}${row('music', 'Música de pelea')}${row('vib', 'Vibración')}<div class="setting"><span>Borrar partida</span><button class="btn alt" data-do="wipe">Borrar</button></div></div></div></div>`, UI.home);
  },
};

const ACT = {
  story: () => UI.story(), chapter: (v) => UI.story(v), tower: (v) => UI.tower(+v), roster: () => UI.roster(), filter: (v) => UI.roster(v), sheet: (v) => UI.sheet(v), shop: (v) => UI.shop(v || 'packs'), challenge: (v) => UI.challenge(v), survivor: () => UI.survivor(), settings: () => UI.settings(),
  toggle: (k) => { Save.d.set[k] = !Save.d.set[k]; Save.write(); refresh(); UI.settings(); },
  wipe: () => { const m = modal('<h2>¿Borrar la partida?</h2><p>Perderás peleadores, monedas y avance. No se puede deshacer.</p><button class="btn alt" id="no">Conservar partida</button><button class="btn" id="yes">Borrar partida</button>'); $('#no', m).onclick = closeModal; $('#yes', m).onclick = () => { Save.reset(); closeModal(); UI.home(); }; },
  buyP: async (k) => { const r = Save.openPack(k); if (!r) return; refresh(); await UI.reveal(r, RULES.packs[k].name); },
  buyF: (id) => { const f = BY_ID[id], own = Save.d.f[id], m = modal(`<h2>${own ? 'Promover a' : 'Comprar a'} ${f.name}</h2><p>Cuesta ${num(f.price)} monedas. Tienes ${num(Save.d.coins)}.</p><button class="btn" id="yes">${own ? 'Promover' : 'Comprar'}</button><button class="btn alt" id="no">Cancelar</button>`); $('#no', m).onclick = closeModal; $('#yes', m).onclick = async () => { const r = Save.buyFighter(id); closeModal(); if (r) { refresh(); await UI.reveal([r], own ? 'Promoción' : 'Nuevo peleador'); } }; },
  fightStory: (v) => { const [n, i] = v.split(',').map(Number), f = TOWERS[n].fights[i]; UI.prep({ title: `${TOWERS[n].name}, pelea ${i + 1}`, fight: f, back: () => UI.tower(n), go: (team) => battle(f, team, `Pelea ${i + 1}`, () => { const first = Save.d.story[n] <= i; Save.winStory(n, i); return { next: i < 6 ? () => ACT.fightStory(`${n},${i + 1}`) : null, msg: i === 6 && first ? (n === 14 ? 'Completaste la historia. ¡La corona es tuya!' : `Conquistaste la ${TOWERS[n].name.replace('Torre', 'torre')}.`) : '' }; }, () => UI.tower(n), () => ACT.fightStory(v)) }); },
  fightChal: (v) => { const [m, i] = v.split(',').map(Number), c = Save.d.chal; if (m !== c.m || i !== c.i) return; const f = CHALLENGE.diffs[c.diff].modules[m].fights[i]; UI.prep({ title: `Módulo ${m + 1}, pelea ${i + 1}`, fight: f, back: () => UI.challenge(), go: (team) => battle(f, team, m === 4 && i === 9 ? '¡Gael te espera!' : `Pelea ${i + 1}`, () => { const r = Save.winChallenge(); return { prize: r, next: r ? null : () => ACT.fightChal(`${Save.d.chal.m},${Save.d.chal.i}`), msg: r ? 'Completaste el desafío.' : '' }; }, () => UI.challenge(), () => ACT.fightChal(v)) }); },
};

function battle(f, team, title, onWin, back, retry) {
  cancelAnimationFrame(homeRaf); Scene.start({ a: team.map((id) => Save.unit(id)), b: f.team, ai: f.ai, stage: f.stage, title, tutorial: !Save.d.tut, onEnd: (win) => {
    if (!win) { back(); const m = modal('<h2>Derrota</h2><p>Esta vez no hay recompensa. Sube de nivel a tu equipo o prueba otra combinación.</p><button class="btn" id="re">Reintentar</button><button class="btn alt" id="ok">Volver</button>'); $('#re', m).onclick = () => { closeModal(); retry(); }; $('#ok', m).onclick = closeModal; return; }
    const w = onWin(), ups = Save.grant(team, f.exp, f.coins); back(); const m = results('¡Victoria!', w.msg, f.exp, f.coins, ups, w.next); m.then(async (nx) => { if (w.prize) await UI.reveal([w.prize], w.prize.kind === 'new' ? 'Gael se une a tu equipo' : 'Gael sube de promoción'); if (nx) w.next(); });
  } });
}
function results(title, msg, exp, coins, ups, next) {
  if (coins) Sfx.play('coin'); const m = modal(`<h2>${title}</h2>${msg ? `<p>${msg}</p>` : ''}<p class="num" style="font-size:1.7rem">${num(exp)} EXP &nbsp; ${COIN} ${num(coins)}</p><div class="three">${ups.map((u) => { const o = Save.d.f[u.id], un = RULES.specialUnlock.findIndex((l) => l > u.from && l <= u.to); return `<div class="gain">${img(u.id)}<div>${BY_ID[u.id].name}, nivel ${u.to}${u.to > u.from ? ` <strong>(+${u.to - u.from})</strong>` : ''}${un > 0 ? `<br><strong>Desbloqueó ${BY_ID[u.id].sp[un][0]}</strong>` : ''}<div class="meter"><i style="width:${o.lvl >= RULES.maxLevel ? 100 : (100 * o.xp) / LEVEL_COST[BY_ID[u.id].tier][o.lvl]}%"></i></div></div></div>`; }).join('')}</div><div class="pair">${next ? '<button class="btn" id="nx">Siguiente pelea</button>' : ''}<button class="btn ${next ? 'alt' : ''}" id="ok">${next ? 'Volver' : 'Continuar'}</button></div>`, 1);
  return new Promise((ok) => { $('#ok', m).onclick = () => { closeModal(); ok(false); }; if (next) $('#nx', m).onclick = () => { closeModal(); ok(true); }; });
}

// Survivor: la vida y el poder pasan a la siguiente ronda; entre rondas se elige una ayuda o se cobra
function runSurvivor(run) {
  Scene.start({ a: run.units, b: run.fight.team, ai: run.fight.ai, stage: run.fight.stage, title: `Ronda ${run.n}`, onEnd: (win, f) => {
    if (win) Save.d.surv = Math.max(Save.d.surv, run.n); Save.write(); UI.home();
    if (!win) { const m = modal(`<h2>Fin de la racha</h2><p>Llegaste a la ronda ${run.n}. Al caer se pierde lo acumulado: ${num(run.exp)} EXP y ${num(run.coins)} monedas.</p><button class="btn" id="ok">Continuar</button>`); $('#ok', m).onclick = closeModal; return; }
    run.exp += run.fight.exp; run.coins += run.fight.coins; if (run.n % 5 === 0) run.cards++;
    run.units = f.s[0].team.map((g, i) => ({ ...run.units[i], hp: g.hp / g.max, power: g.power }));
    const helps = [['Vendaje', 'Los que siguen en pie recuperan 25% de vida', () => run.units.forEach((u) => { if (u.hp > 0) u.hp = Math.min(1, u.hp + .25); })], ['Segundo aire', run.units.some((u) => !u.hp) ? 'Un compañero caído vuelve con 30% de vida' : 'El más herido recupera 45% de vida', () => { const d = run.units.find((u) => !u.hp); if (d) d.hp = .3; else { const u = [...run.units].sort((a, b) => a.hp - b.hp)[0]; u.hp = Math.min(1, u.hp + .45); } }], ['Bebida energética', 'Todo el equipo gana 1 barra de poder', () => run.units.forEach((u) => { u.power = Math.min(3, (u.power || 0) + 1); })]];
    const m = modal(`<h2>Ronda ${run.n} superada</h2><p>Acumulado: ${num(run.exp)} EXP, ${num(run.coins)} monedas${run.cards ? ` y ${run.cards} ${run.cards > 1 ? 'cartas' : 'carta'} de habilidad` : ''}.</p><div class="three">${run.units.map((u) => `<div class="gain">${img(u.id)}<div>${BY_ID[u.id].name}${u.hp > 0 ? '' : ' (fuera)'}<div class="meter"><i style="width:${u.hp * 100}%"></i></div></div></div>`).join('')}</div><p>Elige una ayuda para seguir:</p><div class="three">${helps.map((h, i) => `<button class="btn" data-h="${i}">${h[0]}<small>${h[1]}</small></button>`).join('')}</div><button class="btn alt" id="cash">Retirarme y cobrar</button>`, 1);
    m.querySelectorAll('[data-h]').forEach((b) => { b.onclick = () => { helps[+b.dataset.h][2](); closeModal(); run.n++; run.fight = SURVIVOR.round(run.n); runSurvivor(run); }; });
    $('#cash', m).onclick = async () => { closeModal(); const ups = Save.grant(run.team, run.exp, run.coins), cards = Array.from({ length: run.cards }, () => Save.drawSpecial()); Save.write(); UI.home(); await results('Te retiras invicto', `Superaste ${run.n} ${run.n > 1 ? 'rondas' : 'ronda'}.`, run.exp, run.coins, ups); if (cards.length) await UI.reveal(cards, 'Cartas de habilidad'); refresh(); };
  } });
}

/** Botón Atrás de Android: devuelve false cuando ya no hay a dónde volver. */
window.androidBack = () => { if (Scene.f) { if ($('#tut').hidden) Scene.pause(!Scene.paused); return true; } if (!$('#modal').hidden) { const b = $('#ok', $('#modal')) || $('#no', $('#modal')); if (b) b.click(); return true; } return goBack(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !Scene.f) window.androidBack(); }); addEventListener('contextmenu', (e) => e.preventDefault());
Save.load(); Scene.bind(); UI.home();
