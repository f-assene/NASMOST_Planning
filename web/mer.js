/*
 * Mer et météo à Kribi, sous les rubriques de la page d'accueil : aujourd'hui et les cinq jours suivants,
 * heure par heure. Les données viennent de feeds/previsions.json, préparé chaque jour à 4 h (tools/build_forecast.py).
 * Toucher ou parcourir le graphique donne les valeurs d'une heure ; le même contenu existe en tableau.
 */
"use strict";
(() => {
const TEXT = {
  fr: { title: "Mer et météo à Kribi", today: "Auj.", updated: (d, h) => `Mis à jour ${d} à ${h}`, updatedToday: "aujourd'hui", updatedDay: (d) => `le ${d}`, days: "Choisir le jour",
    tide: "Marée", wave: "Vagues", wind: "Vent", rain: "Pluie", air: "Air", water: "Eau", moon: "Lune", sun: "Soleil", pm: "PM", bm: "BM", pmLong: "Pleine mer", bmLong: "Basse mer", next: (k, h) => `${k} à ${h}`,
    from: "de", up: "montante", down: "descendante", risk: (n) => `risque ${n} %`, gust: (n) => `rafales ${n}`, lit: (n) => `éclairée à ${n} %`, hour: "Heure", table: "Voir en tableau",
    level: "m, niveau moyen", dirs: ["N", "NE", "E", "SE", "S", "SO", "O", "NO"],
    moons: ["Nouvelle lune", "Premier croissant", "Premier quartier", "Gibbeuse croissante", "Pleine lune", "Gibbeuse décroissante", "Dernier quartier", "Dernier croissant"],
    sky: { sun: "Ensoleillé", part: "Éclaircies", cloud: "Nuageux", fog: "Brume", rain: "Pluie", storm: "Orage" },
    note: "PM : pleine mer, BM : basse mer. Hauteurs par rapport au niveau moyen de la mer. Prévisions de modèles (Open-Meteo), à ne pas utiliser pour naviguer.", none: "Prévisions indisponibles pour le moment." },
  en: { title: "Sea and weather at Kribi", today: "Today", updated: (d, h) => `Updated ${d} at ${h}`, updatedToday: "today", updatedDay: (d) => `on ${d}`, days: "Choose the day",
    tide: "Tide", wave: "Waves", wind: "Wind", rain: "Rain", air: "Air", water: "Water", moon: "Moon", sun: "Sun", pm: "HW", bm: "LW", pmLong: "High water", bmLong: "Low water", next: (k, h) => `${k} at ${h}`,
    from: "from", up: "rising", down: "falling", risk: (n) => `${n}% chance`, gust: (n) => `gusts ${n}`, lit: (n) => `${n}% lit`, hour: "Time", table: "View as a table",
    level: "m, mean level", dirs: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"],
    moons: ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"],
    sky: { sun: "Sunny", part: "Sunny spells", cloud: "Cloudy", fog: "Haze", rain: "Rain", storm: "Thunderstorm" },
    note: "HW: high water, LW: low water. Heights relative to mean sea level. Model forecasts (Open-Meteo), not for navigation.", none: "Forecast unavailable at the moment." },
};
const KRIBI = 3600e3; // UTC+1 toute l'année
const SUN = '<circle cx="12" cy="12" r="4.600"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M4.600 19.400l2.100-2.100M17.300 6.700l2.100-2.100" fill="none" stroke="#FFD23F" stroke-width="2" stroke-linecap="round"/>';
const cloud = (dy) => `<path transform="translate(0 ${dy})" fill="#E6F2F4" d="M7 18a4.200 4.200 0 0 1-.4-8.400A5.600 5.600 0 0 1 17.300 8.700 4.700 4.700 0 0 1 17.600 18z"/>`;
const ICON = {
  sun: `<g fill="#FFD23F">${SUN}</g>`, part: `<g fill="#FFD23F" transform="translate(5.500 -2.500) scale(.76)">${SUN}</g>${cloud(2)}`, cloud: cloud(0), fog: `${cloud(-3)}<path d="M5 18.500h14M7 21.500h10" stroke="#9CC3C9" stroke-width="1.800" stroke-linecap="round"/>`,
  rain: `${cloud(-3)}<path d="M8 17.500l-1.300 4M12.500 17.500l-1.300 4M17 17.500l-1.300 4" stroke="#6CB8FF" stroke-width="2" stroke-linecap="round"/>`, storm: `${cloud(-3)}<path d="M13 14.500l-3.500 4.500h3l-1.500 4 4.500-5.500h-3l1.500-3z" fill="#FFD23F"/>`,
};
const icon = (k, size = 26) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${ICON[k]}</svg>`;
const skyOf = (c) => (c >= 95 ? "storm" : c >= 51 ? "rain" : c >= 45 ? "fog" : c === 3 ? "cloud" : c >= 1 ? "part" : "sun");
/** Ciel d'une journée : celui qui domine entre 7 h et 19 h ; la pluie compte à partir de 2 mm. */
const daySky = (d) => {
  const list = d.ciel.slice(7, 20).map(skyOf), n = (k) => list.filter((x) => x === k).length;
  if (n("storm") && d.total >= 2) return "storm"; if (d.total >= 2) return "rain";
  if (n("rain") + n("storm") >= 6) return "cloud";
  return ["sun", "part", "cloud", "fog"].sort((a, b) => n(b) - n(a))[0];
};
/** Disque de la lune, partie éclairée à droite quand elle croît (ciel de Kribi, tout près de l'équateur). */
const moonSvg = (d, size = 30) => {
  const lit = d.eclairee / 100, grows = d.lune < 4, rx = Math.abs(1 - 2 * lit) * 10, side = grows ? 1 : 0;
  const path = d.lune === 4 || lit > .99 ? "M12 2a10 10 0 1 0 .01 0z" : lit < .01 ? "" : `M12 2A10 10 0 0 ${side} 12 22A${rx} 10 0 0 ${lit > .5 ? side : 1 - side} 12 2z`;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#24505A"/><path d="${path}" fill="#FFF3CF"/></svg>`;
};
const arrow = (deg, size = 16) => `<svg class="vane" viewBox="0 0 16 16" width="${size}" height="${size}" aria-hidden="true" style="transform:rotate(${deg + 180}deg)"><path d="M8 1l4.500 13L8 11l-4.500 3z"/></svg>`;

let chosen = 0, cursor = null, last = null;
function show(el, data, lang, locale) {
  const t = TEXT[lang], now = new Date(Date.now() + KRIBI), iso = now.toISOString(), today = iso.slice(0, 10), hourNow = now.getUTCHours() + now.getUTCMinutes() / 60;
  const days = ((data && data.jours) || []).filter((d) => d.jour >= today).slice(0, 6);
  if (!days.length) { el.innerHTML = `<h3>${t.title}</h3><p class="sea-note">${t.none}</p>`; return; }
  chosen = Math.min(chosen, days.length - 1); last = [el, data, lang, locale];
  const d = days[chosen], isToday = d.jour === today, num = (v, n = 1) => (v == null ? "–" : v.toLocaleString(locale, { minimumFractionDigits: n, maximumFractionDigits: n }).replace("-", "−"));
  const date = (x, o) => new Date(x + "T12:00:00Z").toLocaleDateString(locale, { timeZone: "UTC", ...o }), clock = (h) => (lang === "fr" ? h.replace(":", "h") : h), dir = (deg) => (deg == null ? "" : t.dirs[Math.round(deg / 45) % 8]);
  const at = isToday ? Math.min(23, Math.floor(hourNow)) : 12, hour = cursor == null ? null : cursor, made = data.generated;
  const turn = isToday ? d.pmbm.find((e) => +e.t.slice(0, 2) + e.t.slice(3) / 60 > hourNow) || (days[1] && days[1].pmbm[0]) : d.pmbm[0];
  const peak = d.vague.slice(0, 24).reduce((a, v, i, l) => (v > (l[a] ?? -1) ? i : a), 0), w = isToday ? at : peak, gale = d.vent.slice(0, 24).reduce((a, v, i, l) => (v > (l[a] ?? -1) ? i : a), 0), v = isToday ? at : gale;
  const stat = (k, big, small, mark = "", more = "") => `<div class="stat ${more}"><span>${k}</span><b>${mark}${big}</b><small>${small}</small></div>`;
  el.innerHTML = `<div class="sea-head"><h3>${t.title}</h3><p>${t.updated(made.slice(0, 10) === today ? t.updatedToday : t.updatedDay(date(made.slice(0, 10), { day: "numeric", month: "long" })), clock(made.slice(11, 16)))}</p></div>` +
    `<div class="sea-days" role="group" aria-label="${t.days}">` + days.map((x, i) => { const k = daySky(x); return `<button data-i="${i}" aria-pressed="${i === chosen}" aria-label="${date(x.jour, { weekday: "long", day: "numeric", month: "long" })}, ${t.sky[k]}, ${x.max}°"><span>${x.jour === today ? t.today : `${date(x.jour, { weekday: "short" }).replace(".", "")} ${+x.jour.slice(8)}`}</span>${icon(k, 30)}<b>${x.max}°</b></button>`; }).join("") + `</div>` +
    `<div class="sea-stats">` +
      stat(t.tide, turn ? clock(turn.t) : "–", turn ? `${turn.pm ? t.pmLong : t.bmLong}, ${num(turn.h)}\u00A0m` : "") +
      stat(t.wave, `${num(d.vague[w])} m`, `${num(d.periode[w], 0)} s, ${t.from} ${dir(d.houle[w])}`) +
      stat(t.wind, `${num(d.vent[v], 0)} km/h`, `${t.gust(num(d.rafale[v], 0))}, ${t.from} ${dir(d.dir[v])}`, arrow(d.dir[v] || 0)) +
      stat(t.rain, `${num(d.total)} mm`, t.risk(Math.max(...d.risque.slice(0, 24).map((x) => x || 0)))) +
      stat(t.air, `${d.min}–${d.max}°`, `${t.water} ${num(d.eau[at], 0)}°`) +
      stat(t.moon, t.moons[d.lune], t.lit(d.eclairee), moonSvg(d, 26), "long") + `</div>` +
    `<div class="sea-read" aria-live="off"></div><div class="sea-chart"></div>` +
    `<details class="sea-table"><summary>${t.table}</summary><div><table><thead><tr><th>${t.hour}</th><th>${t.tide} (m)</th><th>${t.wave} (m)</th><th>${t.wind} (km/h)</th><th>${t.rain} (mm)</th><th>${t.air} (°C)</th></tr></thead><tbody>` +
      [0, 3, 6, 9, 12, 15, 18, 21].map((h) => `<tr><th>${clock(String(h).padStart(2, "0") + ":00")}</th><td>${num(d.maree[h], 2)}</td><td>${num(d.vague[h])}</td><td>${num(d.vent[h], 0)} ${dir(d.dir[h])}</td><td>${num(d.pluie[h])}</td><td>${num(d.temp[h], 0)}</td></tr>`).join("") + `</tbody></table></div></details><p class="sea-note">${t.note}</p>`;
  el.querySelectorAll(".sea-days button").forEach((b) => b.onclick = () => { chosen = +b.dataset.i; cursor = null; show(...last); el.querySelector(`[data-i="${chosen}"]`).focus({ preventScroll: true }); });
  draw(el.querySelector(".sea-chart"), d, { t, num, clock, dir, isToday, hourNow });
  read(el, d, hour ?? (isToday ? hourNow : 12), { t, num, clock, dir, fixed: hour });
}
/** Valeurs de l'heure montrée, au-dessus du graphique. */
function read(el, d, hour, { t, num, clock, dir }) {
  const h = Math.max(0, Math.min(23, Math.round(hour))), rising = (d.maree[h + 1] ?? d.maree[h]) >= d.maree[h];
  el.querySelector(".sea-read").innerHTML = `<b>${clock(String(h).padStart(2, "0") + ":00")}</b><span>${t.tide} ${num(d.maree[h], 1)} m, ${rising ? t.up : t.down}</span><span>${t.wave} ${num(d.vague[h])} m</span><span>${t.wind} ${num(d.vent[h], 0)} km/h ${dir(d.dir[h])}</span><span>${t.rain} ${num(d.pluie[h])} mm</span><span>${num(d.temp[h], 0)} °C</span>`;
}
function draw(box, d, x) {
  const { t, num, clock, isToday, hourNow } = x, W = Math.max(280, box.clientWidth), L = 10, R = W - 10, X = (h) => L + (R - L) * h / 24, r1 = (n) => Math.round(n * 10) / 10;
  const rows = { tide: [44, 148], wave: [198, 244], wind: [274, 306], rain: [338, 370] }, H = 396, H24 = [...Array(25).keys()];
  const sunH = (s) => +s.slice(0, 2) + s.slice(3) / 60;
  // marée : courbe lisse entre les heures, calée sur les pleines et basses mers
  const lo = Math.min(...d.maree, ...d.pmbm.map((e) => e.h)), hi = Math.max(...d.maree, ...d.pmbm.map((e) => e.h)), T = (v) => rows.tide[1] - 14 - (v - lo) / (hi - lo || 1) * (rows.tide[1] - rows.tide[0] - 26);
  const smooth = (pts) => pts.reduce((s, p, i) => { if (!i) return `M${r1(p[0])} ${r1(p[1])}`; const a = pts[i - 2] || pts[i - 1], b = pts[i - 1], c = pts[i + 1] || p; return s + `C${r1(b[0] + (p[0] - a[0]) / 6)} ${r1(b[1] + (p[1] - a[1]) / 6)} ${r1(p[0] - (c[0] - b[0]) / 6)} ${r1(p[1] - (c[1] - b[1]) / 6)} ${r1(p[0])} ${r1(p[1])}`; }, "");
  const tide = smooth(H24.map((h) => [X(h), T(d.maree[h])])), top = Math.max(1, Math.ceil(Math.max(...d.vague.map((v) => v || 0)) * 2) / 2), V = (v) => rows.wave[1] - (v || 0) / top * (rows.wave[1] - rows.wave[0]);
  const wave = smooth(H24.map((h) => [X(h), V(d.vague[h])])), wet = Math.max(2, ...d.pluie.map((v) => v || 0)), P = (v) => (v || 0) / wet * (rows.rain[1] - rows.rain[0]), bar = Math.min(14, (R - L) / 24 - 2);
  const title = (y, k, unit) => `<text class="k" x="${L}" y="${y}">${k}<tspan class="u" dx="5">${unit}</tspan></text>`;
  const night = [[0, sunH(d.lever)], [sunH(d.coucher), 24]].map(([a, b]) => `<rect class="night" x="${r1(X(a))}" y="0" width="${r1(X(b) - X(a))}" height="${rows.rain[1]}"/>`).join("");
  const step = W < 520 ? 6 : 3, hours = H24.filter((h) => h % step === 0);
  const turns = d.pmbm.map((e) => { const cx = X(sunH(e.t)), cy = T(e.h), tx = Math.max(L + 26, Math.min(R - 26, cx)), ty = e.pm ? cy - 20 : cy + 17; return `<circle class="turn" cx="${r1(cx)}" cy="${r1(cy)}" r="3.500"/><text class="v" x="${r1(tx)}" y="${r1(ty)}">${e.pm ? t.pm : t.bm} ${clock(e.t)}</text><text class="s" x="${r1(tx)}" y="${r1(ty + 12)}">${num(e.h)} m</text>`; }).join("");
  const winds = H24.slice(0, 24).filter((h) => h % (W < 520 ? 3 : 2) === 1).map((h) => `<g transform="translate(${r1(X(h))} ${rows.wind[0] + 6})"><path class="vane" transform="rotate(${(d.dir[h] || 0) + 180})" d="M0-7l4.500 13L0 3.200-4.500 6z"/></g><text class="v" x="${r1(X(h))}" y="${rows.wind[1]}">${num(d.vent[h], 0)}</text>`).join("");
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.tide} : ${d.pmbm.map((e) => `${e.pm ? t.pmLong : t.bmLong} ${clock(e.t)}, ${num(e.h)} m`).join(" ; ")}">${night}` +
    hours.map((h) => `<path class="grid" d="M${r1(X(h))} 20V${rows.rain[1]}"/><text class="h" x="${r1(Math.max(L + 12, Math.min(R - 12, X(h))))}" y="${H - 8}">${lang24(h, clock)}</text>`).join("") +
    title(12, t.tide, t.level) + `<path class="sea" d="${tide}V${rows.tide[1] + 18}H${L}Z"/><path class="tide" d="${tide}"/>${turns}` +
    title(188, t.wave, "m") + `<path class="wfill" d="${wave}V${rows.wave[1]}H${L}Z"/><path class="wave" d="${wave}"/><text class="s end" x="${R}" y="${r1(V(Math.max(...d.vague)) - 5)}">max ${num(Math.max(...d.vague))} m</text>` +
    title(266, t.wind, "km/h") + winds +
    title(330, t.rain, "mm") + H24.slice(0, 24).map((h) => (d.pluie[h] > 0 ? `<rect class="rain" x="${r1(X(h + .5) - bar / 2)}" y="${r1(rows.rain[1] - Math.max(2, P(d.pluie[h])))}" width="${r1(bar)}" height="${r1(Math.max(2, P(d.pluie[h])))}" rx="2"/>` : "")).join("") + `<path class="base" d="M${L} ${rows.rain[1]}H${R}"/>` + (d.total ? "" : "") +
    (isToday ? `<path class="now" d="M${r1(X(hourNow))} 20V${rows.rain[1]}"/><circle class="dot" cx="${r1(X(hourNow))}" cy="${r1(T(between(d, hourNow)))}" r="6"/>` : "") + `<path class="cross" d="M0 20V${rows.rain[1]}" visibility="hidden"/></svg>`;
  const svg = box.firstChild, cross = svg.querySelector(".cross"), panel = box.parentElement;
  const move = (ev) => { const h = Math.max(0, Math.min(23, Math.round((ev.clientX - svg.getBoundingClientRect().left - L) / (R - L) * 24))); cross.setAttribute("transform", `translate(${r1(X(h))} 0)`); cross.setAttribute("visibility", "visible"); cursor = h; read(panel, d, h, x); };
  svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move);
  svg.addEventListener("pointerleave", (ev) => { if (ev.pointerType !== "mouse") return; cross.setAttribute("visibility", "hidden"); cursor = null; read(panel, d, isToday ? hourNow : 12, x); });
}
const lang24 = (h, clock) => clock(String(h).padStart(2, "0") + ":00").replace(/00$/, (m) => (clock("1:0").includes("h") ? "" : m));
/** Hauteur de la marée à une heure quelconque : demi-cosinus entre deux renversements, sinon entre deux heures. */
const between = (d, h) => { const i = Math.min(23, Math.floor(h)); return d.maree[i] + (d.maree[i + 1] - d.maree[i]) * (h - i); };
let width = innerWidth; addEventListener("resize", () => { if (innerWidth !== width && last && last[0].isConnected) { width = innerWidth; show(...last); } });
window.NasmostSea = { show };
})();
