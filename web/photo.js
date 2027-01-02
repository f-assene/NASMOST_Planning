/*
 * NASMOST Planning (web) — photo d'en-tête de chaque département.
 *
 * De vraies photos (web/photos, crédits dans CREDITS.txt). Un masque délimite l'eau : elle seule
 * bouge, en perspective, avec la hauteur et la période de la houle prévue à Kribi (feeds/mer.json).
 * Changer de département fait glisser une photo sur l'autre, dans le sens des onglets.
 * WebGL ; sans WebGL, la photo reste fixe. Rien ne tourne quand l'en-tête n'est pas visible.
 */
"use strict";
(function () {

// deep : barre du haut et voile ; main : accent ; focus : point de la photo gardé au cadre ;
// horizon : hauteur de l'horizon (négatif = vue plongeante) ; water : la photo a un masque d'eau ; foot : force du voile du bas (1 par défaut).
const THEMES = {
  ACCUEIL: { size: 1000, deep: "#08303A", main: "#146C94", focus: [.50, .40], horizon: .31, water: true, foot: .15 }, // page d'accueil : port de Kribi
  ACCUEILG: { size: 1900, deep: "#08303A", main: "#146C94", focus: [.50, .45], horizon: .21, water: true, foot: .15 }, // la même, pour les grands écrans
  STMO: { deep: "#0B2E4A", main: "#146C94", focus: [.64, .60], horizon: .48, water: true },
  SGMP: { deep: "#16324B", main: "#1D5F8C", focus: [.56, .66], horizon: .46, water: true },
  GCO:  { deep: "#0A4250", main: "#0E6F80", focus: [.56, .50], horizon: .02, water: true },
  PEM:  { deep: "#1F4038", main: "#1C6A74", focus: [.62, .62], horizon: .08, water: true },
  GEM:  { deep: "#0A3F55", main: "#0F6E93", focus: [.45, .62], horizon: .76, water: true },
  GMM:  { deep: "#0C2A22", main: "#1F6A4E", focus: [.42, .62], horizon: 0 },
  GMP:  { deep: "#14352A", main: "#1F6B45", focus: [.52, .60], horizon: .28, water: true },
  NMSI: { deep: "#151B2E", main: "#3A4F8F", focus: [.55, .60], horizon: 0 },
  GOHM: { deep: "#2C3A42", main: "#4B6573", focus: [.52, .48], horizon: -.7, water: true },
  ANCR: { deep: "#1B2F4C", main: "#8C4A2C", focus: [.50, .56], horizon: 0 },
  SSIP: { deep: "#062B57", main: "#1B5EA6", focus: [.50, .56], horizon: -.5, water: true },
};
const SLIDE = 520; // durée du passage d'une photo à l'autre (ms)
const still = matchMedia("(prefers-reduced-motion: reduce)");

const VERTEX = "attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }";
const FRAGMENT = `precision highp float; varying vec2 uv;
uniform sampler2D a, am, b, bm; uniform vec4 af, bf; uniform vec2 hz, low; uniform vec3 ad, bd;
uniform float t, w, h, k, dir, night;
vec3 shot(sampler2D tex, sampler2D mask, vec4 fit, float horizon, vec2 p) {
  vec2 q = fit.xy + p * fit.zw; float m = texture2D(mask, q).r;
  if (m > .004) {
    float d = clamp((q.y - horizon) / (1. - horizon), 0., 1.), z = 1. / (d + .09);           // z : éloignement
    float swell = sin(z * 5.2 + q.x * z * .9 + w * t), cross = sin(q.x * z * 7. - z * 9. + w * 1.9 * t), chop = sin(q.x * z * 23. + z * 19. - w * 4.3 * t);
    q += m * h * (.12 + d) * vec2(.45 * cross + .12 * chop, swell + .35 * cross + .10 * chop);
    return texture2D(tex, q).rgb * (1. + m * .09 * (swell * .5 + cross * .5 + chop * .3));
  }
  return texture2D(tex, q).rgb;
}
void main() {
  // la photo qui arrive glisse par-dessus ; celle qui part recule trois fois moins vite
  float x = dir > 0. ? uv.x : 1. - uv.x, edge = 1. - k; bool incoming = x >= edge;
  vec3 c = incoming ? shot(b, bm, bf, hz.y, uv + vec2(-dir * edge * .30, 0.)) : shot(a, am, af, hz.x, uv + vec2(dir * k * .30, 0.));
  vec3 deep = incoming ? bd : ad; float foot = incoming ? low.y : low.x;
  if (!incoming) c *= 1. - .45 * k;
  c = mix(c, c * vec3(.50, .58, .72), night);
  c = mix(c, deep, .93 * pow(1. - smoothstep(0., .64, uv.y), 1.1));    // voile sous le titre, dans la couleur de la barre
  c = mix(c, deep * .36, .86 * foot * smoothstep(.50, .94, uv.y));             // voile sous la semaine
  gl_FragColor = vec4(c, 1.);
}`;

const view = { canvas: null, gl: null, u: {}, now: null, before: null, start: 0, dir: 1, sea: { h: .8, p: 11 }, raf: 0, last: 0, seen: true };
const shots = new Map();
const ease = (x) => 1 - Math.pow(1 - x, 4);
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const isNight = () => { const d = new Date(), x = d.getHours() + d.getMinutes() / 60; return x < 5.9 ? 1 : x > 18.7 ? 1 : x > 17.8 ? (x - 17.8) / .9 : 0; };
const size = () => (innerWidth * Math.min(devicePixelRatio || 1, 2) > 1000 ? 1900 : 1000);
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

function setup(canvas) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }); if (!gl) return null;
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = gl.createProgram(); gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  for (const n of ["a", "am", "b", "bm", "af", "bf", "hz", "low", "ad", "bd", "t", "w", "h", "k", "dir", "night"]) view.u[n] = gl.getUniformLocation(program, n);
  ["a", "am", "b", "bm"].forEach((n, i) => gl.uniform1i(view.u[n], i));
  return gl;
}
function texture(source) {
  const gl = view.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
  return x;
}
function shot(code) {
  if (!shots.has(code)) shots.set(code, Promise.all([load(`photos/${code}-${THEMES[code].size || size()}.webp`), THEMES[code].water ? load(`photos/${code}-eau.webp`).catch(() => null) : null])
    .then(([image, mask]) => ({ code, ratio: image.width / image.height, image: texture(image), mask: texture(mask) })).catch((e) => { shots.delete(code); throw e; }));
  return shots.get(code);
}
/** Cadrage « cover » centré sur le sujet, avec un peu de marge pour le décalage au défilement. */
function fit(s, ratio) {
  const [fx, fy] = THEMES[s.code].focus, zoom = .93; let w = 1, h = 1;
  if (ratio > s.ratio) h = s.ratio / ratio; else w = ratio / s.ratio;
  w *= zoom; h *= zoom; const shift = Math.min(scrollY / 1400, .25) * .2;
  const place = (f, l) => Math.max(0, Math.min(1 - l, f - l / 2));
  return [place(fx, w), Math.max(0, place(fy, h) - shift * h), w, h];
}
function frame(ms) {
  view.raf = 0; const { gl, canvas, now, u } = view; if (!gl || !now || !canvas.isConnected) return;
  const k = still.matches ? 1 : Math.min(1, (ms - view.start) / SLIDE), moving = k < 1, swell = THEMES[now.code].water && !still.matches;
  if (!moving && ms - view.last < 30) return loop();
  view.last = ms; const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr); if (!W) return;
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
  const from = view.before || now, bind = (i, x) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); };
  bind(0, from.image); bind(1, from.mask); bind(2, now.image); bind(3, now.mask);
  gl.uniform4fv(u.af, fit(from, W / H)); gl.uniform4fv(u.bf, fit(now, W / H)); gl.uniform2f(u.hz, THEMES[from.code].horizon, THEMES[now.code].horizon);
  gl.uniform2f(u.low, THEMES[from.code].foot ?? 1, THEMES[now.code].foot ?? 1);
  gl.uniform3fv(u.ad, rgb(THEMES[from.code].deep)); gl.uniform3fv(u.bd, rgb(THEMES[now.code].deep));
  gl.uniform1f(u.t, still.matches ? 0 : ms / 1000); gl.uniform1f(u.w, 2 * Math.PI / Math.max(5, Math.min(18, view.sea.p))); gl.uniform1f(u.h, .0035 + .0045 * Math.min(2.5, view.sea.h));
  gl.uniform1f(u.k, ease(k)); gl.uniform1f(u.dir, view.dir); gl.uniform1f(u.night, isNight());
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  canvas.style.opacity = 1;
  if (moving || swell) loop();
}
const loop = () => { if (!view.raf && view.seen && !document.hidden) view.raf = requestAnimationFrame(frame); };
const observer = "IntersectionObserver" in window ? new IntersectionObserver((l) => { view.seen = l[l.length - 1].isIntersecting; loop(); }) : null;
for (const [target, name] of [[document, "visibilitychange"], [window, "resize"], [window, "scroll"]]) target.addEventListener(name, loop, { passive: true });

window.NasmostPhoto = {
  THEMES,
  sea(s) { if (s && s.h > 0 && s.p > 0) view.sea = s; },
  /** Affiche la photo d'un département. codes : ordre des onglets, pour le sens du glissement. */
  async show(canvas, code, codes) {
    if (!THEMES[code]) return;
    if (!view.canvas) { view.canvas = canvas; try { view.gl = setup(canvas); } catch (e) { console.warn(e); } if (observer) observer.observe(canvas); }
    if (!view.gl) { canvas.parentElement.style.backgroundImage = `url(photos/${code}-${THEMES[code].size || size()}.webp)`; canvas.parentElement.classList.add("plain"); return; }
    view.wanted = code; if (view.now && view.now.code === code) return loop();
    let next; try { next = await shot(code); } catch { return; }
    if (view.wanted !== code) return;
    view.before = view.now; view.dir = view.before && codes.indexOf(view.before.code) > codes.indexOf(code) ? -1 : 1; view.now = next; view.start = view.before ? performance.now() : -1e4; loop();
    const i = codes.indexOf(code); for (const n of [codes[i + 1], codes[i - 1]]) if (n) setTimeout(() => shot(n).catch(() => {}), 900); // voisins prêts d'avance
  },
};
})();
