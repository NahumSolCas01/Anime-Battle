// Partida guardada, EXP, energía, sobres y recompensas. No toca la pantalla.
'use strict';
const SAVE_KEY = 'anime-battle-1';
const Save = {
  d: null, now: () => Date.now(),
  fresh() { return { v: 1, coins: 0, f: {}, sp: {}, en: 1, story: Array(15).fill(0), chal: { diff: 0, m: 0, i: 0 }, surv: 0, team: [...RULES.starters], set: { sfx: true, music: true, vib: true }, tut: false }; },
  load() {
    try { this.d = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { this.d = null; }
    if (!this.d || this.d.v !== 1) { this.d = this.fresh(); for (const id of RULES.starters) this.addFighter(id); this.write(); }
  },
  write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); } catch (e) { /* sin almacenamiento: se juega sin guardar */ } },
  reset() { this.d = this.fresh(); for (const id of RULES.starters) this.addFighter(id); this.write(); },

  /** Agrega un peleador o lo promueve si ya se tiene. */
  addFighter(id) {
    const o = this.d.f[id], t = BY_ID[id].tier;
    if (!o) { this.d.f[id] = { lvl: 1, xp: 0, promo: 0, sp: [1, 0, 0], en: RULES.maxEnergy, t: this.now() }; return { id, kind: 'new' }; }
    if (o.promo < RULES.maxPromo) { o.promo++; return { id, kind: 'promo', promo: o.promo }; }
    this.d.coins += RULES.dupeCoins[t]; return { id, kind: 'coins', coins: RULES.dupeCoins[t] };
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
  nextEnergyMs(id) { this.energy(id); const o = this.d.f[id]; return o.en >= RULES.maxEnergy ? 0 : o.t + RULES.energyMinutes * 60000 - this.now(); },
  spend(ids, n) { if (ids.some((id) => this.energy(id) < n)) return false; for (const id of ids) this.d.f[id].en -= n; this.write(); return true; },
  useEnergy(id) { if (this.d.en < 1 || this.energy(id) >= RULES.maxEnergy) return false; this.d.en--; this.d.f[id].en = RULES.maxEnergy; this.write(); return true; },
  // ---- cartas de habilidad: siempre de un peleador que ya tienes y de una habilidad desbloqueada que aún puede subir
  drawSpecial(r = Math.random) {
    const opts = []; for (const id in this.d.f) this.d.f[id].sp.forEach((l, k) => { if (l && l + (this.d.sp[id + ':' + k] || 0) < RULES.maxSpecial) opts.push([id, k]); });
    if (!opts.length) { this.d.coins += 2500; return { kind: 'coins', coins: 2500 }; }
    const [id, k] = opts[Math.floor(r() * opts.length)], key = id + ':' + k; this.d.sp[key] = (this.d.sp[key] || 0) + 1; return { kind: 'sp', id, k };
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
