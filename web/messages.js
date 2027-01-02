/*
 * NASMOST Planning (web) — annonces proposées par les utilisateurs (service : functions/api).
 * Formulaire (#/annonces/proposer), suivi de ses envois et affichage des annonces approuvées.
 */
"use strict";
const NasmostMessages = (function () {
  const HOME = "nasmost-planning.pages.dev", here = location.hostname;
  const BASE = (here === HOME || here.endsWith("." + HOME) || here === "localhost" || here === "127.0.0.1" ? "" : `https://${HOME}`) + "/api/";
  const MAX_FILE = 25 * 1024 * 1024, MAX_FILES = 3, LIFE = 48 * 3600e3;
  const ACCEPT = "image/*,.heic,.heif,.tif,.tiff,.bmp,video/*,.mkv,.avi,.pdf,.docx,.xlsx";
  const TEXT = {
    fr: {
      propose: "Proposer une annonce", title: "Titre", text: "Message", files: "Pièces jointes", filesHelp: "3 fichiers au plus, 25 Mo chacun : image (tout format), vidéo, PDF, Word (.docx), Excel (.xlsx).", add: "Ajouter un fichier",
      who: "Qui est concerné ?", everyone: "Tout le monde", oneDept: "Un département", department: "Département", when: "Quand publier ?", asap: "Dès l'approbation", later: "À une date précise", date: "Date et heure de publication",
      name: "Votre nom", nameHelp: "Affiché avec l'annonce", klass: "Votre classe", klassHint: "Exemple : NMSI 3", contact: "Téléphone ou e-mail", contactHelp: "Visible des administrateurs seulement",
      notice: "Ce message peut être approuvé tel quel, modifié ou rejeté par l'administrateur.", life: "Une fois publiée, l'annonce reste en ligne 48 heures. L'administrateur peut prolonger cette durée.",
      privacy: "Vos coordonnées servent seulement à vous répondre. Elles sont effacées 7 jours après la fin de l'annonce.", send: "Envoyer à l'administrateur", cancel: "Annuler", remove: "Retirer",
      sending: (p) => `Envoi en cours : ${p} %`, preparing: "Préparation de l'envoi…", sent: "Annonce envoyée. Elle sera visible après approbation.",
      mine: "Mes annonces proposées", status: { envoi: "Envoi interrompu", attente: "En attente d'approbation", approuve: "Approuvée", rejete: "Rejetée" }, planned: (d) => `Publication le ${d}`, until: (d) => `En ligne jusqu'au ${d}`, ended: "Terminée", edited: "Modifiée par l'administrateur", reason: (m) => `Motif : ${m}`,
      withdraw: "Retirer mon annonce", withdrawSure: "Retirer définitivement cette annonce ?", hide: "Ne plus afficher", by: (n) => `Proposée par ${n}`,
      video: (s) => `Voir la vidéo (${s})`, loading: "Chargement…", image: (s) => `Télécharger l'image (${s})`, pdf: "Ouvrir le PDF", docx: "Ouvrir le document Word", xlsx: "Ouvrir le fichier Excel",
      errors: { champ_titre: "Écrivez un titre.", champ_texte: "Écrivez un message ou joignez un fichier.", champ_nom: "Indiquez votre nom.", champ_classe: "Indiquez votre classe.", champ_contact: "Indiquez un téléphone ou un e-mail valide.",
        date: "Choisissez une date dans les 60 prochains jours.", taille: (n) => `« ${n} » dépasse 25 Mo. Choisissez un fichier plus léger ou une vidéo plus courte.`, format: "Ce format de fichier n'est pas accepté.", nombre: "3 fichiers au plus.",
        trop: "Trop d'envois aujourd'hui depuis cette connexion. Réessayez demain.", plein: "L'administrateur a trop d'annonces en attente. Réessayez plus tard.", reseau: "L'envoi a échoué. Vérifiez la connexion, puis réessayez : votre texte est conservé.", service: "Le service ne répond pas pour le moment. Réessayez plus tard." },
    },
    en: {
      propose: "Submit an announcement", title: "Title", text: "Message", files: "Attachments", filesHelp: "Up to 3 files, 25 MB each: image (any format), video, PDF, Word (.docx), Excel (.xlsx).", add: "Add a file",
      who: "Who is it for?", everyone: "Everyone", oneDept: "One department", department: "Department", when: "When should it be published?", asap: "As soon as it is approved", later: "On a set date", date: "Publication date and time",
      name: "Your name", nameHelp: "Shown with the announcement", klass: "Your class", klassHint: "Example: NMSI 3", contact: "Phone or e-mail", contactHelp: "Visible to the administrators only",
      notice: "This message may be approved as is, edited or rejected by the administrator.", life: "Once published, the announcement stays online for 48 hours. The administrator can extend this time.",
      privacy: "Your contact details are only used to reply to you. They are deleted 7 days after the announcement ends.", send: "Send to the administrator", cancel: "Cancel", remove: "Remove",
      sending: (p) => `Sending: ${p}%`, preparing: "Preparing to send…", sent: "Announcement sent. It will be visible once approved.",
      mine: "My submitted announcements", status: { envoi: "Sending interrupted", attente: "Waiting for approval", approuve: "Approved", rejete: "Rejected" }, planned: (d) => `To be published on ${d}`, until: (d) => `Online until ${d}`, ended: "Ended", edited: "Edited by the administrator", reason: (m) => `Reason: ${m}`,
      withdraw: "Withdraw my announcement", withdrawSure: "Permanently withdraw this announcement?", hide: "Stop showing", by: (n) => `Submitted by ${n}`,
      video: (s) => `Watch the video (${s})`, loading: "Loading…", image: (s) => `Download the image (${s})`, pdf: "Open the PDF", docx: "Open the Word document", xlsx: "Open the Excel file",
      errors: { champ_titre: "Enter a title.", champ_texte: "Write a message or attach a file.", champ_nom: "Enter your name.", champ_classe: "Enter your class.", champ_contact: "Enter a valid phone number or e-mail.",
        date: "Choose a date within the next 60 days.", taille: (n) => `“${n}” is over 25 MB. Choose a lighter file or a shorter video.`, format: "This file format is not accepted.", nombre: "Up to 3 files.",
        trop: "Too many submissions today from this connection. Try again tomorrow.", plein: "The administrator has too many announcements waiting. Try again later.", reseau: "Sending failed. Check your connection and try again: your text is kept.", service: "The service is not responding at the moment. Try again later." },
    },
  };
  const M = () => TEXT[lang], size = (n) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} ${lang === "en" ? "KB" : "Ko"}` : `${(n / 1e6).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 1 })} ${lang === "en" ? "MB" : "Mo"}`);
  const moment = (ms) => new Date(ms).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const url = (id) => `${BASE}fichiers/${encodeURIComponent(id)}`;
  async function call(path, options = {}) {
    let r; try { r = await fetch(BASE + path, { cache: "no-store", ...options }); } catch { throw new Error("reseau"); }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data.erreur || "service"), { status: r.status });
    return data;
  }
  const problem = (error, name) => { const e = M().errors[error.message] || M().errors.service; return typeof e === "function" ? e(name || "") : e; };

  // ---------------------------------------------------------------- pièces jointes affichées
  const INLINE = /^image\/(jpeg|png|gif|webp|bmp|avif)$/;
  function attachments(files, { images = true } = {}) {
    const m = M();
    return (files || []).map((f) => f.genre === "image" && INLINE.test(f.type) && images ? `<img class="attachment" src="${esc(url(f.id))}" alt="${esc(f.nom)}" loading="lazy">`
      : f.genre === "video" ? `<div class="video-slot"><button class="outline-button" data-video="${esc(f.id)}" data-type="${esc(f.type)}">${esc(m.video(size(f.taille)))}</button></div>`
      : `<div class="video-slot"><a class="outline-button" href="${esc(url(f.id))}" target="_blank" rel="noopener">${esc(f.genre === "image" ? m.image(size(f.taille)) : m[f.genre] || f.nom)}</a> <span class="small">${esc(f.nom)}</span></div>`).join("");
  }
  /** La vidéo n'est téléchargée que si on la demande. */
  function bindVideos(root, headers) {
    root.querySelectorAll("[data-video]").forEach((b) => b.onclick = async () => {
      const label = b.textContent; b.disabled = true; b.textContent = M().loading;
      try {
        const r = await fetch(url(b.dataset.video), { headers }); if (!r.ok) throw new Error("service");
        const v = document.createElement("video"); v.controls = true; v.playsInline = true; v.className = "attachment";
        v.src = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: b.dataset.type })); b.replaceWith(v); v.play().catch(() => {});
      } catch { b.disabled = false; b.textContent = label; toast(M().errors.service); }
    });
  }
  /** Annonces approuvées, au format des cartes de la page Annonces ; vide si le service ne répond pas. */
  async function published() {
    try {
      return (await call("annonces")).annonces.map((a) => ({ id: "message:" + a.id, label: "", title: a.titre, body: a.texte, date: new Date(a.publier), targets: a.departement ? [a.departement] : [], expires: null, image: null, document: null, message: a }));
    } catch { return []; }
  }
  const extra = (a) => attachments(a.fichiers) + `<div class="small message-by">${esc(M().by(a.nom))}<br>${esc(M().until(moment(a.expirer)))}</div>`;

  // ---------------------------------------------------------------- mes envois (clés gardées dans ce navigateur)
  const mine = () => store.get("messages", []);
  const forget = (id) => store.set("messages", mine().filter((x) => x.id !== id));
  async function showMine(el) {
    const list = mine(); if (!list.length || !el) return;
    const m = M(), now = Date.now();
    const rows = await Promise.all(list.map(async (x) => {
      try { return { ...x, ...(await call("annonces/" + x.id, { headers: { "X-Cle": x.cle } })) }; }
      catch (e) { if (e.status === 404) { forget(x.id); return null; } return { ...x, statut: "" }; }
    }));
    const known = rows.filter(Boolean); if (!known.length || !el.isConnected) return;
    el.innerHTML = `<div class="card my-messages"><h2>${esc(m.mine)}</h2>` + known.map((a) => {
      const over = a.statut === "approuve" && a.expirer <= now;
      const detail = a.statut === "approuve" ? (over ? m.ended : a.publier > now ? m.planned(moment(a.publier)) : m.until(moment(a.expirer))) : a.statut === "attente" ? (a.publier > now ? m.planned(moment(a.publier)) : "") : a.motif ? m.reason(a.motif) : "";
      return `<div class="my-message s-${esc(over ? "fin" : a.statut || "inconnu")}"><b>${esc(a.titre)}</b><span>${esc([m.status[a.statut] || "", a.modifie && a.statut === "approuve" ? m.edited : "", detail].filter(Boolean).join(". "))}</span>` +
        `<button class="link-button" data-drop="${esc(a.id)}" data-key="${esc(a.cle)}" data-live="${a.statut === "rejete" || over ? "" : "1"}">${esc(a.statut === "rejete" || over ? m.hide : m.withdraw)}</button></div>`;
    }).join("") + `</div>`;
    el.querySelectorAll("[data-drop]").forEach((b) => b.onclick = async () => {
      if (b.dataset.live) {
        if (!confirm(m.withdrawSure)) return;
        try { await call("annonces/" + b.dataset.drop, { method: "DELETE", headers: { "X-Cle": b.dataset.key } }); } catch (e) { if (e.status !== 404) return toast(problem(e)); }
      }
      forget(b.dataset.drop); render();
    });
  }

  // ---------------------------------------------------------------- formulaire
  const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  /** Photo réduite à 2000 px en JPEG : tout format lisible par l'appareil est accepté, et la position GPS est retirée. */
  async function lighten(file) {
    const isImage = file.type.startsWith("image/") || /\.(heic|heif|tiff?|bmp|svg)$/i.test(file.name);
    if (!isImage || file.type === "image/gif") return file;
    const src = URL.createObjectURL(file);
    try {
      const i = await picture(src), w = i.naturalWidth || 1200, h = i.naturalHeight || 1200, k = Math.min(1, 2000 / Math.max(w, h));
      const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
      const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", .86));
      return blob ? new File([blob], file.name.replace(/\.[^.]*$/, "") + ".jpg", { type: "image/jpeg" }) : file;
    } catch { return file; } finally { URL.revokeObjectURL(src); }
  }
  const put = (id, key, file, onProgress) => new Promise((ok, no) => {
    const x = new XMLHttpRequest(); x.open("PUT", url(id)); x.setRequestHeader("X-Cle", key); x.setRequestHeader("Content-Type", "application/octet-stream");
    x.upload.onprogress = (e) => onProgress(e.loaded);
    x.onload = () => { if (x.status === 200) return ok(); let code = "service"; try { code = JSON.parse(x.responseText).erreur; } catch { /* réponse illisible */ } no(new Error(code)); };
    x.onerror = () => no(new Error("reseau")); x.send(file);
  });
  const local = (ms) => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60e3); return d.toISOString().slice(0, 16); };

  function form() {
    const m = M(), p = store.get("profile", {}), me = store.get("messageAuthor", {}), draft = store.get("messageDraft", {}), klass = me.klass || (p.department ? `${p.track || p.department} ${String(p.level || "").replace("N", "")}`.trim() : "");
    const radio = (name, value, label, on) => `<label class="option"><input type="radio" name="${name}" value="${value}" ${on ? "checked" : ""}> ${esc(label)}</label>`;
    setTopbar({ title: m.propose, back: true });
    $("main").innerHTML = `<form class="propose" id="propose" novalidate>
      <p class="propose-notice"><b>${esc(m.notice)}</b> ${esc(m.life)}</p>
      <label class="field"><span>${esc(m.title)}</span><input id="mTitle" maxlength="120" value="${esc(draft.title || "")}"></label>
      <label class="field"><span>${esc(m.text)}</span><textarea id="mText" rows="6" maxlength="4000">${esc(draft.text || "")}</textarea></label>
      <div class="field"><span>${esc(m.files)}</span><ul id="mFiles" class="file-list"></ul>
        <label class="outline-button file-pick" id="mPick">${svg("clip")}${esc(m.add)}<input type="file" id="mInput" multiple accept="${ACCEPT}"></label><small>${esc(m.filesHelp)}</small></div>
      <fieldset><legend>${esc(m.who)}</legend>${radio("mWho", "", m.everyone, true)}${radio("mWho", "1", m.oneDept)}
        <select id="mDept" aria-label="${esc(m.department)}" hidden>${DEPARTMENTS.map((d) => `<option value="${d.code}" ${d.code === p.department ? "selected" : ""}>${d.code} : ${esc(deptName(d))}</option>`).join("")}</select></fieldset>
      <fieldset><legend>${esc(m.when)}</legend>${radio("mWhen", "", m.asap, true)}${radio("mWhen", "1", m.later)}
        <input type="datetime-local" id="mDate" aria-label="${esc(m.date)}" min="${local(Date.now())}" max="${local(Date.now() + 59 * 864e5)}" value="${local(Math.ceil((Date.now() + 864e5) / 36e5) * 36e5)}" hidden></fieldset>
      <label class="field"><span>${esc(m.name)} <small>${esc(m.nameHelp)}</small></span><input id="mName" maxlength="80" autocomplete="name" value="${esc(me.name || p.name || "")}"></label>
      <label class="field"><span>${esc(m.klass)} <small>${esc(m.klassHint)}</small></span><input id="mClass" maxlength="40" value="${esc(klass)}"></label>
      <label class="field"><span>${esc(m.contact)} <small>${esc(m.contactHelp)}</small></span><input id="mContact" maxlength="120" value="${esc(me.contact || "")}"></label>
      <input class="trap" id="mSite" tabindex="-1" autocomplete="off" aria-hidden="true">
      <p class="small">${esc(m.privacy)}</p>
      <p class="propose-error" id="mError" role="alert" hidden></p>
      <div class="propose-actions"><button class="outline-button solid" id="mSend">${esc(m.send)}</button><button type="button" class="outline-button" data-go="#/annonces">${esc(m.cancel)}</button></div>
    </form>`;
    const el = $("propose"); let files = [], busy = false;
    const fail = (text, field) => { $("mError").textContent = text; $("mError").hidden = false; if (field) $(field).focus(); else $("mError").scrollIntoView({ block: "center" }); };
    const picked = (name) => el.querySelector(`[name=${name}]:checked`).value;
    const list = () => {
      $("mFiles").innerHTML = files.map((f, i) => `<li><span>${esc(f.name)}</span><small>${esc(size(f.size))}</small><button type="button" class="link-button" data-i="${i}">${esc(m.remove)}</button></li>`).join("");
      $("mPick").hidden = files.length >= MAX_FILES;
      $("mFiles").querySelectorAll("button").forEach((b) => b.onclick = () => { files.splice(+b.dataset.i, 1); list(); });
    };
    const save = () => store.set("messageDraft", { title: $("mTitle").value, text: $("mText").value });
    $("mTitle").oninput = save; $("mText").oninput = save;
    el.querySelectorAll("[name=mWho]").forEach((r) => r.onchange = () => ($("mDept").hidden = !picked("mWho")));
    el.querySelectorAll("[name=mWhen]").forEach((r) => r.onchange = () => ($("mDate").hidden = !picked("mWhen")));
    $("mInput").onchange = async (ev) => {
      const chosen = [...ev.target.files]; ev.target.value = ""; $("mError").hidden = true;
      for (const file of chosen) {
        if (files.length >= MAX_FILES) { fail(m.errors.nombre); break; }
        const f = await lighten(file);
        if (f.size > MAX_FILE) { fail(m.errors.taille(file.name)); continue; }
        if (!/^(image|video)\//.test(f.type) && !/\.(pdf|docx|xlsx|heic|heif|tiff?|bmp|mkv|avi|mp4|mov|webm|3gp)$/i.test(f.name)) { fail(m.errors.format); continue; }
        files.push(f);
      }
      list();
    };
    el.onsubmit = async (ev) => {
      ev.preventDefault(); if (busy) return; $("mError").hidden = true;
      const value = (id) => $(id).value.trim(), when = picked("mWhen") ? new Date($("mDate").value).getTime() : null;
      if (!value("mTitle")) return fail(m.errors.champ_titre, "mTitle");
      if (!value("mText") && !files.length) return fail(m.errors.champ_texte, "mText");
      if (picked("mWhen") && !(when > Date.now() - 6e4 && when < Date.now() + 60 * 864e5)) return fail(m.errors.date, "mDate");
      if (!value("mName")) return fail(m.errors.champ_nom, "mName");
      if (!value("mClass")) return fail(m.errors.champ_classe, "mClass");
      if (!/^\S+@\S+\.\S+$/.test(value("mContact")) && value("mContact").replace(/\D/g, "").length < 8) return fail(m.errors.champ_contact, "mContact");
      store.set("messageAuthor", { name: value("mName"), klass: value("mClass"), contact: value("mContact") });
      const button = $("mSend"), total = files.reduce((s, f) => s + f.size, 0) || 1; let done = 0, current = "", made = null;
      busy = true; button.disabled = true; button.textContent = m.preparing;
      try {
        made = await call("annonces", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ titre: value("mTitle"), texte: value("mText"), nom: value("mName"), classe: value("mClass"), contact: value("mContact"),
          departement: picked("mWho") ? $("mDept").value : "", publier: when, site: $("mSite").value, fichiers: files.map((f) => ({ nom: f.name, taille: f.size })) }) });
        const key = { "X-Cle": made.cle };
        for (const [i, f] of files.entries()) {
          current = f.name; await put(made.fichiers[i], made.cle, f, (n) => (button.textContent = m.sending(Math.min(99, Math.round(100 * (done + n) / total))))); done += f.size;
        }
        await call(`annonces/${made.id}/envoyer`, { method: "POST", headers: key });
        store.set("messages", [{ id: made.id, cle: made.cle, titre: value("mTitle") }, ...mine()].slice(0, 20)); store.set("messageDraft", {});
        toast(m.sent); go("#/annonces");
      } catch (e) {
        if (made) call("annonces/" + made.id, { method: "DELETE", headers: { "X-Cle": made.cle } }).catch(() => {});
        busy = false; button.disabled = false; button.textContent = m.send; fail(problem(e, current));
      }
    };
    list();
  }
  const top = () => `<div class="propose-entry"><a class="outline-button solid" href="#/annonces/proposer">${esc(M().propose)}</a><small>${esc(M().notice)}</small></div><div id="myMessages"></div>`;
  return { BASE, LIFE, published, extra, attachments, bindVideos, showMine, form, top, moment, size, url, INLINE };
})();
