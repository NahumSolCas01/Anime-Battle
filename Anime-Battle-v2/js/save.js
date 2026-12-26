// Partida guardada, EXP, energía, sobres y recompensas. No toca la pantalla.
'use strict';
// La versión 1 guardaba en `anime-battle-1`. Esa partida se copia a la clave nueva y nunca se modifica ni se borra.
// En adelante la clave no cambia entre versiones: si cambia el formato, sube SAVE_V y `clean` completa lo que falte.
const SAVE_KEY = 'anime-battle', SAVE_BAK = 'anime-battle-respaldo', SAVE_OLD = 'anime-battle-1', SAVE_V = 2;
const Save = {
  d: null, from: '', now: () => Date.now(),
  fresh() { return { v: SAVE_V, coins: 0, f: {}, sp: {}, en: 1, story: Array(15).fill(0), chal: { diff: 0, m: 0, i: 0 }, surv: 0, team: [...RULES.starters], set: { sfx: true, music: true, vib: true }, tut: false, news: false, otros: {} }; },
  read(k) { try { const x = JSON.parse(localStorage.getItem(k)); return this.valid(x) ? x : null; } catch (e) { return null; } },
  valid: (x) => !!x && typeof x === 'object' && typeof x.f === 'object' && !!x.f && Object.keys(x.f).length > 0,
  /** Lee la partida; si está dañada usa el respaldo y, si no hay, la de la versión 1. Solo empieza de cero cuando no existe ninguna. */
  load() {
    this.from = ''; let x = null; for (const [k, n] of [[SAVE_KEY, 'actual'], [SAVE_BAK, 'respaldo'], [SAVE_OLD, 'v1']]) if ((x = this.read(k))) { this.from = n; break; }
    if (!x) return this.reset(); this.d = this.clean(x); if (this.from === 'v1') this.d.news = true; this.write(); this.backup();
  },
  /** Completa y corrige una partida de cualquier versión sin quitar peleadores ni avance. */
  clean(x) {
    const d = { ...this.fresh(), ...x }, int = (v, lo, hi, def = lo) => (Number.isFinite(+v) && v !== null ? Math.max(lo, Math.min(hi, Math.floor(+v))) : def), now = this.now(); d.v = Math.max(SAVE_V, int(x.v, 1, 1e6)); d.coins = int(d.coins, 0, 1e12); d.en = int(d.en, 0, 1e6); d.surv = int(d.surv, 0, 1e6); d.f = {}; d.sp = {}; d.otros = { ...(x.otros || {}) };
    for (const id in x.f) { const o = x.f[id]; if (!BY_ID[id] || !o) { d.otros[id] = o; continue; } const lvl = int(o.lvl, 1, RULES.maxLevel); d.f[id] = { ...o, lvl, xp: int(o.xp, 0, 1e12), promo: int(o.promo, 0, RULES.maxPromo), sp: RULES.specialUnlock.map((l, k) => Math.max(lvl >= l ? 1 : 0, int(o.sp && o.sp[k], 0, RULES.maxSpecial))), en: int(o.en, 0, RULES.maxEnergy, RULES.maxEnergy), t: Number.isFinite(o.t) ? o.t : now }; }
    for (const k in x.sp || {}) { const [id, i] = k.split(':'), n = int(x.sp[k], 0, 1e6); if (n && BY_ID[id] && +i >= 0 && +i < 3) d.sp[k] = n; }
    d.story = Array.from({ length: 15 }, (_, i) => int(x.story && x.story[i], 0, 7)); const c = x.chal || {}; d.chal = { diff: int(c.diff, 0, 3), m: int(c.m, 0, 4), i: int(c.i, 0, 9) }; d.set = { ...this.fresh().set, ...(x.set || {}) };
    this.d = d; for (const id of RULES.starters) if (!d.f[id]) this.addFighter(id); d.team = [...new Set([...(Array.isArray(x.team) ? x.team : []), ...Object.keys(d.f)])].filter((id) => d.f[id]).slice(0, 3); return d;
  },
  write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); } catch (e) { /* sin almacenamiento: se juega sin guardar */ } },
  backup() { try { localStorage.setItem(SAVE_BAK, JSON.stringify(this.d)); } catch (e) { /* sin espacio para el respaldo */ } },
  /** Código de texto con toda la partida, para pasarla a otro dispositivo. */
  export() { return 'AB2.' + btoa(unescape(encodeURIComponent(JSON.stringify(this.d)))); },
  parse(code) { try { const x = JSON.parse(decodeURIComponent(escape(atob(String(code).replace(/\s+/g, '').replace(/^AB2\./, ''))))); return this.valid(x) && Object.keys(x.f).some((id) => BY_ID[id]) ? x : null; } catch (e) { return null; } },
  import(code) { const x = this.parse(code); if (!x) return false; this.backup(); this.clean(x); this.write(); return true; },
  reset() { this.d = this.fresh(); for (const id of RULES.starters) this.addFighter(id); this.write(); this.backup(); },

  /** Agrega un peleador o lo promueve si ya se tiene. */
  addFighter(id) {
    const o = this.d.f[id];
    if (!o) { this.d.f[id] = { lvl: 1, xp: 0, promo: 0, sp: [1, 0, 0], en: RULES.maxEnergy, t: this.now() }; return { id, kind: 'new' }; }
    if (o.promo < RULES.maxPromo) { o.promo++; return { id, kind: 'promo', promo: o.promo }; }
    const coins = Math.round(BY_ID[id].price * RULES.sellFighter); this.d.coins += coins; return { id, kind: 'sold', coins };
  },
  unit(id) { const o = this.d.f[id]; return { id, lvl: o.lvl, promo: o.promo, sp: [...o.sp] }; },
  /** Suma EXP y sube de nivel. Devuelve cuántos niveles subió. */
  addXp(id, xp) {
    const o = this.d.f[id], cost = LEVEL_COST[BY_ID[id].tier], from = o.lvl;
    if (o.lvl < RULES.maxLevel) o.xp += xp;
    while (o.lvl < RULES.maxLevel && o.xp >= cost[o.lvl]) { o.xp -= cost[o.lvl]; o.lvl++; }
    if (o.lvl >= RULES.maxLevel) o.xp = 0;
    RULES.specialUnlock.forEach((l, k) => { if (o.lvl >= l && !o.sp[k]) o.sp[k] = 1; });
    return o.lvl - from;
  },
  // ---- energía: una barra cada `energyMinutes`, también con el juego cerrado
  energy(id) {
    const o = this.d.f[id], step = RULES.energyMinutes * 60000, now = this.now();
    if (o.en >= RULES.maxEnergy || o.t > now) o.t = now;
    else { const n = Math.floor((now - o.t) / step); if (n > 0) { o.en = Math.min(RULES.maxEnergy, o.en + n); o.t += n * step; } }
    return o.en;
  },
  /** Llena con cartas a todos los que les falte energía. Devuelve cuántas usó. */
  fillAll(ids) { let n = 0; for (const id of ids) if (this.useEnergy(id)) n++; return n; },
  nextEnergyMs(id) { this.energy(id); const o = this.d.f[id]; return o.en >= RULES.maxEnergy ? 0 : o.t + RULES.energyMinutes * 60000 - this.now(); },
  spend(ids, n) { if (ids.some((id) => this.energy(id) < n)) return false; for (const id of ids) this.d.f[id].en -= n; this.write(); return true; },
  useEnergy(id) { if (this.d.en < 1 || this.energy(id) >= RULES.maxEnergy) return false; this.d.en--; this.d.f[id].en = RULES.maxEnergy; this.write(); return true; },
  // ---- cartas de habilidad: siempre de un peleador que ya tienes y de una habilidad desbloqueada
  /** La habilidad ya no admite más cartas: está al máximo o las guardadas bastan para llegar. */
  cardFull(id, k) { return this.d.f[id].sp[k] + (this.d.sp[id + ':' + k] || 0) >= RULES.maxSpecial; },
  drawSpecial(r = Math.random) {
    const opts = []; for (const id in this.d.f) this.d.f[id].sp.forEach((l, k) => { if (l) opts.push([id, k]); });
    const [id, k] = opts[Math.floor(r() * opts.length)], key = id + ':' + k;
    if (this.cardFull(id, k)) { const coins = RULES.sellCard[BY_ID[id].tier]; this.d.coins += coins; return { kind: 'sold', id, k, coins }; }
    this.d.sp[key] = (this.d.sp[key] || 0) + 1; return { kind: 'sp', id, k };
  },
  useSpecial(id, k) { const key = id + ':' + k, o = this.d.f[id]; if (!this.d.sp[key] || !o.sp[k] || o.sp[k] >= RULES.maxSpecial) return false; if (!--this.d.sp[key]) delete this.d.sp[key]; o.sp[k]++; this.write(); return true; },
  // ---- tienda
  /** De 1,000 a 100,000 monedas; cuanto más alta la cantidad, menos probable. */
  coinRoll(r = Math.random) { return Math.round(1000 * Math.pow(100, Math.pow(r(), 3)) / 100) * 100; },
  openPack(k, r = Math.random) {
    const p = RULES.packs[k]; if (this.d.coins < p.price) return null; this.d.coins -= p.price; const out = [];
    if ('bsg'.includes(k)) { const pool = POOL(k); out.push(this.addFighter(pool[Math.floor(r() * pool.length)].id), this.drawSpecial(r), this.drawSpecial(r)); }
    if (k === 'c') { for (let i = 0; i < 3; i++) out.push(this.drawSpecial(r)); const c = this.coinRoll(r); this.d.coins += c; out.push({ kind: 'coins', coins: c }); }
    if (k === 'e') { this.d.en += 5; for (let i = 0; i < 5; i++) out.push({ kind: 'en' }); }
    this.write(); return out;
  },
  buyFighter(id) { const f = BY_ID[id], o = this.d.f[id]; if (!f.price || this.d.coins < f.price || (o && o.promo >= RULES.maxPromo)) return null; this.d.coins -= f.price; const r = this.addFighter(id); this.write(); return r; },
  /** Reparte la recompensa de una victoria: EXP completa a cada peleador del equipo. */
  grant(ids, exp, coins) { this.d.coins += coins; const ups = ids.map((id) => { const from = this.d.f[id].lvl; this.addXp(id, exp); return { id, from, to: this.d.f[id].lvl }; }); this.write(); return ups; },
  winStory(n, i) { this.d.story[n] = Math.max(this.d.story[n], i + 1); },
  towerOpen(n) { return n === 0 || this.d.story[n - 1] >= 7; },
  /** Avanza el desafío. Devuelve el peleador si se completó una dificultad. */
  winChallenge() { const c = this.d.chal; if (++c.i < 10) return null; c.i = 0; if (++c.m < 5) return null; c.m = 0; c.diff++; return this.addFighter(CHALLENGE.id); },
};
