// Carga los scripts del juego (sin módulos) dentro de Node para probarlos.
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = (store = {}) => {
  const ctx = vm.createContext({ console, Math, Date, btoa, atob, escape, unescape, encodeURIComponent, decodeURIComponent, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } } });
  const src = ['data', 'save', 'combat'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8')).join('\n');
  return vm.runInContext(src + '\n;({RULES,FIGHTERS,BY_ID,POOL,FACTIONS,TOWERS,MIX,CHALLENGE,SURVIVOR,LEVEL_COST,reward,rng,Save,Fight,Fighter})', ctx);
};
