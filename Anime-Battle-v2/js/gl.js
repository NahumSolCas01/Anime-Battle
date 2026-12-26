// Motor 3D mínimo (WebGL): mallas con huesos, luz por zonas, borde de luz y contorno de tinta. Sin dependencias.
'use strict';
const GL3 = (() => {
  const NB = 18, F32 = 16; // huesos por modelo y números por vértice
  let cv = null, gl = null, prog = null, loc = {}, dead = false, onLost = () => {};
  const VS = `attribute vec3 p; attribute vec3 n; attribute vec3 c; attribute vec2 m; attribute vec2 uv; attribute vec3 b;
uniform mat4 B[${NB}]; uniform vec4 view; uniform vec4 rect; uniform mediump float ink;
varying vec3 vN; varying vec3 vC; varying vec2 vM; varying vec2 vU; varying vec3 vP; varying float vY;
void main() {
  mat4 M = B[int(b.x + .5)] * (1. - b.z) + B[int(b.y + .5)] * b.z;
  vec4 w = M * vec4(p, 1.); vec3 N = normalize((M * vec4(n, 0.)).xyz);
  vec3 q = vec3(w.x * view.x + w.z * view.y, w.y, -w.x * view.y + w.z * view.x); vec3 r = vec3(N.x * view.x + N.z * view.y, N.y, -N.x * view.y + N.z * view.x);
  q = vec3(q.x, q.y * view.z + 0. - q.z * view.w, q.z * view.z + q.y * view.w); r = vec3(r.x, r.y * view.z - r.z * view.w, r.z * view.z + r.y * view.w);
  q.xy += r.xy * ink; q.z -= ink * 1.2;
  float d = 1. - q.z / 1100.; vN = r; vC = c; vM = m; vU = uv; vP = p; vY = w.y;
  vec2 s = (vec2(q.x, q.y - 110.) / d + vec2(0., 110.) - rect.xy) / rect.zw * 2. - 1.;
  gl_Position = vec4(s, -q.z / 500., 1.);
}`;
  const FS = `precision mediump float; varying vec3 vN; varying vec3 vC; varying vec2 vM; varying vec2 vU; varying vec3 vP; varying float vY;
uniform sampler2D tex; uniform vec3 rim; uniform vec3 lite; uniform float ink; uniform float flash; uniform float grade;
void main() {
  if (ink > 0.) { gl_FragColor = vec4(mix(vec3(.028, .022, .035), vec3(1.), flash * .8), 1.); return; }
  vec3 N = normalize(vN); vec3 col = vC; float g = vM.x;
  if (vM.y > .02) { vec4 t = texture2D(tex, vU); col = mix(col, t.rgb / max(t.a, .003), t.a * smoothstep(.02, .4, vM.y)); }
  if (g > 1.5) { gl_FragColor = vec4(mix(col, vec3(1.), pow(max(N.z, 0.), 3.) * .8), 1.); return; }
  float grain = fract(sin(dot(floor(vP.xy * 1.6) + floor(vP.z * 1.6), vec2(12.99, 78.23))) * 437.5); col *= .965 + .07 * grain;
  float l = dot(N, lite); float a = smoothstep(-.12, .1, l), b2 = smoothstep(.32, .62, l);
  vec3 shade = mix(vec3(.30, .31, .44), vec3(.74, .71, .70), a); shade = mix(shade, vec3(1.1, 1.04, .95), b2 * .85);
  shade *= mix(.74, 1., smoothstep(-10., 120., vY));
  vec3 o = col * shade; float f = 1. - max(N.z, 0.);
  o += rim * smoothstep(.5, .92, f) * smoothstep(-.35, .55, dot(N, vec3(-lite.x, .35, -.25))) * .85;
  o += vec3(.45, .55, .75) * smoothstep(.62, .96, f) * a * .12;
  vec3 H = normalize(lite + vec3(0., 0., 1.)); o += g * pow(max(dot(N, H), 0.), mix(12., 46., min(g, 1.))) * vec3(1., .95, .88);
  float y = dot(o, vec3(.3, .59, .11)); o = mix(vec3(y), o, mix(1., .84, grade)) * mix(1., .93, grade); gl_FragColor = vec4(mix(o, vec3(1.), flash), 1.);
}`;
  function setup() {
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); ['p', 'n', 'c', 'm', 'uv', 'b'].forEach((a, i) => gl.bindAttribLocation(prog, i, a)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    for (const u of ['B', 'view', 'rect', 'ink', 'tex', 'rim', 'lite', 'flash', 'grade']) loc[u] = gl.getUniformLocation(prog, u);
    gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }
  function init() {
    if (gl || dead) return !!gl && !gl.isContextLost(); cv = document.createElement('canvas'); cv.width = cv.height = 16;
    try { gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false }); if (!gl || gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) < NB * 4 + 8) throw new Error('sin WebGL'); setup(); } catch (e) { console.warn('Sin 3D:', e.message); gl = null; dead = true; return false; }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }); cv.addEventListener('webglcontextrestored', () => { onLost(); setup(); }); return true;
  }
  const upload = (v, i) => { const m = { v: gl.createBuffer(), i: gl.createBuffer(), n: i.length }; gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW); return m; };
  const texture = (c) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  /** Dibuja un modelo y devuelve el lienzo. o: {w, h, rect, bones, yaw, pitch, rim, light, flash, ink} */
  function draw(mesh, tex, o) {
    if (cv.width < o.w || cv.height < o.h) { cv.width = Math.max(cv.width, o.w); cv.height = Math.max(cv.height, o.h); }
    gl.viewport(0, cv.height - o.h, o.w, o.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.i); let off = 0; [3, 3, 3, 2, 2, 3].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, F32 * 4, off * 4); off += n; });
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc.tex, 0); gl.uniformMatrix4fv(loc.B, false, o.bones); gl.uniform4f(loc.view, Math.cos(o.yaw), Math.sin(o.yaw), Math.cos(o.pitch), Math.sin(o.pitch)); gl.uniform4f(loc.rect, ...o.rect); gl.uniform3f(loc.rim, ...o.rim); gl.uniform3f(loc.lite, ...o.light); gl.uniform1f(loc.flash, o.flash || 0); gl.uniform1f(loc.grade, 1);
    gl.cullFace(gl.FRONT); gl.uniform1f(loc.ink, o.ink); gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_SHORT, 0);
    gl.cullFace(gl.BACK); gl.uniform1f(loc.ink, 0); gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_SHORT, 0); return cv;
  }
  return { NB, init, upload, texture, draw, get ok() { return init(); }, free(m) { if (gl) { gl.deleteBuffer(m.v); gl.deleteBuffer(m.i); } }, freeTex(t) { if (gl) gl.deleteTexture(t); }, set lost(f) { onLost = f; } };
})();

// Matrices 4x4 por columnas
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  tr: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]), sc: (s) => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]),
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }, ry(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }, rz(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  pt: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  all(...ms) { return ms.reduce((a, b) => M4.mul(a, b)); },
};

/** Acumula piezas (tubos, esferas, superficies) en una sola malla. Cada vértice sigue a uno o dos huesos. */
class Mesh {
  constructor() { this.v = []; this.ix = []; }
  get count() { return this.v.length; }
  add(p, col, skin, o) { const s = typeof skin === 'function' ? skin(p) : [skin, skin, 0], uv = o.uv ? o.uv(p) : [0, 0]; this.v.push({ p, n: [0, 0, 0], c: typeof col === 'function' ? col(p) : col, g: o.g || 0, tw: o.uv ? 1 : 0, uv, s }); return this.v.length - 1; }
  /** Une anillos de puntos. `rings` es una lista de listas con el mismo número de puntos (vistos de abajo hacia arriba). */
  skinRings(rings, col, skin, o = {}) {
    const n = rings[0].length, base = rings.map((r) => r.map((p) => this.add(p, col, skin, o))); let flip = false;
    { // orientación: la normal debe apuntar hacia afuera
      const mean = (r) => r.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n, a[2] + p[2] / n], [0, 0, 0]), k = Math.floor((rings.length - 1) / 2), A = rings[k], Z = rings[k + 1], ca = mean(A), cz = mean(Z), ax = cz.map((v, i) => v - ca[i]); let s = 0; for (let j = 0; j < n; j++) { const p = A[j], q = A[(j + 1) % n], u = p.map((v, i) => v - ca[i]), w = q.map((v, i) => v - ca[i]); s += (u[1] * w[2] - u[2] * w[1]) * ax[0] + (u[2] * w[0] - u[0] * w[2]) * ax[1] + (u[0] * w[1] - u[1] * w[0]) * ax[2]; } flip = s < 0; }
    const tri = (a, b, c) => (flip ? this.ix.push(a, c, b) : this.ix.push(a, b, c));
    for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < n; j++) { const a = base[k][j], b = base[k][(j + 1) % n], c = base[k + 1][j], d = base[k + 1][(j + 1) % n]; tri(a, b, c); tri(b, d, c); }
    for (const e of [0, rings.length - 1]) { const r = rings[e], m = [0, 1, 2].map((i) => r.reduce((s, p) => s + p[i], 0) / n), c = this.add(m, o.cap || col, skin, o); for (let j = 0; j < n; j++) e ? tri(base[e][j], base[e][(j + 1) % n], c) : tri(base[e][(j + 1) % n], base[e][j], c); }
  }
  /** Volumen torneado. Cada anillo: [y, cx, cz, rx, rz, cuadratura, curva] */
  loft(rings, col, skin, o = {}) {
    const n = o.n || 14; this.skinRings(rings.map(([y, cx, cz, rx, rz, sq = 1, bend = 0]) => Array.from({ length: n }, (_, j) => { const a = j / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = (v) => Math.sign(v) * Math.pow(Math.abs(v), sq); return [cx + e(c) * rx, y, cz + e(s) * rz + bend * c * c]; })), col, skin, o);
  }
  /** Tubo por una ruta [x, y, z, radio]. `flat` aplana a lo largo de `side`. */
  tube(pts, col, skin, o = {}) {
    const n = o.n || 8, side = o.side || [1, 0, 0], N = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    this.skinRings(pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = N([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let u = N(X(X(t, side), t)); if (!Number.isFinite(u[0]) || Math.hypot(...u) < .5) u = N(X(t, [0, .1, 1])); const w = X(t, u), f = o.flat || 1; return Array.from({ length: n }, (_, j) => { const q = j / n * Math.PI * 2, c = Math.cos(q) * p[3], s = Math.sin(q) * p[3] * f; return [p[0] + u[0] * c + w[0] * s, p[1] + u[1] * c + w[1] * s, p[2] + u[2] * c + w[2] * s]; }); }), col, skin, o);
  }
  /** Esfera, elipsoide o bloque redondeado (sq < 1). rot: [x, y, z] */
  ball(c, r, col, skin, o = {}) {
    if (typeof r === 'number') r = [r, r, r]; const n = o.n || 10, m = Math.max(4, Math.round(n * .7)), q = o.sq || 1, e = (v) => Math.sign(v) * Math.pow(Math.abs(v), q), R = o.rot ? M4.all(M4.ry(o.rot[1]), M4.rx(o.rot[0]), M4.rz(o.rot[2])) : null;
    this.skinRings(Array.from({ length: m }, (_, k) => { const b = -Math.PI / 2 + (k + .35) / (m - .3) * Math.PI, cb = Math.cos(b), sb = Math.sin(b); return Array.from({ length: n }, (_, j) => { const a = (j + .5) / n * Math.PI * 2; let p = [e(Math.cos(a)) * e(cb) * r[0], e(sb) * r[1], e(Math.sin(a)) * e(cb) * r[2]]; if (R) p = M4.pt(R, p); return [p[0] + c[0], p[1] + c[1], p[2] + c[2]]; }); }), col, skin, o);
  }
  /** Pico curvo: de la base `a` a la punta `b`, con la curva desplazada por `k`. */
  spike(a, b, r, col, skin, o = {}) { const k = o.k || [0, 0, 0], N = 5; this.tube(Array.from({ length: N + 1 }, (_, i) => { const t = i / N, m = [0, 1, 2].map((j) => (a[j] + b[j]) / 2 + k[j]), q = (j) => (1 - t) * (1 - t) * a[j] + 2 * t * (1 - t) * m[j] + t * t * b[j]; return [q(0), q(1), q(2), Math.max(.25, r * Math.pow(1 - t, o.pw || .72))]; }), col, skin, { n: 6, ...o }); }
  build() {
    const V = this.v, I = this.ix; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [V[I[i]], V[I[i + 1]], V[I[i + 2]]], u = [0, 1, 2].map((k) => b.p[k] - a.p[k]), w = [0, 1, 2].map((k) => c.p[k] - a.p[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const x of [a, b, c]) for (let k = 0; k < 3; k++) x.n[k] += n[k]; }
    const f = new Float32Array(V.length * 16); V.forEach((x, i) => { const l = Math.hypot(...x.n) || 1, n = x.n.map((q) => q / l); f.set([...x.p, ...n, ...x.c, x.g, x.tw && n[2] > -.05 ? Math.min(1, .15 + n[2] * 2) : 0, ...x.uv, ...x.s], i * 16); });
    if (V.length > 65535) throw new Error('Modelo demasiado grande'); return GL3.upload(f, new Uint16Array(I));
  }
}
