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
  undercut: { f: [[-16, -12], [-20, -24], [-6, -34], [16, -36], [28, -26], [20, -14], [4, -14]] }, casco: { f: [[-24, 6], [-28, -10], [-20, -28], [2, -36], [22, -26], [28, -9], [26, -6], [-6, -8], [-14, 8]], round: 1 },
};

function drawHead(c, f, x, y, tilt, mood) {
  const L = f.look, H = HAIR[L.hair[0]], hc = L.hair[1], acc = L.acc, has = (k) => acc.find((a) => a.split(':')[0] === k), colOf = (k) => (has(k) || '').split(':')[1];
  c.save(); c.translate(x, y); c.rotate(tilt);
  if (H.tail) tube(c, H.tail, hc, 4); if (H.b) poly(c, H.b, shade(hc, -.2), 4.5, H.round);
  // Cara
  const face = new Path2D('M-17 -10 Q-15 -22 2 -22 Q19 -21 19 -4 Q20 8 12 18 Q7 23 1 19 Q-15 11 -17 -10 Z'); c.fillStyle = L.sk; c.fill(face); c.save(); c.clip(face); c.fillStyle = shade(L.sk, -.22); c.beginPath(); c.moveTo(-20, -25); c.lineTo(-7, -25); c.quadraticCurveTo(-9, 6, 3, 24); c.lineTo(-20, 24); c.fill(); c.restore(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(face);
  disc(c, -11, 2, 4.5, shade(L.sk, -.1), 2);
  if (has('grietas')) { const g = colOf('grietas'); line(c, [[8, -16], [10, -9], [7, -4]], g, 2); line(c, [[2, 14], [5, 8], [2, 4]], g, 2); line(c, [[16, 10], [13, 5]], g, 2); }
  if (has('ojeras')) { line(c, [[1, 5], [5, 7], [8, 5]], '#8B5A5A', 2); line(c, [[13, 5], [16, 6]], '#8B5A5A', 2); }
  // Ojos y boca
  const hurt = mood === 'hurt', eye = (ex, w) => { if (hurt) { line(c, [[ex - w, -4], [ex + w - 1, -1], [ex - w, 2]], INK, 2.2); return; } c.beginPath(); c.moveTo(ex - w, -3); c.lineTo(ex + w, -2); c.lineTo(ex + w - 1, 4); c.lineTo(ex - w + 1, 3.5); c.closePath(); c.fillStyle = '#fff'; c.fill(); disc(c, ex + 1, .6, 2.6, L.au === '#FFFFFF' ? INK : shade(L.au, -.45)); disc(c, ex + 1.2, .6, 1.2, INK); line(c, [[ex - w, -3.4], [ex + w, -2.2]], INK, 2.4); };
  if (!has('visor')) { eye(4, 4.2); if (!has('parche')) eye(14, 3); const bc = L.hair[0] === 'casco' ? '#3A2A20' : shade(hc, -.35); line(c, f.look.f ? [[-1, -8], [7, -8.5]] : [[-2, -9.5], [8, -6]], bc, f.look.f ? 2 : 3.2); line(c, [[12, -6], [17, -8.5]], bc, f.look.f ? 2 : 3); }
  line(c, [[11, 2], [13, 8], [10, 8.5]], shade(L.sk, -.45), 1.8);
  if (mood === 'yell' || hurt) { c.beginPath(); c.ellipse(9, 14, 4, hurt ? 2.6 : 3.8, 0, 0, 7); c.fillStyle = '#5A1420'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); } else line(c, mood === 'win' ? [[5, 12], [9, 14.5], [14, 11.5]] : [[6, 13.5], [13, 12.8]], INK, 2);
  // Rasgos
  if (has('terceraVista')) { c.save(); c.translate(9, -13); c.scale(.7, .7); disc(c, 0, 0, 4, '#fff', 2); disc(c, 0, 0, 2, colOf('grietas') || '#C2123A'); c.restore(); } if (has('cicatrizOjo')) line(c, [[1, -12], [5, 8]], '#8C3B32', 2.4); if (has('cicatrices')) line(c, [[-4, 8], [3, 11]], '#7A3326', 2.2); if (has('marcas')) { const g = colOf('marcas'); line(c, [[-4, 7], [2, 9]], g, 2.6); line(c, [[-3, 12], [3, 13]], g, 2.6); }
  if (has('curita')) { c.save(); c.translate(1, 9); c.rotate(-.3); c.fillStyle = '#F7E3C0'; c.strokeStyle = INK; c.lineWidth = 1.4; c.fillRect(-6, -2.5, 12, 5); c.strokeRect(-6, -2.5, 12, 5); c.restore(); }
  if (has('bigote')) poly(c, [[3, 11], [9, 8], [16, 10], [14, 12.5], [9, 11], [5, 13.5]], shade(hc, -.1), 2); if (has('bigoteLargo')) { line(c, [[7, 11], [3, 15], [2, 28]], INK, 2.4); line(c, [[13, 11], [16, 15], [16, 27]], INK, 2.4); }
  if (has('barba')) poly(c, [[-3, 12], [3, 17], [8, 16], [14, 15], [10, 25], [2, 23]], hc, 2); if (has('barbaBlanca')) poly(c, [[-9, 6], [-2, 10], [5, 9], [14, 10], [16, 17], [9, 33], [-2, 26]], '#E9E5DC', 3);
  if (has('mascaraBoca')) poly(c, [[-13, 4], [6, 5], [19, 3], [14, 17], [4, 22], [-6, 14]], colOf('mascaraBoca'), 2.6);
  if (H.f) poly(c, H.f, hc, 4.5, H.round); if (H.f2) poly(c, H.f2, hc, 4.5);
  if (L.hair[0] === 'casco') { line(c, [[-8, -30], [-2, -10]], shade(hc, -.35), 3); line(c, [[8, -31], [12, -9]], shade(hc, -.35), 3); line(c, [[-10, 2], [0, 19]], INK, 2.4); }
  if (has('parche')) { line(c, [[-20, -10], [18, -6]], INK, 2.4); poly(c, [[9, -7], [19, -6], [18, 5], [11, 5]], INK, 1); } if (has('visor')) { poly(c, [[-14, -8], [21, -8], [20, 4], [-13, 3]], '#12122A', 3); line(c, [[-2, -3], [17, -3]], colOf('visor'), 3); }
  if (has('lentes')) { disc(c, 4, 0, 6, '#2B2B3Acc', 2); disc(c, 15, 0, 5, '#2B2B3Acc', 2); line(c, [[-12, -2], [-2, -1]], INK, 2); } if (has('monoculo')) { c.beginPath(); c.arc(4.5, 0, 7, 0, 7); c.strokeStyle = '#D9B44A'; c.lineWidth = 2.4; c.stroke(); line(c, [[0, 6], [-4, 20]], '#D9B44A', 1.6); }
  if (has('mediaMascara')) { poly(c, [[-15, -14], [-2, -20], [2, -10], [-1, 0], [2, 10], [-4, 14], [-14, 4]], '#F3EFE4', 2.6); disc(c, -7, -3, 3.4, INK); line(c, [[-12, 4], [-5, 9]], '#5C7CFA', 2.4); } if (has('visorUnOjo')) { line(c, [[-14, 0], [2, -1]], '#343B47', 4); disc(c, 4, 0, 6, '#343B47', 2); disc(c, 5, 0, 3, L.au); }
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
  const aF = arm(p.aF, 13 * bw * fw), aB = arm(p.aB, -13 * bw * fw), [top, tc, tc2] = L.top, bare = top === 'desnudo', sleeve = { gi: .7, chaleco: 0, armadura: .5, tunica: 1, abrigo: 1, saco: 1, chamarra: 1, sudadera: 1, camisa: 1, 'ceñido': 0, robot: 1, desnudo: 0 }[top];
  // Capas y telas detrás
  const cape = (col, len, torn) => { const s = Math.sin(t * 3) * 6 - p.lean * 30, e = sy + len; poly(c, torn ? [[sx - 6, sy - 6], [sx - 30, sy + 30], [sx - 44 + s, e], [sx - 34 + s, e - 16], [sx - 28 + s, e + 8], [sx - 18 + s, e - 12], [sx - 10 + s, e], [sx + 4, sy + 30]] : [[sx + 6, sy - 6], [sx - 22, sy + 20], [sx - 52 + s, e], [sx - 26 + s, e + 8], [sx - 6 + s, e - 2], [sx + 6, sy + 40]], col, 4.5); };
  if (has('capa')) cape(colOf('capa'), 130); if (has('capaCorta')) cape(colOf('capaCorta'), 78); if (has('capaRota')) cape(colOf('capaRota'), 104, 1); if (has('toalla')) cape(colOf('toalla'), 62); if (has('mantoRey')) cape(colOf('mantoRey'), 122);
  if (has('bufanda')) { const s = Math.sin(t * 5) * 8; tube(c, [[sx - 6, sy - 6, 7], [sx - 34, sy + 2 + s * .4, 7], [sx - 64, sy + 8 + s, 5]], colOf('bufanda'), 4); }
  // Un brazo
  const drawArm = (A, back) => {
    const k = bw * fw, sk = back ? shade2(L.sk) : L.sk, tcol = back ? shade2(tc) : tc; if (has('brazoEnergia') && !back) { c.save(); c.globalAlpha *= .85; c.shadowColor = L.au; c.shadowBlur = 16; line(c, [A.s, A.e, A.h], L.au, 11); line(c, [A.s, A.e, A.h], '#fff', 4); disc(c, ...A.h, 9, '#fff'); c.restore(); return; }
    tube(c, [[...A.s, 11.5 * k], [...A.e, 8.5 * k], [...A.h, 7 * k]], sk);
    if (sleeve) { const m = sleeve === 1 ? [A.e[0] + (A.h[0] - A.e[0]) * .72, A.e[1] + (A.h[1] - A.e[1]) * .72] : [A.s[0] + (A.e[0] - A.s[0]) * sleeve, A.s[1] + (A.e[1] - A.s[1]) * sleeve]; const wide = top === 'tunica' || top === 'gi' ? 1.5 : 1.08; tube(c, sleeve === 1 ? [[...A.s, 13 * k], [...A.e, 10.5 * k], [...m, 8.5 * k * wide]] : [[...A.s, 13.5 * k], [...m, 11 * k * wide]], tcol); }
    if (has('mangas')) { const g = back ? shade2(colOf('mangas')) : colOf('mangas'); tube(c, [[...A.e, 9.5 * k], [...A.h, 8 * k]], g); }
    if (L.wraps && !sleeve) { const m = [A.e[0] + (A.h[0] - A.e[0]) * .45, A.e[1] + (A.h[1] - A.e[1]) * .45]; tube(c, [[...m, 8 * k], [...A.h, 7.6 * k]], back ? shade2(L.wraps) : L.wraps, 3.5); }
    if (has('hombreras') || top === 'armadura') disc(c, A.s[0], A.s[1] - 3, 15 * k, back ? shade2(colOf('hombreras') || tc2) : colOf('hombreras') || tc2, 3.4);
    if (L.box) { disc(c, A.h[0] + 2, A.h[1], 14 * Math.min(1.15, k), back ? shade2(L.box) : L.box, 3.6); disc(c, A.h[0] + 5, A.h[1] - 5, 4, shade(L.box, .35)); } else { const g = L.gl || sk; tube(c, [[A.h[0], A.h[1], 8.2 * Math.min(1.25, k)], [A.h[0] + Math.sin(A.a) * 5, A.h[1] + Math.cos(A.a) * 5, 7.6 * Math.min(1.25, k)]], back && L.gl ? shade2(g) : g, 3.6); }
    if (has('garras')) for (const j of [-.35, 0, .35]) { const [gx, gy] = D(A.a + j, 22); line(c, [[A.h[0] + gx * .4, A.h[1] + gy * .4], [A.h[0] + gx, A.h[1] + gy]], INK, 5); line(c, [[A.h[0] + gx * .4, A.h[1] + gy * .4], [A.h[0] + gx, A.h[1] + gy]], '#fff', 2.4); }
  };
  const shade2 = (h) => (h[0] === '#' ? mixHex(h, -.3) : h);
  const drawLeg = (G, back) => {
    const [bt, bc, bc2] = L.bot, h = Y([G.hx, 0]), k = Y(G.k), ft = Y(G.f), w = (bw * .5 + .5) * (L.f ? .92 : 1), sk = back ? shade2(L.sk) : L.sk, col = back ? shade2(bc) : bc;
    if (bt === 'short' || bt === 'corto') { tube(c, [[...h, 14 * w], [...k, 10 * w], [...ft, 6.5 * w]], sk); const m = [h[0] + (k[0] - h[0]) * .72, h[1] + (k[1] - h[1]) * .72]; tube(c, [[...h, 17 * w], [...m, 16 * w]], col); if (bc2) line(c, [[h[0] + 3, h[1] + 6], [m[0] + 5, m[1] + 4]], bc2, 5); }
    else tube(c, bt === 'ancho' ? [[...h, 16 * w], [...k, 15 * w], [ft[0], ft[1] - 7, 12.5 * w]] : [[...h, 15 * w], [...k, 10.5 * w], [ft[0], ft[1] - 5, 7.5 * w]], col);
    if (has('rodilleras')) disc(c, k[0] + 4, k[1], 9, back ? '#B9B29C' : '#F7F3E3', 3); const fc = L.ft ? (back ? shade2(L.ft) : L.ft) : sk; if (L.ft && bt !== 'ancho') tube(c, [[k[0] + (ft[0] - k[0]) * .6, k[1] + (ft[1] - k[1]) * .6, 8.6 * w], [ft[0], ft[1] - 2, 8 * w]], fc); poly(c, [[ft[0] - 9 * w, ft[1] - 6], [ft[0] + 5, ft[1] - 8], [ft[0] + 20 * w, ft[1] + 1], [ft[0] + 19 * w, ft[1] + 7], [ft[0] - 9 * w, ft[1] + 7]], fc, 4.5);
  };
  if (has('sombras')) for (let i = 0; i < 3; i++) { c.globalAlpha = .5; poly(c, [[-60 + i * 40, -4], [-50 + i * 40 + Math.sin(t * 3 + i) * 8, -40 - i * 8], [-34 + i * 40, -4]], '#0A1414', 0); c.globalAlpha = 1; }
  drawArm(aB, true); drawLeg(lB, true); drawLeg(lF, false);
  // Torso: cadera -> pecho
  const w1 = 15 * (bw * .4 + .6) * (L.f ? 1.02 : 1), w2 = 23 * bw * fw, hip = [0, hipY - 3], n = [Math.cos(p.lean), Math.sin(p.lean)], at = (u, v) => [hip[0] + (sx - hip[0]) * v + n[0] * u, hip[1] + (sy - hip[1]) * v + n[1] * u];
  const body = [at(-w1, -.04), at(-w1 * (L.f ? .82 : .98), .34), at(-w2, .82), at(-w2 * .8, 1.08), at(w2 * .75, 1.1), at(w2, .8), at(w1 * (L.f ? .82 : 1), .34), at(w1, -.04)];
  tube(c, [[sx + 1, sy + 4, 9 * (bw * .5 + .5)], [sx + 4 + p.lean * 10, sy - 12, 8 * (bw * .5 + .5)]], shade(L.sk, -.15));
  poly(c, body, bare ? L.sk : tc, 5); c.save(); c.beginPath(); body.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.clip();
  c.fillStyle = 'rgba(26,16,36,.26)'; c.beginPath(); [at(-40, -.1), at(-w1 * .3, -.1), at(-w1 * .35, .5), at(-w2 * .45, 1.1), at(-60, 1.1)].forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.fill();
  if (bare || top === 'chaleco' || top === 'ceñido') { const mus = shade(bare ? L.sk : top === 'chaleco' ? L.sk : tc, -.35); if (top === 'chaleco') { c.fillStyle = L.sk; c.beginPath(); [at(-2, -.1), at(-3, 1.1), at(w2 * .6, 1.1), at(12, -.1)].forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.fill(); if (L.f) { c.fillStyle = tc2; c.fillRect(...at(-6, 1), 40, 44); } line(c, [at(-3, 1.1), at(-2, -.1)], tc2, 4); line(c, [at(w2 * .6, 1.1), at(12, -.1)], tc2, 4); } if (!L.f) { line(c, [at(-w2 * .5, .66), at(3, .6), at(w2 * .8, .68)], mus, 2.6); line(c, [at(4, .95), at(4, .08)], mus, 2.2); line(c, [at(-7, .42), at(13, .42)], mus, 1.8); line(c, [at(-7, .24), at(13, .24)], mus, 1.8); } }
  if (top === 'gi' || top === 'tunica') { line(c, [at(-9, 1.12), at(7, .55), at(9, -.1)], tc2, 7); line(c, [at(w2 * .7, 1.12), at(4, .5)], tc2, 7); } if (['abrigo', 'chamarra', 'saco'].includes(top)) { c.fillStyle = top === 'abrigo' ? shade(tc, -.45) : tc2; c.beginPath(); [at(0, 1.12), at(3, -.1), at(11, -.1), at(w2 * .62, 1.12)].forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.fill(); line(c, [at(0, 1.12), at(3, -.1)], tc2, 3.5); line(c, [at(w2 * .62, 1.12), at(11, -.1)], tc2, 3.5); }
  if (top === 'armadura') { line(c, [at(-w2, .5), at(4, .4), at(w2, .5)], tc2, 5); line(c, [at(-w1, .2), at(4, .12), at(w1, .2)], tc2, 5); disc(c, ...at(6, .74), 6, L.au, 2.4); } if (top === 'robot') { line(c, [at(-w2, .62), at(w2, .62)], INK, 2.6); line(c, [at(4, .6), at(4, -.1)], INK, 2.6); disc(c, ...at(6, .78), 8, L.au, 3); disc(c, ...at(6, .78), 3.5, '#fff'); } if (top === 'sudadera') { line(c, [at(-w2, 1), at(6, .82), at(w2, 1)], tc2, 7); line(c, [at(2, .8), at(1, .55)], '#fff', 2); line(c, [at(10, .8), at(11, .55)], '#fff', 2); } if (top === 'camisa') { line(c, [at(6, 1.1), at(6, 0)], shade(tc, -.25), 2); }
  if (bare && has('grietas')) { const g = colOf('grietas'); line(c, [at(-14, .9), at(-6, .7), at(-10, .5)], g, 3); line(c, [at(18, .9), at(12, .72), at(17, .56)], g, 3); } if (bare && has('marcas')) { const g = colOf('marcas'); line(c, [at(-w2, .86), at(-8, .78)], g, 4); line(c, [at(w2, .84), at(12, .76)], g, 4); line(c, [at(-w1, .4), at(-5, .36)], g, 4); } if (bare && has('cicatrices')) { line(c, [at(-8, .85), at(10, .55)], '#8C3B32', 2.6); line(c, [at(12, .35), at(2, .2)], '#8C3B32', 2.2); }
  c.restore();
  if (top === 'abrigo' || top === 'tunica') { const s = Math.sin(t * 2.6) * 3 - p.lean * 14; poly(c, [at(-w1 - 1, .06), at(w1 * .1, .06), [-4 + s, hipY + 46], [-24 + s * 1.6, hipY + 50]], shade(tc, -.12), 4); poly(c, [at(w1 * .35, .06), at(w1 + 1, .06), [24 + s, hipY + 40], [11 + s, hipY + 46]], tc, 4); }
  if (has('corbata')) poly(c, [at(4, 1.04), at(9, 1.04), at(11, .36), at(6, .24), at(2, .36)], colOf('corbata'), 2.4); if (has('faja') || top === 'gi' || L.bot[0] === 'short' || has('cinturon') || has('cinturonHerr')) { const cc = has('cinturonHerr') ? '#7A4A22' : has('cinturon') ? '#F2C230' : L.bot[0] === 'short' ? L.bot[2] || '#fff' : tc2; tube(c, [[...at(-w1 + 3, .02), 6], [...at(w1 - 3, .02), 6]], cc, 3.6); if (has('cinturon')) disc(c, ...at(5, .04), 10, '#FFE58A', 3); if (has('faja') || top === 'gi') { const s = Math.sin(t * 3.4) * 5; line(c, [at(6, 0), [14 + s, hipY + 26]], INK, 9); line(c, [at(6, 0), [14 + s, hipY + 26]], cc, 5.5); } }
  if (has('cuentas')) for (let i = 0; i < 8; i++) disc(c, ...at(-16 + i * 5, .98 - Math.sin(i / 7 * Math.PI) * .3), 4.4, '#5B3323', 1.8); if (has('broche')) disc(c, ...at(12, .9), 5, '#F0C36A', 2.4); if (has('pieles')) for (let i = 0; i < 6; i++) { const [fx, fy] = at(-w2 * .95 + i * w2 * .36, 1.06); poly(c, [[fx - 8, fy - 6], [fx + 8, fy - 6], [fx + 3, fy + 11], [fx - 3, fy + 5]], i % 2 ? '#5A4338' : '#77594A', 2.6); } if (has('bufanda')) tube(c, [[sx - 8, sy - 6, 8], [sx + 12, sy - 4, 8]], colOf('bufanda'), 4); if (has('toalla')) tube(c, [[sx - 10, sy - 3, 6], [sx + 14, sy - 2, 5]], colOf('toalla'), 3.4); if (has('mantoRey')) tube(c, [[sx - 24 * bw, sy + 2, 9], [sx + 4, sy - 1, 8]], colOf('mantoRey'), 4);
  drawHead(c, f, sx + 7 + p.lean * 14, sy - 31, p.lean * .4 + p.head, o.mood);
  if (L.wp) drawWeapon(c, L.wp, aF.h[0], aF.h[1], Math.PI / 2 - aF.a - (o.swing ?? .75), L.au);
  drawArm(aF, false);
  if (has('polillas')) for (let i = 0; i < 4; i++) { const a = t * .9 + i * 1.57, x = Math.cos(a) * 52, y = sy + 20 + Math.sin(a * 1.7) * 34, w = 7 * Math.abs(Math.sin(t * 9 + i)) + 2; poly(c, [[x, y], [x - w, y - 7], [x - w, y + 5]], L.au, 1.6); poly(c, [[x, y], [x + w, y - 7], [x + w, y + 5]], L.au, 1.6); } if (has('rocas')) for (let i = 0; i < 4; i++) { const a = t * .7 + i * 1.57, x = Math.cos(a) * 58, y = sy + 40 + Math.sin(a) * 20 + Math.sin(t * 2 + i) * 6; poly(c, [[x - 9, y], [x - 3, y - 8], [x + 8, y - 5], [x + 9, y + 5], [x - 2, y + 9]], '#8D86A3', 3); }
  c.restore();
}
const mixHex = (h, k) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.max(0, Math.round(v * (1 + k))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join(''); };

// ---- retratos de las cartas (se guardan ya dibujados)
const portraits = {};
function portrait(id, w = 220, h = 280) {
  const key = id + w; if (portraits[key]) return portraits[key]; const f = BY_ID[id], cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = w; cv.height = h; const T = { b: ['#8A4A22', '#E8A878'], s: ['#5E7287', '#E3ECF4'], g: ['#C98A00', '#FFE98A'] }[f.tier], g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, T[1]); g.addColorStop(1, T[0]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w / 2, h * .42); for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); c.fillStyle = i % 2 ? f.look.au + '66' : '#ffffff22'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-w * .14, -h); c.lineTo(w * .14, -h); c.fill(); } c.restore();
  const s = w / 220 * 1.8 / BUILD[f.look.b][0]; c.save(); c.translate(w * .5 - 17 * s, h * .4 + 178 * s * BUILD[f.look.b][0]); c.scale(s, s); drawFighter(c, f, { pose: { ...POSES[f.look.st], up: 0 }, t: 1, mood: f.tier === 'g' ? 'win' : '' }); c.restore(); return (portraits[key] = cv.toDataURL());
}

// ---- escenarios: se dibujan una vez en capas (cielo y fondo) y el piso se pinta en cada cuadro
const STAGES = {
  mesa: { sky: ['#FF9A4D', '#FFD98A', '#FFF1C7'], floor: ['#D98A4E', '#A65A32'], far(c, w, h) { disc(c, w * .68, h * .55, 90, '#FFF6D6'); for (const [x, y, W, H, k] of [[60, 0, 260, 190, '#C96F45'], [420, 0, 190, 130, '#D98256'], [760, 0, 330, 230, '#B85F3C'], [1180, 0, 240, 150, '#D07A50']]) { poly(c, [[x, h], [x + 24, h - H], [x + W - 30, h - H + 10], [x + W, h]], k, 0); c.fillStyle = 'rgba(80,20,30,.18)'; for (let i = 1; i < 4; i++) c.fillRect(x + 10, h - H * i / 4, W - 20, 7); } } },
  bambu: { sky: ['#1E6E6A', '#6FC2A2', '#E3F3C8'], floor: ['#5F8F4E', '#335C3C'], far(c, w, h) { poly(c, [[0, h], [200, h - 190], [430, h - 60], [680, h - 240], [980, h - 40], [1200, h - 170], [w, h - 30], [w, h]], '#3F8C7A', 0); for (let i = 0; i < 34; i++) { const x = i * 43 + (i * 37 % 23), k = i % 3 ? '#2C6B4C' : '#4C9A5C'; line(c, [[x, h], [x + 9, 0]], k, 9 + i % 3 * 3); for (let y = 40; y < h; y += 58) line(c, [[x + 1, y + i % 5 * 9], [x + 14, y + i % 5 * 9]], '#1D4A38', 3); } } },
  luna: { sky: ['#141436', '#3C3A86', '#9A7FD0'], floor: ['#4A477C', '#27244F'], far(c, w, h) { disc(c, w * .32, h * .36, 78, '#F6EFFF'); disc(c, w * .32 + 24, h * .36 - 12, 66, '#3a3884'); for (let i = 0; i < 40; i++) disc(c, i * 173 % w, i * 97 % (h * .6), 1.6, '#fff'); for (let i = 0; i < 12; i++) { const x = i * 125, H = 80 + (i * 67 % 130); c.fillStyle = i % 2 ? '#23215A' : '#1B1948'; c.fillRect(x, h - H, 104, H); poly(c, [[x - 14, h - H], [x + 52, h - H - 36], [x + 118, h - H]], '#14123A', 0); c.fillStyle = '#FFD98A'; for (let k = 0; k < 3; k++) c.fillRect(x + 18 + k * 26, h - H + 26, 11, 16); } } },
  foso: { sky: ['#24140F', '#5A2C1C', '#C4682E'], floor: ['#D9A866', '#9C6A3A'], far(c, w, h) { for (let r = 0; r < 4; r++) { c.fillStyle = ['#2C1712', '#3A1E16', '#4A271A', '#5A3020'][r]; c.fillRect(0, h - 210 + r * 44, w, 50); for (let i = 0; i < 40; i++) disc(c, i * 38 + r % 2 * 19, h - 212 + r * 44, 11, ['#170C0A', '#20110D', '#2A1610', '#341B13'][r]); } c.fillStyle = '#7A4526'; c.fillRect(0, h - 40, w, 40); for (let i = 0; i < 26; i++) line(c, [[i * 58, h - 40], [i * 58, h]], '#4A2716', 4); for (const x of [260, 720, 1180]) { const g = c.createRadialGradient(x, 40, 4, x, 40, 190); g.addColorStop(0, '#FFE9B0'); g.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = g; c.fillRect(x - 200, 0, 400, 260); } } },
  ring: { sky: ['#0E1B4A', '#1F48A8', '#4F9BE8'], floor: ['#E9EEF6', '#A9B7CF'], far(c, w, h) { for (let r = 0; r < 3; r++) for (let i = 0; i < 46; i++) disc(c, i * 33 + r * 15, h - 150 + r * 32, 13, ['#13235E', '#182C74', '#1D358A'][r]); for (const x of [180, 520, 900, 1260]) poly(c, [[x - 12, 0], [x + 12, 0], [x + 100, h], [x - 100, h]], 'rgba(255,255,255,.09)', 0); for (let i = 0; i < 3; i++) line(c, [[0, h - 104 + i * 36], [w, h - 104 + i * 36]], ['#E8344E', '#fff', '#2F7BEA'][i], 7); for (const x of [90, w - 90]) { c.fillStyle = '#F2C230'; c.fillRect(x - 12, h - 130, 24, 130); } } },
  santuario: { sky: ['#3B0F3F', '#A8325E', '#FFA98A'], floor: ['#8C6A86', '#543A5C'], far(c, w, h) { disc(c, w * .5, h * .6, 120, '#FFD9B0'); for (const [x, s] of [[210, .75], [700, 1.25], [1190, .75]]) { c.save(); c.translate(x, h); c.scale(s, s); c.fillStyle = '#5E1238'; c.fillRect(-84, -170, 20, 170); c.fillRect(64, -170, 20, 170); c.fillRect(-100, -140, 200, 14); poly(c, [[-128, -186], [0, -172], [128, -186], [116, -160], [-116, -160]], '#40092A', 0); c.restore(); } for (let i = 0; i < 9; i++) { const x = 60 + i * 165; c.fillStyle = '#2E1030'; c.fillRect(x, h - 60, 16, 60); c.fillRect(x - 10, h - 78, 36, 22); c.fillStyle = '#FFE08A'; c.fillRect(x - 2, h - 73, 20, 12); } } },
  ruinas: { sky: ['#2E5F8A', '#7FB6CF', '#F3DDB8'], floor: ['#8E9099', '#5B5E69'], far(c, w, h) { for (let i = 0; i < 11; i++) { const x = i * 138, H = 110 + (i * 83 % 170), k = ['#5B6F86', '#4C5E76', '#6B8096'][i % 3]; poly(c, [[x, h], [x, h - H], [x + 30, h - H - 22], [x + 48, h - H + 16], [x + 80, h - H - 8], [x + 112, h - H + 34], [x + 112, h]], k, 0); c.fillStyle = 'rgba(20,30,50,.35)'; for (let y = h - H + 46; y < h - 10; y += 32) for (let q = 0; q < 3; q++) if ((i + y + q) % 4 | 0) c.fillRect(x + 14 + q * 32, y, 18, 17); } } },
};
const stageCache = {};
function stageLayer(k) {
  if (stageCache[k]) return stageCache[k]; const s = STAGES[k], cv = document.createElement('canvas'), w = cv.width = 1420, h = cv.height = 420, c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, h); s.sky.forEach((x, i) => g.addColorStop(i / 2, x)); c.fillStyle = g; c.fillRect(0, 0, w, h); s.far(c, w, h); return (stageCache[k] = cv);
}
function drawStage(c, k, cam, W, H, horizon) {
  const s = STAGES[k], im = stageLayer(k); c.drawImage(im, (W - im.width) / 2 - cam * .35, horizon - im.height);
  const g = c.createLinearGradient(0, horizon, 0, H); g.addColorStop(0, s.floor[0]); g.addColorStop(1, s.floor[1]); c.fillStyle = g; c.fillRect(0, horizon, W, H - horizon); c.strokeStyle = 'rgba(26,16,36,.16)'; c.lineWidth = 3; c.beginPath(); for (let i = -12; i <= 12; i++) { c.moveTo(W / 2 + i * 90 - cam * .6, horizon); c.lineTo(W / 2 + i * 210 - cam * 1.4, H); } for (const y of [.14, .4, .8]) { c.moveTo(0, horizon + (H - horizon) * y); c.lineTo(W, horizon + (H - horizon) * y); } c.stroke();
}
