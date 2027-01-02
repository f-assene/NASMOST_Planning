/*
 * NASMOST Planning — version web.
 *
 * Clone de l'application mobile : mêmes données (dépôt public f-assene/NASMOST_Planning, lu sur
 * raw.githubusercontent.com via index.json), mêmes écrans. Sans compte ni serveur : les réglages
 * et « Mon parcours » restent dans le navigateur (localStorage). Les actualités et les offres des
 * flux sont préparées par l'action GitHub qui publie ce site (feeds/*.json).
 */
"use strict";

const REPO = "f-assene/NASMOST_Planning";
const BRANCH = "main";
const VERSION = "1.4.1";
const APK_URL = `https://github.com/${REPO}/releases/latest/download/NASMOSTPlanning.apk`;
// Statistiques de fréquentation (GoatCounter : sans cookies ni données personnelles), comptées
// uniquement sur le site publié. Le tableau de bord est la page #/admin.
const GOATCOUNTER_CODE = "nasmost-planning";
const raw = (path) => `https://raw.githubusercontent.com/${REPO}/${BRANCH}/` + path.split("/").map(encodeURIComponent).join("/");

// ------------------------------------------------------------------ départements
const LEVELS_COMMON = ["N1", "N2"];
const LEVELS_PRO = ["N3", "N4", "N5"];
const DEPARTMENTS = [
  { code: "STMO", fr: "Sciences et Technologies Maritimes et Océaniques", en: "Maritime and Ocean Science and Technology", levels: LEVELS_COMMON },
  { code: "SGMP", fr: "Science et Gestion Maritime et Portuaire", en: "Maritime and Port Science and Management", levels: LEVELS_COMMON },
  { code: "GCO", fr: "Génie Côtier", en: "Coastal Engineering", levels: LEVELS_PRO },
  { code: "PEM", fr: "Pêche et Mariculture", en: "Fisheries and Mariculture", levels: LEVELS_PRO },
  { code: "GEM", fr: "Génie Énergétique de Marine", en: "Marine Energy Engineering", levels: LEVELS_PRO },
  { code: "GMM", fr: "Génie Mécanique de Marine", en: "Marine Mechanical Engineering", levels: LEVELS_PRO },
  { code: "GMP", fr: "Gestion Maritime et Portuaire", en: "Maritime and Port Management", levels: LEVELS_PRO, tracks: [
    { code: "GSE", fr: "Gestion de la Sécurité Environnementale", en: "Environmental Safety Management" },
    { code: "GOP", fr: "Gestion des Opérations Portuaires", en: "Port Operations Management" },
    { code: "GLP", fr: "Gestion de la Logistique Portuaire et Ingénierie de la Supply Chain", en: "Port Logistics Management and Supply Chain Engineering" },
  ] },
  { code: "NMSI", fr: "Navigation Maritime et Systèmes d'Information", en: "Maritime Navigation and Information Systems", levels: LEVELS_PRO },
  { code: "GOHM", fr: "Océanographie, Hydrographie, Météorologie", en: "Oceanography, Hydrography and Meteorology Engineering", levels: LEVELS_PRO },
  { code: "ANCR", fr: "Architecture Navale, Construction et Réparation", en: "Naval Architecture, Shipbuilding and Repair", levels: LEVELS_PRO },
  { code: "SSIP", fr: "Sûreté et Sécurité des Installations Portuaires et des Plateformes", en: "Security and Safety of Port Facilities and Platforms", levels: LEVELS_PRO },
];
const byCode = (code) => DEPARTMENTS.find((d) => d.code.toLowerCase() === String(code).toLowerCase());
const classKey = (track, level) => (track ? `${track}-${level}` : level);
// Un emploi du temps publié sans filière ("N3") vaut pour toutes les filières du département.
const matchesClass = (eventLevel, track, level) =>
  eventLevel.toUpperCase() === classKey(track, level).toUpperCase() || (!!track && eventLevel.toUpperCase() === level.toUpperCase());

// ------------------------------------------------------------------ textes (français / anglais)
const TEXTS = {
  fr: {
    back: "Retour", announcements: "Annonces", news: "Actualités", menu: "Menu", refresh: "Actualiser",
    search: "Rechercher", searchHint: "Cours, enseignant, salle, classe…",
    searchIntro: "Recherchez une séance de cours par intitulé, code (SIP-4112), enseignant, salle, classe (GEM N4) ou jour (mercredi), dans les emplois du temps de toutes les classes.",
    searchNone: (q) => `Aucune séance de cours trouvée pour « ${q} »`,
    weekPrev: "Semaine précédente", weekNext: "Semaine suivante", pdf: "PDF", pdfChoose: "Emploi du temps officiel (PDF)",
    pdfMissing: "Pas encore de PDF officiel signé pour cette semaine", signed: "(version signée)",
    noSession: "Aucune séance de cours prévue pour ce niveau", pdfOnly: "L'emploi du temps de cette semaine n'existe qu'en PDF : appuie sur « PDF » pour l'ouvrir",
    jump: (d) => `Voir la semaine du ${d}`, today: "Aujourd'hui", tomorrow: "Demain", yesterday: "Hier",
    sessions: (n) => n === 0 ? "Pas de séance de cours" : `${n} séance${n > 1 ? "s" : ""} de cours`,
    ongoing: "En cours", study: "Études libres · heures creuses", holiday: "Jour férié", pause: (d) => `Pause · ${d}`,
    done: (n) => `${n} achevé${n > 1 ? "s" : ""}`, planned: (n) => `${n} programmé${n > 1 ? "s" : ""}`, remaining: (n) => `${n} restant${n > 1 ? "s" : ""}`,
    total: (n, extra) => `Total : ${n} EC${extra ? " + " + extra : ""}`,
    materials: (n) => `${n} support${n > 1 ? "s" : ""} de cours`, materialsNone: "Aucun support déposé pour ce cours", close: "Fermer",
    agenda: "Ajouter à mon agenda, avec rappels",
    syncing: "Synchronisation en cours…", synced: "Programme mis à jour", syncError: "Impossible de joindre le dépôt : vérifie ta connexion",
    menuParcours: "Mon parcours", menuWelcome: "Accueil des nouveaux étudiants", menuHelp: "Assistance", menuOpportunities: "Opportunités",
    menuCampus: "Campus et communauté", menuLanguage: "Langue (FR / EN)", menuColor: "Couleur de la barre", menuAbout: "Infos", menuApk: "Télécharger l'app Android (avec alarmes)",
    menuInstall: "Ajouter à l'écran d'accueil", installTitle: "Ajouter NASMOST Planning à l'écran d'accueil",
    installBanner: "Ajoutez NASMOST Planning à votre écran d'accueil : il s'ouvrira comme une application, même hors connexion.",
    installNow: "Ajouter", installLater: "Plus tard", ok: "OK",
    installIos: "Sur iPhone ou iPad, dans Safari :\n\n1. Touchez le bouton Partager (le carré avec une flèche vers le haut), en bas de l'écran.\n2. Choisissez « Sur l'écran d'accueil ».\n3. Touchez « Ajouter ».\n\nL'icône NASMOST apparaît sur l'écran d'accueil et s'ouvre en plein écran.",
    installOther: "Dans le menu du navigateur (⋮ ou ⋯), choisissez « Installer l'application » ou « Ajouter à l'écran d'accueil ».\n\nSur Android, l'application complète, avec les alarmes, se télécharge depuis le menu : « Télécharger l'app Android (avec alarmes) ».",
    installed: "NASMOST Planning ajouté à l'écran d'accueil",
    spaceHelp: "Assistance et renseignements", spaceEmpty: "Rien de publié ici pour le moment.", announcementsEmpty: "Aucune annonce pour le moment.",
    myDepartment: "Mon département", all: "Tous", forDepts: (d) => `Pour : ${d}`, open: { pdf: "Ouvrir le PDF", xlsx: "Ouvrir le fichier Excel", docx: "Ouvrir le document Word", link: "Voir l'offre" },
    general: "Général", archives: "Archives", offers: (n) => n === 0 ? "Aucune offre pour le moment" : `${n} offre${n > 1 ? "s" : ""}`,
    pastOffers: (n) => n === 0 ? "Aucune offre archivée" : `${n} offre${n > 1 ? "s" : ""} passée${n > 1 ? "s" : ""}`,
    headlines: "À la une", gulf: "Golfe de Guinée", africa: "Afrique", world: "Monde", langAll: "FR + EN", newsEmpty: "Aucune actualité disponible.",
    languageTitle: "Langue de l'application", colorTitle: "Couleur de la barre du haut",
    colors: ["Celle du département (par défaut)", "Noir", "Magenta", "Rose", "Vert océan", "Bordeaux", "Violet"],
    parcoursSetup: "Renseigne ta filière et ton niveau pour personnaliser l'application.", program: "Filière", level: "Niveau", year: "Année académique",
    edit: "Modifier", profileTitle: "Mon profil", nameHint: "Nom (facultatif)", department: "Département", track: "Filière",
    save: "Enregistrer", cancel: "Annuler", delete: "Supprimer", add: "Ajouter",
    calendar: "Calendrier", calendarSub: "Mon emploi du temps de la semaine", myCourses: "Mes cours", myCoursesSub: "Les cours de ma classe et leurs supports",
    lists: { examens: "Mes examens", resultats: "Mes résultats", objectifs: "Mes objectifs", stages: "Mes stages", certifications: "Mes certifications" },
    hints: { examens: "Salle, chapitres à réviser…", resultats: "Note, mention, remarque…", objectifs: "Étapes, échéance, remarque…", stages: "Entreprise, lieu, encadreur…", certifications: "Organisme, numéro, validité…" },
    items: (n) => n === 0 ? "Rien pour le moment" : `${n} élément${n > 1 ? "s" : ""}`, entryTitle: "Intitulé", entryDate: "Date ou période (facultatif)",
    listEmpty: "Rien pour le moment. Appuie sur « Ajouter ».", coursesEmpty: "Aucun cours trouvé pour ta classe dans les emplois du temps publiés.",
    privacy: "Ces informations restent dans ce navigateur : elles ne sont envoyées nulle part.",
    aboutApp: "L'application", aboutPurpose: "NASMOST Planning permet aux étudiants de l'ENSTMO (Université d'Ebolowa) de consulter l'emploi du temps de leur département et de leur niveau, de revoir les semaines précédentes et d'ouvrir le PDF officiel.\n\nCette version web reprend l'application mobile ; les alarmes sonnent dans l'application Android (ou dans votre agenda, en y ajoutant la semaine).",
    history: "Historique des versions", designer: "Conception et développement", links: "Liens", contributors: "Contributeurs",
    contributorRole: "Élève ingénieur en Navigation Maritime – Promo 001", contributorRoles: { gmm4: "Élève ingénieur en Génie Mécanique de Marine, niveau 4 – Promo 001" }, contribute: "Envie de devenir contributeur de NASMOST Planning ? Soumettez vos idées d'amélioration ",
    byEmail: "par e-mail", sources: "Source des données",
    sourceCourses: "• Les programmes de cours de l'ENSTMO affichés dans l'application proviennent des responsables pédagogiques de chaque filière concernée.",
    sourceAnnouncements: "• Les communiqués et annonces sont récupérés et diffusés après avoir été rendus publics par l'Administration de l'ENSTMO.",
    licence: "Licence", licenceText: "Logiciel libre sous licence MIT.\n© 2026 Fernand ASSENE — ENSTMO, Université d'Ebolowa.", licenceLink: "Texte de la licence MIT",
    version: "Version", versionText: `Version web ${VERSION}`, apk: "Télécharger l'app Android (avec alarmes)", admin: "Administration · statistiques",
    roles: ["Contributeur et coordinateur du développement de SEA-FORWARD", "Formateur en Python et en modélisation aux écoles d'été GGOSSS (Gulf of Guinea Ocean Sciences Summer School)", "Formateur du cours 3 du MOOC « Fundamentals of Ocean Forecasting » (FutureLearn)"],
    changelog: [
      "Version 1.4.1 — 8 janvier 2027\n• Annonces : chacun peut proposer une annonce, avec un texte, des images, des vidéos, un PDF, un document Word ou Excel\n• Choix de la date de publication et du public : tout le monde ou un département\n• Chaque annonce est approuvée, modifiée ou rejetée par l'administrateur, puis reste en ligne 48 heures, durée qu'il peut prolonger\n• Suivi de ses annonces : en attente, approuvée ou rejetée\n• La mer dans 27 villes côtières, de Dakar au Cap : touchez le nom de la ville pour en changer\n• Le climat de chaque ville en trois figures : le vent, la houle, la pluie et la température",
      "Version 1.4 — janvier 2027\n• Nouvelle page d'accueil : port de Kribi, une photo pour chaque rubrique, et une bannière assortie\n• La mer à Kribi sur la page d'accueil : un bulletin en quelques phrases et la journée en images, marées (pleines et basses mers), vagues, vent, pluie et lune, du jour et des 5 jours suivants, mises à jour chaque matin à 4 h\n• Une vraie photo par département : navire océanographique, aquaculture, terminal, cale sèche… ; l'eau y suit la houle prévue à Kribi\n• La semaine d'un coup d'œil sur la photo, une couleur par moment : touchez une séance pour y aller\n• Intitulé de chaque matière dans la couleur de sa barre\n• Filière GSE : Gestion de la Sécurité Environnementale\n• Département SSIP : Sûreté et Sécurité des Installations Portuaires et des Plateformes\n• Séance en cours : temps restant en direct\n• Glissez le doigt pour changer de semaine\n• Nouvelle ouverture, sur l'affiche de l'école\n• Administration : jeton GitHub mieux protégé",
      "Version 1.3.2 — novembre 2026\n• Seul le PDF officiel scanné et signé de l'emploi du temps est proposé",
      "Version 1.3.1 — octobre 2026\n• Loupe de recherche : une séance de cours par intitulé, code, enseignant, salle, classe ou jour, dans toutes les classes ; toucher un résultat ouvre l'emploi du temps de la classe sur le bon jour\n• Emplois du temps mieux lus : plus d'espace parasite après é, è, ë ; cours d'une case découpée en plusieurs lignes lus en entier",
      "Version web — 20 octobre 2026\n• NASMOST Planning dans le navigateur : emplois du temps, annonces, actualités, opportunités, espaces étudiants et Mon parcours",
      "Version 1.3 — octobre 2026\n• Compatibilité Android 16 : affichage bord à bord\n• Version préparée pour Google Play",
      "Version 1.2 — octobre 2026\n• Alarmes limitées aux séances de cours de sa classe (Mon parcours, facultatif)\n• Pastille rouge dans le menu ⋮ sur les nouveautés non consultées",
      "Version 1.1 — octobre 2026\n• Ligne « PAUSE » ignorée\n• Notifications d'annonces selon le département\n• « Séance de cours », nom du département sous son logo, niveau aux couleurs du thème\n• Mode paysage, historique des versions",
      "Version 1.0 — octobre 2026\n• Emplois du temps de tous les départements, PDF officiel, alarmes\n• Avancement des EC, filières de GMP, supports de cours\n• Annonces, actualités, opportunités, accueil, assistance, campus\n• Mon parcours, français / anglais, couleur de la barre",
    ],
    locale: "fr-FR", justNow: "à l'instant", minAgo: (n) => `il y a ${n} min`, hAgo: (n) => `il y a ${n} h`,
  },
  en: {
    search: "Search", searchHint: "Course, lecturer, room, class…",
    searchIntro: "Search for a class session by title, code (SIP-4112), lecturer, room, class (GEM N4) or day (Wednesday), across the timetables of every class.",
    searchNone: (q) => `No class sessions found for “${q}”`,
    back: "Back", announcements: "Announcements", news: "News", menu: "Menu", refresh: "Refresh",
    weekPrev: "Previous week", weekNext: "Next week", pdf: "PDF", pdfChoose: "Official timetable (PDF)",
    pdfMissing: "No signed official PDF has been published for this week yet", signed: "(signed version)",
    noSession: "No class sessions scheduled for this level", pdfOnly: "This week's timetable exists only as a PDF: tap “PDF” to open it",
    jump: (d) => `View the week of ${d}`, today: "Today", tomorrow: "Tomorrow", yesterday: "Yesterday",
    sessions: (n) => n === 0 ? "No class sessions" : `${n} class session${n > 1 ? "s" : ""}`,
    ongoing: "In progress", study: "Independent study · free period", holiday: "Public holiday", pause: (d) => `Break · ${d}`,
    done: (n) => `${n} completed`, planned: (n) => `${n} scheduled`, remaining: (n) => `${n} remaining`,
    total: (n, extra) => `Total: ${n} course units${extra ? " + " + extra : ""}`,
    materials: (n) => `${n} course document${n > 1 ? "s" : ""}`, materialsNone: "No materials have been uploaded for this course", close: "Close",
    agenda: "Add to my calendar, with reminders",
    syncing: "Synchronising…", synced: "Timetable updated", syncError: "Unable to reach the repository: please check your connection",
    menuParcours: "My academic path", menuWelcome: "New student orientation", menuHelp: "Help", menuOpportunities: "Opportunities",
    menuCampus: "Campus and community", menuLanguage: "Language (FR / EN)", menuColor: "Bar colour", menuAbout: "About", menuApk: "Download the Android app (with alarms)",
    menuInstall: "Add to home screen", installTitle: "Add NASMOST Planning to the home screen",
    installBanner: "Add NASMOST Planning to your home screen: it will open like an app, even offline.",
    installNow: "Add", installLater: "Later", ok: "OK",
    installIos: "On iPhone or iPad, in Safari:\n\n1. Tap the Share button (the square with an upward arrow) at the bottom of the screen.\n2. Choose “Add to Home Screen”.\n3. Tap “Add”.\n\nThe NASMOST icon appears on the home screen and opens full screen.",
    installOther: "In the browser menu (⋮ or ⋯), choose “Install app” or “Add to Home screen”.\n\nOn Android, the full application, with alarms, can be downloaded from the menu: “Download the Android app (with alarms)”.",
    installed: "NASMOST Planning added to the home screen",
    spaceHelp: "Help and information", spaceEmpty: "Nothing has been published here yet.", announcementsEmpty: "There are no announcements at present.",
    myDepartment: "My department", all: "All", forDepts: (d) => `For: ${d}`, open: { pdf: "Open the PDF", xlsx: "Open the Excel file", docx: "Open the Word document", link: "View the opportunity" },
    general: "General", archives: "Archives", offers: (n) => n === 0 ? "No opportunities at present" : `${n} opportunit${n > 1 ? "ies" : "y"}`,
    pastOffers: (n) => n === 0 ? "No archived opportunities" : `${n} past opportunit${n > 1 ? "ies" : "y"}`,
    headlines: "Headlines", gulf: "Gulf of Guinea", africa: "Africa", world: "World", langAll: "FR + EN", newsEmpty: "No news available.",
    languageTitle: "Application language", colorTitle: "Top bar colour",
    colors: ["The department's (default)", "Black", "Magenta", "Pink", "Ocean green", "Burgundy", "Purple"],
    parcoursSetup: "Enter your programme and level to personalise the application.", program: "Programme", level: "Level", year: "Academic year",
    edit: "Edit", profileTitle: "My profile", nameHint: "Name (optional)", department: "Department", track: "Programme",
    save: "Save", cancel: "Cancel", delete: "Delete", add: "Add",
    calendar: "Calendar", calendarSub: "My timetable for the week", myCourses: "My courses", myCoursesSub: "My class's courses and their materials",
    lists: { examens: "My examinations", resultats: "My results", objectifs: "My objectives", stages: "My internships", certifications: "My certifications" },
    hints: { examens: "Room, chapters to revise…", resultats: "Mark, grade, remarks…", objectifs: "Steps, deadline, remarks…", stages: "Company, location, supervisor…", certifications: "Awarding body, number, validity…" },
    items: (n) => n === 0 ? "Nothing yet" : `${n} item${n > 1 ? "s" : ""}`, entryTitle: "Title", entryDate: "Date or period (optional)",
    listEmpty: "Nothing yet. Tap “Add”.", coursesEmpty: "No courses were found for your class in the published timetables.",
    privacy: "This information remains in this browser; it is not sent anywhere.",
    aboutApp: "The application", aboutPurpose: "NASMOST Planning enables students of the National Advanced School of Maritime and Ocean Science and Technology (NASMOST, University of Ebolowa) to consult the timetable of their department and level, to review previous weeks and to open the official PDF document.\n\nThis web version mirrors the mobile application; alarms ring in the Android application (or in your calendar, once the week is added to it).",
    history: "Version history", designer: "Design and development", links: "Links", contributors: "Contributors",
    contributorRole: "Engineering student in Marine Navigation – Class 001", contributorRoles: { gmm4: "Engineering student in Marine Mechanical Engineering, level 4 – Class 001" }, contribute: "Would you like to contribute to NASMOST Planning? Please submit your suggestions for improvement ",
    byEmail: "by e-mail", sources: "Data sources",
    sourceCourses: "• The NASMOST course timetables displayed in the application are provided by the academic coordinators of each programme concerned.",
    sourceAnnouncements: "• Notices and announcements are collected and circulated once they have been made public by the NASMOST Administration.",
    licence: "Licence", licenceText: "Free software released under the MIT Licence.\n© 2026 Fernand ASSENE — NASMOST, University of Ebolowa.", licenceLink: "Text of the MIT Licence",
    version: "Version", versionText: `Web version ${VERSION}`, apk: "Download the Android app (with alarms)", admin: "Administration · statistics",
    roles: ["Contributor to and coordinator of the development of SEA-FORWARD", "Instructor in Python and numerical modelling at the GGOSSS summer schools (Gulf of Guinea Ocean Sciences Summer School)", "Instructor for Course 3 of the MOOC “Fundamentals of Ocean Forecasting” (FutureLearn)"],
    changelog: [
      "Version 1.4.1 — 8 January 2027\n• Announcements: anyone can submit an announcement, with text, images, videos, a PDF, a Word or an Excel document\n• Choice of publication date and audience: everyone or one department\n• Each announcement is approved, edited or rejected by the administrator, then stays online for 48 hours, which the administrator can extend\n• Follow your announcements: waiting, approved or rejected\n• The sea in 27 coastal cities, from Dakar to Cape Town: tap the city name to change it\n• The climate of each city in three figures: the wind, the swell, rain and temperature",
      "Version 1.4 — January 2027\n• New home page: port of Kribi, a photo for each section, with a matching banner\n• The sea at Kribi on the home page: a short written bulletin and the day in pictures, tides (high and low water), waves, wind, rain and moon, for today and the next 5 days, updated every morning at 4:00\n• A real photo for each department: research vessel, fish farm, terminal, dry dock…; its water follows the swell forecast off Kribi\n• The week at a glance on the photo, one colour for each moment: tap a session to go there\n• Each course title in the colour of its bar\n• GSE programme: Environmental Safety Management\n• SSIP department: Security and Safety of Port Facilities and Platforms\n• Session in progress: time left, live\n• Swipe to change week\n• New opening, on the school's poster\n• Administration: better protected GitHub token",
      "Version 1.3.2 — November 2026\n• Only the scanned and signed official timetable PDF is offered",
      "Version 1.3.1 — October 2026\n• Search (magnifying glass): find a class session by title, code, lecturer, room, class or day, across every class; tapping a result opens the class timetable on the right day\n• Timetables read more accurately: no more stray space after é, è, ë; sessions in a cell split over several lines read in full",
      "Web version — 20 October 2026\n• NASMOST Planning in the browser: timetables, announcements, news, opportunities, student spaces and My academic path",
      "Version 1.3 — October 2026\n• Android 16 compatibility: edge-to-edge display\n• Version prepared for Google Play",
      "Version 1.2 — October 2026\n• Alarms limited to one's own class sessions (My academic path, optional)\n• Red dot in the ⋮ menu on updates not yet viewed",
      "Version 1.1 — October 2026\n• “PAUSE” rows ignored\n• Announcement notifications according to the department\n• “Class session”, department name below its logo, level in the theme colour\n• Landscape mode, version history",
      "Version 1.0 — October 2026\n• Timetables for all departments, official PDF, alarms\n• Course unit progress, GMP programmes, course materials\n• Announcements, news, opportunities, orientation, help, campus\n• My academic path, French / English, top bar colour",
    ],
    locale: "en-GB", justNow: "just now", minAgo: (n) => `${n} min ago`, hAgo: (n) => `${n} h ago`,
  },
};
// Textes de la version 1.4 (photo, semaine, séance en cours).
const SCENE_TEXTS = {
  fr: {
    left: (d) => `encore ${d}`, now: (c, d) => `Encore ${d} : ${c}`, next: (d, h) => `Prochaine séance : ${d} à ${h}`, in: (d) => `Prochaine séance dans ${d}`,
    over: (n) => `Semaine terminée, ${n} séance${n > 1 ? "s" : ""}`, none: "Aucune séance cette semaine", plan: (n) => `${n} séance${n > 1 ? "s" : ""} cette semaine`,
    sea: (h, p) => `Mer à Kribi : ${h} m, ${p} s`, seaTitle: "Houle prévue au large de Kribi (modèle, Open-Meteo). Ne pas utiliser pour naviguer.",
    strip: "Séances de la semaine", tones: { past: "Jours passés", done: "Faite aujourd'hui", now: "En cours", next: "Prochaine", later: "À venir" }, welcome: (n) => (n ? `Bienvenue ${n}` : "Bienvenue"), slogan: ["De Kribi pour conquérir le monde !", "ENSTMO"], planning: "Planning des cours", anyDept: (n) => `${n} départements`, fresh: "nouveau", wish: "Bonne année 2027", wishText: "NASMOST Planning vous souhaite une année de réussite, en salle comme en mer.", wishAlt: "Carte de vœux. Chers enseignants, responsables administratifs, personnels et étudiants, que 2027 vous apporte, à vous et à vos familles, santé, paix et réussite. Merci pour le chemin parcouru. Gardons ensemble le cap. Pr. Achille PANDONG, Directeur de l'ENSTMO.", states: { done: "faite", now: "en cours", next: "à venir" }, credits: "Photos", days: ["L", "M", "M", "J", "V", "S", "D"],
  },
  en: {
    left: (d) => `${d} left`, now: (c, d) => `${d} left: ${c}`, next: (d, h) => `Next session: ${d} at ${h}`, in: (d) => `Next session in ${d}`,
    over: (n) => `Week complete, ${n} session${n > 1 ? "s" : ""}`, none: "No sessions this week", plan: (n) => `${n} session${n > 1 ? "s" : ""} this week`,
    sea: (h, p) => `Sea at Kribi: ${h} m, ${p} s`, seaTitle: "Swell forecast off Kribi (model, Open-Meteo). Not for navigation.",
    strip: "Sessions of the week", tones: { past: "Past days", done: "Done today", now: "In progress", next: "Next", later: "Coming up" }, welcome: (n) => (n ? `Welcome ${n}` : "Welcome"), slogan: ["From Kribi to conquer the world!", "NASMOST"], planning: "Class timetable", anyDept: (n) => `${n} departments`, fresh: "new", wish: "Happy New Year 2027", wishText: "NASMOST Planning wishes you a successful year, in class and at sea.", wishAlt: "Greeting card. Dear lecturers, administrative officers, staff and students, may 2027 bring you and your families health, peace and success. Thank you for the journey so far. Let us stay the course, together. Pr. Achille PANDONG, Director of NASMOST.", states: { done: "done", now: "in progress", next: "to come" }, credits: "Photos", days: ["M", "T", "W", "T", "F", "S", "S"],
  },
};
const S = () => SCENE_TEXTS[lang];
// [intitulé, adresse, logo : fichier de liens/ ou icône de ICONS, précision français / anglais]
const LINKS = [
  ["E-mail", "mailto:fernandassene@hotmail.com", "mail", "Écrire au concepteur", "Write to the designer"],
  ["LinkedIn", "https://www.linkedin.com/in/fernand-assene-572970224", "linkedin", "Profil", "Profile"],
  ["ResearchGate", "https://www.researchgate.net/profile/Fernand-Assene", "researchgate", "Publications", "Publications"],
  ["OceanPrediction", "https://www.unoceanprediction.org/en/news/highlights-project-opera-ocean-prediction-enhancement-regions-africa", "oceanprediction", "Projet OPERA", "OPERA project"],
  ["SEA-FORWARD", "https://sea-forward.readthedocs.io/", "waves", "Documentation", "Documentation"],
  ["GGOSSS", "https://www.ggosss.org/", "ggosss", "Écoles d'été", "Summer schools"],
  ["Ocean Forecasting", "https://www.futurelearn.com/courses/fundamentals-of-ocean-forecasting", "futurelearn", "MOOC, FutureLearn", "MOOC, FutureLearn"],
];
const PHOTO_CREDITS = [
  ["Maximilian Orlowsky", "https://www.pexels.com/photo/32846085/", "Annonces"], ["ENSTMO-UEb", "", "Opportunités"],
  ["Douala, Xavier Messina", "https://www.pexels.com/photo/12251157/", "Actualités"], ["ENSTMO-UEb", "", "Mon parcours"],
  ["ENSTMO-UEb", "", "Nouveaux étudiants"], ["Nati", "https://www.pexels.com/photo/13240271/", "Assistance"],
  ["ENSTMO-UEb", "", "Campus"], ["ENSTMO-UEb", "", "Recherche"], ["ENSTMO-UEb", "", "Infos"],
  ["Port de Kribi", "", "Accueil"],
  ["Alex Levis", "https://www.pexels.com/photo/34109832/", "Ouverture"],
  ["Sanya, Greece-China News", "https://www.pexels.com/photo/12956218/", "STMO"],
  ["Ningbo, jefe king", "https://www.pexels.com/photo/19954172/", "SGMP"],
  ["Abidjan, Silvere Meya", "https://www.pexels.com/photo/7381958/", "GCO"],
  ["Mozambique, SINAL Multimédia", "https://www.pexels.com/photo/28738435/", "PEM"],
  ["Jesse De Meulenaere", "https://unsplash.com/photos/-IaTiYqRTL8", "GEM"],
  ["iSawRed", "https://unsplash.com/photos/nuMOBM0qtv4", "GMM"],
  ["Jakarta, Tom Fisk", "https://www.pexels.com/photo/3840447/", "GMP"],
  ["Simon R. Minshall", "https://www.pexels.com/photo/28498830/", "NMSI"],
  ["NOAA", "https://unsplash.com/photos/zWUTXNNwU3A", "GOHM"],
  ["Sri Lanka, Sahanlakmal Jayarathna", "https://www.pexels.com/photo/30290196/", "ANCR"],
  ["Aron Razif", "https://www.pexels.com/photo/9336590/", "SSIP"],
];
const CONTRIBUTORS = ["SIMO DJIENOUASSI F.", "TAGNE TCHUMMAMO G. F.", "ESSINDI Pierre B.", ["MVONDO OBAME Charles", "gmm4"]]; // [nom, rôle] si différent de Navigation Maritime
const BAR_COLORS = ["#0B3954", "#000000", "#A8126F", "#D63C7A", "#0B6E4F", "#7B1E3A", "#4A2C82"];
const COURSE_COLORS = ["#146C94", "#B4590C", "#2E7D32", "#8E44AD", "#C0392B", "#007A6E"];

// ------------------------------------------------------------------ préférences (navigateur)
const store = {
  get(key, fallback) { try { const v = localStorage.getItem("nasmost." + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("nasmost." + key, JSON.stringify(value)); } catch { /* navigation privée */ } },
};
let lang = store.get("lang", (navigator.language || "fr").toLowerCase().startsWith("en") ? "en" : "fr");
const T = () => TEXTS[lang];
const deptName = (d) => (lang === "en" ? d.en : d.fr);
const plain = (s) => String(s || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
window.nasmostEscape = esc;
const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
  .replace(/([\w.+-]+@[\w-]+\.[\w.-]+\w)/g, '<a href="mailto:$1">$1</a>');

// ------------------------------------------------------------------ dates
const pad = (n) => String(n).padStart(2, "0");
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
const todayDate = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const fmt = (d, options) => d.toLocaleDateString(T().locale, options);
const fmtTime = (d) => lang === "fr" ? `${pad(d.getHours())}h${pad(d.getMinutes())}` : `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const duration = (mins) => { const h = Math.floor(mins / 60), m = mins % 60; return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${pad(m)}`; };

const MONTHS = { jan: 1, janv: 1, janvier: 1, fev: 2, fevr: 2, fevrier: 2, mar: 3, mars: 3, avr: 4, avril: 4, mai: 5, juin: 6, jun: 6,
  jul: 7, juil: 7, juillet: 7, aou: 8, aout: 8, sep: 9, sept: 9, septembre: 9, oct: 10, octobre: 10, nov: 11, novembre: 11, dec: 12, decembre: 12 };
function datesFromName(name) {
  const n = name.match(/(\d{2})[-_](\d{2})[-_](\d{2})[-_](\d{2})[-_](\d{4})/);
  if (n) {
    const [d1, m1, d2, m2, y] = n.slice(1).map(Number);
    const start = new Date(y, m1 - 1, d1), end = new Date(m2 < m1 ? y + 1 : y, m2 - 1, d2);
    if (start.getMonth() === m1 - 1 && end >= start) return [start, end];
  }
  const re = /(?<!\d)(\d{1,2})[\s_-]+(?:([a-z]+)\.?[\s_-]+)?(\d{1,2})[\s_-]+([a-z]+)\.?[\s_-]+(\d{4}|\d{2})(?!\d)/g;
  for (const m of plain(name).matchAll(re)) {
    const endMonth = MONTHS[m[4]]; if (!endMonth) continue;
    const startMonth = m[2] ? MONTHS[m[2]] : (Number(m[1]) > Number(m[3]) ? (endMonth + 10) % 12 + 1 : endMonth);
    if (!startMonth) continue;
    const endYear = Number(m[5]) < 100 ? 2000 + Number(m[5]) : Number(m[5]);
    const start = new Date(startMonth > endMonth ? endYear - 1 : endYear, startMonth - 1, Number(m[1]));
    const end = new Date(endYear, endMonth - 1, Number(m[3]));
    if (end >= start) return [start, end];
  }
  return null;
}

// ------------------------------------------------------------------ calendriers (.ics)
function unescapeIcs(s) { return s.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\"); }
function icsDate(v) { const m = v.match(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null; }
function parseIcs(text) {
  const lines = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const events = []; let event = null, inAlarm = false, progress = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") { event = {}; continue; }
    if (line === "END:VEVENT") { if (event) events.push(event); event = null; continue; }
    if (line === "BEGIN:VALARM") { inAlarm = true; continue; }
    if (line === "END:VALARM") { inAlarm = false; continue; }
    const colon = line.indexOf(":"); if (colon < 0) continue;
    const name = line.slice(0, colon).split(";")[0].toUpperCase(), value = line.slice(colon + 1);
    if (event && !inAlarm) event[name] = value;
    else if (!event && name === "X-NASMOST-EC") progress = parseProgress(value);
  }
  const parsed = events.map((e) => {
    const category = (e.CATEGORIES || "").split(",")[0].trim(), dash = category.indexOf("-");
    return { uid: e.UID, summary: unescapeIcs(e.SUMMARY || "").trim(), description: unescapeIcs(e.DESCRIPTION || ""),
      location: unescapeIcs(e.LOCATION || ""), start: icsDate(e.DTSTART || ""), end: icsDate(e.DTEND || ""),
      dept: (dash > 0 ? category.slice(0, dash) : category).toUpperCase(), level: (dash > 0 ? category.slice(dash + 1) : "").toUpperCase() };
  }).filter((e) => e.uid && e.start && e.end);
  return { events: parsed, progress };
}
function parseProgress(value) {
  const f = Object.fromEntries(value.split(";").map((p) => p.split("=")).filter((p) => p.length === 2).map(([k, v]) => [k.trim().toLowerCase(), v.trim()]));
  const total = parseInt(f.prevus, 10), doneRaw = parseInt(f.acheves, 10);
  if (!f.classe || !(total > 0) || isNaN(doneRaw)) return null;
  const done = Math.min(Math.max(doneRaw, 0), total), planned = Math.min(Math.max(parseInt(f.programmes, 10) || 0, 0), total - done);
  const remaining = Math.max(isNaN(parseInt(f.restants, 10)) ? total - done - planned : parseInt(f.restants, 10), 0);
  return { classKey: f.classe.toUpperCase(), total, done, planned, remaining, extra: f.plus || "" };
}
function courseDetails(e) {
  const lines = e.description.split("\n").map((l) => l.trim()).filter(Boolean);
  const codeRe = /\(?\b([A-Z]{2,5}-[0-9X]{2,5})\b\)?/;
  const code = (e.summary.match(codeRe) || [])[1] || lines.map((l) => (l.match(codeRe) || [])[1]).find(Boolean) || null;
  const teacherLine = lines.find((l) => l.toLowerCase().startsWith("avec "));
  const extra = lines.filter((l) => l !== teacherLine && !l.toLowerCase().startsWith("cours") && l.toLowerCase() !== e.summary.toLowerCase()).join("\n");
  const free = ["ETUDES", "FERIE", "PAUSE"].some((k) => plain(e.summary).toUpperCase().includes(k));
  return { code, teachers: teacherLine ? teacherLine.slice(5).trim() : null, extra, free };
}
function javaHash(s) { let h = 0; for (const c of s) h = (Math.imul(31, h) + c.charCodeAt(0)) | 0; return h; }
const courseColor = (summary) => COURSE_COLORS[((javaHash(summary.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase()) % 6) + 6) % 6];

// ------------------------------------------------------------------ dépôt : index des fichiers
const state = {
  tree: [], weeks: [], weekStart: null, dept: store.get("dept", null), level: {}, track: {}, icsCache: new Map(),
  materials: {}, logos: {}, descriptions: new Map(), feeds: null, news: null,
  focusDate: null, searchQuery: "", allEvents: null,
};
async function fetchText(url) { const r = await fetch(url, { cache: "no-cache" }); if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }
async function loadIndex() {
  const index = JSON.parse(await fetchText(raw("index.json")));
  state.tree = index.tree.filter((i) => i.type === "blob");
  const files = [];
  for (const item of state.tree) {
    const parts = item.path.split("/");
    if (parts.length !== 2) continue; // emplois du temps : <DÉPARTEMENT>/<fichier>
    const ext = parts[1].split(".").pop().toLowerCase();
    if (ext !== "ics" && ext !== "pdf") continue;
    const dates = item.week ? [parseIso(item.week[0]), parseIso(item.week[1])] : datesFromName(parts[1]);
    if (!dates) continue;
    files.push({ path: item.path, name: parts[1], folder: parts[0], ext, sha: item.sha, dates,
      departments: item.departments || [], signed: !!item.signed || /^scan[_\- ]+/i.test(parts[1]) });
  }
  const groups = new Map();
  for (const f of files) { const key = isoDate(mondayOf(f.dates[0])); (groups.get(key) || groups.set(key, []).get(key)).push(f); }
  state.weeks = [...groups.values()].map((g) => ({
    start: new Date(Math.min(...g.map((f) => f.dates[0]))), end: new Date(Math.max(...g.map((f) => f.dates[1]))),
    ics: g.filter((f) => f.ext === "ics").sort((a, b) => a.name.localeCompare(b.name)),
    pdf: g.filter((f) => f.ext === "pdf").sort((a, b) => a.name.localeCompare(b.name)),
  })).sort((a, b) => a.start - b.start);
  // supports de cours : supports/<DÉPARTEMENT>/<cours>/<fichier>
  state.materials = {};
  for (const item of state.tree) {
    const p = item.path.split("/"), file = p[p.length - 1];
    if (p.length < 4 || p[0].toLowerCase() !== "supports" || file.startsWith(".") || file.toLowerCase().endsWith(".md")) continue;
    const key = `${p[1].toUpperCase()}/${courseKey(p[2])}`;
    (state.materials[key] ||= []).push({ name: p.slice(3).join(" / "), url: raw(item.path) });
  }
  // logos : logos/<CODE>.<png|jpg|jpeg|webp>
  state.logos = {};
  for (const item of state.tree) {
    const m = item.path.match(/^logos\/([^/]+)\.(png|jpe?g|webp)$/i);
    if (m) state.logos[m[1].toUpperCase()] = raw(item.path) + "?v=" + item.sha.slice(0, 8);
  }
}
const courseKey = (s) => plain(s).replace(/[^\p{L}\p{N}]/gu, "");
function materialsFor(dept, code, name) {
  const keys = [...new Set([code ? courseKey(code) : "", courseKey(name), (code ? courseKey(code) : "") + courseKey(name)].filter(Boolean))];
  const seen = new Set();
  return keys.flatMap((k) => state.materials[`${dept}/${k}`] || []).filter((m) => !seen.has(m.url) && seen.add(m.url));
}
function pickDefaultWeek(weeks, today) {
  return weeks.find((w) => today >= w.start && today <= w.end)
    || weeks.find((w) => w.start >= today && w.start <= addDays(today, 2))
    || [...weeks].reverse().find((w) => w.start <= today) || weeks[0] || null;
}
async function loadIcs(file) {
  const key = file.path + "@" + file.sha;
  if (!state.icsCache.has(key)) state.icsCache.set(key, fetchText(raw(file.path)).then(parseIcs).catch(() => ({ events: [], progress: null })));
  return state.icsCache.get(key);
}

// ------------------------------------------------------------------ interface : barre, menu, dialogues
const $ = (id) => document.getElementById(id);
const ICONS = {
  mail: '<path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>',
  waves: '<path d="M2 8c2.5-2.6 4.6-2.6 7 0s4.500 2.600 7 0c1.900-2 3.900-2.400 6-1v2.800c-1.900-1.800-3.300-1.800-5 0-2.700 2.800-5.600 2.800-8.500 0C6.700 8 5 8 3.300 9.800L2 11zm0 6.500c2.500-2.600 4.600-2.600 7 0s4.500 2.600 7 0c1.900-2 3.900-2.400 6-1v2.800c-1.900-1.800-3.300-1.800-5 0-2.700 2.800-5.600 2.800-8.500 0-1.800-1.800-3.500-1.800-5.200 0L2 17.500z"/>',
  planning: '<path d="M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 002 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z"/>',
  school: '<path d="M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z"/>',
  work: '<path d="M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z"/>',
  help: '<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/>',
  people: '<path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>',
  info: '<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>',
  compass: '<path d="M12 10.9c-.61 0-1.1.49-1.1 1.1s.49 1.1 1.1 1.1c.61 0 1.1-.49 1.1-1.1s-.49-1.1-1.1-1.1zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm2.19 12.19L6 18l3.81-8.19L18 6l-3.81 8.19z"/>',
  search: '<path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>',
  megaphone: '<path d="M18 11v2h4v-2h-4zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61zM20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4zM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9H4zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34z"/>',
  news: '<path d="M22 3l-1.67 1.67L18.67 3 17 4.67 15.33 3l-1.66 1.67L12 3l-1.67 1.67L8.67 3 7 4.67 5.33 3 3.67 4.67 2 3v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V3zM11 19H4v-6h7v6zm9 0h-7v-2h7v2zm0-4h-7v-2h7v2zm0-4H4V8h16v3z"/>',
  more: '<path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>',
  left: '<path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/>', right: '<path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>',
  pdf: '<path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>',
  refresh: '<path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/>',
  place: '<path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z"/>',
  clip: '<path d="M16.5 6v11.5a4 4 0 01-8 0V5a2.5 2.5 0 015 0v10.5a1 1 0 01-2 0V6H10v9.5a2.5 2.5 0 005 0V5a4 4 0 00-8 0v12.5a5.5 5.5 0 0011 0V6z"/>',
  calendar: '<path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V10h14zM5 8V6h14v2zm6 3h2v3h3v2h-3v3h-2v-3H8v-2h3z"/>',
  person: '<path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`;
/** Couleurs du département affiché ; la couleur de barre choisie dans le menu reste prioritaire. */
function applyBarColor() {
  const theme = NasmostPhoto.THEMES[state.page === "planning" ? state.dept : "ACCUEIL"] || NasmostPhoto.THEMES.STMO, pick = store.get("barColor", 0), color = pick ? BAR_COLORS[pick] : theme.deep;
  const root = document.documentElement.style;
  root.setProperty("--deep", theme.deep); root.setProperty("--main", theme.main); root.setProperty("--bar", color);
  document.querySelector('meta[name="theme-color"]').content = color;
}
function toast(text) {
  const el = $("toast"); el.textContent = text; el.hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => (el.hidden = true), 3000);
}
function openDialog(html, onReady) {
  const d = $("dialog"); d.innerHTML = html; d.showModal(); if (onReady) onReady(d);
  d.onclick = (ev) => { if (ev.target === d) d.close(); };
}
function choose(title, options, current, onPick) {
  openDialog(`<h3>${esc(title)}</h3>` + options.map((o, i) =>
    `<label class="option"><input type="radio" name="opt" value="${i}" ${i === current ? "checked" : ""}> ${esc(o)}</label>`).join(""),
  (d) => d.querySelectorAll("input").forEach((input) => input.onchange = () => { d.close(); onPick(Number(input.value)); }));
}
/** Bannière photo des rubriques (web/photos/page-….webp). Le titre passe dans la barre quand elle sort de l'écran. */
const BANNERS = { annonces: "50% 50%", opportunites: "50% 68%", actualites: "50% 45%", parcours: "50% 30%", accueil: "50% 20%", assistance: "50% 50%", campus: "40% 55%", recherche: "50% 45%", infos: "50% 6%" };
function showBanner(title, subtitle) {
  const el = $("banner"), name = state.page === "opportunites-archives" ? "opportunites" : state.page, at = BANNERS[name];
  el.hidden = !at; document.body.classList.toggle("with-banner", !!at); if (!at) return;
  $("bannerTitle").innerHTML = esc(title) + (subtitle ? `<small>${esc(subtitle)}</small>` : "");
  if (el.dataset.name !== name) { el.dataset.name = name; el.style.setProperty("--photo", `url(photos/page-${name}.webp)`); el.style.setProperty("--at", at); }
}
if ("IntersectionObserver" in window) new IntersectionObserver((l) => document.body.classList.toggle("banner-gone", !l[l.length - 1].isIntersecting), { rootMargin: "-96px 0px 0px" }).observe($("banner"));
function setTopbar({ title, subtitle, back, actions = true, weekbar = false, tabs = false }) {
  $("title").innerHTML = esc(title) + (subtitle ? `<small>${esc(subtitle)}</small>` : "");
  document.title = title === "NASMOST Planning" ? title : `${title} · NASMOST Planning`;
  $("backButton").hidden = !back; $("backButton").onclick = () => (history.length > 1 && state.page !== "planning" ? history.back() : go("#/")); // l'emploi du temps revient toujours à l'accueil
  $("weekbar").hidden = !weekbar; $("tabs").hidden = !tabs; $("main").className = "main";
  $("actions").innerHTML = !actions ? "" :
    `<button class="icon-button" title="${esc(T().search)}" data-go="#/recherche">${svg("search")}</button>` +
    `<button class="icon-button" title="${esc(T().announcements)}" data-go="#/annonces">${svg("megaphone")}</button>` +
    `<button class="icon-button" title="${esc(T().news)}" data-go="#/actualites">${svg("news")}</button>` +
    `<button class="icon-button" id="menuButton" title="${esc(T().menu)}">${svg("more")}${anyUnseen() ? '<span class="badge"></span>' : ""}</button>`;
  if (actions) $("menuButton").onclick = toggleMenu;
  showBanner(title, subtitle);
}
function toggleMenu() {
  const menu = $("menu");
  if (!menu.hidden) { menu.hidden = true; return; }
  const t = T(), dot = (space) => (unseen(space) ? "dot" : "");
  menu.innerHTML = [
    ...(state.page ? [["#/", lang === "en" ? "Home page" : "Page d'accueil", ""]] : []),
    ["#/parcours", t.menuParcours, ""], ["#/accueil", t.menuWelcome, dot("accueil")], ["#/assistance", t.menuHelp, dot("assistance")],
    ["#/opportunites", t.menuOpportunities, dot("opportunites")], ["#/campus", t.menuCampus, dot("campus")],
    ["lang", t.menuLanguage, ""], ["color", t.menuColor, ""], ["#/infos", t.menuAbout, aboutUnseen() ? "dot" : ""], ["apk", t.menuApk, ""],
    ...(isInstalled() ? [] : [["install", t.menuInstall, ""]]),
  ].map(([target, label, cls]) => `<button class="${cls}" data-target="${target}">${esc(label)}</button>`).join("");
  menu.hidden = false;
  menu.querySelectorAll("button").forEach((b) => b.onclick = () => {
    menu.hidden = true; const target = b.dataset.target;
    if (target === "lang") choose(T().languageTitle, ["Français (FR)", "English (EN)"], lang === "fr" ? 0 : 1, (i) => { lang = i ? "en" : "fr"; store.set("lang", lang); document.documentElement.lang = lang; render(); });
    else if (target === "color") choose(T().colorTitle, T().colors, store.get("barColor", 0), (i) => { store.set("barColor", i); applyBarColor(); render(); });
    else if (target === "apk") location.href = APK_URL;
    else if (target === "install") installApp();
    else go(target);
  });
  setTimeout(() => document.addEventListener("click", function close(ev) { if (!menu.contains(ev.target)) { menu.hidden = true; document.removeEventListener("click", close); } }), 0);
}
window.go = (hash) => { location.hash = hash; };

// ------------------------------------------------------------------ installation sur l'écran d'accueil
let installPrompt = null; // proposé par Chrome / Edge sur Android et ordinateur
window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); installPrompt = event; showInstallBanner(); });
window.addEventListener("appinstalled", () => { installPrompt = null; $("installBanner").hidden = true; toast(T().installed); });
const isInstalled = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isMobile = () => isIos() || /android/i.test(navigator.userAgent);
async function installApp() {
  const t = T();
  if (installPrompt) {
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => null);
    installPrompt = null; $("installBanner").hidden = true;
    return;
  }
  openDialog(`<h3>${esc(t.installTitle)}</h3><div class="text" style="white-space:pre-line">${esc(isIos() ? t.installIos : t.installOther)}</div>` +
    `<div class="buttons"><button data-close>${esc(t.ok)}</button></div>`);
}
/** Une seule invitation, sur téléphone, tant que le site n'est pas installé. */
function showInstallBanner() {
  if (isInstalled() || !isMobile() || store.get("installBannerShown", false) || (!installPrompt && !isIos())) return;
  const t = T(), banner = $("installBanner");
  banner.innerHTML = `<img src="icon-192.png" alt=""><div class="grow">${esc(t.installBanner)}</div>` +
    `<div class="banner-buttons"><button id="bannerLater">${esc(t.installLater)}</button><button id="bannerInstall" class="primary">${esc(t.installNow)}</button></div>`;
  banner.hidden = false;
  store.set("installBannerShown", true);
  $("bannerLater").onclick = () => (banner.hidden = true);
  $("bannerInstall").onclick = () => { banner.hidden = true; installApp(); };
}

// ------------------------------------------------------------------ nouveautés non consultées (pastilles rouges)
const SPACES = { annonces: "announcements", accueil: "accueil", assistance: "assistance", opportunites: "opportunites", campus: "campus" };
function spaceIds(dir) {
  const ids = new Set();
  for (const item of state.tree) {
    const p = item.path.split("/");
    if (p[0].toLowerCase() !== dir || p.length < 2 || p.length > 3 || p[p.length - 1].toLowerCase() === "readme.md") continue;
    if (p.length === 3 && (dir !== "opportunites" || isLabelSetting(p[2]))) continue;
    if (!/\.(txt|png|jpe?g|webp|pdf|docx|xlsx)$/i.test(item.path)) continue;
    ids.add(item.path.replace(/\.[^.]+$/, ""));
  }
  if (dir === "opportunites" && state.feeds) for (const [label, offers] of Object.entries(state.feeds.labels || {})) offers.forEach((o) => ids.add(`opportunites/${label}/rss:${o.link}`));
  return ids;
}
const unseen = (dir) => { const seen = new Set(store.get("seen." + dir, [])); return [...spaceIds(dir)].some((id) => !seen.has(id)); };
const markSeen = (dir) => store.set("seen." + dir, [...new Set([...store.get("seen." + dir, []), ...spaceIds(dir)])]);
const aboutUnseen = () => store.get("aboutSeen", "") !== VERSION + "-web";
const anyUnseen = () => ["accueil", "assistance", "opportunites", "campus"].some(unseen) || aboutUnseen();

// ------------------------------------------------------------------ écran : emploi du temps
function renderWeekbar() {
  const t = T(), weeks = state.weeks, i = weeks.findIndex((w) => +w.start === +state.weekStart), week = weeks[i];
  if (!week) { $("weekbar").hidden = true; return; }
  const day = { day: "numeric", month: "short" };
  $("weekbar").innerHTML =
    `<button class="icon-button" id="prevWeek" title="${esc(t.weekPrev)}" ${i <= 0 ? "disabled" : ""}>${svg("left")}</button>` +
    `<div class="week">${esc(fmt(week.start, day))} – ${esc(fmt(week.end, { ...day, year: "numeric" }))}</div>` +
    `<button class="icon-button" id="nextWeek" title="${esc(t.weekNext)}" ${i >= weeks.length - 1 ? "disabled" : ""}>${svg("right")}</button>` +
    `<button class="text-button ${signedPdfs(week, state.dept).length ? "" : "dim"}" id="pdfButton">${svg("pdf")} PDF</button>`;
  $("prevWeek").onclick = () => moveWeek(-1);
  $("nextWeek").onclick = () => moveWeek(1);
  $("pdfButton").onclick = () => openPdf(week);
}
/** Semaine précédente (-1) ou suivante (1) ; le programme glisse dans le sens du temps. */
function moveWeek(step) {
  const week = state.weeks[state.weeks.findIndex((w) => +w.start === +state.weekStart) + step];
  if (!week) return;
  state.weekStart = week.start; state.slide = step; render();
}
// PDF scannés et signés ("scan_...") de la semaine pour un département : jamais un original non signé,
// ni le PDF d'un autre département.
const signedPdfs = (week, dept) => week.pdf.filter((f) => f.signed && (f.folder.toUpperCase() === dept || f.departments.includes(dept)));
function openPdf(week) {
  const t = T(), dept = state.dept;
  // Seules les versions scannées et signées ("scan_...") : un original non signé n'est jamais montré.
  const pdfs = signedPdfs(week, dept);
  if (!pdfs.length) return toast(t.pdfMissing);
  if (pdfs.length === 1) return window.open(raw(pdfs[0].path), "_blank", "noopener");
  openDialog(`<h3>${esc(t.pdfChoose)}</h3><div class="list">` + pdfs.map((f, i) =>
    `<button data-i="${i}">${esc((f.departments.join(", ") || f.folder) + " · " + (f.signed ? f.name.replace(/^scan[_\- ]+/i, "") + " " + t.signed : f.name))}</button>`).join("") +
    `</div><div class="buttons"><button data-close>${esc(t.close)}</button></div>`,
  (d) => d.querySelectorAll(".list button").forEach((b) => b.onclick = () => { d.close(); window.open(raw(pdfs[b.dataset.i].path), "_blank", "noopener"); }));
}
function renderTabs() {
  const tabs = $("tabs");
  if (!tabs.querySelector(".tab")) {
    tabs.innerHTML = DEPARTMENTS.map((d) => `<button class="tab" data-code="${d.code}">${d.code}</button>`).join("") + '<i class="tab-ink"></i>';
    tabs.querySelectorAll(".tab").forEach((b) => b.onclick = () => { state.dept = b.dataset.code; store.set("dept", state.dept); render(); });
    if (document.fonts) document.fonts.ready.then(moveTabInk);
    addEventListener("resize", moveTabInk);
  }
  tabs.querySelectorAll(".tab").forEach((b) => { const on = b.dataset.code === state.dept; b.classList.toggle("active", on); b.setAttribute("aria-current", on); b.title = deptName(byCode(b.dataset.code)); });
  const active = tabs.querySelector(".tab.active");
  if (active) tabs.scrollTo({ left: active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2, behavior: "smooth" });
  moveTabInk(); setTimeout(moveTabInk, 380); // l'onglet actif s'élargit : le trait suit
}
function moveTabInk() {
  const ink = document.querySelector(".tab-ink"), active = document.querySelector(".tab.active");
  if (ink && active) ink.style.transform = `translateX(${active.offsetLeft}px) scaleX(${active.offsetWidth})`;
}
const sceneCanvas = document.createElement("canvas"); // une seule toile, gardée d'un affichage à l'autre
const sessionState = (e, now = new Date()) => (e.end <= now ? "done" : e.start <= now ? "now" : "next");
/** Phrase d'état : séance en cours, prochaine séance, ou bilan de la semaine. */
function weekLine(sessions, week) {
  const now = new Date(), x = S(); if (!sessions.length) return x.none;
  const current = sessions.find((e) => sessionState(e, now) === "now"), next = sessions.find((e) => e.start > now);
  if (current) return x.now(current.summary, duration(Math.max(1, Math.ceil((current.end - now) / 60000))));
  if (!next) return x.over(sessions.length);
  const mins = Math.ceil((next.start - now) / 60000);
  if (mins <= 240) return x.in(duration(mins));
  return now >= week.start ? x.next(fmt(next.start, { weekday: "long" }), fmtTime(next.start)) : x.plan(sessions.length);
}
/** Met à jour, sans tout redessiner, ce qui dépend de l'heure (toutes les 20 s). */
let liveTick = null;
function startLive(sessions, week) {
  clearInterval(liveTick); let before = sessions.map((e) => sessionState(e)).join();
  liveTick = setInterval(() => {
    const line = $("sceneLine"); if (!line) return clearInterval(liveTick);
    const states = sessions.map((e) => sessionState(e)).join(); if (states !== before) { clearInterval(liveTick); return render(); }
    line.textContent = weekLine(sessions, week);
    const el = document.querySelector(".course.now"), e = sessions.find((q) => sessionState(q) === "now");
    if (el && e) { const now = new Date(); el.style.setProperty("--at", (now - e.start) / (e.end - e.start)); el.querySelector(".left").textContent = S().left(duration(Math.max(1, Math.ceil((e.end - now) / 60000)))); }
  }, 20000);
}
/** Houle de l'heure la plus proche dans feeds/mer.json (préparé toutes les 3 heures) ; au-delà de 6 h d'écart : rien. */
function currentSea() {
  const now = Date.now(), list = (state.sea && state.sea.heures) || [];
  const best = list.reduce((a, b) => (!a || Math.abs(Date.parse(b.t) - now) < Math.abs(Date.parse(a.t) - now) ? b : a), null);
  return best && Math.abs(Date.parse(best.t) - now) < 6 * 3600e3 ? best : null;
}
const HOME_PHOTO = innerWidth >= 760 ? "ACCUEILG" : "ACCUEIL"; // port de Kribi, cadré pour l'écran
const PHOTO_ORDER = [HOME_PHOTO, ...DEPARTMENTS.map((d) => d.code)]; // sens du glissement d'une photo à l'autre
/** Mer et météo de la ville choisie : préparées chaque jour à 4 h ; relues au retour sur l'application. */
async function loadForecast() {
  const city = NasmostSea.city(); let data = null;
  try { data = JSON.parse(await fetchText(NasmostSea.file())); } catch { /* pas de réseau ou pas encore de bulletin */ }
  if (city !== NasmostSea.city() || (!data && state.forecast)) return; // une autre ville a été choisie entre-temps
  state.forecast = data;
  const el = $("seaPanel"); if (el) NasmostSea.show(el, state.forecast, lang, T().locale);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && state.forecast && Date.now() - Date.parse(state.forecast.generated) > 24 * 3600e3) loadForecast(); });
/** Page d'accueil : le nom enregistré dans « Mon parcours », puis une entrée par rubrique. */
function renderHome() {
  const t = T(), x = S(), profile = store.get("profile", {}), dept = byCode(profile.department), day = fmt(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  setTopbar({ title: "NASMOST Planning" }); applyBarColor(); state.shownDept = null;
  const tiles = [["annonces", "megaphone", t.announcements, unseen("announcements")], ["opportunites", "work", t.menuOpportunities, unseen("opportunites")], ["actualites", "news", t.news],
    ["parcours", "school", t.menuParcours], ["accueil", "compass", t.menuWelcome, unseen("accueil")], ["assistance", "help", t.menuHelp, unseen("assistance")],
    ["campus", "people", t.menuCampus, unseen("campus")], ["recherche", "search", t.search], ["infos", "info", t.menuAbout, aboutUnseen()]];
  const main = $("main"); main.className = "main home";
  main.innerHTML = `<div class="scene"></div><div class="home-in"><div class="home-head"><h2>${esc(x.welcome((profile.name || "").trim()))}</h2><p>${esc(day.charAt(0).toUpperCase() + day.slice(1))}</p><p class="slogan">${esc(x.slogan[0])}<b>${esc(x.slogan[1])}</b></p></div>` +
    `<nav class="tiles"><a class="tile wide" href="#/planning"><i class="pic"></i>${svg("planning")}<span>${esc(x.planning)}<small>${esc(dept ? `${deptName(dept)}${profile.level ? `, ${profile.level}` : ""}` : x.anyDept(DEPARTMENTS.length))}</small></span>${svg("right")}</a>` +
    tiles.map(([page, icon, label, isNew]) => `<a class="tile t-${page}" href="#/${page}"><i class="pic"></i>${svg(icon)}<span>${esc(label)}</span>${isNew ? `<i class="badge" role="img" aria-label="${esc(x.fresh)}"></i>` : ""}</a>`).join("") + `</nav><section class="sea-panel" id="seaPanel"></section><section class="climate" id="climate"></section></div>`;
  NasmostSea.show($("seaPanel"), state.forecast, lang, t.locale); const climate = () => { const el = $("climate"); if (el) NasmostSea.climate(el, lang, T().locale, fetchText); };
  NasmostSea.changed(() => { state.forecast = null; loadForecast(); climate(); }); climate();
  main.querySelector(".wide").onclick = () => { if (dept) { state.dept = dept.code; store.set("dept", dept.code); } }; // sa filière d'abord
  sceneCanvas.setAttribute("aria-hidden", "true"); main.querySelector(".scene").prepend(sceneCanvas);
  const sea = currentSea(); if (sea) NasmostPhoto.sea(sea);
  NasmostPhoto.show(sceneCanvas, HOME_PHOTO, PHOTO_ORDER);
}
async function renderPlanning() {
  const t = T(), profile = store.get("profile", {});
  if (!state.dept) state.dept = profile.department || "STMO";
  const dept = byCode(state.dept) || DEPARTMENTS[0];
  const level = state.level[dept.code] || (profile.department === dept.code && dept.levels.includes(profile.level) ? profile.level : dept.levels[0]);
  const tracks = dept.tracks || [];
  const track = tracks.length ? (state.track[dept.code] || (profile.department === dept.code && tracks.some((x) => x.code === profile.track) ? profile.track : tracks[0].code)) : null;
  setTopbar({ title: S().planning, back: true, weekbar: true, tabs: true });
  renderWeekbar(); renderTabs();
  const week = state.weeks.find((w) => +w.start === +state.weekStart);
  const main = $("main");
  applyBarColor();
  const x = S(), sea = currentSea(), num = (v) => v.toLocaleString(t.locale, { maximumFractionDigits: 1 });
  let html = `<div class="scene"><div class="scene-text"><h2>${esc(deptName(dept))}</h2><button id="sceneGo" disabled><span id="sceneLine"></span>${svg("right")}</button></div><div id="strip" class="strip"></div></div><div id="stripKey" class="strip-key" aria-hidden="true"></div>` +
    `<div class="bridge"><div class="switch">` + dept.levels.map((l) => `<button class="chip ${l === level ? "selected" : ""}" aria-pressed="${l === level}" data-level="${l}">${l}</button>`).join("") + `</div>` +
    (sea ? `<span class="sea" title="${esc(x.seaTitle)}">${esc(x.sea(num(sea.h), Math.round(sea.p)))}</span>` : "") + `</div>`;
  if (tracks.length) {
    html += `<div class="chips">` + tracks.map((x) => `<button class="chip ${x.code === track ? "selected" : ""}" data-track="${x.code}">${x.code}</button>`).join("") + `</div>`;
    html += `<div class="track-name">${esc(lang === "en" ? tracks.find((x) => x.code === track).en : tracks.find((x) => x.code === track).fr)}</div>`;
  }
  html += `<div id="planningBody"></div>`;
  const oldBody = $("planningBody"); if (oldBody && state.shownDept === dept.code) html = html.replace('<div id="planningBody"></div>', `<div id="planningBody">${oldBody.innerHTML}</div>`); // pas d'écran vide entre deux semaines
  const fresh = state.shownDept !== dept.code;
  state.shownDept = dept.code;
  if (fresh && !state.focusDate) scrollTo(0, 0); // on arrive sur la bannière du département, pas au milieu du calendrier
  main.className = "main planning"; main.innerHTML = html + `<button class="fab" id="fab" title="${esc(t.refresh)}">${svg("refresh")}</button>`;
  main.querySelectorAll("[data-level]").forEach((b) => b.onclick = () => { state.level[dept.code] = b.dataset.level; render(); });
  main.querySelectorAll("[data-track]").forEach((b) => b.onclick = () => { state.track[dept.code] = b.dataset.track; render(); });
  $("fab").onclick = refresh;
  sceneCanvas.setAttribute("aria-hidden", "true"); main.querySelector(".scene").prepend(sceneCanvas); main.querySelector(".scene").classList.toggle("fresh", fresh);
  if (sea) NasmostPhoto.sea(sea);
  NasmostPhoto.show(sceneCanvas, dept.code, PHOTO_ORDER);

  const body = $("planningBody");
  bindSwipe(body);
  if (!week) { $("sceneLine").textContent = x.none; body.innerHTML = `<div class="empty">${esc(t.noSession)}</div>`; return; }
  const files = week.ics.filter((f) => f.folder.toUpperCase() === dept.code);
  const results = await Promise.all(files.map(loadIcs));
  if (+state.weekStart !== +week.start || state.dept !== dept.code || !body.isConnected) return; // l'utilisateur a changé d'écran entre-temps
  const progressAll = Object.fromEntries(results.map((r) => r.progress).filter(Boolean).map((p) => [p.classKey, p]));
  const seenUid = new Set();
  const events = results.flatMap((r) => r.events)
    .filter((e) => e.dept === dept.code && matchesClass(e.level, track, level) && e.start >= week.start && e.start < addDays(week.end, 1))
    .filter((e) => !seenUid.has(e.uid) && seenUid.add(e.uid)).sort((a, b) => a.start - b.start);
  const sessions = events.filter((e) => !courseDetails(e).free);
  $("sceneLine").textContent = weekLine(sessions, week);
  weekStrip(sessions, week, (i) => goToSession(body, i));
  const aim = sessions.findIndex((e) => sessionState(e) !== "done"); // séance en cours, sinon la prochaine
  $("sceneGo").disabled = aim < 0; $("sceneGo").onclick = () => goToSession(body, aim);
  startLive(sessions, week);
  const slide = state.slide || 0; state.slide = 0;
  if (slide && !matchMedia("(prefers-reduced-motion: reduce)").matches) body.animate([{ transform: `translateX(${slide * 56}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 340, easing: "cubic-bezier(.2,.8,.2,1)" });
  let out = "";
  const ec = progressAll[`${dept.code}-${classKey(track, level)}`.toUpperCase()] || progressAll[`${dept.code}-${level}`];
  if (ec) {
    out += `<div class="progress"><div class="scale" aria-hidden="true">${Array.from({ length: ec.total }, (_, i) => `<i class="${i < ec.done ? "d" : i < ec.done + ec.planned ? "p" : ""}" style="--i:${i}"></i>`).join("")}</div>` +
      `<div class="legend"><b>${esc(t.done(ec.done))}</b><span>${esc(t.planned(ec.planned))}</span><span>${esc(t.remaining(ec.remaining))}</span><span class="total">${esc(t.total(ec.total, ec.extra))}</span></div></div>`;
  }
  if (!events.length) {
    out += `<div class="empty">${esc(week.ics.length ? t.noSession : t.pdfOnly)}</div>`;
    const own = state.weeks.filter((w) => w.ics.some((f) => f.folder.toUpperCase() === dept.code && (f.name.includes(`_${classKey(track, level)}_`) || f.name.includes(`_${level}_`))));
    const target = pickDefaultWeek(own, todayDate());
    if (target && +target.start !== +week.start) out += `<div class="center"><button class="outline-button" id="jumpWeek">${esc(t.jump(fmt(target.start, { day: "numeric", month: "long", year: "numeric" })))}</button></div>`;
    body.innerHTML = out;
    if ($("jumpWeek")) $("jumpWeek").onclick = () => { state.weekStart = target.start; render(); };
    return;
  }
  const classFile = files.find((f) => f.name.includes(`_${classKey(track, level)}_`)) || files.find((f) => f.name.includes(`_${level}_`));
  if (classFile) out += `<div class="agenda-link"><a href="${esc(raw(classFile.path))}" download>${svg("calendar")}${esc(t.agenda)}</a></div>`;
  out += scheduleRows(events, dept.code);
  body.innerHTML = out;
  body.querySelectorAll("[data-materials]").forEach((card) => {
    card.onclick = () => showMaterials(card.dataset.title, JSON.parse(card.dataset.materials));
    card.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); card.onclick(); } };
  });
  // Séance choisie dans la recherche : défile jusqu'à son jour. Sinon la scène reste en vue.
  const focus = state.focusDate; state.focusDate = null;
  const target = focus && [...body.querySelectorAll(".day")].find((d) => d.dataset.date >= focus);
  if (target) scrollTo({ top: target.getBoundingClientRect().top + scrollY - $("topbar").offsetHeight - 8 });
}
/** La semaine posée sur la photo : une colonne par jour, chaque bloc à son heure et à sa durée réelles. */
function weekStrip(sessions, week, onPick) {
  const el = $("strip"), x = S(), now = new Date(), hours = (d) => d.getHours() + d.getMinutes() / 60, monday = mondayOf(week.start), today = Math.round((todayDate() - monday) / 864e5);
  const from = Math.min(7, ...sessions.map((e) => hours(e.start))), to = Math.max(18, ...sessions.map((e) => hours(e.end))), pos = (h) => 100 * (h - from) / (to - from);
  const seen = new Set(); // couleurs : jours passés ; aujourd'hui fait, en cours, prochain ; à venir
  el.setAttribute("role", "group"); el.setAttribute("aria-label", x.strip);
  el.innerHTML = x.days.map((letter, day) => `<div class="col ${day === today ? "today" : ""}"><div class="lane">` + sessions.map((e, i) => {
    if ((e.start.getDay() + 6) % 7 !== day) return ""; const st = sessionState(e, now), tone = day === today ? st : st === "done" ? "past" : "later"; seen.add(tone);
    return `<button class="${tone}" data-i="${i}" style="top:${pos(hours(e.start))}%;height:${pos(hours(e.end)) - pos(hours(e.start))}%;--d:${i * 25}ms" aria-label="${esc(`${fmt(e.start, { weekday: "long" })} ${fmtTime(e.start)}, ${e.summary}, ${x.states[st]}`)}"></button>`;
  }).join("") + (day === today && hours(now) > from && hours(now) < to ? `<i style="top:${pos(hours(now))}%"></i>` : "") + `</div><span>${letter}</span></div>`).join("");
  el.querySelectorAll("button").forEach((b) => b.onclick = () => onPick(+b.dataset.i));
  $("stripKey").innerHTML = Object.keys(x.tones).filter((k) => seen.has(k)).map((k) => `<span class="${k}">${esc(x.tones[k])}</span>`).join("");
}
/** Défile jusqu'à la séance i de la semaine et la signale un instant. */
function goToSession(body, i) {
  const el = body.querySelector(`[data-session="${i}"]`); if (!el) return;
  scrollTo({ top: el.getBoundingClientRect().top + scrollY - $("topbar").offsetHeight - 20, behavior: "smooth" });
  el.classList.remove("ping"); void el.offsetWidth; el.classList.add("ping");
}
/** Glisser le doigt à l'horizontale sur le programme change de semaine. */
function bindSwipe(el) {
  let x = 0, y = 0;
  el.addEventListener("touchstart", (ev) => { x = ev.touches[0].clientX; y = ev.touches[0].clientY; }, { passive: true });
  el.addEventListener("touchend", (ev) => { const dx = ev.changedTouches[0].clientX - x, dy = ev.changedTouches[0].clientY - y; if (Math.abs(dx) > 70 && Math.abs(dx) > 2.5 * Math.abs(dy)) moveWeek(dx < 0 ? 1 : -1); }, { passive: true });
}
function scheduleRows(events, dept) {
  const t = T(), today = todayDate(), now = new Date(), byDay = new Map();
  for (const e of events) { const k = isoDate(e.start); (byDay.get(k) || byDay.set(k, []).get(k)).push(e); }
  let html = "", index = 0;
  for (const [key, list] of byDay) {
    const date = parseIso(key), details = list.map(courseDetails);
    const relative = +date === +today ? t.today : +date === +addDays(today, 1) ? t.tomorrow : null;
    const full = fmt(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    html += `<section class="day ${+date === +today ? "today" : ""} ${date < today ? "past" : ""}" data-date="${key}" aria-label="${esc(full)}"><div class="date"><b>${date.getDate()}</b><span>${esc(fmt(date, { weekday: "long" }))}</span>${relative ? `<em>${esc(relative)}</em>` : ""}</div><div>`;
    list.forEach((e, i) => {
      if (i > 0) { const gap = Math.round((e.start - list[i - 1].end) / 60000); if (gap >= 1 && gap <= 120) html += `<div class="break">${esc(t.pause(duration(gap)))}</div>`; }
      const d = details[i], mins = Math.round((e.end - e.start) / 60000);
      if (d.free) {
        html += `<div class="free"><span class="time">${fmtTime(e.start)} – ${fmtTime(e.end)}</span><span>${esc(plain(e.summary).includes("ferie") ? t.holiday : t.study)}</span></div>`;
        return;
      }
      const status = sessionState(e, now), materials = materialsFor(dept, d.code, e.summary);
      html += `<article class="course ${status === "done" ? "past" : status === "now" ? "now" : ""} ${materials.length ? "clickable" : ""}" data-session="${index++}" style="--c:${courseColor(e.summary)};--n:${Math.max(1, mins / 30)};--at:${Math.min(1, Math.max(0, (now - e.start) / (e.end - e.start)))}" ${materials.length ? `tabindex="0" role="button" data-title="${esc(e.summary)}" data-materials="${esc(JSON.stringify(materials))}"` : ""}>` +
        `<i class="rail"></i>` + (status === "now" ? `<div class="status"><i></i>${esc(t.ongoing)}, <span class="left">${esc(S().left(duration(Math.max(1, Math.ceil((e.end - now) / 60000)))))}</span></div>` : "") +
        `<div class="hours">${fmtTime(e.start)} – ${fmtTime(e.end)}<small>${esc(duration(mins))}</small></div>` +
        `<div class="summary">${esc(e.summary)}</div>` + (d.code ? `<div class="code">${esc(d.code)}</div>` : "") +
        (e.location ? `<div class="line where">${svg("place")}${esc(e.location)}</div>` : "") +
        (d.teachers ? `<div class="line">${svg("person")}${esc(d.teachers)}</div>` : "") +
        (d.extra ? `<div class="extra">${esc(d.extra)}</div>` : "") +
        (materials.length ? `<div class="materials">${svg("clip")}${esc(t.materials(materials.length))}</div>` : "") + `</article>`;
    });
    html += `</div></section>`;
  }
  return html;
}
function showMaterials(title, materials) {
  const t = T();
  if (!materials.length) return toast(t.materialsNone);
  openDialog(`<h3>${esc(title)}</h3><div class="list">` + materials.map((m) => `<button data-url="${esc(m.url)}">${esc(m.name)}</button>`).join("") +
    `</div><div class="buttons"><button data-close>${esc(t.close)}</button></div>`,
  (d) => d.querySelectorAll(".list button").forEach((b) => b.onclick = () => window.open(b.dataset.url, "_blank", "noopener")));
}
async function refresh() {
  const fab = $("fab"); if (fab) fab.classList.add("spinning");
  toast(T().syncing);
  try { state.icsCache.clear(); state.descriptions.clear(); await loadIndex(); toast(T().synced); }
  catch { toast(T().syncError); }
  render();
}

// ------------------------------------------------------------------ annonces et espaces
const isLabelSetting = (file) => /^logo\.(png|jpe?g|webp)$/i.test(file) || /^(flux|feed|feeds)\.txt$/i.test(file);
async function description(path) {
  if (!state.descriptions.has(path)) state.descriptions.set(path, fetchText(raw(path)).then(parseDescription).catch(() => null));
  return state.descriptions.get(path);
}
function parseDescription(text) {
  let targets = [], expires = null; const content = [];
  for (const rawLine of text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").split("\n")) {
    const line = rawLine.trimEnd(), p = plain(line.trim());
    const dep = p.match(/^departements?\s*:\s*(.*)$/), exp = p.match(/^expire\s*:\s*(.*)$/);
    if (dep) { const codes = dep[1].split(/[,; ]+/).map((c) => c.trim().toUpperCase()).filter(Boolean); targets = codes.some((c) => ["TOUS", "TOUT", "ALL"].includes(c)) ? [] : codes; }
    else if (exp) { const m = exp[1].trim().match(/^(\d{4})-(\d{2})-(\d{2})$/); expires = m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
    else content.push(line);
  }
  while (content.length && !content[0].trim()) content.shift();
  return { title: (content[0] || "").trim(), body: content.slice(1).join("\n").trim(), targets, expires };
}
const titleFromName = (path) => path.split("/").pop().replace(/\.[^.]+$/, "").replace(/^(\d{4})-(\d{2})-(\d{2})[_\s-]*/, "").replace(/^\d{1,3}[_\s.-]+/, "").replace(/_/g, " ").trim();
const dateFromName = (path) => { const m = path.split("/").pop().match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
async function spaceItems(dir) {
  const groups = new Map();
  for (const item of state.tree) {
    const p = item.path.split("/");
    if (p[0].toLowerCase() !== dir || p.length < 2 || p.length > 3) continue;
    if (p.length === 3 && (dir !== "opportunites" || isLabelSetting(p[2]))) continue;
    if (!/\.(txt|png|jpe?g|webp|pdf|docx|xlsx)$/i.test(item.path)) continue;
    const stem = item.path.replace(/\.[^.]+$/, "");
    (groups.get(stem) || groups.set(stem, []).get(stem)).push(item.path);
  }
  const items = await Promise.all([...groups].map(async ([id, paths]) => {
    const txt = paths.find((p) => /\.txt$/i.test(p)), attachment = paths.find((p) => !/\.txt$/i.test(p));
    const desc = txt ? await description(txt) : null, ext = attachment ? attachment.split(".").pop().toLowerCase() : null;
    const p = id.split("/");
    return { id, label: p.length === 3 ? p[1] : "", title: (desc && desc.title) || titleFromName(id), body: desc ? desc.body : "",
      date: dateFromName(id), targets: desc ? desc.targets : [], expires: desc ? desc.expires : null,
      image: ext && ["png", "jpg", "jpeg", "webp"].includes(ext) ? raw(attachment) : null,
      document: ext && ["pdf", "docx", "xlsx"].includes(ext) ? { url: raw(attachment), type: ext } : null };
  }));
  if (dir === "opportunites" && state.feeds) {
    for (const [label, offers] of Object.entries(state.feeds.labels || {})) for (const o of offers) {
      items.push({ id: `opportunites/${label}/rss:${o.link}`, label, title: o.title, body: o.source || "", date: o.published ? new Date(o.published) : null,
        targets: [], expires: null, image: null, document: { url: o.link, type: "link" } });
    }
  }
  const ordered = ["accueil", "assistance"].includes(dir);
  return items.sort((a, b) => ordered ? a.id.localeCompare(b.id) : (b.date || 0) - (a.date || 0) || a.title.localeCompare(b.title));
}
const isExpired = (item) => item.expires && item.expires < todayDate();
const isFor = (item, dept) => !dept || !item.targets.length || item.targets.includes(dept);
function itemCard(item) {
  const t = T();
  const date = item.date ? fmt(item.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "";
  return `<div class="card">` + (item.image ? `<img class="attachment" src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy">` : "") +
    (date ? `<div class="date">${esc(date.charAt(0).toUpperCase() + date.slice(1))}</div>` : "") +
    `<div class="heading">${esc(item.title)}</div>` + (item.body ? `<div class="text">${linkify(item.body)}</div>` : "") +
    (item.message ? NasmostMessages.extra(item.message) : "") + (item.targets.length ? `<span class="badge-line">${esc(t.forDepts(item.targets.join(" · ")))}</span>` : "") +
    (item.document ? `<div style="margin-top:10px"><a class="outline-button" href="${esc(item.document.url)}" target="_blank" rel="noopener">${esc(t.open[item.document.type] || t.open.pdf)}</a></div>` : "") +
    `</div>`;
}
function departmentFilter() {
  const t = T(), current = store.get("filterDept", "");
  return `<div class="filters"><label>${esc(t.myDepartment)} : <select id="deptFilter"><option value="">${esc(t.all)}</option>` +
    DEPARTMENTS.map((d) => `<option value="${d.code}" ${d.code === current ? "selected" : ""}>${d.code} — ${esc(deptName(d))}</option>`).join("") + `</select></label></div>`;
}
function bindDepartmentFilter() { const s = $("deptFilter"); if (s) s.onchange = () => { store.set("filterDept", s.value); render(); }; }
async function renderSpace(dir, title, label, archives) {
  const t = T();
  setTopbar({ title, back: true });
  const main = $("main"); main.innerHTML = `<div class="empty">…</div>`;
  const open = dir === "announcements", [own, proposed] = await Promise.all([spaceItems(dir), open ? NasmostMessages.published() : []]);
  const all = open ? [...own, ...proposed].sort((a, b) => (b.date || 0) - (a.date || 0) || a.title.localeCompare(b.title)) : own, dept = store.get("filterDept", "");
  if (state.page !== (open ? "annonces" : state.page)) return; // l'utilisateur a changé d'écran entre-temps
  let list = archives ? all.filter((i) => isExpired(i) && isFor(i, dept)) : all.filter((i) => !isExpired(i) && isFor(i, dept));
  if (label !== undefined && !archives) list = list.filter((i) => i.label === label);
  main.innerHTML = (open ? NasmostMessages.top() : "") + departmentFilter() + (list.length ? list.map(itemCard).join("") : `<div class="empty">${esc(dir === "announcements" ? t.announcementsEmpty : t.spaceEmpty)}</div>`);
  bindDepartmentFilter(); markSeen(dir); setTopbar({ title, back: true });
  if (open) { NasmostMessages.bindVideos(main); NasmostMessages.showMine($("myMessages")); }
}
async function renderOpportunities() {
  const t = T();
  setTopbar({ title: t.menuOpportunities, back: true });
  const main = $("main"); main.innerHTML = `<div class="empty">…</div>`;
  const all = await spaceItems("opportunites"), dept = store.get("filterDept", "");
  const mine = all.filter((i) => isFor(i, dept)), open = mine.filter((i) => !isExpired(i)), archived = mine.filter(isExpired);
  const labels = [...new Set(state.tree.map((i) => i.path.split("/")).filter((p) => p[0] === "opportunites" && p.length === 3).map((p) => p[1]))].sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }));
  const logoOf = (label) => { const l = state.tree.find((i) => new RegExp(`^opportunites/${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/logo\\.(png|jpe?g|webp)$`, "i").test(i.path)); return l ? raw(l.path) : null; };
  const rows = [];
  if (open.some((i) => !i.label)) rows.push({ title: t.general, sub: t.offers(open.filter((i) => !i.label).length), href: "#/opportunites/" + encodeURIComponent("") });
  for (const label of labels) rows.push({ title: label.replace(/_/g, " "), sub: t.offers(open.filter((i) => i.label === label).length), logo: logoOf(label), href: "#/opportunites/" + encodeURIComponent(label) });
  rows.push({ title: t.archives, sub: t.pastOffers(archived.length), href: "#/opportunites-archives" });
  main.innerHTML = departmentFilter() + rows.map((r) => `<a class="card row-card" href="${r.href}">` +
    (r.logo ? `<img class="logo" src="${esc(r.logo)}" alt="">` : `<div class="initial">${esc(r.title.charAt(0).toUpperCase())}</div>`) +
    `<div class="grow"><div class="heading">${esc(r.title)}</div><div class="sub">${esc(r.sub)}</div></div><div class="chevron">›</div></a>`).join("");
  bindDepartmentFilter(); markSeen("opportunites"); setTopbar({ title: t.menuOpportunities, back: true });
}

// ------------------------------------------------------------------ actualités
async function renderNews(region, language) {
  const t = T();
  setTopbar({ title: t.news, back: true });
  const main = $("main"); main.innerHTML = `<div class="empty">…</div>`;
  if (!state.news) { try { state.news = JSON.parse(await fetchText("feeds/news.json")).items; } catch { state.news = []; } }
  const seen = new Set();
  const order = { GULF_OF_GUINEA: 0, AFRICA: 1, WORLD: 2 }, boost = { GULF_OF_GUINEA: 24, AFRICA: 12, WORLD: 0 };
  const unique = [...state.news].sort((a, b) => order[a.region] - order[b.region])
    .filter((n) => { const k = n.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); return !seen.has(k) && seen.add(k); })
    .filter((n) => !language || n.language === language).sort((a, b) => (b.published || "").localeCompare(a.published || ""));
  let list;
  if (region) list = unique.filter((n) => n.region === region);
  else {
    const world = unique.filter((n) => n.region === "WORLD").slice(0, 6);
    list = [...unique.filter((n) => n.region !== "WORLD"), ...world]
      .sort((a, b) => (new Date(b.published || 0) - 0 + boost[b.region] * 3600e3) - (new Date(a.published || 0) - 0 + boost[a.region] * 3600e3));
  }
  const ago = (iso) => {
    if (!iso) return ""; const mins = Math.round((Date.now() - new Date(iso)) / 60000);
    return mins < 1 ? t.justNow : mins < 60 ? t.minAgo(mins) : mins < 24 * 60 ? t.hAgo(Math.round(mins / 60)) : fmt(new Date(iso), { day: "numeric", month: "short" });
  };
  const favicon = (n) => { try { const host = new URL(n.sourceUrl || n.link).hostname.replace(/^www\./, ""); return n.sourceUrl ? `https://www.google.com/s2/favicons?domain=${host}&sz=128` : null; } catch { return null; } };
  const tabs = [["", t.headlines], ["GULF_OF_GUINEA", t.gulf], ["AFRICA", t.africa], ["WORLD", t.world]];
  main.innerHTML = `<div class="chips">` + tabs.map(([r, l]) => `<button class="chip ${r === (region || "") ? "selected" : ""}" data-region="${r}">${esc(l)}</button>`).join("") + `</div>` +
    `<div class="chips">` + [["", t.langAll], ["fr", "FR"], ["en", "EN"]].map(([l, txt]) => `<button class="chip ${l === (language || "") ? "selected" : ""}" data-lang="${l}">${txt}</button>`).join("") + `</div>` +
    (list.length ? list.map((n) => `<a class="card news" href="${esc(n.link)}" target="_blank" rel="noopener">` +
      (favicon(n) ? `<img src="${esc(favicon(n))}" alt="" loading="lazy">` : "") +
      `<div><div class="heading" style="font-size:15px">${esc(n.title)}</div><div class="meta">${esc([n.source, ago(n.published)].filter(Boolean).join(" · "))}</div></div></a>`).join("")
      : `<div class="empty">${esc(t.newsEmpty)}</div>`);
  main.querySelectorAll("[data-region]").forEach((b) => b.onclick = () => go(`#/actualites/${b.dataset.region}/${language || ""}`));
  main.querySelectorAll("[data-lang]").forEach((b) => b.onclick = () => go(`#/actualites/${region || ""}/${b.dataset.lang}`));
}

// ------------------------------------------------------------------ Mon parcours
const LIST_KEYS = ["examens", "resultats", "objectifs", "stages", "certifications"];
function renderParcours() {
  const t = T(), profile = store.get("profile", {}), dept = byCode(profile.department);
  setTopbar({ title: t.menuParcours, back: true });
  let card;
  if (dept && profile.level) {
    const track = (dept.tracks || []).find((x) => x.code === profile.track);
    card = (profile.name ? `<div class="heading">${esc(profile.name)}</div>` : "") +
      `<div>${esc(t.program)} : ${esc(dept.code + " — " + deptName(dept))}${track ? "<br>" + esc(track.code + " — " + (lang === "en" ? track.en : track.fr)) : ""}</div>` +
      `<div>${esc(t.level)} : ${esc(profile.level.replace("N", ""))}</div><div>${esc(t.year)} : ${esc(profile.year || defaultYear())}</div>`;
  } else card = `<div>${esc(t.parcoursSetup)}</div>`;
  const rows = [[t.calendar, t.calendarSub, "calendar"], [t.myCourses, t.myCoursesSub, "#/parcours/cours"],
    ...LIST_KEYS.map((k) => [t.lists[k], t.items(store.get("list." + k, []).length), "#/parcours/" + k])];
  $("main").innerHTML = `<div class="card profile-card">${card}<div style="margin-top:10px"><button class="outline-button" id="editProfile">${esc(t.edit)}</button></div></div>` +
    rows.map(([title, sub, target]) => `<a class="card row-card" href="${target.startsWith("#") ? target : "#/planning"}" data-target="${target}"><div class="grow"><div class="heading">${esc(title)}</div><div class="sub">${esc(sub)}</div></div><div class="chevron">›</div></a>`).join("") +
    `<p class="small center">${esc(t.privacy)}</p>`;
  $("editProfile").onclick = editProfile;
  $("main").querySelector('[data-target="calendar"]').onclick = (ev) => { if (profile.department) { ev.preventDefault(); state.dept = profile.department; store.set("dept", state.dept); go("#/planning"); } };
  if (!dept && !renderParcours.asked) { renderParcours.asked = true; editProfile(); }
}
function defaultYear() { const d = new Date(), y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1; return `${y}–${y + 1}`; }
function editProfile() {
  const t = T(), p = store.get("profile", {});
  openDialog(`<h3>${esc(t.profileTitle)}</h3>
    <label class="field"><span>${esc(t.nameHint)}</span><input id="pName" maxlength="60" value="${esc(p.name || "")}"></label>
    <label class="field"><span>${esc(t.department)}</span><select id="pDept">${DEPARTMENTS.map((d) => `<option value="${d.code}" ${d.code === p.department ? "selected" : ""}>${d.code} — ${esc(deptName(d))}</option>`).join("")}</select></label>
    <label class="field" id="pTrackField"><span>${esc(t.track)}</span><select id="pTrack"></select></label>
    <label class="field"><span>${esc(t.level)}</span><select id="pLevel"></select></label>
    <label class="field"><span>${esc(t.year)}</span><input id="pYear" maxlength="20" value="${esc(p.year || defaultYear())}"></label>
    <div class="buttons"><button id="pCancel">${esc(t.cancel)}</button><button id="pSave">${esc(t.save)}</button></div>`, (d) => {
    const update = (first) => {
      const dept = byCode($("pDept").value), tracks = dept.tracks || [];
      $("pLevel").innerHTML = dept.levels.map((l) => `<option value="${l}" ${first && l === p.level ? "selected" : ""}>${l.replace("N", "")}</option>`).join("");
      $("pTrack").innerHTML = tracks.map((x) => `<option value="${x.code}" ${first && x.code === p.track ? "selected" : ""}>${x.code} — ${esc(lang === "en" ? x.en : x.fr)}</option>`).join("");
      $("pTrackField").hidden = !tracks.length;
    };
    update(true); $("pDept").onchange = () => update(false);
    $("pCancel").onclick = () => d.close();
    $("pSave").onclick = () => {
      const dept = byCode($("pDept").value);
      store.set("profile", { name: $("pName").value.trim(), department: dept.code, level: $("pLevel").value, track: (dept.tracks || []).length ? $("pTrack").value : "", year: $("pYear").value.trim() });
      d.close(); render();
    };
  });
}
async function renderMyCourses() {
  const t = T(), p = store.get("profile", {});
  setTopbar({ title: t.myCourses, subtitle: [p.department, p.track, p.level].filter(Boolean).join(" · "), back: true });
  const main = $("main"); main.innerHTML = `<div class="empty">…</div>`;
  if (!p.department) { main.innerHTML = `<div class="empty">${esc(t.coursesEmpty)}</div>`; return; }
  const files = state.weeks.flatMap((w) => w.ics).filter((f) => f.folder.toUpperCase() === p.department);
  const events = (await Promise.all(files.map(loadIcs))).flatMap((r) => r.events).filter((e) => e.dept === p.department && matchesClass(e.level, p.track, p.level));
  const seen = new Set(), courses = [];
  for (const e of events) { const d = courseDetails(e), k = courseKey(e.summary); if (d.free || seen.has(k)) continue; seen.add(k); courses.push({ e, d }); }
  courses.sort((a, b) => a.e.summary.localeCompare(b.e.summary, "fr", { sensitivity: "base" }));
  main.innerHTML = courses.length ? courses.map(({ e, d }) => {
    const m = materialsFor(p.department, d.code, e.summary);
    return `<div class="card row-card" data-title="${esc(e.summary)}" data-materials="${esc(JSON.stringify(m))}"><div class="grow">` +
      (m.length ? `<div class="date">${esc(t.materials(m.length))}</div>` : "") + `<div class="heading">${esc(e.summary)}</div>` +
      `<div class="sub">${esc([d.code, d.teachers].filter(Boolean).join(" · "))}</div></div></div>`;
  }).join("") : `<div class="empty">${esc(t.coursesEmpty)}</div>`;
  main.querySelectorAll("[data-materials]").forEach((c) => c.onclick = () => showMaterials(c.dataset.title, JSON.parse(c.dataset.materials)));
}
function renderList(key) {
  const t = T(), entries = store.get("list." + key, []);
  setTopbar({ title: t.lists[key], back: true });
  $("main").innerHTML = `<div class="center" style="padding:6px 0 12px"><button class="outline-button" id="addEntry">+ ${esc(t.add)}</button></div>` +
    (entries.length ? entries.map((e, i) => `<div class="card row-card" data-i="${i}"><div class="grow">${e.date ? `<div class="date">${esc(e.date)}</div>` : ""}<div class="heading">${esc(e.title)}</div>${e.detail ? `<div class="sub">${esc(e.detail)}</div>` : ""}</div></div>`).join("")
      : `<div class="empty">${esc(t.listEmpty)}</div>`);
  $("addEntry").onclick = () => editEntry(key, null);
  $("main").querySelectorAll("[data-i]").forEach((c) => c.onclick = () => editEntry(key, Number(c.dataset.i)));
}
function editEntry(key, index) {
  const t = T(), entries = store.get("list." + key, []), e = index === null ? {} : entries[index];
  openDialog(`<h3>${esc(t.lists[key])}</h3>
    <label class="field"><span>${esc(t.entryTitle)}</span><input id="eTitle" maxlength="120" value="${esc(e.title || "")}"></label>
    <label class="field"><span>${esc(t.hints[key])}</span><textarea id="eDetail" rows="3" maxlength="500">${esc(e.detail || "")}</textarea></label>
    <label class="field"><span>${esc(t.entryDate)}</span><input id="eDate" maxlength="60" value="${esc(e.date || "")}"></label>
    <div class="buttons">${index !== null ? `<button class="left" id="eDelete">${esc(t.delete)}</button>` : ""}<button id="eCancel">${esc(t.cancel)}</button><button id="eSave">${esc(t.save)}</button></div>`, (d) => {
    $("eCancel").onclick = () => d.close();
    if ($("eDelete")) $("eDelete").onclick = () => { entries.splice(index, 1); store.set("list." + key, entries); d.close(); render(); };
    $("eSave").onclick = () => {
      const title = $("eTitle").value.trim(); if (!title) return $("eTitle").focus();
      const entry = { title, detail: $("eDetail").value.trim(), date: $("eDate").value.trim() };
      if (index === null) entries.push(entry); else entries[index] = entry;
      store.set("list." + key, entries); d.close(); render();
    };
  });
}

// ------------------------------------------------------------------ Infos
function renderAbout() {
  const t = T();
  setTopbar({ title: t.menuAbout, back: true });
  store.set("aboutSeen", VERSION + "-web");
  const section = (title, html) => `<div class="card"><h2>${esc(title)}</h2>${html}</div>`;
  $("main").innerHTML =
    `<div class="center" style="padding:16px 0"><img src="icon-512.png" alt="" style="width:96px;height:96px"><div class="heading" style="color:var(--blue-dark);font-size:22px;font-weight:700">NASMOST Planning</div><div class="small">${esc(t.versionText)}</div></div>` +
    section(t.aboutApp, `<div class="text">${esc(t.aboutPurpose)}</div>`) +
    section(t.history, t.changelog.map((c) => `<div class="text">${esc(c)}</div>`).join("")) +
    section(t.designer, `<div class="heading">Fernand ASSENE</div>` + t.roles.map((r) => `<div class="text">${esc(r)}</div>`).join("") +
      `<h2 style="margin-top:16px">${esc(t.links)}</h2><div class="link-grid">` + LINKS.map(([l, u, logo, fr, en]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${ICONS[logo] ? svg(logo) : `<img src="liens/${logo}.webp" alt="">`}<span>${esc(l)}<small>${esc(lang === "en" ? en : fr)}</small></span></a>`).join("") + `</div>`) +
    section(t.contributors, CONTRIBUTORS.map((c) => [].concat(c)).map(([name, role]) => `<div class="heading" style="font-size:15px;margin-top:8px">${esc(name)}</div><div class="small">${esc(role ? t.contributorRoles[role] : t.contributorRole)}</div>`).join("") +
      `<div class="text">${esc(t.contribute)}<a href="mailto:fernandassene@hotmail.com">${esc(t.byEmail)}</a>.</div>`) +
    section(t.sources, `<div class="text">${esc(t.sourceCourses)}</div><div class="text">${esc(t.sourceAnnouncements)}</div>`) +
    section(S().credits, `<div class="link-grid credits">` + PHOTO_CREDITS.map(([who, url, code], i) => `<a ${url ? `href="${url}" target="_blank" rel="noopener"` : ""}><i style="--i:${i}"></i><span>${esc(code)}<small>${esc(who)}</small></span></a>`).join("") + `</div>`) +
    section(t.licence, `<div class="text">${esc(t.licenceText)}</div><div class="links"><a href="https://opensource.org/license/mit" target="_blank" rel="noopener"><span>${esc(t.licenceLink)}</span></a></div>` +
      `<h2 style="margin-top:16px">${esc(t.version)}</h2><div class="text">${esc(t.versionText)}</div><div style="margin-top:10px"><a class="outline-button" href="${APK_URL}">${esc(t.apk)}</a></div>`) +
    `<p class="center small"><a href="#/admin">${esc(t.admin)}</a></p>`;
}

// ------------------------------------------------------------------ navigation
async function renderAdminPage(periodKey) {
  setTopbar({ title: "Administration", back: true });
  try {
    await new Promise((resolve, reject) => {
      if (window.renderAdmin) return resolve();
      const s = document.createElement("script"); s.src = "admin.js"; s.onload = resolve; s.onerror = reject; document.head.appendChild(s);
    });
    await window.renderAdmin($("main"), lang, periodKey || "last30");
  } catch { $("main").innerHTML = `<div class="empty">${esc(T().syncError)}</div>`; }
}

/** Une visite par écran consulté (sauf l'administration), sur le site publié seulement. */
// ------------------------------------------------------------------ recherche (loupe)
const searchText = (s) => plain(s).replace(/[^a-z0-9]+/g, " ").trim();
const DAY_FR = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const DAY_EN = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
function searchHaystack(e) {
  const d = courseDetails(e), dept = byCode(e.dept), n = (e.level.match(/N(\d)/i) || [])[1];
  return " " + searchText([e.summary, d.code, d.teachers, e.location, e.description, e.dept, dept ? dept.fr + " " + dept.en : "",
    e.level.replace(/-/g, " "), n ? `niveau ${n} level ${n}` : "", DAY_FR.format(e.start), DAY_EN.format(e.start)].filter(Boolean).join(" ")) + " ";
}
/** Séances correspondantes : à venir (de la plus proche), puis passées (de la plus récente) ; sans créneaux libres. */
function searchSessions(events, query) {
  const words = searchText(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const now = new Date(), seen = new Set();
  const hits = events.filter((e) => !seen.has(e.uid) && seen.add(e.uid) && !courseDetails(e).free)
    .filter((e) => { const h = e._haystack || (e._haystack = searchHaystack(e)); return words.every((w) => h.includes(w)); });
  const upcoming = hits.filter((e) => e.end > now).sort((a, b) => a.start - b.start);
  const past = hits.filter((e) => e.end <= now).sort((a, b) => b.start - a.start);
  return [...upcoming, ...past].slice(0, 150);
}
async function renderSearch() {
  const t = T();
  setTopbar({ title: t.search, back: true, actions: false });
  const main = $("main");
  main.innerHTML = `<div class="search-box">${svg("search")}<input id="searchInput" type="search" enterkeyhint="search" autocomplete="off" placeholder="${esc(t.searchHint)}" value="${esc(state.searchQuery)}"></div><div id="searchResults"></div>`;
  const input = $("searchInput"), results = $("searchResults");
  input.focus();
  if (!state.allEvents) {
    results.innerHTML = `<div class="empty">…</div>`;
    const files = state.weeks.flatMap((w) => w.ics);
    state.allEvents = (await Promise.all(files.map(loadIcs))).flatMap((r) => r.events);
  }
  const show = () => {
    const q = (state.searchQuery = input.value), list = searchSessions(state.allEvents, q), now = new Date();
    if (!list.length) { results.innerHTML = `<div class="empty">${esc(q.trim() ? t.searchNone(q.trim()) : t.searchIntro)}</div>`; return; }
    results.innerHTML = list.map((e, i) => {
      const d = courseDetails(e), title = [e.summary, d.code && !e.summary.includes(d.code) ? `(${d.code})` : ""].filter(Boolean).join(" ");
      const when = [`${e.dept} ${e.level}`, fmt(e.start, { weekday: "short", day: "numeric", month: "short", year: "numeric" }), `${fmtTime(e.start)} – ${fmtTime(e.end)}`].join(" · ");
      const sub = [d.teachers, e.location].filter(Boolean).join(" · ");
      return `<div class="card row-card ${e.end <= now ? "past" : ""}" data-i="${i}"><div class="grow"><div class="date">${esc(when)}</div>` +
        `<div class="heading">${esc(title)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div></div>`;
    }).join("");
    results.querySelectorAll("[data-i]").forEach((c) => c.onclick = () => openSession(list[c.dataset.i]));
  };
  let timer = null;
  input.oninput = () => { clearTimeout(timer); timer = setTimeout(show, 150); };
  show();
}
/** Résultat choisi : sa classe (niveau, filière), sa semaine, puis défilement jusqu'à son jour. */
function openSession(e) {
  const parts = e.level.split("-"), level = parts.pop(), track = parts.join("-");
  state.dept = e.dept; store.set("dept", e.dept);
  state.level[e.dept] = level; if (track) state.track[e.dept] = track;
  const day = new Date(e.start.getFullYear(), e.start.getMonth(), e.start.getDate());
  const week = state.weeks.find((w) => day >= w.start && day <= w.end);
  if (week) state.weekStart = week.start;
  state.focusDate = isoDate(day);
  go("#/planning");
}

function countVisit(page) {
  if (page === "admin" || !window.goatcounter || !window.goatcounter.count) return;
  window.goatcounter.count({ path: "/" + page, title: document.title });
}

async function render() {
  $("menu").hidden = true;
  document.documentElement.lang = lang;
  const [, page = "", a, b] = decodeURIComponent(location.hash.replace(/^#/, "")).split("/");
  countVisit(page);
  const t = T();
  state.page = page; if (page !== "planning") applyBarColor();
  if (page === "") return renderHome();
  if (page === "planning") return renderPlanning();
  if (page === "annonces" && a === "proposer") return NasmostMessages.form();
  if (page === "annonces") return renderSpace("announcements", t.announcements);
  if (page === "accueil") return renderSpace("accueil", t.menuWelcome);
  if (page === "assistance") return renderSpace("assistance", t.spaceHelp);
  if (page === "campus") return renderSpace("campus", t.menuCampus);
  if (page === "opportunites") return a === undefined ? renderOpportunities() : renderSpace("opportunites", a ? a.replace(/_/g, " ") : t.general, a);
  if (page === "opportunites-archives") return renderSpace("opportunites", t.archives, undefined, true);
  if (page === "actualites") return renderNews(a || null, b || null);
  if (page === "parcours") return a === "cours" ? renderMyCourses() : LIST_KEYS.includes(a) ? renderList(a) : renderParcours();
  if (page === "infos") return renderAbout();
  if (page === "recherche") return renderSearch();
  if (page === "admin") return renderAdminPage(a);
  go("#/");
}
// Actions des boutons (data-go, data-close) : aucun script dans le HTML, la politique CSP l'interdit.
document.addEventListener("click", (ev) => {
  const b = ev.target.closest && ev.target.closest("[data-go],[data-close]");
  if (!b) return;
  if (b.hasAttribute("data-close")) b.closest("dialog").close(); else go(b.dataset.go);
});
if ("scrollRestoration" in history) history.scrollRestoration = "manual"; // chaque page s'ouvre en haut
window.addEventListener("hashchange", () => { if ($("dialog").open) $("dialog").close(); window.scrollTo(0, 0); render(); });

/** Carte de vœux du Directeur, montrée 2 s à la suite de l'ouverture jusqu'au jour « until » compris. */
const GREETING = { image: "voeux-2027.webp", until: new Date(2027, 0, 9), hold: 2000 };
/**
 * Ouverture sur l'affiche de l'école : ses six photos s'éclairent l'une après l'autre, le titre monte,
 * puis rejoint sa place dans la barre du haut. Reste affichée tant que les données chargent (4 s au plus).
 * Pendant la période des vœux, la carte prend la suite. Toucher l'écran passe à l'étape suivante.
 */
function opening() {
  const w = $("welcome"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, t0 = performance.now(); let card = null;
  $("welcomeVersion").textContent = VERSION; w.hidden = false; document.body.classList.add("opening");
  const end = () => { w.hidden = true; document.body.classList.remove("opening"); };
  const greet = () => {
    const x = S(), g = document.createElement("div"); g.className = "wish"; card.alt = x.wishAlt;
    g.innerHTML = `<div><strong>${esc(x.wish)}</strong><p>${esc(x.wishText)}</p></div>`; g.prepend(card); document.body.append(g);
    const close = () => { if (g.classList.contains("out")) return; end(); g.classList.add("out"); setTimeout(() => g.remove(), 220); };
    g.onclick = close; setTimeout(close, GREETING.hold + 250); // 250 ms : temps d'apparition
  };
  const leave = () => {
    if (w.classList.contains("leave")) return; w.classList.add("leave");
    if (card) return greet();
    const from = $("welcomeTitle"), to = $("title"), a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), k = parseFloat(getComputedStyle(to).fontSize) / parseFloat(getComputedStyle(from).fontSize);
    if (!calm) from.animate([{ transform: "none" }, { transform: `translate(${b.left - a.left}px, ${b.top + b.height / 2 - a.top - a.height * k / 2}px) scale(${k})` }], { duration: 460, easing: "cubic-bezier(.3,0,.1,1)", fill: "forwards" });
    setTimeout(end, calm ? 0 : 470);
  };
  let loaded = Promise.resolve();
  if (todayDate() <= GREETING.until) { const img = new Image(); img.src = GREETING.image; loaded = img.decode().then(() => { card = img; }, () => { /* hors connexion : ouverture simple */ }); }
  opening.ready = () => loaded.then(() => setTimeout(leave, Math.max(0, (calm ? 1000 : 2300) - (performance.now() - t0))));
  w.onclick = leave; setTimeout(leave, 4000);
}
async function start() {
  applyBarColor();
  // Ancien emplacement du jeton d'administration (stockage permanent) : effacé sur tous les sites.
  try { localStorage.removeItem("nasmost.ghtoken"); } catch { /* navigation privée */ }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { /* site utilisable sans */ });
  setTimeout(showInstallBanner, 4000); // après l'écran d'accueil
  if (GOATCOUNTER_CODE && ["github.io", "pages.dev"].some((h) => location.hostname.endsWith(h))) {
    const s = document.createElement("script");
    s.async = true; s.src = "vendor/goatcounter-count.js";
    s.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
    s.dataset.goatcounterSettings = JSON.stringify({ no_onload: true });
    s.onload = () => countVisit(decodeURIComponent(location.hash.replace(/^#\/?/, "")).split("/")[0]);
    document.head.appendChild(s);
  }
  document.documentElement.lang = lang;
  if (!sessionStorage.getItem("welcomed")) {
    sessionStorage.setItem("welcomed", "1");
    opening();
  }
  $("main").innerHTML = `<div class="empty">${esc(T().syncing)}</div>`;
  applyBarColor();
  try { await loadIndex(); } catch { $("main").innerHTML = `<div class="empty">${esc(T().syncError)}</div>`; return; }
  try { state.feeds = JSON.parse(await fetchText("feeds/opportunites.json")); } catch { state.feeds = null; }
  try { state.sea = JSON.parse(await fetchText("feeds/mer.json")); } catch { state.sea = null; } // mer par défaut
  loadForecast();
  const week = pickDefaultWeek(state.weeks, todayDate()); state.weekStart = week ? week.start : null;
  render(); if (opening.ready) opening.ready();
}
start();
