// Simula una partida completa y muestra qué tan difícil es cada torre. Uso: node tests/balance.js [peleas] [habilidad 0-1] [raras]
// Con «raras», el equipo usa siempre las cartas de mayor rareza aunque tengan menos nivel.
const G = require('./load')(); const { Save, TOWERS, Fight, BY_ID, RULES, CHALLENGE } = G;
const N = +process.argv[2] || 10, RARE = process.argv[4] === 'raras';
function play(ids, f, skill) { const x = new Fight({ a: ids.map((i) => Save.unit(i)), b: f.team, ai: f.ai, bot: skill }); while (!x.over && x.t < 600) { x.step(1 / 60); x.ev.length = 0; } return [x.over ? x.over.win === 0 : false, x.t]; }
function run(skill) {
  Save.reset(); console.log('\nHabilidad del jugador', skill);
  const best = () => Object.keys(Save.d.f).sort((a, b) => { const s = (i) => { const u = Save.unit(i), t = G.Fighter.stats(i, u.lvl, u.promo); return t.hp * t.atk; }; const r = (i) => 'bsg'.indexOf(BY_ID[i].tier); return (RARE && r(b) - r(a)) || s(b) - s(a); }).slice(0, 3);
  const lap = (name, fights) => { let w = 0, n = 0, t = 0, worst = 1; for (const f of fights) { const team = best(); let k = 0; for (let i = 0; i < N; i++) { const [a, b] = play(team, f, skill); k += a; t += b; n++; } w += k; worst = Math.min(worst, k / N); Save.grant(team, f.exp, f.coins); for (const key of Object.keys(Save.d.sp)) while (Save.useSpecial(key.split(':')[0], +key.split(':')[1])); while (Save.d.coins >= 100000) Save.openPack('g'); if (Save.d.coins >= 25000 && Object.keys(Save.d.f).filter((i) => BY_ID[i].tier !== 'b').length < 3) Save.openPack('s'); }
    console.log(name.padEnd(12), 'gana', (100 * w / n).toFixed(0).padStart(3) + '%', 'peor', (100 * worst).toFixed(0).padStart(3) + '%', (t / n).toFixed(0) + ' s', 'rival nv', fights[0].team[0].lvl + '-' + fights.at(-1).team[2].lvl, ' equipo', best().map((i) => i + BY_ID[i].tier + Save.d.f[i].lvl + '+' + Save.d.f[i].promo).join(' '), Save.d.coins); };
  TOWERS.forEach((t) => lap('Torre ' + (t.n + 1), t.fights));
  CHALLENGE.diffs.forEach((d) => d.modules.forEach((m) => lap(d.name + ' ' + (m.m + 1), m.fights)));
}
for (const s of process.argv[3] ? [+process.argv[3]] : [.5, .85]) run(s);
