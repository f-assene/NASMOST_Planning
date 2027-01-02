/*
 * Le climat des 27 villes côtières : rose des vents, rose de la houle, pluie et température, dessinées en SVG à partir
 * de climat/<ville>.json (moyennes 2016-2025, préparées par tools/climat_villes.py ;
 * pluie de Limbé : pluviomètre, 1985-2015 ; pluie d'Idenau : pluviomètre, 1982-2002) et d'une image satellite Esri
 * (climat/<ville>.webp), découpée au trait de côte. Les images de l'application Android sont tirées de ce même fichier
 * (tools/climat_android.py). Le rayon d'un pétale est proportionnel au temps ; une goutte vaut la valeur écrite dessous.
 */
"use strict";
(() => {
const T = {
  fr: { dirs: "NESO", months: "JFMAMJJASOND", wind: "Le vent", swell: "La houle", rain: "La pluie et la température", windSub: "d'où il souffle, et à quelle vitesse", swellSub: "d'où elle vient, et sa hauteur",
    windKey: "Vitesse du vent (km/h)", swellKey: "Hauteur des vagues (m)", windMini: "Vitesse (km/h)", swellMini: "Hauteur (m)", dry: "mois secs (P < 2T)", drop: (n) => `une goutte = ${n} mm`, mm: "Pluie (mm)", deg: "Température (°C)" },
  en: { dirs: "NESW", months: "JFMAMJJASOND", wind: "The wind", swell: "The swell", rain: "Rain and temperature", windSub: "where it blows from, and how fast", swellSub: "where it comes from, and its height",
    windKey: "Wind speed (km/h)", swellKey: "Wave height (m)", windMini: "Speed (km/h)", swellMini: "Height (m)", dry: "dry months (P < 2T)", drop: (n) => `one drop = ${n} mm`, mm: "Rain (mm)", deg: "Temperature (°C)" },
};
const WIND = ["#FFF3C4", "#FFD34A", "#FF9B33", "#F0592A"], WAVE = ["#2A8DB3", "#55B3D1", "#8FD5E6", "#C9EEF5", "#FFFFFF"];
const HX = 180, HY = 184, R = 164; // le hublot
const n = (v) => String(Math.round(v * 10) / 10), esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), sum = (l) => l.reduce((a, b) => a + b, 0), rad = (d) => d * Math.PI / 180;
/** part : "tout", ou, pour les images de l'application, "fond" (sans texte qui change avec la langue) et "texte" (ce texte seul). */
const parts = (part) => ({ base: part !== "texte", words: part !== "fond" });

function rose(kind, d, lang, mini, part = "tout") {
  const t = T[lang], wind = kind === "vent", k = wind ? d.vent : d.vagues, colors = wind ? WIND : WAVE, step = 360 / k.table.length, half = step * (wind ? .4 : .47), { base, words } = parts(part), uid = `${kind}-${d.ville}-${lang}-${mini ? 1 : 0}-${part}`;
  // la rose est décalée à l'opposé du secteur dominant, d'autant plus que les directions sont groupées
  const total = k.table.map(sum), ux = sum(total.map((v, i) => v * Math.sin(rad(i * step)))) / 100, uy = sum(total.map((v, i) => v * Math.cos(rad(i * step)))) / 100, size = Math.hypot(ux, uy), push = 64 * Math.min(1, size * 1.15) / (size || 1);
  const CX = HX - ux * push, CY = HY + uy * push, at = (deg, r, x = CX, y = CY) => [x + r * Math.sin(rad(deg)), y - r * Math.cos(rad(deg))];
  const reach = (deg) => { const a = CX - HX, b = CY - HY, s = Math.sin(rad(deg)), c = -Math.cos(rad(deg)), p = a * s + b * c; return -p + Math.sqrt(p * p - (a * a + b * b - (R - 9) ** 2)); };
  const scale = Math.min(...total.map((v, i) => (v > .5 ? Math.min(reach(i * step - half), reach(i * step + half)) / v : 1e9))), far = 196 / scale;
  const ring = [2, 5, 10, 20, 25].find((s) => far / s <= 4.6) || 25, rings = []; for (let p = ring; p * scale < 190; p += ring) rings.push(p);
  const petal = (deg, a, b, tip) => {
    const [x1, y1] = at(deg - half, a), [x2, y2] = at(deg - half, b), [x3, y3] = at(deg + half, b), [x4, y4] = at(deg + half, a); let end = `L${n(x2)} ${n(y2)}A${n(b)} ${n(b)} 0 0 1 ${n(x3)} ${n(y3)}`;
    if (tip && b - a > 5) { const z = Math.min(.34 * (b - a), 14), [sx, sy] = at(deg - half, b - z), [ex, ey] = at(deg + half, b - z), [cx, cy] = at(deg - half * .55, b), [dx, dy] = at(deg + half * .55, b), [mx, my] = at(deg, b); end = `L${n(sx)} ${n(sy)}Q${n(cx)} ${n(cy)} ${n(mx)} ${n(my)}Q${n(dx)} ${n(dy)} ${n(ex)} ${n(ey)}`; }
    return `M${n(x1)} ${n(y1)}${end}L${n(x4)} ${n(y4)}${a > .5 ? `A${n(a)} ${n(a)} 0 0 0 ${n(x1)} ${n(y1)}` : ""}Z`;
  };
  const [deep, mid] = wind ? ["#063F4A", "#0E6B78"] : ["#04233B", "#0B4E74"], from = (Math.atan2(ux, uy) * 180 / Math.PI + 360) % 360, H = d.carte.demi;
  const land = d.carte.cote.map((p) => { let s = ""; for (let i = 0; i < p.length; i += 2) s += `${i ? "L" : "M"}${n(CX + p[i])} ${n(CY + p[i + 1])}`; return s + "Z"; }).join("");
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${mini ? -58 : -64} 360 ${mini ? 516 : 500}" role="img" aria-label="${esc((d[lang] || {})[wind ? "altVent" : "altHoule"] || "")}">`;
  if (base) {
    o += `<defs><clipPath id="h-${uid}"><circle cx="${HX}" cy="${HY}" r="${R}"/></clipPath><clipPath id="l-${uid}"><path d="${land}"/></clipPath><radialGradient id="d-${uid}" cx=".34" cy=".7" r=".85"><stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></radialGradient></defs><g clip-path="url(#h-${uid})"><rect width="360" height="360" fill="url(#d-${uid})"/>`;
    if (wind) { // filets d'air, dans le sens du vent dominant
      const s = Math.sin(rad(from + 180)), c = -Math.cos(rad(from + 180)), p = (u, v) => `${n(HX + u * s - v * c)} ${n(HY + u * c + v * s)}`;
      o += '<g class="air" fill="none" stroke="#BFEDE6" stroke-width="1.6" stroke-linecap="round">';
      for (let i = 0; i < 17; i++) { const v = (i - 8) * 22, a = -170 + (i * 67) % 130, l = 90 + (i * 41) % 90; o += `<path opacity="${(.22 + (i % 3) * .1).toFixed(2)}" d="M${p(a, v)}C${p(a + l * .35, v - 7)} ${p(a + l * .65, v + 7)} ${p(a + l, v)}"/>`; }
      o += "</g>";
    } else { // crêtes venues du large
      const [x, y] = at(from, 560, HX, HY); o += '<g class="crest" fill="none" stroke="#CFF1F7">';
      for (let i = 0; i < 20; i++) o += `<circle cx="${n(x)}" cy="${n(y)}" r="${394 + i * 17}" stroke-width="${(1.2 + (i % 3) * .7).toFixed(1)}" opacity="${(.16 + (i % 3) * .07).toFixed(2)}"/>`;
      o += "</g>";
    }
    o += `<path d="${land}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="9" stroke-linejoin="round"/><path d="${land}" fill="#2E5A3C"/><image href="climat/${d.ville}.webp" x="${n(CX - H)}" y="${n(CY - H)}" width="${2 * H}" height="${2 * H}" preserveAspectRatio="none" clip-path="url(#l-${uid})"/><path d="${land}" fill="none" stroke="#F3E2AE" stroke-width="2.4" stroke-linejoin="round"/>`;
    rings.forEach((p) => { o += `<circle cx="${n(CX)}" cy="${n(CY)}" r="${n(p * scale)}" fill="none" stroke="#fff" stroke-opacity=".34" stroke-dasharray="2 4"/>`; });
    k.table.map((r, i) => [i * step, r, total[i]]).sort((a, b) => a[2] - b[2]).forEach(([deg, row, all]) => {
      let a = 0; const last = row.reduce((q, v, i) => (v * scale > .4 ? i : q), 0);
      row.forEach((v, i) => { if (v * scale > .15) o += `<path d="${petal(deg, a * scale, (a + v) * scale, i === last)}" fill="${colors[i]}" stroke="${deep}" stroke-width=".9"><title>${n(all)} %</title></path>`; a += v; });
    });
    // le nom des anneaux, là où les pétales et la ville laissent de la place
    const [vx, vy] = d.carte.ville, kx = CX + vx, ky = CY + vy, lab = mini ? rings.filter((_, i) => i % 2 === 1 || rings.length < 3).slice(0, 2) : rings, name = d.noms[lang === "en" ? 1 : 0];
    const cost = (a) => lab.reduce((c, p) => { const [x, y] = at(a, p * scale); const out = Math.hypot(x - HX, y - HY) > R - (mini ? 30 : 20) ? 1 : 0; const near = Math.min(1, 34 / Math.hypot(x - kx, y - ky)) ** 2; const card = [0, 90, 180, 270].some((g) => { const [lx, ly] = at(g, R - (mini ? 22 : 14), HX, HY); return Math.hypot(x - lx, (y - ly) * 1.4) < (mini ? 56 : 30); }) ? 1.5 : 0; return c + out * 2 + near * 2 + card + sum(total.map((v, i) => { const g = Math.abs(((i * step - a + 540) % 360) - 180); return g < (mini ? 32 : 20) && v * scale > p * scale - 14 ? 1 : 0; })); }, 0);
    const best = [...Array(36).keys()].map((i) => i * 10 + 4).sort((a, b) => cost(a) - cost(b))[0], f = mini ? 25 : 11;
    lab.forEach((p) => { const [x, y] = at(best, p * scale); if (Math.hypot(x - HX, y - HY) < R - 14) o += `<text x="${n(x)}" y="${n(y + f * .36)}" text-anchor="middle" font-size="${f}" font-weight="650" fill="#fff" stroke="${deep}" stroke-width="${mini ? 6 : 3}" paint-order="stroke">${p} %</text>`; });
    // la ville : son nom du côté de la terre, sans sortir du hublot
    const fs = mini ? (name.length > 9 ? 25 : 30) : 15, w = name.length * fs * .58, edge = (y) => Math.sqrt(Math.max(0, (R - 12) ** 2 - (y - HY) ** 2)), ty = mini ? (ky - HY < -70 ? ky + 40 : ky - 20) : ky + 5;
    let x = mini ? kx : vx >= -4 ? kx + 11 : kx - 11, anchor = mini ? "middle" : vx >= -4 ? "start" : "end";
    if (!mini && anchor === "start" && x + w > HX + edge(ty)) { x = kx; anchor = "middle"; } if (!mini && anchor === "end" && x - w < HX - edge(ty)) { x = kx; anchor = "middle"; }
    const yy = !mini && anchor === "middle" ? ky - 12 : ty; if (anchor === "middle") x = Math.max(HX - edge(yy) + w / 2, Math.min(HX + edge(yy) - w / 2, x));
    o += `<circle cx="${n(kx)}" cy="${n(ky)}" r="${mini ? 9 : 5}" fill="#E0321F" stroke="#fff" stroke-width="${mini ? 4 : 2.2}"/><text x="${n(x)}" y="${n(yy)}" text-anchor="${anchor}" font-size="${fs}" font-weight="760" fill="#fff" stroke="#14301F" stroke-width="${mini ? 6 : 3.5}" paint-order="stroke">${esc(name)}</text></g>`;
    o += `<circle cx="${HX}" cy="${HY}" r="${R}" fill="none" stroke="#11303C" stroke-width="5"/><circle cx="${HX}" cy="${HY}" r="${R + 7}" fill="none" stroke="#C69A3B" stroke-width="5"/>`;
    for (let a = 0; a < 360; a += 10) { const [x1, y1] = at(a, R + 5, HX, HY), [x2, y2] = at(a, R + 9.5, HX, HY); o += `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="#4E3A0E" stroke-width="${a % 90 ? 1 : 2}"/>`; }
  }
  const letter = (i) => { const [x, y] = at(i * 90, R - (mini ? 22 : 14), HX, HY); return `<text x="${n(x)}" y="${n(y + (mini ? 10 : 5.5))}" text-anchor="middle" font-size="${mini ? 30 : 16}" font-weight="800" fill="#FFD65A" stroke="${deep}" stroke-width="3.5" paint-order="stroke">${t.dirs[i]}</text>`; };
  if (base) o += letter(0) + letter(1) + letter(2); if (words) o += letter(3);
  const say = (v) => String(v).replace(".", lang === "fr" && (!mini || part === "tout") ? "," : "."), edges = k.classes, w = 332 / colors.length;
  const icon = wind ? "M0 9h20a5 5 0 1 0-5-5M0 16h29a5.5 5.5 0 1 1-5.5 5.5M0 23h13a4 4 0 1 1-4 4" : "M0 14q5-8 10 0t10 0 10 0M0 23q5-8 10 0t10 0 10 0";
  if (base) {
    o += `<path transform="translate(14 ${mini ? -50 : -58})${mini ? " scale(1.25)" : ""}" d="${icon}" fill="none" stroke="${wind ? "#E8641F" : "#0E7FA8"}" stroke-width="3.5" stroke-linecap="round"/>`;
    colors.forEach((c, i) => { o += `<rect x="${n(14 + i * w)}" y="${mini ? 408 : 397}" width="${n(w - 2)}" height="${mini ? 18 : 12}" fill="${c}" stroke="#11303C" stroke-width="${mini ? 1.2 : .8}"/>`; });
    if (mini) edges.slice(1).forEach((v, i) => { o += `<text x="${n(13 + (i + 1) * w)}" y="452" text-anchor="middle" font-size="25" font-weight="600" fill="#11303C">${say(v)}</text>`; });
  }
  if (words) {
    if (mini) o += `<text x="68" y="-15" font-size="44" font-weight="800" fill="#07607F">${wind ? t.wind : t.swell}</text><text x="14" y="396" font-size="25" font-weight="700" fill="#11303C">${wind ? t.windMini : t.swellMini}</text>`;
    else {
      o += `<text x="56" y="-37" font-size="25" font-weight="800" fill="#07607F">${wind ? t.wind : t.swell}</text><text x="56" y="-18" font-size="13.5" fill="#3A5A66">${wind ? t.windSub : t.swellSub}</text><text x="14" y="389" font-size="13.5" font-weight="700" fill="#11303C">${wind ? t.windKey : t.swellKey}</text>`;
      colors.forEach((_, i) => { o += `<text x="${n(14 + (i + .5) * w - 1)}" y="427" text-anchor="middle" font-size="12.5" font-weight="600" fill="#11303C">${i === 0 ? `&lt; ${say(edges[1])}` : i === colors.length - 1 ? `&gt; ${say(edges[i])}` : `${say(edges[i])} – ${say(edges[i + 1])}`}</text>`; });
    }
  }
  return o + "</svg>";
}

/** Valeur d'une goutte : la plus petite qui garde le mois le plus arrosé sous huit gouttes. */
const dropOf = (rain) => [1, 2, 5, 10, 20, 25, 50, 75, 100, 150, 200, 250].find((u) => Math.max(...rain) <= 8 * u) || 300;
function rain(d, lang, W = 360, part = "tout") {
  const t = T[lang], mm = d.pluie, deg = d.temperature, { base: back, words } = parts(part), H = 500, L = 38, Rt = W - 16, top = 176, base = 432, wide = W > 500, uid = `p-${d.ville}-${lang}-${W}-${part}`, unit = dropOf(mm), px = (base - top) / (8.4 * unit);
  let lo = Math.floor(Math.min(...deg) - .05), hi = Math.ceil(Math.max(...deg) + .05); const room = () => .16 * (hi - lo); while (hi - lo < 4 || Math.max(...deg) > hi - room() || Math.min(...deg) < lo + room()) { if (Math.max(...deg) > hi - room()) hi++; else lo--; } const jump = hi - lo > 6 ? 2 : 1; if ((hi - lo) % jump) lo--; // place pour les valeurs écrites
  const Y = (v) => base - v * px, Z = (c) => 142 - (c - lo) * 96 / (hi - lo), cw = (Rt - L) / 12, slot = unit * px, dw = Math.min(cw * .84, 23), X = (m) => L + (m + .5) * cw;
  const drop = (x, y, w, h) => `M${n(x)} ${n(y)}C${n(x + w * .16)} ${n(y + h * .3)} ${n(x + w / 2)} ${n(y + h * .42)} ${n(x + w / 2)} ${n(y + h * .67)}A${n(w / 2)} ${n(h * .33)} 0 0 1 ${n(x - w / 2)} ${n(y + h * .67)}C${n(x - w / 2)} ${n(y + h * .42)} ${n(x - w * .16)} ${n(y + h * .3)} ${n(x)} ${n(y)}Z`;
  const top1 = (l, f) => l.indexOf(f(...l)), wet = top1(mm, Math.max), dry = top1(mm, Math.min), hot = top1(deg, Math.max), cold = top1(deg, Math.min), fix = (v) => (part === "tout" ? v.toFixed(1).replace(".", lang === "fr" ? "," : ".") : Math.round(v));
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -46 ${W} ${H + 46}" role="img" aria-label="${esc((d[lang] || {}).altPluie || "")}">`;
  if (back) {
    o += `<defs><linearGradient id="s-${uid}" x2="0" y2="1"><stop offset="0" stop-color="#8FCDE6"/><stop offset=".55" stop-color="#D5EEF3"/><stop offset="1" stop-color="#F4F7E6"/></linearGradient><clipPath id="b-${uid}"><rect width="${W}" height="${H}" rx="6"/></clipPath></defs><rect width="${W}" height="${H}" rx="6" fill="url(#s-${uid})"/>`;
    mm.forEach((v, m) => { if (v < 2 * deg[m]) o += `<rect x="${n(L + m * cw)}" y="36" width="${n(cw + .3)}" height="${base - 36}" fill="#F3CF7A" opacity=".75"/>`; });
    for (let p = 2; p <= 8; p += 2) o += `<path d="M${L} ${n(Y(p * unit))}H${Rt}" stroke="#11303C" stroke-opacity=".18" stroke-dasharray="2 4"/><text x="${L - 6}" y="${n(Y(p * unit) + 4)}" text-anchor="end" font-size="11.5" fill="#11303C">${p * unit}</text>`;
    for (let c = lo; c <= hi; c += jump) o += `<path d="M${L} ${n(Z(c))}H${Rt}" stroke="#A83A0C" stroke-opacity=".22"/><text x="${L - 6}" y="${n(Z(c) + 4)}" text-anchor="end" font-size="11.5" font-weight="650" fill="#A83A0C">${c}°</text>`;
    mm.forEach((v, m) => {
      const x = X(m), full = Math.floor(v / unit + 1e-9), rest = v / unit - full; let s = ""; for (let i = 0; i < full; i++) s += drop(x, base - (i + 1) * slot + .6, dw, slot - 1.2);
      o += `<g><title>${n(v)} mm, ${n(deg[m])} °C</title><path d="${s || "M0 0"}" fill="#1F63C9"/>`;
      if (rest > .02) { const y = base - (full + 1) * slot, shape = drop(x, y + .6, dw, slot - 1.2); o += `<clipPath id="c-${uid}-${m}"><rect x="${n(x - cw / 2)}" y="${n(y + slot * (1 - rest))}" width="${n(cw)}" height="${n(slot * rest)}"/></clipPath><path d="${shape}" fill="#1F63C9" clip-path="url(#c-${uid}-${m})"/><path d="${shape}" fill="none" stroke="#1F63C9" stroke-opacity=".45"/>`; }
      o += "</g>"; if (wide || m === wet || m === dry) o += `<text x="${n(x)}" y="${n(base - Math.ceil(v / unit - .02) * slot - 5)}" text-anchor="middle" font-size="12.5" font-weight="760" fill="#123F8C">${Math.round(v)}</text>`;
    });
    const pts = deg.map((c, m) => [X(m), Z(c)]), line = "M" + pts.map((p) => p.map(n).join(" ")).join("L"), low = Math.min(...deg) + .25 * (Math.max(...deg) - Math.min(...deg));
    o += `<path d="${line}" fill="none" stroke="#FFF6DC" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${line}" fill="none" stroke="#E0521A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    pts.forEach(([x, y]) => { let r = ""; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; r += `M${n(x + 6.6 * Math.cos(a))} ${n(y + 6.6 * Math.sin(a))}L${n(x + 9 * Math.cos(a))} ${n(y + 9 * Math.sin(a))}`; } o += `<circle cx="${n(x)}" cy="${n(y)}" r="9.8" fill="#FFF6DC"/><path d="${r}" stroke="#E0521A" stroke-width="1.7" stroke-linecap="round"/><circle cx="${n(x)}" cy="${n(y)}" r="4.6" fill="#FFC52E" stroke="#E0521A" stroke-width="1.5"/>`; });
    pts.forEach(([x, y], m) => { if (wide || m === hot || m === cold) o += `<text x="${n(x)}" y="${n(y + (deg[m] <= low ? 24 : -14))}" text-anchor="middle" font-size="12.5" font-weight="760" fill="#A83A0C">${fix(deg[m])}°</text>`; });
    const wave = (y, a, l, s) => { let q = `M0 ${y}`; for (let i = 0; i <= W / l; i++) q += `Q${n(i * l + l / 2)} ${n(y + ((i + s) % 2 ? a : -a))} ${n((i + 1) * l)} ${y}`; return q + `V${H}H0Z`; };
    o += `<g clip-path="url(#b-${uid})"><path d="${wave(base + 5, 5, 30, 0)}" fill="#5FB9D0"/><path d="${wave(base + 11, 5, 37, 1)}" fill="#0E7FA8"/><path d="${wave(base + 42, 4, 45, 0)}" fill="#07506B"/></g>`;
    [...t.months].forEach((c, m) => { o += `<text x="${n(X(m))}" y="${base + 34}" text-anchor="middle" font-size="14" font-weight="760" fill="#fff">${c}</text>`; });
    o += `<path d="${drop(20, H - 20, 9, 13)}" fill="#fff"/><rect x="${W - 158}" y="${H - 20}" width="13" height="13" fill="#F3CF7A"/><path d="${drop(22, -42, 21, 32)}" fill="#1F63C9"/>`;
  }
  if (words) o += `<text x="10" y="${top - 12}" font-size="13" font-weight="700" fill="#123F8C">${t.mm}</text><text x="10" y="24" font-size="13" font-weight="700" fill="#A83A0C">${t.deg}</text><text x="31" y="${H - 9}" font-size="12.5" font-weight="600" fill="#fff">${t.drop(unit)}</text><text x="${W - 140}" y="${H - 9}" font-size="12.5" font-weight="600" fill="#fff">${esc(t.dry)}</text><text x="46" y="-17" font-size="${wide ? 27 : 22}" font-weight="800" fill="#07607F">${t.rain}</text>`;
  return o + "</svg>";
}
window.NasmostClimat = { rose, rain, dropOf };
})();
