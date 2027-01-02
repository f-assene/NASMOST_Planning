/*
 * Mer et météo à Kribi ou dans une autre ville côtière, sous les rubriques de la page d'accueil : aujourd'hui et
 * les cinq jours suivants, heure par heure. Les données viennent de feeds/previsions.json (Kribi) et feeds/mer/<ville>.json,
 * préparés chaque jour à 4 h (tools/build_forecast.py). En dessous : le climat de Kribi (tools/build_climat.py).
 * Toucher ou parcourir le graphique donne les valeurs d'une heure ; le même contenu existe en tableau.
 */
"use strict";
(() => {
const TEXT = {
  fr: { title: (c) => (c === "Le Cap" ? ["La mer au", "Cap"] : ["La mer à", c]), pick: "Choisir une ville", change: "Changer de ville", close: "Fermer", wait: "Chargement du bulletin…", far: (n) => `Marée, vagues et eau : point de mer à ${n} km de la ville.`, today: "Auj.", updated: (d, h) => `Bulletin ${d}, ${h}`, updatedToday: "d'aujourd'hui", updatedDay: (d) => `du ${d}`, days: "Choisir le jour",
    tide: "Marée", wave: "Vagues", wind: "Vent", rain: "Pluie", air: "Air", pm: "PM", bm: "BM", pmLong: "Pleine mer", bmLong: "Basse mer", hour: "Heure", table: "Voir en tableau", max: (n) => `jusqu'à ${n} m`, dry: "Pas de pluie annoncée", total: (n) => `${n} mm dans la journée`,
    from: ["du nord", "du nord-est", "de l'est", "du sud-est", "du sud", "du sud-ouest", "de l'ouest", "du nord-ouest"], dirs: ["N", "NE", "E", "SE", "S", "SO", "O", "NO"],
    moons: ["Nouvelle lune", "Premier croissant de lune", "Premier quartier de lune", "Lune gibbeuse croissante", "Pleine lune", "Lune gibbeuse décroissante", "Dernier quartier de lune", "Dernier croissant de lune"],
    sky: { sun: "ciel dégagé", part: "belles éclaircies", cloud: "ciel nuageux", fog: "brume", rain: "averses", storm: "orages" },
    sea: ["Mer calme", "Mer belle", "Mer peu agitée", "Mer agitée", "Mer forte", "Mer très forte"], breeze: ["Vent calme", "Légère brise", "Petite brise", "Jolie brise", "Bonne brise", "Vent frais", "Grand vent"],
    moment: (h) => (h < 12 ? "ce matin" : h < 18 ? "cet après-midi" : "ce soir"), day: (d) => d, sun: (a, b) => `Le soleil se lève à ${a} et se couche à ${b}`, lit: (n) => `disque éclairé à ${n}\u00A0%`,
    goes: (e, t) => (e.pm ? `La mer monte jusqu'à la pleine mer de ${t}.` : `La mer descend jusqu'à la basse mer de ${t}.`), tides: (a) => `Pleine mer à ${a.filter((e) => e.pm).map((e) => e.c).join(" et ")}, basse mer à ${a.filter((e) => !e.pm).map((e) => e.c).join(" et ")}.`,
    waves: (h, p, f) => `Les vagues font ${h} m et viennent ${f}, une toutes les ${p} secondes.`, winds: (b, v, f, g) => `${b} ${f}, ${v} km/h avec des pointes à ${g}.`, temps: (s, a, w) => `${s.charAt(0).toUpperCase() + s.slice(1)}, ${a} °C dans l'air et ${w} °C dans l'eau.`,
    shower: (h) => `Averse possible vers ${h}.`, at: (h, o) => `À ${h} : marée à ${o.m} m qui ${o.up ? "monte" : "descend"}, vagues de ${o.w} m, vent ${o.f} à ${o.v} km/h, ${o.t} °C${o.r ? `, pluie ${o.r} mm` : ""}.`,
    note: "PM : pleine mer ; BM : basse mer ; hauteurs par rapport au niveau moyen. Touchez le graphique pour lire une heure. Prévisions de modèles (Open-Meteo), à ne pas utiliser pour naviguer. Photos : pirogues à Kribi, Omoniyi David ; eau, Matt Hardy (Unsplash).", none: "Le bulletin n'est pas disponible pour le moment." },
  en: { title: (c) => ["The sea at", c], pick: "Choose a city", change: "Change city", close: "Close", wait: "Loading the bulletin…", far: (n) => `Tide, waves and water: sea point ${n} km from the city.`, today: "Today", updated: (d, h) => `${d} bulletin, ${h}`, updatedToday: "Today's", updatedDay: (d) => d, days: "Choose the day",
    tide: "Tide", wave: "Waves", wind: "Wind", rain: "Rain", air: "Air", pm: "HW", bm: "LW", pmLong: "High water", bmLong: "Low water", hour: "Time", table: "View as a table", max: (n) => `up to ${n} m`, dry: "No rain expected", total: (n) => `${n} mm over the day`,
    from: ["from the north", "from the north-east", "from the east", "from the south-east", "from the south", "from the south-west", "from the west", "from the north-west"], dirs: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"],
    moons: ["New moon", "Waxing crescent moon", "First quarter moon", "Waxing gibbous moon", "Full moon", "Waning gibbous moon", "Last quarter moon", "Waning crescent moon"],
    sky: { sun: "clear sky", part: "sunny spells", cloud: "cloudy sky", fog: "haze", rain: "showers", storm: "thunderstorms" },
    sea: ["Calm sea", "Smooth sea", "Slight sea", "Moderate sea", "Rough sea", "Very rough sea"], breeze: ["Calm wind", "Light breeze", "Gentle breeze", "Moderate breeze", "Fresh breeze", "Strong breeze", "High wind"],
    moment: (h) => (h < 12 ? "this morning" : h < 18 ? "this afternoon" : "this evening"), day: (d) => `on ${d}`, sun: (a, b) => `The sun rises at ${a} and sets at ${b}`, lit: (n) => `${n}% lit`,
    goes: (e, t) => (e.pm ? `The sea is rising until high water at ${t}.` : `The sea is falling until low water at ${t}.`), tides: (a) => `High water at ${a.filter((e) => e.pm).map((e) => e.c).join(" and ")}, low water at ${a.filter((e) => !e.pm).map((e) => e.c).join(" and ")}.`,
    waves: (h, p, f) => `Waves are ${h} m ${f}, one every ${p} seconds.`, winds: (b, v, f, g) => `${b} ${f}, ${v} km/h with gusts of ${g}.`, temps: (s, a, w) => `${s.charAt(0).toUpperCase() + s.slice(1)}, ${a} °C in the air and ${w} °C in the water.`,
    shower: (h) => `A shower is possible around ${h}.`, at: (h, o) => `At ${h}: tide at ${o.m} m and ${o.up ? "rising" : "falling"}, waves of ${o.w} m, wind ${o.f} at ${o.v} km/h, ${o.t} °C${o.r ? `, rain ${o.r} mm` : ""}.`,
    note: "HW: high water; LW: low water; heights relative to mean sea level. Touch the chart to read an hour. Model forecasts (Open-Meteo), not for navigation. Photos: canoes at Kribi, Omoniyi David; water, Matt Hardy (Unsplash).", none: "The bulletin is not available at the moment." },
};
/** Pays (drapeau dans drapeaux/), puis leurs villes : le Cameroun d'abord, les autres par ordre alphabétique. */
const COUNTRIES = [
  ["cm", "Cameroun", "Cameroon", [["kribi", "Kribi"], ["douala", "Douala"], ["limbe", "Limbé", "Limbe"], ["idenau", "Idenau"], ["campo", "Campo"]]],
  ["za", "Afrique du Sud", "South Africa", [["le-cap", "Le Cap", "Cape Town"]]],
  ["ao", "Angola", "Angola", [["luanda", "Luanda"], ["soyo", "Soyo"], ["benguela", "Benguela"]]],
  ["cg", "Congo", "Congo", [["pointe-noire", "Pointe-Noire"]]],
  ["ci", "Côte d'Ivoire", "Côte d'Ivoire", [["abidjan", "Abidjan"], ["san-pedro", "San Pedro"]]],
  ["ga", "Gabon", "Gabon", [["libreville", "Libreville"]]],
  ["gh", "Ghana", "Ghana", [["accra", "Accra"], ["takoradi", "Takoradi"]]],
  ["gn", "Guinée", "Guinea", [["conakry", "Conakry"]]],
  ["gw", "Guinée-Bissau", "Guinea-Bissau", [["bissau", "Bissau"]]],
  ["gq", "Guinée équatoriale", "Equatorial Guinea", [["bata", "Bata"], ["malabo", "Malabo"]]],
  ["lr", "Liberia", "Liberia", [["monrovia", "Monrovia"]]],
  ["na", "Namibie", "Namibia", [["luderitz", "Lüderitz"]]],
  ["ng", "Nigeria", "Nigeria", [["lagos", "Lagos"], ["port-harcourt", "Port Harcourt"]]],
  ["st", "São Tomé-et-Príncipe", "São Tomé and Príncipe", [["sao-tome", "São Tomé"]]],
  ["sn", "Sénégal", "Senegal", [["dakar", "Dakar"]]],
  ["sl", "Sierra Leone", "Sierra Leone", [["freetown", "Freetown"]]],
  ["tg", "Togo", "Togo", [["lome", "Lomé"]]],
];
const CITY = Object.fromEntries(COUNTRIES.flatMap((c) => c[3].map((v) => [v[0], { fr: v[1], en: v[2] || v[1] }])));
let city = "kribi"; try { const kept = localStorage.getItem("seaCity"); if (CITY[kept]) city = kept; } catch { /* stockage refusé */ }
/** Fichier des prévisions de la ville choisie. */
const file = () => (city === "kribi" ? "feeds/previsions.json" : `feeds/mer/${city}.json`);
const SUN = '<circle cx="12" cy="12" r="4.600"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M4.600 19.400l2.100-2.100M17.300 6.700l2.100-2.100" fill="none" stroke="#FFD23F" stroke-width="2" stroke-linecap="round"/>';
const cloud = (dy) => `<path transform="translate(0 ${dy})" fill="#FFFFFF" stroke="#7FA3B5" stroke-width="1" d="M7 18a4.200 4.200 0 0 1-.4-8.400A5.600 5.600 0 0 1 17.300 8.700 4.700 4.700 0 0 1 17.600 18z"/>`;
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
/** Disque de la lune, partie éclairée à droite quand elle croît (ciel de Kribi, près de l'équateur), à gauche au Cap et à Lüderitz. */
const moonSvg = (d, size = 30, south = false) => {
  const lit = d.eclairee / 100, grows = (d.lune < 4) !== south, rx = Math.abs(1 - 2 * lit) * 10, side = grows ? 1 : 0;
  const path = d.lune === 4 || lit > .99 ? "M12 2a10 10 0 1 0 .01 0z" : lit < .01 ? "" : `M12 2A10 10 0 0 ${side} 12 22A${rx} 10 0 0 ${lit > .5 ? side : 1 - side} 12 2z`;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#24505A"/><path d="${path}" fill="#FFF3CF"/></svg>`;
};
/** État de la mer (échelle de Douglas) et force du vent (Beaufort), en mots de marin. */
const rank = (v, steps) => { const i = steps.findIndex((s) => v <= s); return i < 0 ? steps.length : i; };
const seaState = (m) => rank(m, [.1, .5, 1.25, 2.5, 4]), breeze = (k) => rank(k, [5, 11, 19, 28, 38, 49]);
const WIND = ["#1E8E6A", "#1E8E6A", "#1E8E6A", "#C77700", "#D2521A", "#C22D2D", "#8F1D46"];

let chosen = 0, cursor = null, last = null, waiting = false, onCity = null;
/** Choix de la ville : une fenêtre, les villes rangées par pays. */
function pick() {
  const [el, , lang] = last, t = TEXT[lang], box = document.createElement("dialog"); box.className = "sea-cities"; box.setAttribute("aria-label", t.pick);
  const list = [COUNTRIES[0], ...COUNTRIES.slice(1).sort((a, b) => a[lang === "en" ? 2 : 1].localeCompare(b[lang === "en" ? 2 : 1], lang))];
  box.innerHTML = `<header><h2>${t.pick}</h2><button class="x">${t.close}</button></header><div class="in">` + list.map((c) => `<section><h3><img src="drapeaux/${c[0]}.webp" width="32" height="24" alt="">${c[lang === "en" ? 2 : 1]}</h3><div>` +
    c[3].map(([id]) => `<button data-city="${id}" aria-pressed="${id === city}">${CITY[id][lang]}</button>`).join("") + `</div></section>`).join("") + `</div>`;
  box.addEventListener("close", () => { box.remove(); const b = el.querySelector(".sea-city"); if (b) b.focus({ preventScroll: true }); });
  box.addEventListener("click", (ev) => {
    if (ev.target === box || ev.target.closest(".x")) { box.close(); return; }
    const b = ev.target.closest("[data-city]"); if (!b) return;
    if (b.dataset.city !== city) {
      city = b.dataset.city; try { localStorage.setItem("seaCity", city); } catch { /* le choix vaut pour cette visite */ }
      chosen = 0; cursor = null; waiting = true; show(el, null, lang, last[3]); if (onCity) onCity();
    }
    box.close();
  });
  document.body.append(box); box.showModal(); const now = box.querySelector("[aria-pressed=true]"); if (now) now.focus();
}
function show(el, data, lang, locale) {
  const t = TEXT[lang], now = new Date(Date.now() + ((data && data.decalage) ?? 1) * 3600e3), iso = now.toISOString(), today = iso.slice(0, 10), hourNow = now.getUTCHours() + now.getUTCMinutes() / 60;
  const days = ((data && data.jours) || []).filter((d) => d.jour >= today).slice(0, 6);
  const name = t.title(CITY[city][lang]), head = `<h3>${name[0]} <button class="sea-city" aria-haspopup="dialog" title="${t.change}"><span>${name[1]}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg></button></h3>`;
  el.classList.toggle("other", city !== "kribi"); last = [el, data, lang, locale];
  if (!days.length) { el.innerHTML = `<div class="sea-photo">${head}</div><p class="sea-wait">${waiting ? t.wait : t.none}</p>`; el.querySelector(".sea-city").onclick = pick; return; }
  chosen = Math.min(chosen, days.length - 1);
  const d = days[chosen], isToday = d.jour === today, num = (v, n = 1) => (v == null ? "–" : v.toLocaleString(locale, { minimumFractionDigits: n, maximumFractionDigits: n }).replace("-", "−"));
  const date = (x, o) => new Date(x + "T12:00:00Z").toLocaleDateString(locale, { timeZone: "UTC", ...o }), clock = (h) => (lang === "fr" ? h.replace(":", "h").replace(/^0/, "").replace(/h00$/, "h") : h), dir = (deg) => (deg == null ? 0 : Math.round(deg / 45) % 8);
  const most = (l) => l.slice(0, 24).reduce((a, v, i) => (v > (l[a] ?? -1) ? i : a), 0), made = data.generated, h = isToday ? Math.min(23, Math.round(hourNow)) : 12, w = isToday ? h : most(d.vague), v = isToday ? h : most(d.vent);
  const next = isToday ? d.pmbm.find((e) => +e.t.slice(0, 2) + e.t.slice(3) / 60 > hourNow) || (days[1] && days[1].pmbm[0]) : null, wet = d.pluie.findIndex((x, i) => i >= (isToday ? h : 6) && i < 24 && x >= .5);
  const state = `${t.sea[seaState(d.vague[w])]} ${isToday ? t.moment(hourNow) : t.day(date(d.jour, { weekday: "long" }))}`;
  const story = [next ? t.goes(next, clock(next.t)) : t.tides(d.pmbm.map((e) => ({ pm: e.pm, c: clock(e.t) }))), t.waves(num(d.vague[w]), num(d.periode[w], 0), t.from[dir(d.houle[w])]),
    t.winds(t.breeze[breeze(d.vent[v])], num(d.vent[v], 0), t.from[dir(d.dir[v])], num(d.rafale[v], 0)), t.temps(t.sky[daySky(d)], isToday ? num(d.temp[h], 0) : d.max, num(d.eau[h], 0)), wet >= 0 ? t.shower(clock(String(wet).padStart(2, "0") + ":00")) : ""];
  el.innerHTML = `<div class="sea-photo">${head}<p>${t.updated(made.slice(0, 10) === today ? t.updatedToday : t.updatedDay(date(made.slice(0, 10), { day: "numeric", month: "long" })), clock(made.slice(11, 16)))}</p></div>` +
    `<div class="sea-days" role="group" aria-label="${t.days}">` + days.map((x, i) => { const k = daySky(x); return `<button data-i="${i}" aria-pressed="${i === chosen}" aria-label="${date(x.jour, { weekday: "long", day: "numeric", month: "long" })}, ${t.sky[k]}, ${x.max}°"><span>${x.jour === today ? t.today : `${date(x.jour, { weekday: "short" }).replace(".", "")} ${+x.jour.slice(8)}`}</span>${icon(k, 32)}<b>${x.max}°</b></button>`; }).join("") + `</div>` +
    `<div class="sea-story"><h4>${state}</h4><p>${story.filter(Boolean).join(" ")}</p></div><div class="sea-chart"></div><p class="sea-read" aria-live="off"></p>` +
    `<p class="sea-sky">${moonSvg(d, 34, data.decalage === 2)}<span>${t.moons[d.lune]}, ${t.lit(d.eclairee)}. ${t.sun(clock(d.lever), clock(d.coucher))}.</span></p>` +
    `<details class="sea-table"><summary>${t.table}</summary><div><table><thead><tr><th>${t.hour}</th><th>${t.tide} (m)</th><th>${t.wave} (m)</th><th>${t.wind} (km/h)</th><th>${t.rain} (mm)</th><th>${t.air} (°C)</th></tr></thead><tbody>` +
      [0, 3, 6, 9, 12, 15, 18, 21].map((k) => `<tr><th>${clock(String(k).padStart(2, "0") + ":00")}</th><td>${num(d.maree[k], 2)}</td><td>${num(d.vague[k])}</td><td>${num(d.vent[k], 0)} ${t.dirs[dir(d.dir[k])]}</td><td>${num(d.pluie[k])}</td><td>${num(d.temp[k], 0)}</td></tr>`).join("") + `</tbody></table></div></details><p class="sea-note">${d && data.distance >= 15 ? t.far(data.distance) + " " : ""}${t.note}</p>`;
  el.querySelector(".sea-city").onclick = pick;
  el.querySelectorAll(".sea-days button").forEach((b) => b.onclick = () => { chosen = +b.dataset.i; cursor = null; show(...last); el.querySelector(`[data-i="${chosen}"]`).focus({ preventScroll: true }); });
  const x = { t, num, clock, dir, isToday, hourNow };
  draw(el.querySelector(".sea-chart"), d, x); read(el, d, cursor ?? (isToday ? hourNow : 12), x);
}
/** L'heure montrée, en une phrase. */
function read(el, d, hour, { t, num, clock, dir }) {
  const h = Math.max(0, Math.min(23, Math.round(hour)));
  el.querySelector(".sea-read").textContent = t.at(clock(String(h).padStart(2, "0") + ":00"), { m: num(d.maree[h]), up: (d.maree[h + 1] ?? d.maree[h]) >= d.maree[h], w: num(d.vague[h]), v: num(d.vent[h], 0), f: t.from[dir(d.dir[h])], t: num(d.temp[h], 0), r: d.pluie[h] ? num(d.pluie[h]) : "" });
}
/** La journée comme on la voit de la plage : le ciel aux couleurs de l'heure, la mer qui monte et descend, puis dessous les vagues, le vent et la pluie. */
function draw(box, d, x) {
  const { t, num, clock, isToday, hourNow } = x, W = Math.max(280, box.clientWidth), L = 12, R = W - 12, X = (h) => L + (R - L) * h / 24, r1 = (n) => Math.round(n * 10) / 10, wide = W >= 620;
  const SEA = 292, H = 520, H24 = [...Array(25).keys()], sunH = (s) => +s.slice(0, 2) + s.slice(3) / 60, up = sunH(d.lever), down = sunH(d.coucher);
  const lo = Math.min(...d.maree, ...d.pmbm.map((e) => e.h)), hi = Math.max(...d.maree, ...d.pmbm.map((e) => e.h)), T = (v) => 228 - (v - lo) / (hi - lo || 1) * 82;
  const smooth = (pts) => pts.reduce((s, p, i) => { if (!i) return `M${r1(p[0])} ${r1(p[1])}`; const a = pts[i - 2] || pts[i - 1], b = pts[i - 1], c = pts[i + 1] || p; return s + `C${r1(b[0] + (p[0] - a[0]) / 6)} ${r1(b[1] + (p[1] - a[1]) / 6)} ${r1(p[0] - (c[0] - b[0]) / 6)} ${r1(p[1] - (c[1] - b[1]) / 6)} ${r1(p[0])} ${r1(p[1])}`; }, "");
  const between = (h) => { const i = Math.min(23, Math.floor(h)); return d.maree[i] + (d.maree[i + 1] - d.maree[i]) * (h - i); };
  const line = smooth([[0, T(d.maree[0])], ...H24.map((h) => [X(h), T(d.maree[h])]), [W, T(d.maree[24])]]).slice(1), crest = "M" + line;
  // clapot : de petites vagues posées sur la marée, plus hautes quand la houle l'est
  const chop = (amp, len, phase) => { let s = ""; for (let p = -60; p <= W + 60; p += 4) { const h = Math.max(0, Math.min(24, (p - L) / (R - L) * 24)); s += `${s ? "L" : "M"}${p} ${r1(T(between(h)) + amp * Math.sin(p / len + phase))}`; } return s; };
  const amp = 1.6 + 2.6 * Math.min(2, Math.max(...d.vague)), stop = (h, c) => `<stop offset="${r1(Math.max(0, Math.min(100, X(h) / W * 100)))}%" stop-color="${c}"/>`;
  const sky = `<linearGradient id="seaSky">${[[0, "#16264F"], [up - 1.6, "#22386F"], [up - .2, "#6F83B8"], [up + 1.4, "#8CC9EE"], [12, "#4DB6F0"], [down - 1.6, "#86C4EA"], [down + .1, "#7D83B8"], [down + 1.6, "#2B3A73"], [24, "#16264F"]].map(([h, c]) => stop(h, c)).join("")}</linearGradient>`;
  const glow = [[up, "#FFB45C"], [down, "#FF7A4D"]].map(([h, c], i) => `<radialGradient id="seaGlow${i}"><stop offset="0" stop-color="${c}"/><stop offset=".45" stop-color="${c}" stop-opacity=".62"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join(""), shine = [up, down].map((h, i) => `<ellipse cx="${r1(X(h))}" cy="205" rx="${r1((R - L) * .15)}" ry="125" fill="url(#seaGlow${i})"/>`).join("");
  const tag = (cx, y, a, b, below) => { const w = (a.length + b.length) * 6.4 + 22, c = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, cx)); return `<g class="tag"><path d="M${r1(cx)} ${below ? y - 14 : y + 24}V${below ? y : y + 10}"/><rect x="${r1(c - w / 2)}" y="${y - (below ? 0 : 12)}" width="${r1(w)}" height="23" rx="4"/><text x="${r1(c)}" y="${y + (below ? 16 : 4)}"><tspan class="b">${a}</tspan> ${b}</text></g>`; };
  const turns = d.pmbm.map((e) => tag(X(sunH(e.t)), r1(T(e.h)) + (e.pm ? -25 : 15), `${e.pm ? t.pm : t.bm} ${clock(e.t)}`, W < 330 ? num(e.h) : `${num(e.h)} m`, !e.pm)).join("");
  const weather = (wide ? [3, 6, 9, 12, 15, 18, 21] : [4, 8, 12, 16, 20]).map((h) => { const dark = h < up || h > down, k = skyOf(d.ciel[h]), night = dark && (k === "sun" || k === "part"); return `<g transform="translate(${r1(X(h) - 13)} 14)">${night ? `<circle cx="13" cy="13" r="8" fill="#FFF3CF"/>` : `<g transform="scale(1.080)">${ICON[k]}</g>`}</g><text class="deg" x="${r1(X(h))}" y="58">${num(d.temp[h], 0)}°</text>`; }).join("");
  // sous la mer, mêmes heures
  const big = Math.max(.6, Math.max(...d.vague.map((v) => v || 0)) * 1.15), V = (v) => 388 - (v || 0) / big * 38, swell = smooth(H24.map((h) => [X(h), V(d.vague[h])])), wet = Math.max(2, ...d.pluie.map((v) => v || 0)), bar = Math.min(15, (R - L) / 24 - 2);
  const title = (y, k, more) => `<text class="k" x="${L}" y="${y}">${k}<tspan class="u" dx="7">${more}</tspan></text>`;
  const winds = H24.slice(0, 24).filter((h) => h % (wide ? 2 : 3) === 1).map((h) => { const z = .8 + Math.min(1, d.vent[h] / 40) * .7; return `<g transform="translate(${r1(X(h))} 430)"><path fill="${WIND[breeze(d.vent[h])]}" transform="rotate(${(d.dir[h] || 0) + 180}) scale(${r1(z * 10) / 10})" d="M0-10l6.500 9H2.600V9h-5.200V-1h-3.900z"/></g><text class="v" x="${r1(X(h))}" y="457">${num(d.vent[h], 0)}</text>`; }).join("");
  const rain = H24.slice(0, 24).map((h) => { const q = d.pluie[h] || 0; if (!q) return ""; const z = Math.max(10, q / wet * 30), c = r1(Math.min(5, bar / 2)); return `<path class="rain" d="M${r1(X(h + .5))} ${r1(504 - z)}l${c} ${r1(z - c)}a${c} ${c} 0 1 1-${r1(2 * c)} 0z"/>`; }).join("");
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.tide} : ${d.pmbm.map((e) => `${e.pm ? t.pmLong : t.bmLong} ${clock(e.t)}, ${num(e.h)} m`).join(" ; ")}"><defs>${sky}${glow}<clipPath id="seaSkyBox"><rect width="${W}" height="${SEA}"/></clipPath><clipPath id="seaClip"><path d="${crest}V${SEA}H0Z"/></clipPath><linearGradient id="seaDeep" x2="0" y2="1"><stop offset=".45" stop-color="#03303F" stop-opacity="0"/><stop offset="1" stop-color="#03303F" stop-opacity=".55"/></linearGradient><linearGradient id="seaFoam" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient></defs>` +
    `<g class="air"><rect width="${W}" height="${SEA}" fill="url(#seaSky)"/><image class="clouds" href="photos/mer-ciel.webp" x="-40" width="${W + 80}" height="${SEA - 50}" preserveAspectRatio="xMidYMid slice"/></g><g clip-path="url(#seaSkyBox)">${shine}</g>${weather}` +
    `<path class="back" d="${chop(amp * 1.2, 23, 1.4)}V${SEA}H-60Z" transform="translate(0 -4)"/><g clip-path="url(#seaClip)"><image class="water" href="photos/mer-eau.webp" x="-50" y="120" width="${W + 100}" height="${SEA - 120}" preserveAspectRatio="xMidYMid slice"/><rect y="120" width="${W}" height="${SEA - 120}" fill="url(#seaDeep)"/></g><path class="foam two" d="${chop(amp, 15, 3)}"/><path class="foam" d="${chop(amp, 19, 0)}"/>` +
    `<path class="shore" d="M0 ${SEA}V${SEA - 7}C${W * .2} ${SEA - 16} ${W * .33} ${SEA + 2} ${W * .5} ${SEA - 7}S${W * .82} ${SEA - 15} ${W} ${SEA - 5}V${SEA + 1}Z"/>` + (isToday ? `<path class="now" d="M${r1(X(hourNow))} 66V505"/><circle class="dot" cx="${r1(X(hourNow))}" cy="${r1(T(between(hourNow)))}" r="7"/>` : "") + turns +
    (wide ? H24.filter((h) => h % 3 === 0) : [0, 6, 12, 18, 24]).map((h) => `<path class="tick" d="M${r1(X(h))} ${SEA + 2}v5M${r1(X(h))} 340V505"/><text class="h" x="${r1(Math.max(20, Math.min(W - 20, X(h))))}" y="${SEA + 20}">${h === 24 ? (clock("10:00").includes("h") ? "24h" : "24:00") : h ? clock(String(h).padStart(2, "0") + ":00") : clock("00:00").includes("h") || clock("10:00").includes("h") ? "0h" : "00:00"}</text>`).join("") +
    title(339, t.wave, t.max(num(Math.max(...d.vague)))) + `<path class="swell" d="${swell}V392H${L}Z"/><path class="top" d="${swell}"/>` + title(412, t.wind, "km/h") + winds + title(478, t.rain, d.total ? t.total(num(d.total)) : t.dry) + rain + `<path class="base" d="M${L} 505.500H${R}"/>` +
    `<path class="cross" d="M0 66V505" visibility="hidden"/></svg>`;
  const svg = box.firstChild, cross = svg.querySelector(".cross"), panel = box.parentElement;
  const move = (ev) => { const h = Math.max(0, Math.min(23, Math.round((ev.clientX - svg.getBoundingClientRect().left - L) / (R - L) * 24))); cross.setAttribute("transform", `translate(${r1(X(h))} 0)`); cross.setAttribute("visibility", "visible"); cursor = h; read(panel, d, h, x); };
  svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move);
  svg.addEventListener("pointerleave", (ev) => { if (ev.pointerType !== "mouse") return; cross.setAttribute("visibility", "hidden"); cursor = null; read(panel, d, isToday ? hourNow : 12, x); });
}
let width = innerWidth; addEventListener("resize", () => { if (innerWidth !== width && last && last[0].isConnected) { width = innerWidth; show(...last); } });
/** Le climat de Kribi : trois figures en SVG, dans le texte de la page pour garder sa police. */
const CLIMATE = {
  fr: { title: "Le climat de Kribi", years: "Moyennes de dix ans, de 2016 à 2025",
    wind: "<b>Le vent</b> souffle de la mer vers la terre : 83\u00A0% du temps, il vient du secteur sud-ouest. Il fait 15\u00A0km/h en moyenne et 20\u00A0km/h en août, son mois le plus fort.",
    swell: "<b>La houle</b> arrive presque toujours du sud-ouest, de l'Atlantique Sud. Les vagues font 0,9\u00A0m en moyenne, 1,1\u00A0m en juillet et en août, et dépassent 1,5\u00A0m moins de 2\u00A0% du temps.",
    rain: "<b>La pluie</b> apporte 2\u00A0250\u00A0mm par an, en deux saisons : mars à juin, puis août à novembre, avec un maximum en septembre. Décembre et janvier sont secs, et février est juste à la limite. L'air reste entre 25 et 27\u00A0°C toute l'année.",
    table: "Voir les chiffres", cols: ["Mois", "Pluie (mm)", "Température (°C)", "Vent (km/h)", "Vagues (m)"], source: "Vent et vagues au large de Kribi, température à terre près de la ville : réanalyse ERA5 (Copernicus, via Open-Meteo). Les vagues comptent la mer du vent et la houle, qui domine ici. Pluie : CHIRPS 2.0. Terre : Esri World Imagery (Esri, Vantor, Earthstar Geographics et la communauté SIG). Trait de côte : Natural Earth." },
  en: { title: "The climate of Kribi", years: "Ten-year averages, 2016 to 2025",
    wind: "<b>The wind</b> blows from sea to land: 83% of the time it comes from the south-west sector. It averages 15\u00A0km/h, and 20\u00A0km/h in August, its strongest month.",
    swell: "<b>The swell</b> almost always arrives from the south-west, from the South Atlantic. Waves average 0.9\u00A0m, 1.1\u00A0m in July and August, and exceed 1.5\u00A0m less than 2% of the time.",
    rain: "<b>Rain</b> brings 2,250\u00A0mm a year in two seasons: March to June, then August to November, with a peak in September. December and January are dry, and February is right on the limit. The air stays between 25 and 27\u00A0°C all year.",
    table: "View the figures", cols: ["Month", "Rain (mm)", "Temperature (°C)", "Wind (km/h)", "Waves (m)"], source: "Wind and waves off Kribi, temperature on land near the city: ERA5 reanalysis (Copernicus, via Open-Meteo). Waves include wind sea and swell, which dominates here. Rain: CHIRPS 2.0. Land: Esri World Imagery (Esri, Vantor, Earthstar Geographics and the GIS User Community). Coastline: Natural Earth." },
};
const MONTHS = { rain: [29.1, 55, 158.8, 216.1, 264, 194.7, 136.2, 222.7, 393.4, 325.6, 212, 41.7], air: [26.79, 27.34, 27.16, 27, 26.71, 25.87, 25.11, 24.92, 25.27, 25.7, 26.11, 26.6],
  wind: [4.11, 4.31, 3.93, 3.46, 3.41, 4.35, 5.19, 5.56, 4.58, 3.67, 3.53, 3.81], wave: [.74, .76, .77, .83, .88, 1.04, 1.12, 1.14, .99, .84, .76, .72] };
function climate(el, lang, locale, load) {
  const t = CLIMATE[lang], n = (v, d) => v.toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
  const figure = (k, text) => `<figure class="${k}"><div data-svg="${k}"></div><div data-svg="${k}-${k === "pluie" ? "large" : "mini"}"></div><figcaption>${text}</figcaption></figure>`;
  el.innerHTML = `<h3>${t.title}</h3><p class="years">${t.years}</p><div class="figures">${figure("vent", t.wind)}${figure("houle", t.swell)}${figure("pluie", t.rain)}</div>` +
    `<details class="sea-table"><summary>${t.table}</summary><div><table><thead><tr>${t.cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>` + MONTHS.rain.map((r, i) => `<tr><th>${new Date(Date.UTC(2025, i, 15)).toLocaleDateString(locale, { month: "long", timeZone: "UTC" })}</th><td>${n(r, 0)}</td><td>${n(MONTHS.air[i], 1)}</td><td>${n(MONTHS.wind[i] * 3.6, 0)}</td><td>${n(MONTHS.wave[i], 2)}</td></tr>`).join("") + `</tbody></table></div></details><p class="sea-note">${t.source}</p>`;
  el.querySelectorAll("[data-svg]").forEach(async (box) => { try { box.innerHTML = await load(`climat/${box.dataset.svg}-${lang}.svg`); } catch { /* le commentaire reste lisible */ } });
}
window.NasmostSea = { show: (...a) => { waiting = false; show(...a); }, file, climate, city: () => city, changed: (f) => { onCity = f; } };
})();
