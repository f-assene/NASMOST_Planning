/*
 * NASMOST Planning — annonces proposées par les utilisateurs (Cloudflare Pages Functions, /api/…).
 *
 * Une annonce proposée n'est visible de tous qu'après l'approbation de l'administrateur, à partir de la
 * date choisie, pendant 48 heures (durée que l'administrateur peut prolonger).
 *
 * Liaisons du projet Pages : DB (base D1, schéma dans functions/schema.sql) et FICHIERS (espace KV).
 * L'aperçu (branches autres que main) a sa propre base et son propre espace.
 *
 *   GET    /api/annonces                 annonces en ligne (publique)
 *   POST   /api/annonces                 nouvelle annonce : rend { id, cle, fichiers }
 *   PUT    /api/fichiers/<id>            contenu d'une pièce jointe (en-tête X-Cle)
 *   POST   /api/annonces/<id>/envoyer    fin de l'envoi : l'annonce attend l'administrateur (X-Cle)
 *   GET    /api/annonces/<id>            suivi par son auteur (X-Cle) ; DELETE : la retirer
 *   GET    /api/fichiers/<id>            pièce jointe d'une annonce en ligne (ou auteur, administrateur)
 *   GET    /api/admin/annonces           toutes les annonces (administrateur)
 *   POST   /api/admin/annonces/<id>      approuver, modifier, rejeter, prolonger, retirer
 *   GET    /api/admin/attente            annonces à examiner, en bref (notifications de l'application admin)
 *   GET    /api/admin/cles               clés des administrateurs (propriétaire seulement)
 *   POST   /api/admin/cles               nouvelle clé : rendue une seule fois ; DELETE /api/admin/cles/<id> : la retirer
 *
 * Deux accès : « Authorization: Bearer <jeton GitHub du propriétaire> » (page d'administration) ou
 * « Authorization: Cle <clé> » (application admin). Une clé examine les annonces, sans pouvoir gérer les clés.
 */
const ADMIN = "f-assene", REPO = "f-assene/NASMOST_Planning", MIRROR = "https://f-assene.github.io";
const HOUR = 3600e3, DAY = 24 * HOUR, LIFE = 48 * HOUR, KEEP = 7 * DAY;
const MAX_FILE = 25 * 1024 * 1024, MAX_FILES = 3, MAX_TOTAL = 800 * 1024 * 1024, MAX_PER_DAY = 20, MAX_WAITING = 100, MAX_AHEAD = 60 * DAY, MAX_KEYS = 20;
const DEPARTMENTS = ["STMO", "SGMP", "GCO", "PEM", "GEM", "GMM", "GMP", "NMSI", "GOHM", "ANCR", "SSIP"];

class Refus extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const random = (bytes) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha = async (text) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
/** Texte d'un champ : sans caractères de contrôle, espaces resserrés, longueur bornée. */
function field(value, name, max, { required = true, lines = false } = {}) {
  let text = typeof value === "string" ? value.normalize("NFC").replace(/\r\n?/g, "\n") : "";
  text = text.replace(lines ? /[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g : /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").trim();
  if (lines) text = text.replace(/\n{3,}/g, "\n\n");
  if (required && !text) throw new Refus(400, `champ_${name}`);
  if (text.length > max) throw new Refus(400, `long_${name}`);
  return text;
}
const department = (value) => { const code = String(value || "").toUpperCase(); if (code && !DEPARTMENTS.includes(code)) throw new Refus(400, "departement"); return code; };
const moment = (value, name) => { const n = Number(value); if (!Number.isFinite(n) || n <= 0) throw new Refus(400, name); return Math.round(n); };

/** Nature d'un fichier d'après son contenu, jamais d'après son nom. */
function kind(bytes, name) {
  const text = (from, to) => String.fromCharCode(...bytes.subarray(from, to)), ext = name.split(".").pop().toLowerCase();
  const at = (...sig) => sig.every((b, i) => bytes[i] === b);
  if (at(0xff, 0xd8, 0xff)) return ["image", "image/jpeg", "jpg"];
  if (at(0x89, 0x50, 0x4e, 0x47)) return ["image", "image/png", "png"];
  if (text(0, 4) === "GIF8") return ["image", "image/gif", "gif"];
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return ["image", "image/webp", "webp"];
  if (text(0, 2) === "BM" && ext === "bmp") return ["image", "image/bmp", "bmp"];
  if (at(0x49, 0x49, 0x2a, 0) || at(0x4d, 0x4d, 0, 0x2a)) return ["image", "image/tiff", "tif"];
  if (text(4, 8) === "ftyp") {
    const brand = text(8, 12);
    if (/^(heic|heix|hevc|mif1|msf1|heim|heis)$/.test(brand)) return ["image", "image/heic", "heic"];
    if (/^avi[fs]$/.test(brand)) return ["image", "image/avif", "avif"];
    if (brand === "qt  ") return ["video", "video/quicktime", "mov"];
    if (brand.startsWith("3g")) return ["video", "video/3gpp", "3gp"];
    return ["video", "video/mp4", "mp4"];
  }
  if (at(0x1a, 0x45, 0xdf, 0xa3)) return ["video", ext === "mkv" ? "video/x-matroska" : "video/webm", ext === "mkv" ? "mkv" : "webm"];
  if (text(0, 4) === "RIFF" && text(8, 12) === "AVI ") return ["video", "video/x-msvideo", "avi"];
  if (text(0, 5) === "%PDF-") return ["pdf", "application/pdf", "pdf"];
  if (at(0x50, 0x4b, 3, 4) && (ext === "docx" || ext === "xlsx")) {
    // Une archive Office contient word/ ou xl/ ; les macros (vbaProject) sont refusées.
    const names = new TextDecoder("latin1").decode(bytes);
    if (names.includes("vbaProject")) return null;
    if (ext === "docx" && names.includes("word/")) return ["docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"];
    if (ext === "xlsx" && names.includes("xl/")) return ["xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx"];
  }
  return null;
}

/** Propriétaire : jeton GitHub du compte f-assene, vérifié auprès de GitHub et jamais enregistré. */
async function requireOwner(request, env) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer /, "");
  if (!/^[A-Za-z0-9_]{20,255}$/.test(token)) throw new Refus(401, "jeton");
  const ask = (path) => fetch((env.GITHUB_API || "https://api.github.com") + path, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "nasmost-planning" } });
  const [user, repo] = await Promise.all([ask("/user"), ask(`/repos/${REPO}`)]);
  if (!user.ok || !repo.ok) throw new Refus(401, "jeton");
  if ((await user.json()).login !== ADMIN || !((await repo.json()).permissions || {}).push) throw new Refus(403, "reserve");
  return { nom: ADMIN, proprietaire: true };
}
/** Clé d'administrateur : 24 signes sans I, L, O ni U (120 bits), écrite par groupes de quatre. Seule son empreinte est gardée. */
const KEY_SIGNS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const newKey = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => KEY_SIGNS[b & 31]).join("");
const plainKey = (text) => text.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
/** Administrateur : le propriétaire, ou une clé qu'il a créée. */
async function requireAdmin(request, env, now) {
  const header = request.headers.get("Authorization") || "";
  if (!header.startsWith("Cle ")) return requireOwner(request, env);
  const key = plainKey(header.slice(4, 80));
  if (!/^[0-9A-HJKMNP-TV-Z]{24}$/.test(key)) throw new Refus(401, "cle");
  const found = await env.DB.prepare("SELECT id, nom, vue FROM cles WHERE empreinte = ?").bind(await sha(key)).first();
  if (!found) throw new Refus(401, "cle");
  if (now - found.vue > HOUR) await env.DB.prepare("UPDATE cles SET vue = ? WHERE id = ?").bind(now, found.id).run();
  return { nom: found.nom, proprietaire: false };
}
async function keys(request, env, method, id, now) {
  if (method === "GET" && !id) return json({ cles: (await env.DB.prepare("SELECT id, nom, cree, vue FROM cles ORDER BY cree").all()).results });
  if (method === "POST" && !id) {
    let b; try { b = await request.json(); } catch { throw new Refus(400, "demande"); }
    const nom = field(b && b.nom, "nom", 60);
    if ((await env.DB.prepare("SELECT COUNT(*) AS n FROM cles").first()).n >= MAX_KEYS) throw new Refus(409, "nombre");
    const key = newKey(), made = random(8);
    await env.DB.prepare("INSERT INTO cles (id, nom, empreinte, cree, vue) VALUES (?,?,?,?,0)").bind(made, nom, await sha(key), now).run();
    return json({ id: made, nom, cle: key.match(/.{4}/g).join("-") }, 201);
  }
  if (method === "DELETE" && id) {
    const done = await env.DB.prepare("DELETE FROM cles WHERE id = ?").bind(id).run();
    if (!done.meta.changes) throw new Refus(404, "introuvable");
    return json({ ok: true });
  }
  throw new Refus(404, "introuvable");
}
async function owned(env, id, request) {
  const message = await env.DB.prepare("SELECT * FROM messages WHERE id = ?").bind(id).first(), key = request.headers.get("X-Cle") || "";
  if (!message || !key || (await sha(key)) !== message.cle) throw new Refus(404, "introuvable");
  return message;
}
const online = (m, now) => m.statut === "approuve" && m.publier <= now && m.expirer > now;
const filesOf = async (env, ids) => {
  const map = new Map(ids.map((id) => [id, []]));
  for (let i = 0; i < ids.length; i += 50) {
    const part = ids.slice(i, i + 50);
    const { results } = await env.DB.prepare(`SELECT id, message, nom, type, genre, taille FROM fichiers WHERE complet = 1 AND message IN (${part.map(() => "?").join(",")}) ORDER BY pos`).bind(...part).all();
    for (const { message, ...file } of results) map.get(message).push(file);
  }
  return map;
};
const shown = (m, files) => ({ id: m.id, titre: m.titre, texte: m.texte, nom: m.nom, departement: m.departement, publier: m.publier, expirer: m.expirer, modifie: !!m.modifie, fichiers: files });
async function erase(env, id, everything) {
  const { results } = await env.DB.prepare("SELECT id FROM fichiers WHERE message = ?").bind(id).all();
  await Promise.all(results.map((f) => env.FICHIERS.delete(f.id)));
  await env.DB.prepare("DELETE FROM fichiers WHERE message = ?").bind(id).run();
  if (everything) await env.DB.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();
}
/** Envois abandonnés après 2 h ; annonces rejetées ou terminées effacées après 7 jours, coordonnées comprises. */
async function purge(env, now) {
  const { results } = await env.DB.prepare("SELECT id FROM messages WHERE (statut = 'envoi' AND cree < ?1) OR (statut = 'rejete' AND maj < ?2) OR (statut = 'approuve' AND expirer < ?2) LIMIT 20").bind(now - 2 * HOUR, now - KEEP).all();
  for (const { id } of results) await erase(env, id, true);
}

async function create(request, env, now) {
  let b; try { b = await request.json(); } catch { throw new Refus(400, "demande"); }
  if (!b || typeof b !== "object" || b.site) throw new Refus(400, "demande"); // « site » : champ piège, invisible pour une personne
  const wanted = b.publier ? moment(b.publier, "date") : now, publish = Math.max(wanted, now);
  if (publish > now + MAX_AHEAD) throw new Refus(400, "date");
  const files = Array.isArray(b.fichiers) ? b.fichiers : [];
  if (files.length > MAX_FILES) throw new Refus(400, "nombre");
  const list = files.map((f) => {
    const size = Number(f && f.taille);
    if (!Number.isInteger(size) || size < 1) throw new Refus(400, "fichier");
    if (size > MAX_FILE) throw new Refus(413, "taille");
    return { id: random(16), name: field(f.nom, "fichier", 200).split(/[\\/]/).pop(), size };
  });
  const m = { titre: field(b.titre, "titre", 120), texte: field(b.texte, "texte", 4000, { lines: true, required: !list.length }), nom: field(b.nom, "nom", 80), classe: field(b.classe, "classe", 40), contact: field(b.contact, "contact", 120), departement: department(b.departement) };
  if (!/^\S+@\S+\.\S+$/.test(m.contact) && m.contact.replace(/\D/g, "").length < 8) throw new Refus(400, "champ_contact");
  const salt = (await env.DB.prepare("SELECT valeur FROM reglages WHERE cle = 'sel'").first()).valeur;
  const origin = await sha(salt + (request.headers.get("CF-Connecting-IP") || "")), day = now - DAY;
  const count = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM messages WHERE origine = ?1 AND cree > ?2) AS mine, (SELECT COUNT(*) FROM messages WHERE statut IN ('envoi','attente')) AS waiting, (SELECT COALESCE(SUM(taille), 0) FROM fichiers) AS bytes").bind(origin, day).first();
  if (count.mine >= MAX_PER_DAY) throw new Refus(429, "trop");
  if (count.waiting >= MAX_WAITING || count.bytes + list.reduce((s, f) => s + f.size, 0) > MAX_TOTAL) throw new Refus(503, "plein");
  const id = random(12), key = random(24);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO messages (id, cle, statut, cree, maj, titre, texte, nom, classe, contact, departement, publier, expirer, origine) VALUES (?,?,'envoi',?,?,?,?,?,?,?,?,?,?,?)").bind(id, await sha(key), now, now, m.titre, m.texte, m.nom, m.classe, m.contact, m.departement, publish, publish + LIFE, origin),
    ...list.map((f, i) => env.DB.prepare("INSERT INTO fichiers (id, message, pos, nom, taille) VALUES (?,?,?,?,?)").bind(f.id, id, i, f.name, f.size)),
  ]);
  return json({ id, cle: key, fichiers: list.map((f) => f.id) }, 201);
}
async function upload(request, env, id) {
  const file = await env.DB.prepare("SELECT * FROM fichiers WHERE id = ?").bind(id).first();
  if (!file) throw new Refus(404, "introuvable");
  const message = await owned(env, file.message, request);
  if (message.statut !== "envoi" || file.complet) throw new Refus(409, "deja");
  if (Number(request.headers.get("Content-Length") || 0) > MAX_FILE) throw new Refus(413, "taille");
  const data = await request.arrayBuffer();
  if (data.byteLength !== file.taille) throw new Refus(400, "fichier");
  const found = kind(new Uint8Array(data), file.nom);
  if (!found) throw new Refus(415, "format");
  await env.FICHIERS.put(id, data);
  const name = file.nom.replace(/\.[^.]*$/, "") + "." + found[2];
  await env.DB.prepare("UPDATE fichiers SET complet = 1, genre = ?, type = ?, nom = ? WHERE id = ?").bind(found[0], found[1], name, id).run();
  return json({ genre: found[0] });
}
async function download(request, env, id, now) {
  const file = await env.DB.prepare("SELECT f.*, m.statut, m.publier, m.expirer FROM fichiers f JOIN messages m ON m.id = f.message WHERE f.id = ? AND f.complet = 1").bind(id).first();
  if (!file) throw new Refus(404, "introuvable");
  const open = online(file, now);
  if (!open) { if (request.headers.get("Authorization")) await requireAdmin(request, env, now); else await owned(env, file.message, request); }
  const body = await env.FICHIERS.get(id, "stream");
  if (!body) throw new Refus(404, "introuvable");
  return new Response(body, { headers: {
    "Content-Type": file.type, "Content-Length": String(file.taille), "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox",
    "Content-Disposition": `${file.genre === "image" ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.nom).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16))}`,
    "Cache-Control": open ? "public, max-age=600" : "private, no-store",
  } });
}
async function moderate(request, env, id, now, who) {
  const m = await env.DB.prepare("SELECT * FROM messages WHERE id = ?").bind(id).first();
  if (!m || m.statut === "envoi") throw new Refus(404, "introuvable");
  let b; try { b = await request.json(); } catch { throw new Refus(400, "demande"); }
  // « vu » : état affiché à l'administrateur. Un autre l'a peut-être déjà traitée entre-temps.
  if (b.vu && b.vu !== m.statut) throw new Refus(409, "deja");
  if (b.action === "supprimer") { await erase(env, id, true); return json({ ok: true }); }
  if (b.action === "rejeter" || b.action === "retirer") {
    await erase(env, id, false);
    await env.DB.prepare("UPDATE messages SET statut = 'rejete', motif = ?, maj = ?, par = ? WHERE id = ?").bind(field(b.motif, "motif", 300, { required: false }), now, who.nom, id).run();
    return json({ ok: true });
  }
  if (m.statut === "rejete") throw new Refus(409, "deja");
  if (b.action === "prolonger") {
    const until = b.expirer ? moment(b.expirer, "date") : Math.max(now, m.expirer) + Math.min(720, Math.max(1, Number(b.heures) || 48)) * HOUR;
    if (until <= now || until <= m.publier || until > now + 365 * DAY) throw new Refus(400, "date");
    await env.DB.prepare("UPDATE messages SET expirer = ?, maj = ?, par = ? WHERE id = ?").bind(until, now, who.nom, id).run();
    return json({ ok: true, expirer: until });
  }
  if (b.action === "approuver" || b.action === "modifier") {
    const edit = (name, max, options) => (b[name] === undefined ? m[name] : field(b[name], name, max, options));
    const titre = edit("titre", 120), texte = edit("texte", 4000, { lines: true, required: false });
    const dept = b.departement === undefined ? m.departement : department(b.departement);
    const live = m.statut === "approuve", wanted = b.publier ? moment(b.publier, "date") : m.publier;
    // Approuvée après la date souhaitée : les 48 heures partent de l'approbation.
    const publish = live && m.publier <= now ? m.publier : Math.max(wanted, now);
    const expire = live && publish === m.publier ? m.expirer : publish + LIFE;
    const changed = m.modifie || titre !== m.titre || texte !== m.texte || dept !== m.departement ? 1 : 0;
    await env.DB.prepare("UPDATE messages SET titre = ?, texte = ?, departement = ?, publier = ?, expirer = ?, modifie = ?, statut = ?, maj = ?, par = ? WHERE id = ?")
      .bind(titre, texte, dept, publish, expire, changed, b.action === "approuver" ? "approuve" : m.statut, now, who.nom, id).run();
    return json({ ok: true, publier: publish, expirer: expire });
  }
  throw new Refus(400, "demande");
}

async function route(request, env, parts, now, later) {
  const [what, id, action] = parts, method = request.method;
  if (what === "annonces" && !id) {
    if (method === "GET") {
      const { results } = await env.DB.prepare("SELECT * FROM messages WHERE statut = 'approuve' AND publier <= ?1 AND expirer > ?1 ORDER BY publier DESC LIMIT 100").bind(now).all();
      const files = await filesOf(env, results.map((m) => m.id));
      return json({ annonces: results.map((m) => shown(m, files.get(m.id))) });
    }
    if (method === "POST") { later(purge(env, now)); return create(request, env, now); }
  }
  if (what === "annonces" && id) {
    const m = await owned(env, id, request);
    if (method === "POST" && action === "envoyer") {
      if (m.statut !== "envoi") return json({ statut: m.statut });
      const missing = await env.DB.prepare("SELECT COUNT(*) AS n FROM fichiers WHERE message = ? AND complet = 0").bind(id).first();
      if (missing.n) throw new Refus(409, "fichier");
      await env.DB.prepare("UPDATE messages SET statut = 'attente', maj = ? WHERE id = ?").bind(now, id).run();
      return json({ statut: "attente" });
    }
    if (method === "GET" && !action) return json({ ...shown(m, (await filesOf(env, [id])).get(id)), statut: m.statut, motif: m.motif });
    if (method === "DELETE" && !action) { await erase(env, id, true); return json({ ok: true }); }
  }
  if (what === "fichiers" && id && !action) {
    if (method === "PUT") return upload(request, env, id);
    if (method === "GET") return download(request, env, id, now);
  }
  if (what === "admin" && id === "cles") { await requireOwner(request, env); return keys(request, env, method, action, now); }
  if (what === "admin" && id === "attente" && method === "GET" && !action) {
    const who = await requireAdmin(request, env, now);
    const { results } = await env.DB.prepare("SELECT id, titre, nom, classe, maj FROM messages WHERE statut = 'attente' ORDER BY maj DESC LIMIT 100").all();
    return json({ admin: who.nom, annonces: results });
  }
  if (what === "admin" && id === "annonces") {
    const who = await requireAdmin(request, env, now);
    if (method === "GET" && !action) {
      await purge(env, now);
      const { results } = await env.DB.prepare("SELECT * FROM messages WHERE statut != 'envoi' ORDER BY cree DESC LIMIT 200").all();
      const files = await filesOf(env, results.map((m) => m.id));
      return json({ maintenant: now, admin: who.nom, annonces: results.map((m) => ({ ...shown(m, files.get(m.id)), statut: m.statut, motif: m.motif, classe: m.classe, contact: m.contact, cree: m.cree, par: m.par })) });
    }
    if (method === "POST" && action) return moderate(request, env, action, now, who);
  }
  throw new Refus(404, "introuvable");
}

export async function onRequest({ request, env, params, waitUntil }) {
  const parts = params.route || [], origin = request.headers.get("Origin"), mirror = origin === MIRROR && parts[0] !== "admin";
  let response;
  if (request.method === "OPTIONS") response = new Response(null, { status: 204 });
  else {
    try { response = await route(request, env, parts, Date.now(), (p) => waitUntil(p.catch(() => {}))); }
    catch (error) {
      if (!(error instanceof Refus)) console.error(error && error.message);
      response = error instanceof Refus ? json({ erreur: error.code }, error.status) : json({ erreur: "service" }, 500);
    }
  }
  if (mirror) {
    response.headers.set("Access-Control-Allow-Origin", MIRROR);
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, X-Cle");
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE");
  }
  response.headers.append("Vary", "Origin");
  return response;
}
