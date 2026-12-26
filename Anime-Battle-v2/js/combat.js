// Motor de combate 3 contra 3. No dibuja nada: recibe acciones, avanza el tiempo y emite eventos.
'use strict';
const MOVES = {
  light: { hit: .11, end: .27, dmg: 1, stun: .4, pow: .085 }, light4: { hit: .13, end: .5, dmg: 1.3, stun: .5, pow: .1 },
  ender: { hit: .24, end: .62, dmg: 2.4, stun: .75, pow: .16, knock: 1 },
  heavy: { hit: .3, end: .52, dmg: 1.7, stun: .6, pow: .13 }, heavy3: { hit: .34, end: .75, dmg: 2.5, stun: .8, pow: .18, knock: 1 },
};
const SP_MULT = [2.6, 4.8, 7.5], NEAR = 128, FAR = 330, TAG_CD = 5;

class Fighter {
  constructor(u) {
    const b = BY_ID[u.id], g = (1 + .1 * (u.lvl - 1)) * (1 + .12 * u.promo);
    this.id = u.id; this.def = b; this.lvl = u.lvl; this.promo = u.promo; this.sp = u.sp || RULES.specialUnlock.map((l) => (u.lvl >= l ? Math.max(1, Math.min(10, Math.round(u.lvl / 3))) : 0));
    this.max = Math.round(b.hp * g * (u.hpMul || 1)); this.hp = Math.round(this.max * (u.hp ?? 1)); this.atk = b.atk * g; this.power = u.power || 0;
    [this.p, this.pv] = b.passive; this.fx = {}; this.ally = 1; this.shield = 0; this.taken = 0; this.onField = 0; this.revived = false; this.counter = false;
    if (this.p === 'startPower') this.power = Math.max(this.power, this.pv);
    if (this.p === 'shield') this.shield = this.max * this.pv;
  }
  get ko() { return this.hp <= 0; }
  static stats(id, lvl, promo) { const f = new Fighter({ id, lvl, promo }); return { hp: f.max, atk: Math.round(f.atk) }; }
}

class Fight {
  /** o: {a, b: unidades, ai: 0-1 (rival), bot: 0-1 (también juega el lado A), rnd} */
  constructor(o) {
    this.rnd = o.rnd || Math.random; this.t = 0; this.ev = []; this.over = null; this.cine = null; this.ai = o.ai;
    this.s = [o.a, o.b].map((team, i) => ({ i, team: team.map((u) => new Fighter(u)), act: 0, st: 'intro', st_t: 0, x: i ? 165 : -165, chain: 0, kind: null, move: null, did: false, queue: null, qT: 0, wantBlock: false, tagCd: 0, combo: 0, comboT: 0, face: i ? -1 : 1, brain: null }));
    this.s.forEach((s) => { s.team.forEach((f) => { if (f.ko) return; if (f.p === 'allyFaction') s.team.forEach((g) => { if (g !== f && g.def.fac === f.def.fac) g.ally += f.pv; }); }); if (this.F(s).ko) s.act = s.team.findIndex((f) => !f.ko); });
    if (o.bot != null) this.s[0].brain = { ai: o.bot, wait: .4, plan: [] };
    this.s[1].brain = { ai: o.ai, wait: 1.2, plan: [] };
  }
  F(s) { return s.team[s.act]; }
  foe(s) { return this.s[1 - s.i]; }
  emit(t, o) { this.ev.push({ t, ...o }); }
  set(s, st) { s.st = st; s.st_t = 0; s.did = false; }
  get gap() { return Math.abs(this.s[0].x - this.s[1].x); }

  // ---- acciones: light, heavy, block, unblock, sp0-sp2, tag0-tag2
  input(i, a) {
    const s = this.s[i]; if (this.over) return false;
    if (a === 'block') { s.wantBlock = true; return true; } if (a === 'unblock') { s.wantBlock = false; return true; }
    if (this.cine) return false;
    if (a.startsWith('tag')) return this.tag(s, +a[3]); if (a.startsWith('sp')) return this.special(s, +a[2]);
    s.queue = a; s.qT = .28; return true;
  }
  free(s) { return s.st === 'idle' || s.st === 'block' || s.st === 'dash'; }
  tag(s, k) {
    const f = s.team[k]; if (!f || f.ko || k === s.act || s.tagCd > 0 || !this.free(s) || this.F(s).fx.stun) return false;
    s.act = k; s.tagCd = TAG_CD; f.onField = 0; this.set(s, 'enter'); s.chain = 0; this.emit('tag', { side: s.i, id: f.id }); return true;
  }
  canSpecial(s, k) { const f = this.F(s); return !f.ko && f.sp[k] > 0 && f.power >= k + 1 && !f.fx.stun && !this.cine && !this.over && (this.free(s) || (s.st === 'atk' && s.did)) && !['ko', 'enter', 'intro'].includes(this.foe(s).st); }
  special(s, k) {
    if (!this.canSpecial(s, k)) return false; const f = this.F(s); f.power -= k + 1; const sp = f.def.sp[k];
    this.cine = { side: s.i, k, sp, phase: 'mini', t: 0, hits: 0, score: null, guard: null }; s.queue = null; s.chain = 0; this.set(s, 'cast'); this.emit('cast', { side: s.i, id: f.id, k, sp });
    // Las máquinas resuelven su parte del minijuego al instante; la del jugador llega con resolveMini
    if (s.brain) this.cine.score = Math.min(1, .25 + s.brain.ai * .5 + this.rnd() * .25);
    if (this.foe(s).brain) this.cine.guard = Math.min(1, this.foe(s).brain.ai * .5 + this.rnd() * .25);
    if (this.cine.score != null && this.cine.guard != null) this.startCine(); return true;
  }
  resolveMini(v) { const c = this.cine; if (!c || c.phase !== 'mini') return; if (c.score == null) c.score = v; else c.guard = v; this.startCine(); }
  startCine() {
    this.cine.phase = 'play'; this.cine.t = 0; const s = this.s[this.cine.side], e = this.foe(s);
    if (['beam', 'burst'].includes(this.cine.sp[1]) && this.gap < FAR) { e.x = s.x + s.face * FAR; if (Math.abs(e.x) > 620) { e.x = s.face * 620; s.x = e.x - s.face * FAR; } } // a distancia se ve el disparo
    this.emit('cine', { side: this.cine.side, k: this.cine.k, sp: this.cine.sp, score: this.cine.score, guard: this.cine.guard });
  }

  // ---- daño
  atkMul(s) {
    const f = this.F(s), q = f.hp / f.max; let m = f.ally;
    if (f.fx.atk) m += f.fx.atk.v; if (f.fx.weak) m -= f.fx.weak.v;
    if (f.p === 'lowRage' && q < .5) m += f.pv; if (f.p === 'koRage') m += f.pv * s.team.filter((g) => g.ko).length;
    if (f.p === 'lastStand' && s.team.every((g) => g === f || g.ko)) m += f.pv; if (f.p === 'comeback') m += Math.min(.4, f.taken * f.pv);
    if (f.p === 'firstStrike' && f.onField < 8) m += f.pv; const e = this.F(this.foe(s)); if (e.p === 'weaken') m -= e.pv;
    return Math.max(.3, m);
  }
  defMul(f) { let m = 1; if (f.p === 'tough') m -= f.pv; if (f.p === 'lowGuard' && f.hp / f.max < .4) m -= f.pv; if (f.fx.guard) m -= f.fx.guard.v; return m; }
  hurt(s, d, o = {}) {
    const f = this.F(s); if (f.ko) return; d = Math.max(1, Math.round(d));
    if (f.shield > 0) { const a = Math.min(f.shield, d); f.shield -= a; d -= a; if (f.shield <= 0) this.emit('shield', { side: s.i }); }
    f.hp -= d; this.emit('dmg', { side: s.i, d, ...o });
    if (f.hp <= 0) {
      f.hp = 0; if (f.p === 'revive' && !f.revived) { f.revived = true; f.hp = Math.round(f.max * f.pv); f.fx = {}; this.emit('revive', { side: s.i }); return; }
      if (f.p === 'koHeal') s.team.forEach((g) => { if (!g.ko) g.hp = Math.min(g.max, g.hp + g.max * f.pv); });
      f.fx = {}; f.power = 0; this.set(s, 'ko'); s.chain = 0; s.queue = null; this.emit('ko', { side: s.i, id: f.id });
    }
  }
  gain(f, v) { f.power = Math.min(3, f.power + v * (f.p === 'powerGain' ? 1 + f.pv : 1)); }
  addFx(target, k, v, t, atk) { target.fx[k] = { v, t: Math.max(t, target.fx[k]?.t || 0), atk }; }
  land(s) {
    const e = this.foe(s), f = this.F(s), g = this.F(e), m = MOVES[s.move], heavy = s.kind === 'heavy';
    if (['ko', 'enter', 'down', 'intro'].includes(e.st) || this.gap > NEAR + 45) { this.emit('whiff', { side: s.i }); s.chain = 9; return; }
    const blocked = e.st === 'block' && !g.fx.stun;
    if (!blocked && g.p === 'evade' && !g.fx.stun && this.rnd() < g.pv) { this.emit('evade', { side: e.i }); s.chain = 9; return; }
    let d = f.atk * m.dmg * this.atkMul(s) * this.defMul(g), crit = false;
    if (f.p === 'comboUp') d *= 1 + Math.min(.4, s.combo * f.pv); if (f.p === 'enderUp' && m.knock) d *= 1 + f.pv;
    if (f.counter) { d *= 1 + (f.p === 'counter' ? f.pv : 0); f.counter = false; }
    if (f.p === 'crit' && this.rnd() < f.pv) { d *= 1.7; crit = true; } if (f.p === 'oneHit' && this.rnd() < f.pv) { d *= 3; crit = true; }
    if (blocked) {
      let pass = heavy ? .38 : .12; if (g.p === 'blockUp') pass *= 1 - g.pv; if (f.p === 'guardBreak') pass += (1 - pass) * f.pv;
      g.counter = true; this.gain(f, m.pow * .4); this.gain(g, .04); e.blockStun = .16; s.slow = heavy ? .05 : .14; if (heavy) e.x += s.face * 26;
      this.hurt(e, d * pass, { blocked, heavy }); return;
    }
    s.combo++; s.comboT = 1.3; g.taken++; this.gain(f, m.pow); this.gain(g, m.pow * .55);
    if (g.p === 'reflect') { const r = d * g.pv; if (f.hp > r) this.hurt(s, r, { reflect: true }); }
    if (heavy) {
      if (f.p === 'stunHeavy' && this.rnd() < f.pv) this.addFx(g, 'stun', 1, 1); if (f.p === 'bleedHit' && this.rnd() < f.pv) this.addFx(g, 'bleed', .25, 4, f.atk);
      if (f.p === 'burnHeavy' && this.rnd() < f.pv) this.addFx(g, 'burn', .25, 4, f.atk); if (f.p === 'drainHit') g.power = Math.max(0, g.power - f.pv * 3);
    }
    this.set(e, m.knock ? 'down' : 'hurt'); e.dur = m.stun; e.chain = 0; e.queue = null; if (m.knock) e.vx = s.face * 560; else e.x += s.face * 9;
    this.hurt(e, d, { crit, heavy, knock: m.knock, combo: s.combo });
  }

  // ---- tiempo
  step(dt) {
    if (this.over) return; this.t += dt;
    if (this.cine) return this.stepCine(dt);
    for (const s of this.s) this.stepSide(s, dt);
    if (!this.over) for (const s of this.s) if (s.brain && !this.cine) this.think(s, dt);
    this.spread();
  }
  spread() { const [a, b] = this.s; if (b.x - a.x < NEAR - 8) { const m = (a.x + b.x) / 2; a.x = m - (NEAR - 8) / 2; b.x = m + (NEAR - 8) / 2; } a.x = Math.max(-620, Math.min(620, a.x)); b.x = Math.max(-620, Math.min(620, b.x)); if (b.x - a.x < NEAR - 8) { if (b.x >= 620) a.x = b.x - NEAR + 8; else b.x = a.x + NEAR - 8; } }
  start(s, a) {
    s.kind = a; const prev = s.chain;
    if (a === 'heavy') { if (prev >= 3 && s.last === 'light') { s.move = 'ender'; s.chain = 9; } else { s.chain = s.last === 'heavy' ? prev + 1 : 1; s.move = s.chain >= 3 ? 'heavy3' : 'heavy'; if (s.chain >= 3) s.chain = 9; } }
    else { s.chain = s.last === 'light' ? prev + 1 : 1; s.move = s.chain >= 4 ? 'light4' : 'light'; }
    s.last = a; s.slow = 0; this.set(s, 'atk'); s.n = (s.n || 0) + 1; this.emit('swing', { side: s.i, move: s.move, chain: s.chain, n: s.n });
  }
  stepSide(s, dt) {
    const f = this.F(s), e = this.foe(s); s.st_t += dt; s.tagCd = Math.max(0, s.tagCd - dt); f.onField += dt; if ((s.comboT -= dt) <= 0) s.combo = 0; if (s.queue && (s.qT -= dt) <= 0 && s.st !== 'dash') s.queue = null;
    if (!f.ko) {
      for (const k in f.fx) { const x = f.fx[k]; x.t -= dt; if ((k === 'burn' || k === 'bleed') && (x.tick = (x.tick || 0) + dt) >= .5) { x.tick -= .5; this.hurt(s, x.atk * x.v * .5, { dot: k }); if (f.ko) return; } if (x.t <= 0) delete f.fx[k]; }
      if (f.p === 'regen') f.hp = Math.min(f.max, f.hp + f.max * f.pv * dt);
    }
    const stunned = !!f.fx.stun, idle = () => { this.set(s, 'idle'); };
    switch (s.st) {
      case 'intro': if (s.st_t > 1) idle(); break;
      case 'enter': if (s.st_t > .38) idle(); break;
      case 'cast': idle(); break;
      case 'ko': if (s.st_t > 1.15) { const k = s.team.findIndex((g) => !g.ko); if (k < 0) { this.over = { win: 1 - s.i }; this.emit('over', { win: 1 - s.i }); } else { s.act = k; s.tagCd = 1; s.team[k].onField = 0; s.x = e.x + (s.i ? 300 : -300); this.set(s, 'enter'); this.emit('tag', { side: s.i, id: s.team[k].id }); } } break;
      case 'hurt': if (s.st_t > s.dur) idle(); break;
      case 'down': s.x += (s.vx || 0) * dt; s.vx *= Math.exp(-dt * 5); if (s.st_t > s.dur) idle(); break;
      case 'block': s.blockStun = Math.max(0, (s.blockStun || 0) - dt); if ((!s.wantBlock && !s.blockStun) || stunned) idle(); break;
      case 'dash': if (stunned) { idle(); break; } s.x += s.face * 900 * dt; if (this.gap <= NEAR + 6) { const a = s.queue || 'light'; s.queue = null; this.start(s, a); } else if (s.st_t > .8) idle(); break;
      case 'atk': {
        const m = MOVES[s.move]; if (!s.did && s.st_t >= m.hit) { s.did = true; this.land(s); if (s.st !== 'atk') break; }
        const end = m.end + (s.slow || 0); if (s.did && s.queue && s.chain < 9 && !(s.move === 'light4' && s.queue === 'light') && s.st_t >= m.hit + .1 + (s.slow || 0) && this.gap < NEAR + 45) { const a = s.queue; s.queue = null; this.start(s, a); } else if (s.st_t >= end) { s.chain = 0; s.last = null; idle(); } break;
      }
      case 'idle':
        if (stunned) break; if (s.st_t > .3) { s.chain = 0; s.last = null; }
        if (s.wantBlock) { this.set(s, 'block'); s.blockStun = 0; break; }
        if (s.queue) { if (['ko', 'enter'].includes(e.st)) break; if (this.gap > NEAR + 6) { this.set(s, 'dash'); s.chain = 0; s.last = null; } else { const a = s.queue; s.queue = null; this.start(s, a); } }
        else if (this.gap > 200) s.x += s.face * 120 * dt;
    }
  }
  stepCine(dt) {
    const c = this.cine; c.t += dt; if (c.phase === 'mini') return; const s = this.s[c.side], e = this.foe(s), f = this.F(s), g = this.F(e), n = c.sp[3], pre = .75 + c.k * .2, span = .35 + Math.min(1.5, n * .11), end = pre + span + .55;
    c.pre = pre; c.span = span; c.end = end;
    while (c.hits < n && c.t >= pre + (n === 1 ? span * .4 : span * c.hits / (n - 1))) {
      c.hits++; let d = f.atk * SP_MULT[c.k] * (1 + .07 * (f.sp[c.k] - 1)) * (.7 + .6 * c.score) * (1 - .45 * c.guard) * this.atkMul(s) * this.defMul(g) / n;
      if (f.p === 'specialUp') d *= 1 + f.pv; this.hurt(e, d, { sp: true, last: c.hits === n, k: c.k }); g.taken++; if (g.ko) { c.hits = n; }
      if (c.hits === n) this.applyFx(s, f, e, g, c.sp[4], f.sp[c.k]);
    }
    if (c.t >= end) { this.cine = null; this.set(s, 'idle'); if (!g.ko) { this.gain(g, .2 + c.k * .15); this.set(e, 'down'); e.dur = .55; e.vx = s.face * 220; } s.queue = null; if (s.brain) s.brain.wait = .5; if (e.brain) e.brain.wait = .7; }
  }
  applyFx(s, f, e, g, fx, lv) {
    const up = 1 + (lv - 1) * .05;
    if (!g.ko) { if (fx.burn) this.addFx(g, 'burn', fx.burn * up, 5, f.atk); if (fx.bleed) this.addFx(g, 'bleed', fx.bleed * up, 5, f.atk); if (fx.stun) this.addFx(g, 'stun', 1, fx.stun * up + .55); if (fx.weak) this.addFx(g, 'weak', fx.weak * up, 8); if (fx.drain) g.power = Math.max(0, g.power - fx.drain); }
    if (fx.atk) this.addFx(f, 'atk', fx.atk * up, 10); if (fx.guard) this.addFx(f, 'guard', Math.min(.6, fx.guard * up), 8); if (fx.heal) { f.hp = Math.min(f.max, f.hp + f.max * fx.heal * up); this.emit('heal', { side: s.i }); }
  }

  // ---- rival
  think(s, dt) {
    const b = s.brain, e = this.foe(s), f = this.F(s), r = this.rnd; b.wait -= dt;
    if (f.ko || f.fx.stun || !['idle', 'block', 'atk'].includes(s.st)) { b.plan = []; if (s.st !== 'block') s.wantBlock = false; return; }
    if (b.hold > 0 && (b.hold -= dt) <= 0) { s.wantBlock = false; b.wait = Math.min(b.wait, .02); }
    // Reacciona una vez por cada ataque del oponente
    if ((e.st === 'atk' || e.st === 'dash') && s.st !== 'atk' && b.seen !== (e.n || 0) + e.st) { b.seen = (e.n || 0) + e.st; if (r() < .1 + b.ai * .5) { s.wantBlock = true; b.hold = .3 + r() * .4; b.plan = []; } }
    if (s.wantBlock) return;
    if (s.st === 'atk') { if (b.plan.length && s.did && !s.queue) { s.queue = b.plan.shift(); s.qT = .3; } return; }
    if (b.wait > 0) return; if (['ko', 'enter', 'intro', 'down'].includes(e.st)) return;
    b.wait = .25 + (1 - b.ai) * 1.1 * (.5 + r());
    const best = s.team.map((g, i) => [g, i]).filter(([g, i]) => !g.ko && i !== s.act).sort((x, y) => y[0].hp / y[0].max - x[0].hp / x[0].max)[0];
    if (best && s.tagCd <= 0 && f.hp / f.max < .3 && best[0].hp / best[0].max > .5 && r() < .15 + b.ai * .4) { this.tag(s, best[1]); return; }
    for (let k = 2; k >= 0; k--) if (this.canSpecial(s, k) && r() < [.3, .45, .9][k] * (.4 + b.ai * .6)) { this.special(s, k); return; }
    if (e.st === 'block') { b.plan = r() < .35 + b.ai * .4 ? ['heavy', 'heavy'] : []; if (!b.plan.length) return; } else if (r() < .25) b.plan = ['heavy', 'heavy', 'heavy'].slice(0, 1 + Math.floor(r() * 3));
    else { b.plan = Array(1 + Math.floor(r() * 3 + b.ai)).fill('light'); if (b.plan.length >= 3 && r() < .3 + b.ai * .6) b.plan.push('heavy'); }
    s.queue = b.plan.shift(); s.qT = .3;
  }
}
