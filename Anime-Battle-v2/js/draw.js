// Dibujo de peleadores (esqueleto 2D por piezas), retratos y escenarios. Todo se genera por código: no hay imágenes externas.
'use strict';
const INK = '#1A1024';
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const BUILD = { s: [.94, .86], m: [1, 1], l: [1.05, 1.2], xl: [1.13, 1.45] }; // [alto, ancho]

// Ángulos: 0 = hacia abajo, positivo = hacia el frente. [hombro, codo] y [cadera, rodilla]
const P = (lean, aF, aB, lF, lB, o = {}) => ({ lean, aF, aB, lF, lB, head: 0, up: 0, rot: 0, ...o });
const POSES = {
  gi: P(.1, [.55, 1.7], [1.25, .75], [.5, -.55], [-.45, -.35]), box: P(.16, [.8, 1.95], [1.3, 1.0], [.4, -.55], [-.4, -.4]), sword: P(.08, [.7, .9], [1.0, .5], [.5, -.5], [-.5, -.3]),
  brawl: P(.22, [.95, 1.1], [-.35, 1.4], [.65, -.8], [-.5, -.5]), loose: P(-.02, [.12, .35], [-.12, .3], [.16, -.1], [-.18, -.06]), float: P(.04, [.5, .5], [-.4, .6], [.25, -.7], [-.05, -.9], { up: 26 }),
  jab: P(.3, [1.5, .1], [.2, 2.1], [.75, -.6], [-.7, -.15]), cross: P(.42, [.5, 2.1], [1.55, .06], [.8, -.7], [-.8, -.1]), kick: P(-.35, [.3, 1.6], [-.5, 1.2], [1.65, -.08], [-.12, -.1]), hook: P(.25, [1.9, .9], [.1, 2], [.7, -.7], [-.7, -.2]),
  wind: P(-.22, [-.7, 1.5], [.9, 1.3], [.45, -.6], [-.5, -.5]), smash: P(.5, [1.35, .15], [-.6, .9], [.95, -.85], [-.85, -.1]), upper: P(-.12, [2.7, .2], [-.2, 1.5], [.5, -.3], [-.4, -.1], { up: 14 }),
  slashUp: P(-.2, [2.5, .3], [.3, 1.2], [.5, -.5], [-.6, -.3]), slash: P(.45, [1.1, .1], [-.5, .9], [.95, -.85], [-.8, -.1]),
  block: P(-.06, [1.15, 1.75], [1.0, 1.95], [.45, -.75], [-.4, -.55], { head: .12 }), hurt: P(-.4, [.4, .7], [-.5, .6], [.45, -.7], [-.25, -.4], { head: -.35 }), down: P(-.2, [-.8, -.4], [-1.2, -.3], [.6, -.5], [.3, -.3], { rot: -1.35, up: 10 }),
  cast: P(-.1, [2.2, .6], [-1.8, -.4], [.4, -.4], [-.45, -.3]), beam: P(.3, [1.5, .05], [1.42, .12], [.8, -.75], [-.8, -.1]), dash: P(.65, [-.6, .8], [-.9, .7], [1.1, -1.2], [-.9, -.5]), jump: P(.2, [2.5, .3], [2.2, .5], [.9, -1.5], [.2, -1.3], { up: 95 }), win: P(-.08, [2.85, .15], [-.35, 1.7], [.2, -.1], [-.25, -.05]),
};
const lerpPose = (a, b, k) => { const l = (x, y) => x + (y - x) * k, o = { lean: l(a.lean, b.lean), head: l(a.head, b.head), up: l(a.up, b.up), rot: l(a.rot, b.rot) }; for (const p of ['aF', 'aB', 'lF', 'lB']) o[p] = [l(a[p][0], b[p][0]), l(a[p][1], b[p][1])]; return o; };

/** Segmentos con grosor variable: primero la tinta, luego el color y una sombra lateral. */
function tube(c, pts, col, ow = 4.5) {
  const path = (grow, dx = 0) => { for (let i = 0; i < pts.length - 1; i++) { const [x1, y1, r1] = pts[i], [x2, y2, r2] = pts[i + 1], a = Math.atan2(y2 - y1, x2 - x1); c.beginPath(); c.arc(x1 + dx, y1, Math.max(.5, r1 + grow), a + Math.PI / 2, a - Math.PI / 2); c.arc(x2 + dx, y2, Math.max(.5, r2 + grow), a - Math.PI / 2, a + Math.PI / 2); c.closePath(); c.fill(); } };
  c.fillStyle = INK; path(ow / 2); c.fillStyle = shade(col, -.28); path(-ow / 4); c.fillStyle = col; const s = pts.map(([x, y, r]) => [x + r * .22, y - r * .1, r * .76]); const keep = pts; pts = s; path(-ow / 4); pts = keep;
}
function poly(c, pts, col, ow = 4.5, smooth) {
  c.beginPath(); if (smooth) { const n = pts.length; c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2); pts.forEach((p, i) => { const q = pts[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }); } else pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath();
  c.fillStyle = col; c.fill(); if (ow) { c.strokeStyle = INK; c.lineWidth = ow * .7; c.lineJoin = 'round'; c.stroke(); }
}
const line = (c, pts, col, w) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
const disc = (c, x, y, r, col, ow = 0) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); if (ow) { c.strokeStyle = INK; c.lineWidth = ow; c.stroke(); } };

// Cabello. Coordenadas con la cabeza en (0,0), radio 20 y la cara hacia +x. `b` se dibuja detrás de la cabeza y `f` delante.
const cap = [[-21, 6], [-24, -8], [-15, -24], [3, -28], [19, -19], [21, -7], [12, -12], [-3, -11], [-9, -2], [-13, 8]];
const HAIR = {
  calvo: {}, rapado: { f: [[-20, 2], [-21, -10], [-12, -21], [4, -23], [17, -15], [18, -9], [2, -13], [-10, -8], [-14, 3]] }, corto: { f: [[-22, 7], [-25, -9], [-14, -25], [4, -28], [20, -18], [19, -7], [11, -12], [5, -8], [-3, -12], [-9, -3], [-14, 9]] },
  trenza: { f: cap, tail: [[-16, -12, 8], [-32, 2, 8], [-38, 22, 7], [-36, 44, 6], [-40, 62, 3]] }, coleta: { f: cap, tail: [[-18, 2, 6], [-30, 16, 6], [-32, 40, 3]] }, coletaLarga: { f: [[-20, 2], [-21, -10], [-12, -22], [6, -23], [14, -17], [-2, -13], [-12, -4]], tail: [[-18, -6, 5], [-32, 8, 6], [-34, 36, 5], [-40, 66, 2]] },
  cresta: { f: [[-19, 8], [-30, -4], [-24, -14], [-32, -28], [-16, -30], [-14, -46], [0, -34], [12, -42], [13, -27], [20, -16], [8, -14], [-8, -6]] }, mecha: { f: [[-6, -18], [-14, -32], [-2, -30], [2, -44], [10, -28], [16, -30], [10, -17]] },
  cuernos: { f: [[-14, -14], [-34, -24], [-38, -44], [-26, -34], [-8, -22]], f2: [[4, -19], [16, -30], [34, -34], [24, -22], [12, -13]] }, revuelto: { f: [[-20, 9], [-32, 6], [-26, -6], [-36, -14], [-24, -20], [-26, -34], [-10, -28], [0, -40], [8, -28], [24, -30], [20, -16], [26, -6], [12, -10], [4, -5], [-4, -11], [-12, 2]] },
  lacioLargo: { b: [[-20, -16], [-34, 10], [-34, 48], [-24, 60], [-10, 54], [-2, 20], [2, -10]], f: [[-21, 12], [-24, -10], [-13, -25], [6, -28], [21, -16], [21, 6], [14, -8], [0, -14], [-10, 0], [-13, 16]] }, lacioCorto: { f: [[-22, 12], [-25, -8], [-14, -26], [6, -28], [22, -16], [22, 1], [14, -7], [9, -3], [2, -11], [-10, -2], [-14, 13]] },
  copete: { f: [[-20, 6], [-24, -12], [-16, -26], [0, -34], [22, -40], [32, -28], [22, -14], [8, -12], [-8, -8], [-13, 5]] }, bob: { b: [[-22, -12], [-30, 10], [-22, 24], [-6, 20], [0, 0]], f: [[-23, 18], [-26, -8], [-14, -26], [6, -28], [22, -15], [20, -5], [6, -11], [-8, -5], [-12, 18]] },
  picosCortos: { f: [[-19, 10], [-30, 2], [-24, -8], [-32, -20], [-19, -22], [-18, -36], [-4, -28], [8, -38], [12, -25], [26, -24], [20, -8], [12, -13], [2, -9], [-10, -2]] }, picosAtras: { f: [[-18, 8], [-34, 6], [-27, -4], [-42, -12], [-27, -16], [-36, -32], [-15, -26], [-4, -34], [6, -25], [20, -16], [14, -14], [-4, -12], [-12, -2]] },
  peinadoAtras: { f: [[-20, 10], [-30, 0], [-28, -14], [-14, -26], [6, -27], [19, -16], [17, -12], [0, -15], [-11, -4], [-14, 9]] }, rastas: { b: [[-14, -16], [-34, 4], [-40, 34], [-30, 28], [-28, 46], [-20, 30], [-14, 42], [-8, 14], [0, -8]], f: cap }, melena: { b: [[-10, -26], [-34, -26], [-46, -4], [-40, 10], [-46, 26], [-30, 24], [-22, 34], [-8, 18], [2, -6]], f: [[-18, 10], [-28, -8], [-26, -28], [-10, -32], [0, -42], [10, -30], [24, -28], [22, -12], [10, -14], [-6, -8]] },
  mullet: { b: [[-18, -8], [-32, 12], [-36, 30], [-22, 26], [-12, 30], [-4, 6]], f: [[-20, 8], [-26, -12], [-18, -28], [-4, -26], [2, -36], [10, -26], [22, -24], [20, -9], [6, -13], [-10, -4]] }, afro: { b: [[-10, -40], [-34, -34], [-42, -10], [-32, 10], [-12, 12], [6, -4], [26, -18], [22, -36], [8, -44]], f: [[-20, 6], [-28, -10], [-20, -28], [2, -34], [22, -26], [22, -10], [6, -13], [-10, -4]], round: 1 },
  ondas: { f: [[-22, 10], [-28, -4], [-24, -18], [-12, -29], [2, -30], [8, -36], [16, -28], [27, -20], [24, -6], [14, -13], [2, -11], [-9, 0], [-14, 12]], round: 1 }, ondasLargas: { b: [[-16, -18], [-36, -2], [-32, 16], [-42, 34], [-32, 52], [-18, 46], [-14, 30], [-2, 14], [2, -8]], f: [[-22, 16], [-28, -4], [-20, -24], [2, -31], [20, -22], [25, -6], [15, -12], [0, -13], [-9, 0], [-13, 18]], round: 1 },
  erizado: { f: [[-18, 10], [-34, 0], [-25, -8], [-38, -24], [-21, -22], [-22, -42], [-7, -29], [3, -46], [10, -29], [26, -34], [21, -15], [24, -4], [10, -11], [0, -6], [-10, -2]] }, chongo: { b: [[-20, -14], [-26, -34], [-10, -42], [2, -34], [0, -20]], f: cap, round: 1 },
  oficinista: { f: [[-20, 8], [-23, -8], [-14, -23], [4, -26], [19, -17], [18, -11], [-6, -17], [-12, -4], [-14, 7]] }, orejasLobo: { b: [[-20, -10], [-38, 0], [-34, 14], [-24, 10], [-22, 26], [-8, 12], [0, -6]], f: [[-20, 8], [-28, -8], [-24, -22], [-26, -46], [-8, -30], [4, -28], [12, -46], [18, -24], [22, -10], [8, -13], [-8, -5]] },
  // Siluetas de los personajes de referencia
  palmera: { f: [[-16, 10], [-30, 13], [-24, 2], [-45, 1], [-30, -10], [-51, -20], [-29, -24], [-41, -45], [-14, -34], [-5, -55], [6, -34], [23, -47], [19, -29], [36, -26], [21, -16], [26, -3], [14, -10], [9, -1], [3, -11], [-5, -1], [-9, -8], [-13, 4]] },
  heredero: { f: [[-17, 8], [-27, 2], [-23, -8], [-33, -20], [-22, -24], [-24, -42], [-10, -34], [-2, -50], [7, -34], [20, -42], [19, -28], [29, -22], [21, -15], [17, -17], [15, -3], [10, -15], [2, -18], [-6, -12], [-12, 2]] },
  llama: { f: [[-16, 8], [-27, -3], [-23, -14], [-35, -30], [-23, -33], [-27, -54], [-11, -48], [-2, -72], [7, -50], [20, -58], [17, -38], [23, -28], [17, -18], [9, -21], [3, -11], [-4, -19], [-9, -6], [-13, 4]] },
  turbante: { f: [[-21, 0], [-29, -12], [-24, -30], [-6, -41], [14, -38], [25, -24], [23, -9], [4, -13], [-12, -8]], round: 1 }, domo: { f: [[-19, 2], [-25, -14], [-14, -31], [5, -33], [20, -22], [19, -11], [6, -16], [-9, -10]], round: 1 },
  puntas: { f: [[-15, 8], [-24, 10], [-22, 0], [-38, 4], [-27, -8], [-43, -18], [-26, -21], [-34, -40], [-14, -32], [-8, -50], [4, -34], [17, -48], [18, -31], [35, -33], [23, -16], [8, -15], [-8, -12], [-12, -2]] },
  cuervo: { f: [[-13, 18], [-19, 5], [-36, 7], [-27, -5], [-49, -15], [-29, -18], [-43, -38], [-17, -30], [0, -34], [16, -29], [24, -14], [24, 12], [18, 0], [13, -13], [6, -18], [1, -9], [-3, 3], [-6, 16], [-10, 5]] },
  plata: { f: [[-16, 6], [-26, -4], [-25, -18], [-37, -34], [-22, -35], [-28, -56], [-9, -45], [-6, -64], [8, -46], [22, -56], [19, -37], [33, -34], [24, -18], [4, -14], [-10, -10]] },
  coletaBaja: { f: [[-18, 8], [-24, -10], [-14, -27], [4, -30], [20, -21], [26, -4], [23, 16], [18, 2], [13, -13], [5, -18], [0, -8], [-3, 12], [-8, 19], [-10, 2], [-14, 8]], tail: [[-18, 4, 6], [-29, 20, 5], [-32, 46, 5], [-36, 66, 2]] },
  brocha: { f: [[-16, 10], [-30, 9], [-23, -1], [-38, -9], [-26, -16], [-36, -33], [-18, -29], [-15, -46], [-2, -33], [9, -47], [14, -31], [30, -35], [23, -19], [32, -9], [19, -10], [15, -1], [9, -12], [3, -2], [-3, -11], [-9, 0], [-12, -2]] },
  mechon: { f: [[-16, 10], [-32, 11], [-26, 1], [-38, -7], [-28, -15], [-21, -29], [-2, -34], [14, -29], [18, -17], [6, -20], [-8, -12], [-13, 0]], f2: [[7, -29], [18, -20], [16, 1], [12, -13], [4, -22]] },
  flequillo: { b: [[-18, -10], [-32, 4], [-38, 18], [-25, 17], [-21, 26], [-8, 18], [0, 0]], f: [[-18, 14], [-24, -10], [-14, -28], [4, -31], [20, -21], [24, -1], [18, -7], [14, -15], [11, -14], [12, 1], [6, 9], [5, -6], [0, -14], [-6, -4], [-10, 14]] },
  colaPicos: { b: [[-10, -22], [-24, -50], [-32, -33], [-53, -42], [-44, -22], [-66, -14], [-45, -4], [-57, 16], [-31, 3], [-15, -6]], f: [[-18, 5], [-22, -12], [-10, -27], [6, -28], [18, -19], [4, -20], [-8, -12], [-12, 2]] },
  leon: { b: [[-2, -28], [-12, -56], [-24, -39], [-43, -54], [-41, -32], [-64, -30], [-48, -12], [-65, 5], [-43, 7], [-50, 27], [-26, 20], [-8, 12]], f: [[-17, 10], [-26, -8], [-20, -28], [-7, -34], [6, -50], [10, -33], [25, -35], [19, -18], [7, -21], [-4, -14], [-10, -1]] },
  alborotado: { f: [[-17, 9], [-28, 1], [-24, -9], [-34, -21], [-19, -24], [-15, -38], [-2, -30], [9, -40], [13, -28], [27, -28], [22, -15], [26, -4], [14, -11], [9, -3], [2, -13], [-4, -4], [-9, -9], [-13, 4]] },
  regente: { f: [[-18, 7], [-28, -4], [-30, -24], [-24, -42], [-6, -44], [6, -54], [24, -53], [32, -42], [29, -29], [19, -20], [7, -20], [-6, -13], [-12, 3]] },
  erizoCorto: { f: [[-17, 7], [-28, 1], [-23, -8], [-33, -18], [-21, -22], [-24, -36], [-10, -30], [-3, -42], [6, -31], [18, -39], [19, -27], [30, -23], [20, -14], [10, -18], [-5, -13], [-12, 2]] },
  erizoAlto: { f: [[-17, 9], [-33, 8], [-24, -3], [-41, -13], [-25, -20], [-36, -40], [-16, -34], [-13, -54], [0, -36], [13, -53], [15, -34], [33, -40], [23, -18], [14, -11], [8, -18], [-6, -11], [-12, 2]] },
  albo: { f: [[-16, 0], [-27, -5], [-25, -18], [-38, -32], [-23, -36], [-25, -56], [-8, -46], [0, -66], [10, -47], [26, -58], [23, -38], [38, -32], [23, -17], [18, -9], [-10, -9]] },
  // `f` es el rapado de abajo (tercer color del cabello) y `f2` la parte de arriba
  dosTonos: { f: [[-18, 7], [-22, -10], [-12, -23], [12, -22], [-5, -9], [-12, 5]], f2: [[-20, -9], [-32, -20], [-20, -26], [-22, -42], [-6, -34], [4, -47], [11, -33], [27, -38], [21, -22], [27, -11], [13, -15], [5, -10], [-5, -16]] },
  dosTonosAtras: { f: [[-18, 7], [-22, -10], [-12, -23], [12, -22], [-5, -9], [-12, 5]], f2: [[-18, -6], [-36, -8], [-26, -17], [-46, -28], [-24, -29], [-33, -48], [-9, -37], [-3, -53], [8, -36], [23, -40], [19, -22], [10, -20], [-4, -15]] },
  erizoMar: { f: [[-16, 11], [-35, 13], [-25, -1], [-50, -8], [-29, -18], [-46, -40], [-21, -33], [-18, -60], [-2, -37], [12, -58], [15, -34], [38, -41], [25, -19], [37, -4], [20, -8], [13, 3], [8, -10], [1, 0], [-4, -10], [-10, 3]] },
  lobo: { f: [[-17, 9], [-32, 6], [-25, -7], [-39, -17], [-28, -24], [-40, -64], [-12, -36], [2, -33], [15, -65], [20, -33], [27, -17], [18, -18], [11, -9], [4, -18], [-5, -7], [-12, 2]] },
  mechas: { f: [[-17, 7], [-30, 2], [-24, -9], [-37, -21], [-22, -26], [-25, -43], [-7, -34], [6, -46], [12, -33], [31, -37], [23, -20], [31, -8], [19, -11], [13, 0], [7, -13], [-3, -4], [-9, -10], [-13, 3]] },
  rizosAfuera: { b: [[-10, -24], [-34, -24], [-40, -4], [-56, -20], [-68, -2], [-56, 20], [-36, 18], [-46, 32], [-28, 42], [-10, 30], [-2, -2]], f: [[-20, 12], [-29, -8], [-20, -28], [2, -36], [20, -30], [36, -20], [40, -4], [28, 0], [24, -12], [10, -17], [2, -9], [-8, -3], [-12, 14]], round: 1 },
  undercut: { f: [[-16, -12], [-20, -24], [-6, -34], [16, -36], [28, -26], [20, -14], [4, -14]] }, casco: { f: [[-24, 6], [-28, -10], [-20, -28], [2, -36], [22, -26], [28, -9], [26, -6], [-6, -8], [-14, 8]], round: 1 },
};

function drawHead(c, f, x, y, tilt, mood) {
  const L = f.look, H = HAIR[L.hair[0]], hc = L.hair[1], acc = L.acc, has = (k) => acc.find((a) => a.split(':')[0] === k), colOf = (k) => (has(k) || '').split(':')[1];
  c.save(); c.translate(x, y); c.rotate(tilt);
  if (has('placa') || has('banda')) { const g = colOf('placa') || colOf('banda'); poly(c, [[-16, -13], [-38, -6], [-46, 6], [-36, 4], [-17, -6]], shade(g, -.2), 3); }
  if (H.tail) { if (has('trenzada')) for (let i = 0; i < 9; i++) { const q = i / 8; disc(c, -19 - Math.sin(q * 2) * 17, -8 + q * 82, 8 - q * 3.5, i % 2 ? hc : shade(hc, .16), 3); } else tube(c, H.tail, hc, 4); } if (H.b) poly(c, H.b, shade(hc, -.2), 4.5, H.round);
  // Cara
  const face = new Path2D('M-17 -10 Q-15 -22 2 -22 Q19 -21 19 -4 Q20 8 12 18 Q7 23 1 19 Q-15 11 -17 -10 Z'); c.fillStyle = L.sk; c.fill(face); c.save(); c.clip(face); c.fillStyle = shade(L.sk, -.22); c.beginPath(); c.moveTo(-20, -25); c.lineTo(-7, -25); c.quadraticCurveTo(-9, 6, 3, 24); c.lineTo(-20, 24); c.fill(); c.restore(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(face);
  disc(c, -11, 2, 4.5, shade(L.sk, -.1), 2);
  if (has('grietas')) { const g = colOf('grietas'); line(c, [[8, -16], [10, -9], [7, -4]], g, 2); line(c, [[2, 14], [5, 8], [2, 4]], g, 2); line(c, [[16, 10], [13, 5]], g, 2); }
  if (has('ojeras')) { line(c, [[1, 5], [5, 7], [8, 5]], '#8B5A5A', 2); line(c, [[13, 5], [16, 6]], '#8B5A5A', 2); }
  // Ojos y boca
  const hurt = mood === 'hurt', eye = (ex, w) => {
    if (hurt) { line(c, [[ex - w, -4], [ex + w - 1, -1], [ex - w, 2]], INK, 2.2); return; }
    if (has('ojosSimples')) { c.beginPath(); c.ellipse(ex, 0, w, 5, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); disc(c, ex + 1, 0, 1.3, INK); return; }
    const u = f.look.f ? 6 : 4.6; c.beginPath(); c.moveTo(ex - w, -u + .6); c.lineTo(ex + w, -u + 1.8); c.lineTo(ex + w - .8, 4.6); c.lineTo(ex - w + 1.2, 4.4); c.closePath(); c.fillStyle = has('escleraNegra') ? INK : '#fff'; c.fill();
    c.save(); c.clip(); c.beginPath(); c.ellipse(ex + 1, 0, 2.9, u - .2, 0, 0, 7); c.fillStyle = L.iris || shade(L.au, -.45); c.fill(); if (!has('escleraNegra')) disc(c, ex + 1.3, .4, 1.4, INK); disc(c, ex + .2, -1.8, 1, '#fff'); c.restore(); line(c, [[ex - w - .4, -u + .4], [ex + w + .4, -u + 1.8]], INK, 2.6);
  };
  if (!has('visor')) { eye(4, 4.2); if (!has('parche')) eye(14, 3); const bc = L.brow || shade(hc, -.35), bw = has('cejas') ? 5 : f.look.f ? 2 : 3, flat = f.look.f || has('ojosSimples'); if (!has('sinCejas')) { line(c, flat ? [[-1, -9.5], [7, -10]] : [[-2, -11], [8, -7.4]], bc, bw); line(c, flat ? [[12, -10], [17, -9.5]] : [[12, -7.4], [17, -10]], bc, bw); } }
  if (!has('sinNariz')) line(c, [[11, 3], [13, 8.4], [10, 9]], shade(L.sk, -.45), 1.8);
  if (mood === 'yell' || hurt) { c.beginPath(); c.ellipse(9, 14, 4, hurt ? 2.6 : 3.8, 0, 0, 7); c.fillStyle = '#5A1420'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); } else if (has('sonrisa')) { poly(c, [[1, 10], [9, 13], [17, 9], [14, 17], [6, 17.5]], '#fff', 2.4); line(c, [[3, 13.6], [15, 13.4]], INK, 1.2); } else line(c, mood === 'win' && !has('ojosSimples') ? [[5, 12], [9, 14.5], [14, 11.5]] : [[6, 13.5], [13, 12.8]], INK, 2);
  // Rasgos
  if (has('terceraVista')) { c.save(); c.translate(9, -13); c.scale(.7, .7); disc(c, 0, 0, 4, '#fff', 2); disc(c, 0, 0, 2, colOf('grietas') || '#C2123A'); c.restore(); } if (has('cicatrizOjo')) line(c, [[1, -12], [5, 8]], '#8C3B32', 2.4); if (has('cicatrices')) line(c, [[-4, 8], [3, 11]], '#7A3326', 2.2); if (has('marcas')) { const g = colOf('marcas'); line(c, [[-4, 7], [2, 9]], g, 2.6); line(c, [[-3, 12], [3, 13]], g, 2.6); }
  if (has('bigotesGato')) for (const y of [6, 10, 14]) line(c, [[-8, y - 1], [0, y + (y - 10) * .2]], '#6B3A22', 1.9);
  if (has('puntosFrente')) for (const [x, y] of [[6, -18], [12, -17], [9, -13.5]]) disc(c, x, y, 1.7, colOf('puntosFrente'));
  if (has('ojosDobles')) { line(c, [[0, 7], [7, 8.4]], INK, 3.4); disc(c, 4, 7.6, 1.3, '#FF4A5E'); line(c, [[13, 8], [17, 7]], INK, 3); }
  if (has('tribal')) { const g = colOf('tribal'); poly(c, [[-3, -13], [8, -10], [3, -17], [-6, -19]], g, 0); poly(c, [[12, -10], [18, -13], [14, -18]], g, 0); }
  if (has('marcaOjo')) { line(c, [[0, 7.6], [7, 8.6]], '#8A3A34', 2); line(c, [[13, 8.4], [16, 7.6]], '#8A3A34', 2); }
  if (has('curita')) { c.save(); c.translate(1, 9); c.rotate(-.3); c.fillStyle = '#F7E3C0'; c.strokeStyle = INK; c.lineWidth = 1.4; c.fillRect(-6, -2.5, 12, 5); c.strokeRect(-6, -2.5, 12, 5); c.restore(); }
  if (has('bigote')) poly(c, [[3, 11], [9, 8], [16, 10], [14, 12.5], [9, 11], [5, 13.5]], shade(hc, -.1), 2); if (has('bigoteLargo')) { line(c, [[7, 11], [3, 15], [2, 28]], INK, 2.4); line(c, [[13, 11], [16, 15], [16, 27]], INK, 2.4); }
  if (has('barba')) poly(c, [[-3, 12], [3, 17], [8, 16], [14, 15], [10, 25], [2, 23]], hc, 2); if (has('barbaBlanca')) poly(c, [[-9, 6], [-2, 10], [5, 9], [14, 10], [16, 17], [9, 33], [-2, 26]], '#E9E5DC', 3);
  if (has('mascaraBoca')) poly(c, [[-13, 4], [6, 5], [19, 3], [14, 17], [4, 22], [-6, 14]], colOf('mascaraBoca'), 2.6);
  if (H.f) poly(c, H.f, L.hair[2] || hc, 4.5, H.round); if (H.f2) poly(c, H.f2, hc, 4.5);
  if (has('brillo')) { c.save(); c.globalAlpha *= .85; c.beginPath(); c.ellipse(5, -17, 6, 2.4, -.15, 0, 7); c.fillStyle = '#fff'; c.fill(); c.restore(); }
  if (has('rizos')) for (const [x, y] of [[-30, -4], [-34, -18], [-26, -32], [-12, -40], [4, -42], [18, -34], [25, -21], [-18, -20], [-2, -26], [12, -22]]) { disc(c, x, y, 8.5, hc, 2.6); c.beginPath(); c.arc(x, y, 4, .5, 4.4); c.strokeStyle = shade(hc, -.35); c.lineWidth = 2; c.stroke(); }
  if (L.hair[0] === 'turbante') { const d = shade(hc, -.3); line(c, [[-23, -8], [0, -19], [23, -16]], d, 2.4); line(c, [[-25, -20], [-2, -28], [22, -26]], d, 2.4); }
  if (has('orejaPunta')) { poly(c, [[-5, 8], [-14, 9], [-36, -12], [-9, -4]], L.sk, 3.4); line(c, [[-10, 3], [-24, -5]], shade(L.sk, -.35), 2); }
  if (has('bucles')) for (const [x, y, r] of [[-47, 9, 6], [33, -9, 5], [-14, -20, 7]]) { c.beginPath(); c.arc(x, y, r, -2.6, 1.9); c.strokeStyle = shade(hc, -.4); c.lineWidth = 2.4; c.stroke(); }
  if (has('antenas')) { tube(c, [[7, -13, 2.4], [18, -28, 2], [30, -27, 2.8]], L.sk, 3); tube(c, [[14, -12, 2.4], [25, -21, 2], [36, -18, 2.8]], L.sk, 3); }
  if (has('cuernosHielo')) { poly(c, [[-17, -14], [-34, -28], [-30, -44], [-22, -30], [-7, -23]], '#F4FCFF', 3); poly(c, [[7, -24], [19, -32], [30, -48], [28, -26], [17, -15]], '#F4FCFF', 3); }
  if (has('horquillas')) { const g = colOf('horquillas'); for (const x of [-9, -1, 7]) tube(c, [[x - 2, -25, 3], [x, -14, 3]], g, 3); tube(c, [[-17, -4, 3.2], [-16, 12, 3.2]], g, 3); }
  if (has('banda')) poly(c, [[-21, -14], [0, -19], [20, -16], [20, -10], [0, -12], [-20, -6]], colOf('banda'), 2.8);
  if (has('placa')) { const low = has('placaOjo') ? 9 : 0; poly(c, [[-22, -14], [0, -18], [21, -17 + low * .3], [20, -8 + low], [0, -9], [-21, -5]], colOf('placa'), 2.8); poly(c, [[0, -17], [19, -16 + low * .3], [19, -9 + low], [1, -9.5]], '#D5DCE6', 2); for (const x of [5, 9.5, 14]) line(c, [[x + 1.5, -14.5 + low * .4], [x, -11.5 + low * .4]], '#5C6675', 1.8); }
  if (L.hair[0] === 'casco') { line(c, [[-8, -30], [-2, -10]], shade(hc, -.35), 3); line(c, [[8, -31], [12, -9]], shade(hc, -.35), 3); line(c, [[-10, 2], [0, 19]], INK, 2.4); }
  if (has('parche')) { line(c, [[-20, -10], [18, -6]], INK, 2.4); poly(c, [[9, -7], [19, -6], [18, 5], [11, 5]], INK, 1); } if (has('visor')) { poly(c, [[-14, -8], [21, -8], [20, 4], [-13, 3]], '#12122A', 3); line(c, [[-2, -3], [17, -3]], colOf('visor'), 3); }
  if (has('lentes')) { disc(c, 4, 0, 6, '#2B2B3Acc', 2); disc(c, 15, 0, 5, '#2B2B3Acc', 2); line(c, [[-12, -2], [-2, -1]], INK, 2); } if (has('monoculo')) { c.beginPath(); c.arc(4.5, 0, 7, 0, 7); c.strokeStyle = '#D9B44A'; c.lineWidth = 2.4; c.stroke(); line(c, [[0, 6], [-4, 20]], '#D9B44A', 1.6); }
  if (has('mediaMascara')) { poly(c, [[-20, -30], [-5, -32], [0, -20], [-5, -13], [-9, -2], [-21, -8]], '#F3EFE4', 2.6); disc(c, -9, -19, 3.4, INK); line(c, [[-17, -26], [-13, -12]], L.au, 2.6); } if (has('visorUnOjo')) { line(c, [[-14, 0], [2, -1]], '#343B47', 4); disc(c, 4, 0, 6, '#343B47', 2); disc(c, 5, 0, 3, L.au); }
  if (has('goggles')) { line(c, [[-22, -12], [24, -12]], INK, 7); disc(c, 6, -13, 6.5, '#FFD98A', 2.6); disc(c, 18, -12, 5, '#FFD98A', 2.6); } if (has('coronaHielo')) for (const [i, h] of [[-14, 18], [-5, 28], [5, 34], [14, 24]]) poly(c, [[i - 5, -17], [i + 1, -17 - h], [i + 6, -17]], '#BFF0FF', 3);
  if (has('flor')) for (let i = 0; i < 5; i++) disc(c, -14 + Math.cos(i * 1.26) * 5, -14 + Math.sin(i * 1.26) * 5, 4, '#FFE27A', 1.4); if (has('aretes')) disc(c, -11, 9, 2.6, L.au, 1.4); if (has('colmillos')) { poly(c, [[6, 13], [8.5, 13], [7.4, 17]], '#fff', 1); poly(c, [[11, 13], [13, 13], [12, 16]], '#fff', 1); }
  c.restore();
}

function drawWeapon(c, w, x, y, a, au) { // a: dirección de la hoja
  c.save(); c.translate(x, y); c.rotate(a);
  if (w === 'sable' || w === 'espada') { line(c, [[-14, 0], [6, 0]], INK, 8); line(c, [[-14, 0], [6, 0]], '#6B4A7E', 4.5); poly(c, w === 'sable' ? [[8, -4], [60, -11], [92, -22], [66, -1], [8, 4]] : [[8, -4], [84, -4], [94, 0], [84, 4], [8, 4]], '#EAF1F8', 3.5); poly(c, [[5, -9], [10, -9], [10, 9], [5, 9]], '#D9B44A', 2.5); }
  if (w === 'mandoble') { line(c, [[-24, 0], [6, 0]], INK, 9); line(c, [[-24, 0], [6, 0]], '#D9D4E8', 5); poly(c, [[8, -7], [22, -15], [104, -13], [122, 6], [22, 12], [8, 7]], '#2A3158', 4); line(c, [[24, 7], [114, 4]], '#AFC0FF', 4); disc(c, 30, -2, 4, INK); }
  if (w === 'martillo') { line(c, [[-10, 0], [44, 0]], INK, 9); line(c, [[-10, 0], [44, 0]], '#B9793E', 5); poly(c, [[36, -20], [56, -20], [56, 18], [36, 18]], '#9AA3B2', 4); }
  if (w === 'cadena') { line(c, [[-14, 0], [6, 0]], INK, 8); for (let i = 0; i < 6; i++) { const q = 10 + i * 15, z = Math.sin(i * .9) * 5; poly(c, [[q, z - 7], [q + 13, z - 4], [q + 16, z + 1], [q + 4, z + 6]], i % 2 ? '#E8D9C0' : '#C8452E', 2.8); } }
  c.restore();
}

/** Dibuja al peleador con los pies en (0,0) mirando a +x. o: {pose, t, mood, tint, aura} */
function drawFighter(c, f, o) {
  const L = f.look, p = o.pose, [bh, bw] = BUILD[L.b], fw = L.f ? .84 : 1, t = o.t || 0, has = (k) => L.acc.find((a) => a.split(':')[0] === k), colOf = (k) => (has(k) || '').split(':')[1];
  const D = (a, l) => [Math.sin(a) * l, Math.cos(a) * l], br = Math.sin(t * 2.4) * 1.6, UL = 47, LL = 46, UA = 32, FA = 30;
  const leg = ([a, k], hx) => { const [kx, ky] = D(a, UL), [fx, fy] = D(a + k, LL); return { hx, k: [hx + kx, ky], f: [hx + kx + fx, ky + fy] }; };
  const lF = leg(p.lF, 7), lB = leg(p.lB, -7), hipY = -Math.max(lF.f[1], lB.f[1]) - 7;
  c.save(); c.scale(bh, bh); c.translate(0, -p.up + (p.up > 20 && p.up < 40 ? Math.sin(t * 2) * 5 : 0)); if (p.rot) { c.translate(0, -16 * Math.abs(p.rot)); c.rotate(p.rot); }
  const [sx, sy] = [Math.sin(p.lean) * 58, hipY - Math.cos(p.lean) * 58 + br], Y = (q) => [q[0], q[1] + hipY];
  const arm = ([a, e], ox) => { const x = sx + ox, y = sy + 6, [ex, ey] = D(a, UA), [hx, hy] = D(a + e, FA); return { s: [x, y], e: [x + ex, y + ey], h: [x + ex + hx, y + ey + hy], a: a + e }; };
  const aF = arm(p.aF, 13 * bw * fw), aB = arm(p.aB, -13 * bw * fw), [top, tc, tc2] = L.top, bare = top === 'desnudo', sleeve = L.sleeveless ? 0 : L.suit ? 1 : { gi: .7, chaleco: 0, armadura: .5, tunica: 1, abrigo: 1, saco: 1, chamarra: 1, sudadera: 1, camisa: 1, 'ceñido': 0, robot: 1, desnudo: 0, dogi: .5, uniforme: 1, manto: 1, vestido: 1, escarcha: 0, camiseta: .55, mallon: 1 }[top], suit = L.suit, armC = L.arm;
  // Capas y telas detrás
  if (has('cola')) { const s = Math.sin(t * 2) * 7; tube(c, [[-4, hipY, 11], [-32, hipY + 24, 9], [-62, hipY + 26 + s * .5, 7], [-86, hipY + 2 + s, 4]], colOf('cola')); }
  if (has('rueda')) { const x = sx - 20, y = sy + 26; for (const [w, k] of [[9, INK], [4, '#5B6472']]) { c.beginPath(); c.arc(x, y, 34, 0, 7); c.strokeStyle = k; c.lineWidth = w; c.stroke(); } for (let i = 0; i < 6; i++) line(c, [[x - Math.cos(i * .524) * 31, y - Math.sin(i * .524) * 31], [x + Math.cos(i * .524) * 31, y + Math.sin(i * .524) * 31]], '#D5DCE6', 1.8); disc(c, x, y, 5, colOf('rueda'), 2.4); }
  const cape = (col, len, torn) => { const s = Math.sin(t * 3) * 6 - p.lean * 30, e = sy + len; poly(c, torn ? [[sx - 6, sy - 6], [sx - 30, sy + 30], [sx - 44 + s, e], [sx - 34 + s, e - 16], [sx - 28 + s, e + 8], [sx - 18 + s, e - 12], [sx - 10 + s, e], [sx + 4, sy + 30]] : [[sx + 6, sy - 6], [sx - 22, sy + 20], [sx - 52 + s, e], [sx - 26 + s, e + 8], [sx - 6 + s, e - 2], [sx + 6, sy + 40]], col, 4.5); };
  if (has('capa')) cape(colOf('capa'), 130); if (has('capaCorta')) cape(colOf('capaCorta'), 78); if (has('capaRota')) cape(colOf('capaRota'), 104, 1); if (has('toalla')) cape(colOf('toalla'), 62); if (has('mantoRey')) cape(colOf('mantoRey'), 122);
  if (has('bufanda')) { const s = Math.sin(t * 5) * 8; tube(c, [[sx - 6, sy - 6, 7], [sx - 34, sy + 2 + s * .4, 7], [sx - 64, sy + 8 + s, 5]], colOf('bufanda'), 4); }
  // Un brazo
  const drawArm = (A, back) => {
    const k = bw * fw, sk = back ? shade2(armC || L.sk) : armC || L.sk, tcol = back ? shade2(suit || tc) : suit || tc; if (has('brazoEnergia') && !back) { c.save(); c.globalAlpha *= .85; c.shadowColor = L.au; c.shadowBlur = 16; line(c, [A.s, A.e, A.h], L.au, 11); line(c, [A.s, A.e, A.h], '#fff', 4); disc(c, ...A.h, 9, '#fff'); c.restore();
      const [x, y] = A.s, vx = (A.e[0] - x) / UA, vy = (A.e[1] - y) / UA, q = (l, u) => [x + vx * l - vy * u, y + vy * l + vx * u]; disc(c, x, y, 13 * k, tcol, 4); poly(c, [q(0, -13), q(17, -13), q(12, -6), q(21, -1), q(13, 5), q(18, 13), q(0, 13)], tcol, 4); disc(c, x, y, 11 * k, tcol); return; } // manga rota
    tube(c, [[...A.s, 11.5 * k], [...A.e, 8.5 * k], [...A.h, 7 * k]], sk);
    if (sleeve) { const m = sleeve === 1 ? [A.e[0] + (A.h[0] - A.e[0]) * .72, A.e[1] + (A.h[1] - A.e[1]) * .72] : [A.s[0] + (A.e[0] - A.s[0]) * sleeve, A.s[1] + (A.e[1] - A.s[1]) * sleeve]; const wide = top === 'manto' ? 2 : top === 'tunica' || top === 'gi' || (top === 'abrigo' && L.st !== 'float') ? 1.5 : 1.08; tube(c, sleeve === 1 ? [[...A.s, 13 * k], [...A.e, 10.5 * k], [...m, 8.5 * k * wide]] : [[...A.s, 13.5 * k], [...m, 11 * k * wide]], tcol); }
    if (has('mangas')) { const g = back ? shade2(colOf('mangas')) : colOf('mangas'); tube(c, [[...A.e, 9.5 * k], [...A.h, 8 * k]], g); }
    if (L.wraps && !sleeve) { const m = [A.e[0] + (A.h[0] - A.e[0]) * .45, A.e[1] + (A.h[1] - A.e[1]) * .45]; tube(c, [[...m, 8 * k], [...A.h, 7.6 * k]], back ? shade2(L.wraps) : L.wraps, 3.5); }
    if (armC) { disc(c, A.e[0], A.e[1], 9 * k, back ? shade2('#4A5160') : '#4A5160', 3); disc(c, A.e[0], A.e[1], 3.5, L.au); line(c, [[A.e[0] * .55 + A.h[0] * .45 - 5, A.e[1] * .55 + A.h[1] * .45 - 4], [A.e[0] * .55 + A.h[0] * .45 + 5, A.e[1] * .55 + A.h[1] * .45 + 4]], INK, 2.4); }
    if (has('guantes')) { const m = [A.e[0] + (A.h[0] - A.e[0]) * .3, A.e[1] + (A.h[1] - A.e[1]) * .3]; tube(c, [[...m, 9.6 * k], [...A.h, 8 * k]], back ? shade2(L.gl) : L.gl, 3.6); }
    if (has('alas')) { const g = back ? shade2(colOf('alas')) : colOf('alas'), [x, y] = A.s, d = back ? -1 : 1; poly(c, [[x - 15 * d, y - 13], [x + 8 * d, y - 17], [x + 33 * d * k, y - 6], [x + 17 * d * k, y + 9], [x - 12 * d, y + 7]], g, 4); }
    else if (has('hombreras') || (top === 'armadura' && !has('tactico'))) disc(c, A.s[0], A.s[1] - 3, 15 * k, back ? shade2(colOf('hombreras') || tc2) : colOf('hombreras') || tc2, 3.4);
    if (L.box) { disc(c, A.h[0] + 2, A.h[1], 14 * Math.min(1.15, k), back ? shade2(L.box) : L.box, 3.6); disc(c, A.h[0] + 5, A.h[1] - 5, 4, shade(L.box, .35)); } else { const g = L.gl || sk; tube(c, [[A.h[0], A.h[1], 8.2 * Math.min(1.25, k)], [A.h[0] + Math.sin(A.a) * 5, A.h[1] + Math.cos(A.a) * 5, 7.6 * Math.min(1.25, k)]], back && L.gl ? shade2(g) : g, 3.6); }
    if (has('garras')) for (const j of [-.35, 0, .35]) { const [gx, gy] = D(A.a + j, 22); line(c, [[A.h[0] + gx * .4, A.h[1] + gy * .4], [A.h[0] + gx, A.h[1] + gy]], INK, 5); line(c, [[A.h[0] + gx * .4, A.h[1] + gy * .4], [A.h[0] + gx, A.h[1] + gy]], '#fff', 2.4); }
  };
  const shade2 = (h) => (h[0] === '#' ? mixHex(h, -.3) : h);
  const drawLeg = (G, back) => {
    const [bt, bc, bc2] = L.bot, h = Y([G.hx, 0]), k = Y(G.k), ft = Y(G.f), w = (bw * .5 + .5) * (L.f ? .92 : 1), sk = back ? shade2(L.sk) : L.sk, col = back ? shade2(bc) : bc;
    if (bt === 'short' || bt === 'corto') { tube(c, [[...h, 14 * w], [...k, 10 * w], [...ft, 6.5 * w]], sk); const m = [h[0] + (k[0] - h[0]) * .72, h[1] + (k[1] - h[1]) * .72]; tube(c, [[...h, 17 * w], [...m, 16 * w]], col); if (bc2) line(c, [[h[0] + 3, h[1] + 6], [m[0] + 5, m[1] + 4]], bc2, 5); }
    else tube(c, bt === 'ancho' ? [[...h, 16 * w], [...k, 15 * w], [ft[0], ft[1] - 7, 12.5 * w]] : [[...h, 15 * w], [...k, 10.5 * w], [ft[0], ft[1] - 5, 7.5 * w]], col);
    if (has('vendasPierna') && bt !== 'ancho') tube(c, [[k[0] + (ft[0] - k[0]) * .45, k[1] + (ft[1] - k[1]) * .45, 8.4 * w], [ft[0], ft[1] - 3, 7.6 * w]], back ? shade2(colOf('vendasPierna')) : colOf('vendasPierna'), 3.4);
    if (has('rayas')) { const v = [k[0] - h[0], k[1] - h[1]]; for (const q of [.2, .42, .64]) { const x = h[0] + v[0] * q, y = h[1] + v[1] * q; poly(c, [[x + 15 * w, y - 3], [x - 2, y + 1], [x + 14 * w, y + 4]], colOf('rayas'), 0); poly(c, [[x - 15 * w, y + 5], [x - 2, y + 8], [x - 14 * w, y + 11]], colOf('rayas'), 0); } }
    if (has('rodilleras')) disc(c, k[0] + 4, k[1], 9, back ? '#B9B29C' : '#F7F3E3', 3); const fc = L.ft ? (back ? shade2(L.ft) : L.ft) : sk; if (L.ft && bt !== 'ancho') tube(c, [[k[0] + (ft[0] - k[0]) * .6, k[1] + (ft[1] - k[1]) * .6, 8.6 * w], [ft[0], ft[1] - 2, 8 * w]], fc); poly(c, [[ft[0] - 9 * w, ft[1] - 6], [ft[0] + 5, ft[1] - 8], [ft[0] + 20 * w, ft[1] + 1], [ft[0] + 19 * w, ft[1] + 7], [ft[0] - 9 * w, ft[1] + 7]], fc, 4.5);
  };
  if (has('sombras')) for (const [x, k] of [[-56, 1], [50, .8]]) { const q = Math.sin(t * 2 + x) * 2, m = (a, b) => [x + a * k, b * k + q * (b < -20)]; c.save(); c.globalAlpha *= .72; poly(c, [m(-24, 4), m(-20, -34), m(-15, -62), m(-6, -47), m(4, -47), m(9, -62), m(13, -42), m(30, -33), m(28, -25), m(14, -22), m(20, 4)], '#0D1722', 0); disc(c, ...m(8, -37), 2.6, L.au); c.restore(); }
  drawArm(aB, true); drawLeg(lB, true); drawLeg(lF, false);
  // Torso: cadera -> pecho
  const w1 = 15 * (bw * .4 + .6) * (L.f ? 1.02 : 1), w2 = 23 * bw * fw, hip = [0, hipY - 3], n = [Math.cos(p.lean), Math.sin(p.lean)], at = (u, v) => [hip[0] + (sx - hip[0]) * v + n[0] * u, hip[1] + (sy - hip[1]) * v + n[1] * u];
  const body = [at(-w1, -.04), at(-w1 * (L.f ? .82 : .98), .34), at(-w2, .82), at(-w2 * .8, 1.08), at(w2 * .75, 1.1), at(w2, .8), at(w1 * (L.f ? .82 : 1), .34), at(w1, -.04)];
  tube(c, [[sx + 1, sy + 4, 9 * (bw * .5 + .5)], [sx + 4 + p.lean * 10, sy - 12, 8 * (bw * .5 + .5)]], mixHex(L.sk, -.15));
  poly(c, body, bare ? L.sk : tc, 5); c.save(); c.beginPath(); body.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.clip();
  c.fillStyle = 'rgba(26,16,36,.26)'; c.beginPath(); [at(-40, -.1), at(-w1 * .3, -.1), at(-w1 * .35, .5), at(-w2 * .45, 1.1), at(-60, 1.1)].forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.fill();
  const fill = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(...at(...q)) : c.moveTo(...at(...q)))); c.fill(); };
  if (top === 'dogi') { fill([[-7, 1.14], [6, .52], [w2 * .72, 1.14]], tc2); line(c, [at(-9, 1.12), at(6, .5), at(10, -.1)], shade(tc, -.4), 3); line(c, [at(w2 * .74, 1.12), at(6, .5)], shade(tc, -.4), 3); if (has('emblema')) { disc(c, ...at(15, .62), 6, colOf('emblema'), 2); disc(c, ...at(15, .62), 2.4, tc); } }
  if (has('pechoAbierto')) { fill([[-8, 1.14], [5, .3], [w2 * .8, 1.14]], L.sk); line(c, [at(5, .96), at(5, .45)], shade(L.sk, -.35), 2); line(c, [at(-2, .72), at(5, .67), at(13, .74)], shade(L.sk, -.35), 2.2); line(c, [at(-8, 1.12), at(5, .3), at(w2 * .8, 1.12)], tc2, 5); }
  if (top === 'uniforme' || top === 'manto') { line(c, [at(8, 1.1), at(9, -.1)], shade(tc, -.45), 2.6); if (top === 'uniforme') for (const v of [.82, .55, .28]) disc(c, ...at(3, v), 2.9, tc2, 1.4); }
  if (top === 'camiseta') { line(c, [at(6, 1.1), at(7, -.1)], shade(tc, -.45), 2.4); for (const v of [.9, .68, .46, .24]) { line(c, [at(0, v), at(13, v)], tc2, 3.4); disc(c, ...at(6, v), 2.6, tc2, 1.2); } }
  if (top === 'escarcha') { fill([[-w2 - 4, 1.2], [-w2 - 4, .62], [4, .5], [w2 + 4, .64], [w2 + 4, 1.2]], tc2); line(c, [at(-w2, .62), at(4, .5), at(w2, .64)], INK, 3); line(c, [at(-w1, .3), at(4, .25), at(w1, .3)], shade(tc, -.3), 2.2); line(c, [at(-w1, .12), at(4, .07), at(w1, .12)], shade(tc, -.3), 2.2); }
  if (has('tahali')) line(c, [at(-w2 * .7, 1.12), at(w1 + 2, .1)], colOf('tahali'), 6); if (has('rayasTraje')) for (let u = -30; u < 34; u += 7) line(c, [at(u, 1.15), at(u * .8, -.1)], colOf('rayasTraje'), 1.1);
  if (has('nucleo')) { disc(c, ...at(7, .72), 8, INK); disc(c, ...at(7, .72), 5.6, L.au); disc(c, ...at(7, .72), 2.4, '#fff'); }
  if (bare || top === 'chaleco' || top === 'ceñido') { const mus = shade(bare ? L.sk : top === 'chaleco' ? L.sk : tc, -.35); if (top === 'chaleco') { c.fillStyle = L.sk; c.beginPath(); [at(-2, -.1), at(-3, 1.1), at(w2 * .6, 1.1), at(12, -.1)].forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.fill(); if (L.f) { c.fillStyle = tc2; c.fillRect(...at(-6, 1), 40, 44); } line(c, [at(-3, 1.1), at(-2, -.1)], tc2, 4); line(c, [at(w2 * .6, 1.1), at(12, -.1)], tc2, 4); } if (!L.f) { line(c, [at(-w2 * .5, .66), at(3, .6), at(w2 * .8, .68)], mus, 2.6); line(c, [at(4, .95), at(4, .08)], mus, 2.2); line(c, [at(-7, .42), at(13, .42)], mus, 1.8); line(c, [at(-7, .24), at(13, .24)], mus, 1.8); } }
  if ((top === 'gi' || top === 'tunica') && !has('pechoAbierto')) { line(c, [at(-9, 1.12), at(7, .55), at(9, -.1)], tc2, 7); line(c, [at(w2 * .7, 1.12), at(4, .5)], tc2, 7); } if (['abrigo', 'chamarra', 'saco'].includes(top)) { c.fillStyle = L.in || (top === 'abrigo' ? shade(tc, -.45) : tc2); c.beginPath(); [at(0, 1.12), at(3, -.1), at(11, -.1), at(w2 * .62, 1.12)].forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.fill(); line(c, [at(0, 1.12), at(3, -.1)], tc2, 3.5); line(c, [at(w2 * .62, 1.12), at(11, -.1)], tc2, 3.5); }
  if (has('tactico')) { line(c, [at(6, 1.1), at(7, -.1)], shade(tc, -.4), 2.6); for (const u of [-9, 13]) { const [x, y] = at(u, .72); c.fillStyle = tc2; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(x - 5, y - 7, 10, 15); c.strokeRect(x - 5, y - 7, 10, 15); } } else if (top === 'armadura') { line(c, [at(-w2, .5), at(4, .4), at(w2, .5)], tc2, 5); line(c, [at(-w1, .2), at(4, .12), at(w1, .2)], tc2, 5); disc(c, ...at(6, .74), 6, L.au, 2.4); } if (top === 'robot') { line(c, [at(-w2, .62), at(w2, .62)], INK, 2.6); line(c, [at(4, .6), at(4, -.1)], INK, 2.6); disc(c, ...at(6, .78), 8, L.au, 3); disc(c, ...at(6, .78), 3.5, '#fff'); } if (top === 'sudadera') { line(c, [at(-w2, 1), at(6, .82), at(w2, 1)], tc2, 7); line(c, [at(2, .8), at(1, .55)], '#fff', 2); line(c, [at(10, .8), at(11, .55)], '#fff', 2); } if (top === 'camisa') { line(c, [at(6, 1.1), at(6, 0)], shade(tc, -.25), 2); }
  if (bare && has('grietas')) { const g = colOf('grietas'); line(c, [at(-14, .9), at(-6, .7), at(-10, .5)], g, 3); line(c, [at(18, .9), at(12, .72), at(17, .56)], g, 3); } if (bare && has('marcas')) { const g = colOf('marcas'); line(c, [at(-w2, .86), at(-8, .78)], g, 4); line(c, [at(w2, .84), at(12, .76)], g, 4); line(c, [at(-w1, .4), at(-5, .36)], g, 4); } if (bare && has('cicatrices')) { line(c, [at(-8, .85), at(10, .55)], '#8C3B32', 2.6); line(c, [at(12, .35), at(2, .2)], '#8C3B32', 2.2); }
  c.restore();
  if (top === 'manto' || top === 'vestido' || has('falda')) { // tela que cubre las piernas y sigue su movimiento
    const short = has('falda'), e = short ? .85 : top === 'manto' ? 1.62 : 1.5, q = (G) => { const k = Y(G.k), g = Y(G.f), h = Y([G.hx, 0]); return e < 1 ? [h[0] + (k[0] - h[0]) * e, h[1] + (k[1] - h[1]) * e] : [k[0] + (g[0] - k[0]) * (e - 1), k[1] + (g[1] - k[1]) * (e - 1)]; }, A = q(lF), B = q(lB), s = Math.sin(t * 2.6) * 3, col = short ? colOf('falda') : tc, kF = Y(lF.k), kB = Y(lB.k);
    if (short) poly(c, [at(-w1 - 1, .08), at(w1 + 1, .08), [A[0] + 19, A[1]], [(A[0] + B[0]) / 2, Math.max(A[1], B[1]) + 5], [B[0] - 17 + s, B[1]]], col, 4.5);
    else if (top === 'vestido') { poly(c, [at(-w1 - 1, .08), at(w1 + 1, .08), [kF[0] - 1, kF[1] - 6], [A[0] - 4, A[1]], [B[0] - 12 + s, B[1] + 12], [kB[0] - 13, kB[1]]], col, 4.5); poly(c, [at(w1 * .2, .08), at(w1 + 1, .08), [kF[0] + 15, kF[1] - 10], [kF[0] + 8 + s, kF[1] + 14]], shade(col, .1), 4); }
    else poly(c, [at(-w1 - 2, .1), at(w1 + 2, .1), [kF[0] + 18, kF[1]], [A[0] + 21 + s, A[1]], [(A[0] + B[0]) / 2 + 3, Math.max(A[1], B[1]) + 6], [B[0] - 18 + s, B[1]], [kB[0] - 17, kB[1]]], col, 4.5);
    if (top === 'manto') { line(c, [at(9, .1), [(A[0] + B[0]) / 2 + 10 + s, Math.max(A[1], B[1]) + 2]], shade(col, -.45), 2.6); for (const [x, y, r] of [at(-9, .52), [kF[0] + 6, kF[1] - 4], [kB[0] - 3, kB[1] + 10]].map((v, i) => [...v, [8, 9.5, 8][i]])) { c.beginPath(); c.arc(x, y, r, .9, 5.4); c.arc(x + r * .55, y, r * .72, 4.9, 1.4, true); c.closePath(); c.fillStyle = tc2; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); } }
  }
  if (top === 'abrigo' || top === 'tunica') { const s = Math.sin(t * 2.6) * 3 - p.lean * 14; poly(c, [at(-w1 - 1, .06), at(w1 * .1, .06), [-4 + s, hipY + 46], [-24 + s * 1.6, hipY + 50]], shade(tc, -.12), 4); poly(c, [at(w1 * .35, .06), at(w1 + 1, .06), [24 + s, hipY + 40], [11 + s, hipY + 46]], tc, 4); }
  if (has('cuerda')) { const g = colOf('cuerda'), y = hipY; tube(c, [[...at(-w1 + 2, .04), 6], [...at(w1 - 2, .04), 6]], g, 3.6); for (let i = -2; i < 3; i++) line(c, [at(i * 6 - 2, -.02), at(i * 6 + 2, .1)], shade(g, -.35), 2); poly(c, [at(-w1, .06), [-w1 - 22, y - 16], [-w1 - 24, y + 4]], g, 3); poly(c, [at(-w1, .02), [-w1 - 12, y + 26], [-w1 - 24, y + 14]], g, 3); }
  if (has('hebilla')) { tube(c, [[...at(-w1 + 3, .02), 5], [...at(w1 - 3, .02), 5]], '#2A2230', 3.4); disc(c, ...at(6, .02), 6.5, colOf('hebilla'), 2.6); }
  if (has('corbata')) poly(c, [at(4, 1.04), at(9, 1.04), at(11, .36), at(6, .24), at(2, .36)], colOf('corbata'), 2.4); if (has('faja') || top === 'gi' || top === 'dogi' || L.bot[0] === 'short' || has('cinturon') || has('cinturonHerr')) { const cc = has('cinturonHerr') ? '#7A4A22' : has('cinturon') ? '#F2C230' : colOf('faja') || (L.bot[0] === 'short' ? L.bot[2] || '#fff' : tc2); tube(c, [[...at(-w1 + 3, .02), 6], [...at(w1 - 3, .02), 6]], cc, 3.6); if (has('cinturon')) disc(c, ...at(5, .04), 10, '#FFE58A', 3); if (has('faja') || top === 'gi' || top === 'dogi') { const s = Math.sin(t * 3.4) * 5; line(c, [at(6, 0), [14 + s, hipY + 26]], INK, 9); line(c, [at(6, 0), [14 + s, hipY + 26]], cc, 5.5); } }
  if (has('cuentas')) for (let i = 0; i < 8; i++) disc(c, ...at(-16 + i * 5, .98 - Math.sin(i / 7 * Math.PI) * .3), 4.4, '#5B3323', 1.8); if (has('broche')) disc(c, ...at(12, .9), 5, '#F0C36A', 2.4); if (has('pieles')) for (let i = 0; i < 6; i++) { const [fx, fy] = at(-w2 * .95 + i * w2 * .36, 1.06); poly(c, [[fx - 8, fy - 6], [fx + 8, fy - 6], [fx + 3, fy + 11], [fx - 3, fy + 5]], i % 2 ? '#5A4338' : '#77594A', 2.6); } if (has('bufanda')) tube(c, [[sx - 8, sy - 6, 8], [sx + 12, sy - 4, 8]], colOf('bufanda'), 4); if (has('toalla')) tube(c, [[sx - 10, sy - 3, 6], [sx + 14, sy - 2, 5]], colOf('toalla'), 3.4); if (has('mantoRey')) tube(c, [[sx - 24 * bw, sy + 2, 9], [sx + 4, sy - 1, 8]], colOf('mantoRey'), 4);
  if (has('capucha')) { tube(c, [[sx - 17, sy - 3, 11], [sx + 13, sy - 1, 7.5]], colOf('capucha'), 4); }
  drawHead(c, f, sx + 7 + p.lean * 14, sy - 31, p.lean * .4 + p.head, o.mood);
  if (L.wp) drawWeapon(c, L.wp, aF.h[0], aF.h[1], Math.PI / 2 - aF.a - (o.swing ?? .75), L.au);
  if (has('cuelloAlto')) { const x = sx + 4 + p.lean * 12, y = sy - 4; poly(c, [[x - 19, y + 9], [x - 20, y - 15], [x - 3, y - 8], [x + 15, y - 9], [x + 17, y + 8], [x + 2, y + 12]], colOf('cuelloAlto'), 4); line(c, [[x + 7, y - 7], [x + 6, y + 10]], shade(colOf('cuelloAlto'), -.4), 2.2); }
  if (L.wp && has('liston')) { const [x, y] = aF.h, s = Math.sin(t * 4) * 6; tube(c, [[x - 6, y + 6, 2.6], [x - 14, y + 26, 3], [x - 8 + s, y + 48, 1.6]], colOf('liston'), 3); }
  drawArm(aF, false);
  if (has('hojas')) for (let i = 0; i < 6; i++) { const a = t * .8 + i * 1.05, x = Math.cos(a) * 60, y = sy + 62 + Math.sin(a * 1.4 + i) * 48; c.save(); c.translate(x, y); c.rotate(a * 2); poly(c, [[-8, 0], [0, -5], [9, 0], [0, 5]], i % 2 ? '#F08A2C' : '#D9482E', 2); c.restore(); }
  if (has('polillas')) for (let i = 0; i < 4; i++) { const a = t * .9 + i * 1.57, x = Math.cos(a) * 52, y = sy + 20 + Math.sin(a * 1.7) * 34, w = 7 * Math.abs(Math.sin(t * 9 + i)) + 2; poly(c, [[x, y], [x - w, y - 7], [x - w, y + 5]], L.au, 1.6); poly(c, [[x, y], [x + w, y - 7], [x + w, y + 5]], L.au, 1.6); } if (has('rocas')) for (let i = 0; i < 4; i++) { const a = t * .7 + i * 1.57, x = Math.cos(a) * 58, y = sy + 40 + Math.sin(a) * 20 + Math.sin(t * 2 + i) * 6; poly(c, [[x - 9, y], [x - 3, y - 8], [x + 8, y - 5], [x + 9, y + 5], [x - 2, y + 9]], '#8D86A3', 3); }
  c.restore();
}
const mixHex = (h, k) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.max(0, Math.round(v * (1 + k))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join(''); };

// ---- arte ya pintado (lo generan tools/arte.js y tools/cartas.js)
const cardArt = (id) => `img/carta/${id}.webp`, faceArt = (id) => `img/cara/${id}.webp`;

// ---- escenarios: tres capas pintadas (lejos, ruinas cercanas y piso) más fuego, lluvia, brasas y niebla en movimiento
// fires: fuegos sobre la capa cercana [x, y, tamaño]. fall: partículas
const STAGES = {
  ruinas: { base: ['#12171D', '#22262B'], fires: [[800, 270, 17], [1420, 296, 22], [330, 300, 20]], fall: 'lluvia', mist: '#6C7682', light: [.34, .6, .74] },
  mesa: { base: ['#3A1D13', '#5A3222'], fires: [[1040, 264, 20], [640, 304, 14]], fall: 'brasas', mist: '#A8623A', light: [.3, .5, .8] },
  bambu: { base: ['#101A14', '#2A2D1E'], fires: [[520, 304, 18], [220, 170, 30], [1737, 158, 32]], fall: 'brasas', mist: '#5E6A50', light: [.34, .6, .74] },
  luna: { base: ['#121728', '#2B3249'], fires: [], fall: 'polvo', mist: '#7C8DB8', light: [-.1, .8, .6] },
  foso: { base: ['#1A120E', '#4A3625'], fires: [[470, 214, 17], [1410, 214, 17]], fall: 'polvo', mist: '#8A6A48', light: [.1, .9, .5] },
  ring: { base: ['#121922', '#6B7178'], fires: [[1580, 278, 18], [110, 276, 16]], fall: 'polvo', mist: '#5E748A', light: [.1, .9, .5] },
  santuario: { base: ['#2A0F14', '#40292E'], fires: [[960, 280, 22], [400, 304, 20], [1470, 304, 24]], fall: 'ceniza', mist: '#8E3A26', light: [.34, .6, .74] },
};
const stageArt = {}, MIDW = 1880, FARW = 1640, PISOW = 1500;
/** Carga las capas del escenario. Mientras llegan, el escenario se ve como un degradado. */
function loadStage(k) {
  if (stageArt[k]) return stageArt[k]; const a = (stageArt[k] = { n: 0 }); for (const l of 'fmp') { const im = new Image(); im.onload = () => { a[l] = im; if (l === 'p') { const cv = document.createElement('canvas'), c = cv.getContext('2d'), w = im.width; cv.width = w * 2; cv.height = im.height; c.drawImage(im, 0, 0); c.translate(w * 2, 0); c.scale(-1, 1); c.drawImage(im, 0, 0); a.p = cv; } a.n++; }; im.onerror = () => a.n++; im.src = `img/${k}-${l}.webp`; }
  const old = Object.keys(stageArt); if (old.length > 3) delete stageArt[old[0]]; return a;
}
let blob = null;
/** Mancha de luz suave reutilizable. */
function glowSprite() { if (blob) return blob; blob = {}; for (const [k, a, b] of [['fuego', '#FFD489', '#FF5A14'], ['humo', '#1A1612', '#1A1612'], ['blanco', '#FFFFFF', '#FFFFFF']]) { const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = 64; const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, a); g.addColorStop(.35, b + 'aa'); g.addColorStop(1, b + '00'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); blob[k] = cv; } return blob; }
const slide = (cam, k, w, W) => { const m = Math.max(0, (w - W) / 2 - 10); return Math.max(-m, Math.min(m, cam * k)); };
function drawStage(c, k, cam, W, H, horizon, t = 0) {
  const s = STAGES[k], a = loadStage(k), G = glowSprite(); const g = c.createLinearGradient(0, 0, 0, horizon); g.addColorStop(0, '#0A0C11'); g.addColorStop(1, s.base[0]); c.fillStyle = g; c.fillRect(-60, -60, W + 120, H + 120); c.fillStyle = s.base[1]; c.fillRect(-60, horizon, W + 120, H - horizon + 60);
  if (a.f) { const h = Math.max(420, horizon + 40), w = FARW * h / 420; c.drawImage(a.f, (W - w) / 2 - slide(cam, .22, w, W), horizon - h, w, h); }
  if (a.p) { const n = 12, d = H - horizon + 14, sw = a.p.width / (2 * PISOW); for (let i = 0; i < n; i++) { const q = (i + .5) / n, off = cam * (.72 + q * .56), per = PISOW * 2; let x = W / 2 - PISOW / 2 - off; while (x > -60) x -= per; for (; x < W + 60; x += per) c.drawImage(a.p, 0, (a.p.height * i) / n, a.p.width, a.p.height / n, x, horizon - 4 + (d * i) / n, a.p.width / sw, d / n + 1); } }
  const mx = (W - MIDW) / 2 - slide(cam, .72, MIDW, W), my = horizon - 304; if (a.m) c.drawImage(a.m, mx, my, MIDW, 330);
  c.save(); c.globalCompositeOperation = 'lighter'; for (const [fx, fy, z] of s.fires) { const x = mx + fx, y = my + fy; if (x < -160 || x > W + 160) continue; const fl = .8 + .2 * Math.sin(t * 9 + fx) * Math.sin(t * 5.3 + fy); c.globalAlpha = .3 * fl; c.drawImage(G.fuego, x - z * 5, y - z * 4.4, z * 10, z * 8); for (let i = 0; i < 7; i++) { const q = (t * (.9 + i * .07) + i * .37) % 1, r = z * (1.25 - q) * .95; c.globalAlpha = .55 * (1 - q); c.drawImage(G.fuego, x + Math.sin(t * 3 + i * 2.4) * z * .45 - r, y - q * z * 3.1 - r, r * 2, r * 2.4); } } c.restore();
}
/** Lluvia, brasas, ceniza o polvo por delante de los peleadores. */
function drawWeather(c, k, cam, W, H, horizon, t) {
  const s = STAGES[k]; c.save(); const M = glowSprite().blanco; c.globalAlpha = .05; for (let i = 0; i < 3; i++) { const w = 900, x = ((i * 520 + t * (14 + i * 6) - cam * .8) % (W + w) + W + w) % (W + w) - w; c.drawImage(M, x, horizon - 50 + i * 26, w, 130); } c.globalAlpha = 1;
  const wrap = (v, m) => ((v % m) + m) % m;
  if (s.fall === 'lluvia') { c.strokeStyle = '#B9CAD8'; c.lineWidth = 1.3; for (const [n, L, v, al] of [[60, 24, 900, .2], [34, 40, 1300, .34]]) { c.globalAlpha = al; c.beginPath(); for (let i = 0; i < n; i++) { const y = wrap(i * 97.3 + t * v, H + 80) - 60, x = wrap(i * 173.7 - t * v * .22 - cam * .9, W + 80) - 40; c.moveTo(x, y); c.lineTo(x - L * .22, y + L); } c.stroke(); } c.globalAlpha = .4; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 26; i++) { const q = wrap(t * 2.4 + i * .39, 1), n = Math.floor(t * 2.4 + i * .39), x = wrap(i * 211 + n * 87 - cam, W), y = horizon + 14 + wrap(i * 53 + n * 31, H - horizon - 20), r = 2 + q * 9; c.moveTo(x + r, y); c.ellipse(x, y, r, r * .3, 0, 0, 6.29); } c.stroke(); }
  else { const col = { brasas: ['#FF9A3C', '#FF5E1E'], ceniza: ['#FF7A30', '#B7A8A2'], polvo: ['#D8D2C4', '#A9A498'] }[s.fall], up = s.fall !== 'polvo'; for (let i = 0; i < 34; i++) { const v = 16 + (i * 37) % 40, x = wrap(i * 191 + Math.sin(t * .8 + i) * 40 + t * 18 - cam * (.7 + (i % 4) * .15), W + 40) - 20, y = up ? H - wrap(i * 83 + t * v * 1.6, H + 20) : wrap(i * 83 + t * v * .35, H); c.globalAlpha = (up ? .8 : .28) * (.5 + .5 * Math.sin(t * 3 + i * 1.7)); c.fillStyle = col[i % 2]; const r = 1 + (i % 3) * .7; c.fillRect(x, y, r * 1.6, r * 1.6); } }
  c.restore();
}
