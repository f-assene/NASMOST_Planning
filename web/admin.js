/*
 * NASMOST Planning (web) — page d'administration.
 * Deux onglets : « Statistiques » (fréquentation GoatCounter) et « Programmes »
 * (édition des emplois du temps déjà publiés, écrits directement dans le dépôt GitHub
 * via un jeton personnel gardé UNIQUEMENT dans l'onglet de l'administrateur, 1 heure au plus,
 * et seulement sur ADMIN_HOST).
 * Chargée seulement sur #/admin.
 */
"use strict";
(function () {

// ISO 3166-1 : code à deux lettres (GoatCounter) -> code numérique (carte world-atlas).
const ISO_NUMERIC = Object.fromEntries(("AF004 AL008 DZ012 AS016 AD020 AO024 AI660 AQ010 AG028 AR032 AM051 AW533 AU036 AT040 AZ031 BS044 BH048 BD050 BB052 BY112 BE056 BZ084 BJ204 BM060 BT064 BO068 BA070 BW072 BR076 BN096 BG100 BF854 BI108 CV132 KH116 CM120 CA124 KY136 CF140 TD148 CL152 CN156 CO170 KM174 CG178 CD180 CK184 CR188 CI384 HR191 CU192 CW531 CY196 CZ203 DK208 DJ262 DM212 DO214 EC218 EG818 SV222 GQ226 ER232 EE233 SZ748 ET231 FK238 FO234 FJ242 FI246 FR250 GF254 PF258 TF260 GA266 GM270 GE268 DE276 GH288 GI292 GR300 GL304 GD308 GP312 GU316 GT320 GG831 GN324 GW624 GY328 HT332 HN340 HK344 HU348 IS352 IN356 ID360 IR364 IQ368 IE372 IM833 IL376 IT380 JM388 JP392 JE832 JO400 KZ398 KE404 KI296 KP408 KR410 KW414 KG417 LA418 LV428 LB422 LS426 LR430 LY434 LI438 LT440 LU442 MO446 MG450 MW454 MY458 MV462 ML466 MT470 MH584 MQ474 MR478 MU480 YT175 MX484 FM583 MD498 MC492 MN496 ME499 MS500 MA504 MZ508 MM104 NA516 NR520 NP524 NL528 NC540 NZ554 NI558 NE562 NG566 MK807 NO578 OM512 PK586 PW585 PS275 PA591 PG598 PY600 PE604 PH608 PL616 PT620 PR630 QA634 RE638 RO642 RU643 RW646 KN659 LC662 VC670 WS882 SM674 ST678 SA682 SN686 RS688 SC690 SL694 SG702 SK703 SI705 SB090 SO706 ZA710 SS728 ES724 LK144 SD729 SR740 SE752 CH756 SY760 TW158 TJ762 TZ834 TH764 TL626 TG768 TO776 TT780 TN788 TR792 TM795 TC796 TV798 UG800 UA804 AE784 GB826 US840 UY858 UZ860 VU548 VE862 VN704 VG092 VI850 EH732 YE887 ZM894 ZW716 XK-99")
  .split(" ").map((c) => [c.slice(0, 2), c.slice(2)]));

// Échelle séquentielle (une teinte, du clair au foncé) : bleu marin de l'application ; gris sable = aucune visite.
const RAMP = ["#D6E6EE", "#A9CBDA", "#6FA6C2", "#2F7BA3", "#0B3954"];
const NO_DATA = "#E9E4DB";

// --- Constantes partagées avec le converter (tools/timetable_to_ics.py) : même format .ics.
const REPO = "f-assene/NASMOST_Planning";
const BRANCH = "main";
const TIMEZONE = "Africa/Douala";
const DEFAULT_LOCATION = "Campus Ebouyè";
const TOKEN_KEY = "nasmost.ghtoken";
const TOKEN_TTL = 60 * 60 * 1000; // le jeton est oublié au bout d'une heure
// Le jeton n'est accepté que sur cette adresse : sur f-assene.github.io, tous les sites GitHub Pages
// du compte partagent le même stockage et pourraient le lire.
const ADMIN_HOST = "nasmost-planning.pages.dev";
const ADMIN_URL = `https://${ADMIN_HOST}/#/admin/programmes`;
const tokenAllowed = () => [ADMIN_HOST, "localhost", "127.0.0.1"].includes(location.hostname);
const raw = (path) => `https://raw.githubusercontent.com/${REPO}/${BRANCH}/` + path.split("/").map(encodeURIComponent).join("/");
const plainUp = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

const ADMIN_TEXTS = {
  fr: {
    title: "Statistiques", note: "Visites de la version web, comptées sans cookies ni données personnelles (GoatCounter). Mises à jour toutes les 3 heures.",
    last30: "30 derniers jours", all: "Depuis le lancement", visits: "Visites (site)", appOpens: "Ouvertures de l'appli", countries: "Pays", topCountry: "Premier pays",
    map: "Visites par pays", daily: "Visites par jour", byCountry: "Pays", pages: "Pages les plus vues", browsers: "Navigateurs",
    systems: "Systèmes", sizes: "Tailles d'écran", share: "Part", none: "Aucune visite sur cette période.",
    missing: "Les statistiques ne sont pas encore disponibles : le comptage commence à la mise en ligne du site (compte GoatCounter et clé d'API à configurer, voir le guide).",
    noVisits: "aucune visite", visit: (n) => `${n.toLocaleString("fr-FR")} visite${n > 1 ? "s" : ""}`, updated: (d) => `Mis à jour le ${d}`,
    mapError: "La carte n'a pas pu être chargée (connexion ?) : le tableau ci-dessous donne les mêmes chiffres.",
  },
  en: {
    title: "Statistics", note: "Visits to the web version, counted without cookies or personal data (GoatCounter). Updated every 3 hours.",
    last30: "Last 30 days", all: "Since launch", visits: "Web visits", appOpens: "App opens", countries: "Countries", topCountry: "Top country",
    map: "Visits by country", daily: "Visits per day", byCountry: "Country", pages: "Most viewed pages", browsers: "Browsers",
    systems: "Operating systems", sizes: "Screen sizes", share: "Share", none: "No visits in this period.",
    missing: "Statistics are not available yet: counting starts when the site goes live (GoatCounter account and API key to be configured, see the guide).",
    noVisits: "no visits", visit: (n) => `${n.toLocaleString("en-GB")} visit${n > 1 ? "s" : ""}`, updated: (d) => `Updated ${d}`,
    mapError: "The map could not be loaded (connection?): the table below gives the same figures.",
  },
};

const EDITOR_TEXTS = {
  fr: {
    tabStats: "Statistiques", tabEdit: "Programmes",
    editTitle: "Modifier un programme publié",
    editIntro: "Choisissez une classe et une semaine, modifiez les séances, puis enregistrez. La mise à jour apparaît dans l'application et sur le site en une à deux minutes.",
    tokenTitle: "Accès (réservé à l'administrateur)",
    tokenHelp: "Pour enregistrer, un jeton GitHub personnel (droit « Contents : Read and write » sur le dépôt NASMOST_Planning) est nécessaire. Il reste UNIQUEMENT dans cet onglet, est oublié à sa fermeture ou après une heure, et n'est jamais publié. À ne pas utiliser sur un ordinateur partagé.",
    tokenPlaceholder: "Collez votre jeton GitHub ici",
    tokenSave: "Utiliser le jeton", tokenForget: "Oublier le jeton",
    tokenSet: "✓ Jeton actif dans cet onglet (une heure au plus).", tokenNone: "Aucun jeton : l'édition est en lecture seule.",
    tokenClassic: "Attention : ce jeton « classique » peut donner accès à tous vos dépôts. Préférez un jeton « fine-grained » limité à NASMOST_Planning.",
    tokenElsewhere: "Par sécurité, l'enregistrement se fait uniquement sur l'adresse principale du site. Ne collez pas votre jeton ici.", tokenOpen: "Ouvrir l'administration sur l'adresse principale",
    pick: "Classe et semaine", pickNone: "— choisir —", loadErr: "Programme illisible.",
    cols: { day: "Jour", start: "Début", end: "Fin", title: "Intitulé", code: "Code", room: "Salle", teacher: "Enseignant", hours: "Volumes (CM/TD/TP/TPE)", type: "Type", del: "" },
    types: { course: "Cours", study: "Études", holiday: "Férié" },
    addRow: "+ Ajouter une séance", save: "Enregistrer", saving: "Enregistrement…",
    savedOk: "Enregistré. La mise à jour sera visible dans l'application et sur le site d'ici une à deux minutes.",
    saveErr: "Échec de l'enregistrement : ", confirmSave: "Enregistrer ce programme dans le dépôt (il remplacera la version actuelle dans l'application et le site) ?",
    needToken: "Collez d'abord votre jeton GitHub ci-dessus.", empty: "Aucune séance : ajoutez-en une.",
    weekOf: (d) => `semaine du ${d}`,
  },
  en: {
    tabStats: "Statistics", tabEdit: "Timetables",
    editTitle: "Edit a published timetable",
    editIntro: "Pick a class and a week, edit the sessions, then save. The update appears in the app and on the site within one to two minutes.",
    tokenTitle: "Access (administrator only)",
    tokenHelp: "To save, a personal GitHub token (permission “Contents: Read and write” on the NASMOST_Planning repository) is required. It stays ONLY in this tab, is forgotten when the tab closes or after one hour, and is never published. Do not use on a shared computer.",
    tokenPlaceholder: "Paste your GitHub token here",
    tokenSave: "Use token", tokenForget: "Forget token",
    tokenSet: "✓ Token active in this tab (one hour at most).", tokenNone: "No token: editing is read-only.",
    tokenClassic: "Warning: this “classic” token may give access to all your repositories. Prefer a fine-grained token limited to NASMOST_Planning.",
    tokenElsewhere: "For security, saving is only possible on the site's main address. Do not paste your token here.", tokenOpen: "Open administration on the main address",
    pick: "Class and week", pickNone: "— choose —", loadErr: "Timetable unreadable.",
    cols: { day: "Day", start: "Start", end: "End", title: "Title", code: "Code", room: "Room", teacher: "Lecturer", hours: "Hours (CM/TD/TP/TPE)", type: "Type", del: "" },
    types: { course: "Class", study: "Study", holiday: "Holiday" },
    addRow: "+ Add a session", save: "Save", saving: "Saving…",
    savedOk: "Saved. The update will show in the app and on the site within one to two minutes.",
    saveErr: "Could not save: ", confirmSave: "Save this timetable to the repository (it will replace the current version in the app and on the site)?",
    needToken: "Paste your GitHub token above first.", empty: "No session: add one.",
    weekOf: (d) => `week of ${d}`,
  },
};

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script"); s.src = src; s.onload = resolve; s.onerror = reject; document.head.appendChild(s);
  });
}

function adminTabs(active, lang, esc) {
  const t = EDITOR_TEXTS[lang] || EDITOR_TEXTS.fr;
  return `<div class="chips admin-tabs">` +
    `<button class="chip ${active === "stats" ? "selected" : ""}" data-admin-tab="stats">${esc(t.tabStats)}</button>` +
    `<button class="chip ${active === "programmes" ? "selected" : ""}" data-admin-tab="programmes">${esc(t.tabEdit)}</button>` +
    `</div>`;
}
function wireAdminTabs(main) {
  main.querySelectorAll("[data-admin-tab]").forEach((b) =>
    b.onclick = () => window.go(b.dataset.adminTab === "programmes" ? "#/admin/programmes" : "#/admin"));
}

window.renderAdmin = async function renderAdmin(main, lang, view) {
  const esc = window.nasmostEscape;
  if (view === "programmes") return renderPrograms(main, lang, esc);

  const t = ADMIN_TEXTS[lang] || ADMIN_TEXTS.fr;
  const periodKey = view === "all" ? "all" : "last30";
  main.innerHTML = adminTabs("stats", lang, esc) + `<div class="empty">…</div>`;
  let stats = null;
  try { const r = await fetch("feeds/stats.json", { cache: "no-cache" }); if (r.ok) stats = await r.json(); } catch { /* pas encore de statistiques */ }
  if (!stats) { main.innerHTML = adminTabs("stats", lang, esc) + `<div class="card"><h2>${esc(t.title)}</h2><div class="text">${esc(t.missing)}</div></div>`; wireAdminTabs(main); return; }
  const period = stats[periodKey] || stats.last30;
  const regionName = (() => { try { const dn = new Intl.DisplayNames([lang], { type: "region" }); return (c) => { try { return dn.of(c); } catch { return c; } }; } catch { return (c) => c; } })();
  const countries = (period.locations || []).filter((l) => l.count > 0 && l.id && l.id.length === 2)
    .map((l) => ({ code: l.id.toUpperCase(), name: regionName(l.id.toUpperCase()) || l.name, count: l.count })).sort((a, b) => b.count - a.count);
  const total = period.total || 0, max = countries.length ? countries[0].count : 0;
  const breaks = max ? [...new Set([1, 2, 3, 4].map((k) => Math.max(1, Math.round(Math.pow(max, k / 5)))))] : [];
  const colorOf = (n) => { if (!n) return NO_DATA; let i = 0; while (i < breaks.length && n > breaks[i]) i++; return RAMP[Math.min(i, RAMP.length - 1)]; };
  const pct = (n) => (!total ? "–" : (100 * n) / total < 1 ? "< 1 %" : `${Math.round((100 * n) / total)} %`);
  const table = (title, list, nameOf = (r) => r.name) => list && list.length ? `<div class="card"><h2>${esc(title)}</h2><table class="stats-table"><tbody>` +
    list.slice(0, 12).map((r) => `<tr><td>${esc(nameOf(r))}</td><td class="num">${r.count.toLocaleString()}</td><td class="num muted">${pct(r.count)}</td></tr>`).join("") + `</tbody></table></div>` : "";
  const updated = new Date(stats.generated).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { dateStyle: "medium", timeStyle: "short" });

  main.innerHTML = adminTabs("stats", lang, esc) +
    `<div class="chips">` + [["last30", t.last30], ["all", t.all]].map(([k, l]) => `<button class="chip ${k === periodKey ? "selected" : ""}" data-period="${k}">${esc(l)}</button>`).join("") + `</div>` +
    `<div class="kpis"><div class="kpi"><div class="value">${total.toLocaleString()}</div><div class="label">${esc(t.visits)}</div></div>` +
    `<div class="kpi"><div class="value">${(period.app || 0).toLocaleString()}</div><div class="label">${esc(t.appOpens)}</div></div>` +
    `<div class="kpi"><div class="value">${countries.length}</div><div class="label">${esc(t.countries)}</div></div>` +
    `<div class="kpi"><div class="value small-value">${esc(countries[0] ? countries[0].name : "–")}</div><div class="label">${esc(t.topCountry)}</div></div></div>` +
    `<div class="card"><h2>${esc(t.map)}</h2><div id="worldMap" class="world-map"></div><div class="map-legend">` +
    `<span><i style="background:${NO_DATA}"></i>0</span>` + RAMP.slice(0, breaks.length + 1).map((c, i) => {
      const lo = i === 0 ? 1 : breaks[i - 1] + 1, hi = i < breaks.length ? breaks[i] : max;
      return `<span><i style="background:${c}"></i>${lo === hi ? lo : `${lo}–${hi}`}</span>`;
    }).join("") + `</div></div>` +
    `<div class="card"><h2>${esc(t.daily)}</h2><div id="dailyChart"></div></div>` +
    (countries.length ? table(t.byCountry, countries) : `<div class="card"><div class="text">${esc(t.none)}</div></div>`) +
    table(t.pages, period.pages) + table(t.browsers, period.browsers) + table(t.systems, period.systems) + table(t.sizes, period.sizes) +
    `<p class="small center">${esc(t.note)}<br>${esc(t.updated(updated))}</p><div id="statsTip" class="stats-tip" hidden></div>`;
  wireAdminTabs(main);
  main.querySelectorAll("[data-period]").forEach((b) => b.onclick = () => window.go(`#/admin/${b.dataset.period}`));

  const tip = document.getElementById("statsTip");
  const showTip = (ev, html) => { tip.innerHTML = html; tip.hidden = false; const x = Math.min(ev.clientX + 12, innerWidth - tip.offsetWidth - 8); tip.style.left = x + "px"; tip.style.top = (ev.clientY - tip.offsetHeight - 12) + "px"; };
  const hideTip = () => (tip.hidden = true);

  const days = period.days || [], chart = document.getElementById("dailyChart");
  if (days.length) {
    const w = 640, h = 220, pad = { l: 52, r: 6, t: 12, b: 34 }, peak = Math.max(1, ...days.map((d) => d.count));
    const bw = (w - pad.l - pad.r) / days.length, y = (v) => pad.t + (h - pad.t - pad.b) * (1 - v / peak);
    const ticks = [0, Math.ceil(peak / 2), peak];
    let s = `<svg viewBox="0 0 ${w} ${h}" class="daily-svg" role="img" aria-label="${esc(t.daily)}">`;
    s += ticks.map((v) => `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${pad.l - 6}" y="${y(v) + 7}" class="axis" text-anchor="end">${v}</text>`).join("");
    days.forEach((d, i) => {
      const x = pad.l + i * bw + 1, bh = Math.max(0, h - pad.b - y(d.count));
      s += `<rect class="bar" x="${x}" y="${h - pad.b - bh}" width="${Math.max(1, bw - 2)}" height="${bh}" rx="${Math.min(4, bw / 3)}" data-day="${d.day}" data-count="${d.count}"/>`;
      s += `<rect class="hit" x="${pad.l + i * bw}" y="${pad.t}" width="${bw}" height="${h - pad.t - pad.b}" data-day="${d.day}" data-count="${d.count}"/>`;
    });
    const label = (d) => new Date(d + "T12:00:00").toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short" });
    s += `<text x="${pad.l}" y="${h - 8}" class="axis">${esc(label(days[0].day))}</text><text x="${w - pad.r}" y="${h - 8}" class="axis" text-anchor="end">${esc(label(days[days.length - 1].day))}</text></svg>`;
    chart.innerHTML = s;
    chart.querySelectorAll(".hit").forEach((r) => {
      const show = (ev) => showTip(ev, `<strong>${esc(label(r.dataset.day))}</strong><br>${esc(t.visit(+r.dataset.count))}`);
      r.addEventListener("pointermove", show); r.addEventListener("pointerdown", show); r.addEventListener("pointerleave", hideTip);
    });
  } else chart.innerHTML = `<div class="small">${esc(t.none)}</div>`;

  const mapEl = document.getElementById("worldMap");
  try {
    await loadScript("vendor/d3-7.9.0.min.js");
    await loadScript("vendor/topojson-client-3.1.0.min.js");
    if (!window.worldAtlas) window.worldAtlas = await (await fetch("vendor/world-atlas-2.0.2-countries-110m.json")).json();
    const byNumeric = Object.fromEntries(countries.map((c) => [ISO_NUMERIC[c.code], c]));
    const land = topojson.feature(window.worldAtlas, window.worldAtlas.objects.countries).features.filter((f) => f.id !== "010");
    const w = 640, h = 330, projection = d3.geoNaturalEarth1().fitSize([w, h], { type: "FeatureCollection", features: land });
    const path = d3.geoPath(projection);
    const svgEl = d3.select(mapEl).append("svg").attr("viewBox", `0 0 ${w} ${h}`).attr("class", "map-svg").attr("role", "img").attr("aria-label", t.map);
    svgEl.selectAll("path").data(land).join("path").attr("d", path)
      .attr("fill", (f) => colorOf(byNumeric[f.id] ? byNumeric[f.id].count : 0)).attr("class", "country")
      .on("pointermove pointerdown", (ev, f) => {
        const c = byNumeric[f.id], name = c ? c.name : (f.properties && f.properties.name) || "";
        showTip(ev, `<strong>${esc(name)}</strong><br>${esc(c ? t.visit(c.count) + " · " + pct(c.count) : t.noVisits)}`);
      })
      .on("pointerleave", hideTip);
  } catch {
    mapEl.innerHTML = `<div class="small">${esc(t.mapError)}</div>`;
  }
};

/* =========================================================================================
 *  Onglet « Programmes » : édition des emplois du temps déjà publiés.
 * ========================================================================================= */

const EDITOR_CSS = `
.edit-grid{width:100%;border-collapse:collapse;font-size:14px}
.edit-grid th,.edit-grid td{border:1px solid var(--line,#ddd);padding:4px;vertical-align:top}
.edit-grid th{background:var(--sand,#f1ece3);font-weight:600;text-align:left;white-space:nowrap}
.edit-grid input,.edit-grid select{width:100%;box-sizing:border-box;border:1px solid transparent;background:transparent;padding:4px;font:inherit}
.edit-grid input:focus,.edit-grid select:focus{border-color:var(--bar,#0B3954);outline:none;background:#fff}
.edit-wrap{overflow-x:auto}
.edit-grid .col-del{width:34px;text-align:center}
.edit-del{border:none;background:none;color:#b00;font-size:18px;cursor:pointer;line-height:1}
.edit-row-free input.freehide{visibility:hidden}
.edit-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
.edit-msg{margin-top:10px}
.edit-msg.ok{color:#0a7d32}.edit-msg.err{color:#b00}
.token-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}
.token-row input{flex:1;min-width:220px;padding:8px;border:1px solid var(--line,#ccc);border-radius:8px;font:inherit}`;

// Jeton : stockage de l'onglet (sessionStorage), avec heure d'expiration.
function getToken() {
  if (!tokenAllowed()) return "";
  try {
    const saved = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || "null");
    if (saved && saved.value && Date.now() < saved.until) return saved.value;
    sessionStorage.removeItem(TOKEN_KEY);
  } catch { /* navigation privée */ }
  return "";
}
function setToken(v) {
  try {
    if (v && tokenAllowed()) sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ value: v, until: Date.now() + TOKEN_TTL }));
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch { /* navigation privée */ }
}

const two = (n) => String(n).padStart(2, "0");
const pad2 = two;

function unfoldIcs(text) { return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n[ \t]/g, ""); }
function unescapeIcs(v) { return v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1"); }
function escapeIcs(v) { return String(v).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }
function foldIcs(line) {
  if (line.length <= 73) return line;
  let out = "", cur = "";
  for (const ch of line) { if ((cur + ch).length > 73) { out += cur + "\r\n "; cur = ch; } else cur += ch; }
  return out + cur;
}
function icsParts(v) { const m = String(v).match(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/); return m ? { y: +m[1], mo: +m[2], d: +m[3], hh: +m[4], mi: +m[5] } : null; }
const partsToDate = (p) => new Date(p.y, p.mo - 1, p.d, p.hh, p.mi);
const partsKey = (p) => partsToDate(p).getTime();

// Parse un .ics en modèle éditable : { ec, dept, level, sessions:[{startP,endP,summary,code,teacher,hours,room,free}] }
function parseEditIcs(text) {
  const lines = unfoldIcs(text).split("\n");
  const cal = { ec: null, dept: "", level: "", sessions: [] };
  let ev = null, inAlarm = false;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") { ev = {}; continue; }
    if (line === "END:VEVENT") { if (ev) cal.sessions.push(ev); ev = null; continue; }
    if (line === "BEGIN:VALARM") { inAlarm = true; continue; }
    if (line === "END:VALARM") { inAlarm = false; continue; }
    const c = line.indexOf(":"); if (c < 0) continue;
    const name = line.slice(0, c).split(";")[0].toUpperCase(), value = line.slice(c + 1);
    if (ev && !inAlarm) ev[name] = value;
    else if (!ev && name === "X-NASMOST-EC") cal.ec = value;
  }
  cal.sessions = cal.sessions.map((e) => {
    const cat = (e.CATEGORIES || "").split(",")[0].trim(), dash = cat.indexOf("-");
    const dept = dash > 0 ? cat.slice(0, dash) : cat, level = dash > 0 ? cat.slice(dash + 1) : "";
    if (dept && !cal.dept) { cal.dept = dept; cal.level = level; }
    const startP = icsParts(e.DTSTART || ""), endP = icsParts(e.DTEND || "");
    const summary = unescapeIcs(e.SUMMARY || "").trim();
    const desc = unescapeIcs(e.DESCRIPTION || "");
    const loc = unescapeIcs(e.LOCATION || "");
    const dl = desc.split("\n").map((l) => l.trim()).filter(Boolean);
    const codeRe = /\(?\b([A-Z]{2,5}-[0-9X]{2,5})\b\)?/;
    const code = (summary.match(codeRe) || [])[1] || dl.map((l) => (l.match(codeRe) || [])[1]).find(Boolean) || "";
    const teacherLine = dl.find((l) => l.toLowerCase().startsWith("avec "));
    const teacher = teacherLine ? teacherLine.slice(5).trim() : "";
    const hoursLine = dl.find((l) => l !== teacherLine && /\b(CM|TD|TP|TPE)\b/i.test(l));
    const hours = hoursLine || "";
    const room = loc.startsWith(DEFAULT_LOCATION) ? loc.slice(DEFAULT_LOCATION.length).replace(/^[,\s]+/, "") : loc;
    const free = ["ETUDE", "FERIE", "CONGE", "VACANCES", "PAUSE"].some((k) => plainUp(summary).includes(k));
    return { startP, endP, summary: free ? "" : summary, code, teacher, hours, room, free, freeKind: plainUp(summary).includes("FERIE") ? "holiday" : "study" };
  }).filter((s) => s.startP && s.endP).sort((a, b) => partsKey(a.startP) - partsKey(b.startP));
  return cal;
}

function buildManualIcs(cal) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ENSTMO NASMOST Planning//admin-edit//FR",
    "X-NASMOST-MANUAL:1", "X-NASMOST-SOURCE:" + escapeIcs("édition manuelle (admin)")];
  if (cal.ec) L.push("X-NASMOST-EC:" + cal.ec);
  const sorted = cal.sessions.slice().sort((a, b) => partsKey(a.startP) - partsKey(b.startP));
  for (const s of sorted) {
    const sp = s.startP, ep = s.endP;
    const ds = `${sp.y}${two(sp.mo)}${two(sp.d)}T${two(sp.hh)}${two(sp.mi)}00`;
    const de = `${ep.y}${two(ep.mo)}${two(ep.d)}T${two(ep.hh)}${two(ep.mi)}00`;
    const uid = `${cal.dept}-${cal.level}-${sp.y}${two(sp.mo)}${two(sp.d)}t${two(sp.hh)}${two(sp.mi)}@nasmost-planning`.toLowerCase();
    L.push("BEGIN:VEVENT", `UID:${uid}`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${TIMEZONE}:${ds}`, `DTEND;TZID=${TIMEZONE}:${de}`, `CATEGORIES:${cal.dept}-${cal.level}`);
    if (s.free) {
      const label = s.freeKind === "holiday" ? "FERIE" : "ETUDES";
      L.push(`SUMMARY:${label}`, "DESCRIPTION:Heures creuses", "END:VEVENT");
      continue;
    }
    let desc = `Cours de ${s.summary}` + (s.code ? ` (${s.code})` : "");
    if (s.teacher) desc += `\navec ${s.teacher}`;
    if (s.hours) desc += `\n${s.hours}`;
    L.push(`SUMMARY:${escapeIcs(s.summary)}`, `DESCRIPTION:${escapeIcs(desc)}`,
      `LOCATION:${escapeIcs(DEFAULT_LOCATION + (s.room ? `, ${s.room}` : ""))}`);
    for (const m of (sp.hh < 12 ? [30, 15] : [15])) {
      L.push("BEGIN:VALARM", `TRIGGER:-PT${m}M`, "ACTION:DISPLAY", `DESCRIPTION:${escapeIcs(s.summary)} dans ${m} min`, "END:VALARM");
    }
    L.push("END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.map(foldIcs).join("\r\n") + "\r\n";
}

function b64utf8(str) { return btoa(unescape(encodeURIComponent(str))); }

async function githubSave(path, content, token) {
  const api = `https://api.github.com/repos/${REPO}/contents/` + path.split("/").map(encodeURIComponent).join("/");
  const head = { Authorization: `token ${token}`, Accept: "application/vnd.github+json" };
  const g = await fetch(api + `?ref=${BRANCH}&t=${Date.now()}`, { headers: head, cache: "no-cache" });
  if (g.status === 401) throw new Error("jeton invalide ou expiré.");
  if (g.status === 404) throw new Error("fichier introuvable dans le dépôt.");
  if (!g.ok) throw new Error("lecture impossible (" + g.status + ").");
  const sha = (await g.json()).sha;
  const body = { message: `admin : edition manuelle de ${path} [skip ci]`, content: b64utf8(content), sha, branch: BRANCH };
  const p = await fetch(api, { method: "PUT", headers: { ...head, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!p.ok) { const e = await p.json().catch(() => ({})); throw new Error(e.message || ("échec (" + p.status + ").")); }
  return (await p.json()).commit.sha;
}

// Liste des .ics éditables à partir de index.json.
async function listTimetables() {
  const index = JSON.parse(await (await fetch(raw("index.json"), { cache: "no-cache" })).text());
  const out = [];
  for (const item of (index.tree || [])) {
    if (item.type !== "blob") continue;
    const m = item.path.match(/^([^/]+)\/(.+)\.ics$/i);
    if (!m) continue;
    const name = m[2];
    const dm = name.match(/^(.+)_(\d{2})_(\d{2})_(\d{2})_(\d{2})_(\d{4})$/);
    if (!dm) continue;
    const headParts = dm[1].split("_");
    const dept = headParts[0], level = headParts.slice(1).join("_");
    const start = new Date(+dm[6], +dm[3] - 1, +dm[2]);
    out.push({ path: item.path, dept, level, start });
  }
  out.sort((a, b) => a.dept.localeCompare(b.dept) || b.start - a.start || a.level.localeCompare(b.level));
  return out;
}

function weekMonday(files, cal) {
  // Lundi de la semaine : minimum des dates des séances, ramené au lundi.
  const dates = cal.sessions.map((s) => partsToDate(s.startP)).filter(Boolean);
  const min = dates.length ? new Date(Math.min(...dates)) : new Date();
  const mon = new Date(min.getFullYear(), min.getMonth(), min.getDate());
  mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  return mon;
}

async function renderPrograms(main, lang, esc) {
  const t = EDITOR_TEXTS[lang] || EDITOR_TEXTS.fr;
  const fmtDate = (d) => d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const dayName = (d) => d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { weekday: "short", day: "2-digit", month: "2-digit" });

  main.innerHTML = adminTabs("programmes", lang, esc) +
    `<style>${EDITOR_CSS}</style>` +
    `<div class="card"><h2>${esc(t.editTitle)}</h2><div class="text">${esc(t.editIntro)}</div></div>` +
    `<div class="card"><h3>${esc(t.tokenTitle)}</h3>` + (!tokenAllowed()
      ? `<div class="text">${esc(t.tokenElsewhere)}</div><div style="margin-top:10px"><a class="outline-button" href="${ADMIN_URL}">${esc(t.tokenOpen)}</a></div></div>`
      : `<div class="small">${esc(t.tokenHelp)}</div>` +
    `<div class="token-row"><input id="ghToken" type="password" autocomplete="off" placeholder="${esc(t.tokenPlaceholder)}">` +
    `<button class="chip" id="tokSave">${esc(t.tokenSave)}</button><button class="chip" id="tokForget">${esc(t.tokenForget)}</button></div>` +
    `<div class="small" id="tokStatus"></div></div>`) +
    `<div class="card"><h3>${esc(t.pick)}</h3><select id="ttPick" class="chip" style="max-width:100%"><option value="">${esc(t.pickNone)}</option></select></div>` +
    `<div id="editArea"></div>`;
  wireAdminTabs(main);

  const $ = (id) => document.getElementById(id);
  const tokStatus = () => {
    const token = getToken();
    $("tokStatus").textContent = token ? t.tokenSet + (token.startsWith("ghp_") ? " " + t.tokenClassic : "") : t.tokenNone;
  };
  if (tokenAllowed()) {
    tokStatus();
    $("tokSave").onclick = () => { const v = $("ghToken").value.trim(); if (v) { setToken(v); $("ghToken").value = ""; } tokStatus(); };
    $("tokForget").onclick = () => { setToken(""); $("ghToken").value = ""; tokStatus(); };
  }

  let files = [];
  try { files = await listTimetables(); } catch { $("editArea").innerHTML = `<div class="card"><div class="text">${esc(t.loadErr)}</div></div>`; return; }
  const pick = $("ttPick");
  pick.innerHTML = `<option value="">${esc(t.pickNone)}</option>` + files.map((f, i) =>
    `<option value="${i}">${esc(`${f.dept} ${f.level} — ${t.weekOf(fmtDate(f.start))}`)}</option>`).join("");

  let cal = null, monday = null, selFile = null;

  function renderTable() {
    const area = $("editArea");
    const weekDays = Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(d.getDate() + i); return d; });
    const dayOpts = (sel) => weekDays.map((d, i) => `<option value="${i}" ${i === sel ? "selected" : ""}>${esc(dayName(d))}</option>`).join("");
    const typeOpts = (s) => {
      const cur = s.free ? s.freeKind : "course";
      return [["course", t.types.course], ["study", t.types.study], ["holiday", t.types.holiday]]
        .map(([v, l]) => `<option value="${v}" ${v === cur ? "selected" : ""}>${esc(l)}</option>`).join("");
    };
    const hhmm = (p) => `${two(p.hh)}:${two(p.mi)}`;
    const dayIndexOf = (p) => Math.max(0, Math.min(6, Math.round((partsToDate(p) - monday) / 86400000)));

    const rows = cal.sessions.map((s, i) => {
      const freeCls = s.free ? "edit-row-free" : "";
      const hide = s.free ? "freehide" : "";
      return `<tr data-i="${i}" class="${freeCls}">` +
        `<td><select data-f="day">${dayOpts(dayIndexOf(s.startP))}</select></td>` +
        `<td><input data-f="start" type="time" value="${hhmm(s.startP)}"></td>` +
        `<td><input data-f="end" type="time" value="${hhmm(s.endP)}"></td>` +
        `<td><input data-f="summary" class="${hide}" value="${esc(s.summary)}"></td>` +
        `<td><input data-f="code" class="${hide}" value="${esc(s.code)}"></td>` +
        `<td><input data-f="room" class="${hide}" value="${esc(s.room)}"></td>` +
        `<td><input data-f="teacher" class="${hide}" value="${esc(s.teacher)}"></td>` +
        `<td><input data-f="hours" class="${hide}" value="${esc(s.hours)}"></td>` +
        `<td><select data-f="type">${typeOpts(s)}</select></td>` +
        `<td class="col-del"><button class="edit-del" data-del="${i}" title="×">×</button></td></tr>`;
    }).join("");

    area.innerHTML = `<div class="card"><div class="edit-wrap"><table class="edit-grid"><thead><tr>` +
      [t.cols.day, t.cols.start, t.cols.end, t.cols.title, t.cols.code, t.cols.room, t.cols.teacher, t.cols.hours, t.cols.type, ""]
        .map((c) => `<th>${esc(c)}</th>`).join("") + `</tr></thead><tbody>` +
      (rows || `<tr><td colspan="10" class="small">${esc(t.empty)}</td></tr>`) + `</tbody></table></div>` +
      `<div class="edit-actions"><button class="chip" id="addRow">${esc(t.addRow)}</button>` +
      `<button class="chip" id="saveBtn" style="background:var(--bar,#0B3954);color:#fff">${esc(t.save)}</button></div>` +
      `<div class="edit-msg" id="editMsg"></div></div>`;

    area.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => { readTable(); cal.sessions.splice(+b.dataset.del, 1); renderTable(); });
    $("addRow").onclick = () => {
      readTable();
      const base = cal.sessions[cal.sessions.length - 1];
      const mk = (hh) => ({ y: monday.getFullYear(), mo: monday.getMonth() + 1, d: monday.getDate(), hh, mi: 0 });
      cal.sessions.push({ startP: mk(7), endP: mk(12), summary: "", code: "", teacher: "", hours: "", room: base ? base.room : "", free: false, freeKind: "study" });
      renderTable();
    };
    $("saveBtn").onclick = onSave;
  }

  function readTable() {
    const trs = $("editArea").querySelectorAll("tbody tr[data-i]");
    const next = [];
    trs.forEach((tr) => {
      const g = (f) => { const el = tr.querySelector(`[data-f="${f}"]`); return el ? el.value : ""; };
      const dayI = +g("day") || 0;
      const d = new Date(monday); d.setDate(d.getDate() + dayI);
      const [sh, sm] = (g("start") || "00:00").split(":").map(Number);
      const [eh, em] = (g("end") || "00:00").split(":").map(Number);
      const type = g("type") || "course";
      const free = type !== "course";
      next.push({
        startP: { y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate(), hh: sh || 0, mi: sm || 0 },
        endP: { y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate(), hh: eh || 0, mi: em || 0 },
        summary: g("summary").trim(), code: g("code").trim(), teacher: g("teacher").trim(),
        hours: g("hours").trim(), room: g("room").trim(), free, freeKind: type === "holiday" ? "holiday" : "study",
      });
    });
    cal.sessions = next;
  }

  async function onSave() {
    const msg = $("editMsg"); msg.className = "edit-msg";
    const token = getToken();
    if (!token) { msg.className = "edit-msg err"; msg.textContent = tokenAllowed() ? t.needToken : t.tokenElsewhere; if (tokenAllowed()) tokStatus(); return; }
    readTable();
    if (!window.confirm(t.confirmSave)) return;
    const btn = $("saveBtn"); btn.disabled = true; const old = btn.textContent; btn.textContent = t.saving;
    try {
      const ics = buildManualIcs(cal);
      await githubSave(selFile.path, ics, token);
      msg.className = "edit-msg ok"; msg.textContent = t.savedOk;
    } catch (e) {
      msg.className = "edit-msg err"; msg.textContent = t.saveErr + (e && e.message ? e.message : e);
    } finally { btn.disabled = false; btn.textContent = old; }
  }

  pick.onchange = async () => {
    const i = pick.value; const area = $("editArea");
    if (i === "") { area.innerHTML = ""; return; }
    selFile = files[+i];
    area.innerHTML = `<div class="card"><div class="empty">…</div></div>`;
    try {
      const text = await (await fetch(raw(selFile.path), { cache: "no-cache" })).text();
      cal = parseEditIcs(text);
      if (!cal.dept) { cal.dept = selFile.dept; cal.level = selFile.level; }
      monday = weekMonday(files, cal);
      renderTable();
    } catch { area.innerHTML = `<div class="card"><div class="text">${esc(t.loadErr)}</div></div>`; }
  };
}

})();
