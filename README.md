# NASMOST_Planning

NASMOST, University of Ebolowa online repo for the Planning Application.

L'application Android **NASMOST Planning** lit ce dépôt public : il suffit d'y déposer des
fichiers pour mettre à jour les emplois du temps, les logos et les annonces des étudiants.

📘 **Guide d'utilisation** (application et dépôt de fichiers) : [docs/GUIDE_UTILISATEUR.md](docs/GUIDE_UTILISATEUR.md)
· [version PDF](docs/GUIDE_UTILISATEUR.pdf)

🌐 **Version web** (à partir du 20 octobre 2026, 12:00) : https://f-assene.github.io/NASMOST_Planning/ — dossier `web/`, publiée par l'action « Version web (GitHub Pages) », qui ajoute aussi l'annonce de lancement.

## Organisation

```
NMSI/                      un dossier par département (code en majuscules : NMSI, GCO, PEM, ...)
  Projet d'Emp. du Temps 3GNM_15_21_Juin. 26-6.docx    emploi du temps officiel (.docx et/ou .pdf)
  Projet d'Emp. du Temps 3GNM_15_21_Juin. 26-6.pdf
  NMSI_N3_15_06_21_06_2026.ics                          généré automatiquement, ne pas modifier
logos/
  NMSI.png                 logo de chaque département, nommé d'après son code (.png, .jpg, .webp)
announcements/
  2026-09-30_Rentree.docx  annonce texte (Word)
  2026-10-02_Affiche.jpg   annonce image (.png, .jpg, .webp)
supports/
  NMSI/NSI-3231/Chapitre 1.pdf   supports de cours, ouverts depuis le cours dans l'emploi du temps
accueil/                   pages d'accueil des nouveaux étudiants
assistance/                questions fréquentes, contacts, renseignements
opportunites/              stages, emplois, bourses, formations : un sous-dossier par libellé
  Local/  LinkedIn/  Autres_sources/
campus/                    associations, événements, conférences
tools/                     conversion automatique des emplois du temps en .ics
index.json                 liste des fichiers lue par l'application (générée, ne pas modifier)
```

Les onze départements ont chacun leur dossier (STMO, SGMP, GCO, PEM, GEM, GMM, GMP, NMSI, GOHM,
ANCR, SSIP), ici et dans `supports/`. **Chaque dossier contient un `README.md`** qui rappelle quoi
y déposer et comment nommer les fichiers ; ces README ne sont pas affichés dans l'application.

À chaque dépôt, l'action GitHub **« Publication »** génère les `.ics` puis met à jour
`index.json` : l'application ne voit un nouveau fichier qu'après cette action (1 à 2 minutes,
puis jusqu'à 5 minutes de cache de GitHub).

## Emplois du temps

- Dans le dossier du département, déposer **l'original** (.pdf enregistré depuis Word, ou .docx)
  et, après signature, **la version scannée** portant le même nom précédé de `scan_` :

  ```
  SGMP/EDT_SGMP_1_05_10_10_10_2026.pdf        original : sert à construire l'emploi du temps
  SGMP/scan_EDT_SGMP_1_05_10_10_10_2026.pdf   version signée : téléchargeable dans l'application
  ```

- **Nom conseillé** : `EDT_<DÉPARTEMENT>_<NIVEAU>_<JJ>_<MM>_<JJ>_<MM>_<AAAA>.pdf`
  (jour et mois du lundi, jour et mois du dernier jour, année du lundi), par exemple
  `EDT_NMSI_3_05_10_10_10_2026.pdf`. Un PDF regroupant plusieurs classes : `EDT_ENSTMO_05_10_10_10_2026.pdf`.
  Sans espaces ni accents, il est lu sans ambiguïté par l'application et par la conversion.
- Le préfixe des versions signées peut s'écrire `scan_`, `Scan_` ou `SCAN_`.
- La classe et la semaine sont lues dans **l'en-tête du document** :
  `NIVEAU : SGMP 1`, `NIVEAU: STMO I`, `TROISIEME ANNEE ... (GMM)`, `3e ANNÉE GNM` et
  `Semaine du 02 Mars au 08 Mars 2026`. À défaut, dans le nom du fichier
  (`..._15_21_Juin. 26...`, `EDT_3GNM_22_06_28_06_2026.pdf`, `EDT SGMP 1 - 02-08 MARS 2026.pdf`).
- **Avancement des EC** : la ligne placée sous le tableau, `Nombre d'EC prévus: 10+stage
  Nombre d'EC achevés: 06  Nombre d'EC programmés: 02  Nombre d'EC restants: 02+stage`, devient
  une barre de progression dans l'application. Sans cette ligne, la barre n'est pas affichée.
- **Filières de GMP** (GSE, GOP, GLP) : écrire la filière dans l'en-tête (`NIVEAU : GSE 3`) ou
  dans le nom (`EDT_GSE_3_05_10_10_10_2026.pdf`) et déposer le fichier dans `GMP/`. Un emploi du
  temps `GMP 3` sans filière est montré aux trois filières.
- Un PDF qui regroupe **plusieurs classes (une par page)** est accepté : chaque classe est rangée
  dans le dossier de son département.
- ⚠️ Un **PDF scanné** (photo, CamScanner) ne peut pas servir d'original : son texte n'est pas
  lisible. Il doit être nommé `scan_...` à côté de l'original.
- Une erreur sur un fichier n'arrête pas la publication : les autres sont publiés, et les
  problèmes sont listés dans **`RAPPORT_CONVERSION.md`** (et dans le résumé de l'action).
- Copier les fichiers depuis Windows vers WSL crée des fichiers `...:Zone.Identifier` : ils sont
  ignorés (fichier `.gitignore`), inutile de les supprimer à la main.
- À chaque dépôt, l'action GitHub **« Publication »** crée le fichier `.ics` de la
  semaine (cours, enseignants, salle, rappels 30 et 15 min avant) : c'est lui qui alimente
  l'affichage des cours et les alarmes de l'application. Le PDF reste consultable depuis l'app.
- Pour relancer la conversion à la main : onglet *Actions* → *Publication* → *Run workflow*.

## Logos

`logos/<CODE>.png` (ex. `logos/NMSI.png`) s'affiche en haut de l'onglet du département. Sans logo,
l'application affiche le nom du département. Remplacer le fichier suffit à mettre le logo à jour.

## Annonces

Une annonce = un ou deux fichiers **de même nom** dans `announcements/` :

```
announcements/
  2026-09-20_Marche_JISU.jpeg     pièce jointe : image (.png .jpg .webp), .pdf, .docx ou .xlsx
  2026-09-20_Marche_JISU.txt      description (facultative)
  2026-10-01_Reunion.txt          un .txt seul = annonce texte
```

Contenu du `.txt` (créable directement sur github.com : *Add file → Create new file*) :

```
Marche sportive – Journée Internationale du Sport Universitaire
Toute la communauté universitaire est invitée dimanche 20 septembre à 6h,
au Service du Gouverneur, en tenue de sport.

Départements: TOUS
Expire: 2026-09-21
```

- **1re ligne** : le titre ; **les lignes suivantes** : le texte de l'annonce.
- `Départements:` *(facultatif)* : `TOUS` ou des codes séparés par des virgules (`NMSI, GCO`).
  Seuls les étudiants ayant choisi ces départements dans l'application la voient.
- `Expire:` *(facultatif)* : date `AAAA-MM-JJ` après laquelle l'annonce disparaît.
- Sans `.txt`, le nom du fichier sert de titre (et, pour un .docx, son texte est affiché).
- Les .pdf, .docx et .xlsx s'ouvrent depuis l'annonce avec le bouton « Ouvrir ».
- Commencer le nom par la date `AAAA-MM-JJ_` pour l'ordre d'affichage (les plus récentes en haut).
- Les étudiants connectés reçoivent **une** notification sonore par nouvelle annonce ; corriger
  la description ensuite ne les notifie pas à nouveau. Supprimer les fichiers retire l'annonce.
- L'action **« Vérification des annonces »** contrôle chaque dépôt : une croix rouge sur GitHub
  indique le fichier à corriger (titre manquant, date illisible, département inconnu).

## Supports de cours

`supports/<DÉPARTEMENT>/<cours>/<fichier>`, où `<cours>` est le code de l'EC (`NSI-3231`) ou
l'intitulé du cours tel qu'il figure dans l'emploi du temps (casse, accents et espaces ignorés).
Le cours affiche alors « n supports de cours » dans l'application ; un appui en donne la liste.
⚠️ Le dépôt est public : ne rien y déposer qui ne doive pas être lisible par tous.

## Accueil, assistance, opportunités, campus

Quatre dossiers qui suivent **exactement les règles des annonces** (fichier + `.txt` de même nom,
lignes `Départements:` et `Expire:`), affichés dans le menu ⋮ de l'application :

| Dossier | Dans l'application | Classement |
|---|---|---|
| `accueil/` | Accueil des nouveaux étudiants | par nom de fichier (`01_`, `02_`, ...) |
| `assistance/` | Assistance et renseignements | par nom de fichier (`01_`, `02_`, ...) |
| `opportunites/<libellé>/` | Opportunités → libellé | par date `AAAA-MM-JJ_`, les plus récentes en haut |
| `campus/` | Campus et communauté | par date `AAAA-MM-JJ_`, les plus récents en haut |

Seules les annonces déclenchent une notification. Chaque dossier contient un `README.md`
d'explication, qui n'est pas affiché dans l'application.

### Opportunités : libellés, logos, archives

Chaque **sous-dossier** de `opportunites/` est un libellé affiché avec son logo (`logo.png` dans
le sous-dossier, sinon son initiale) ; l'étudiant appuie sur un libellé pour voir ses offres.
`flux.txt` (adresses de flux RSS et mots-clés de tri) récupère automatiquement les dernières
offres touchant aux filières de l'ENSTMO : publications LinkedIn publiques et recherches Google
Actualités en français et en anglais. Passé la date `Expire:`, une offre déposée à la main va
dans le libellé **Archives**.
Détails : `opportunites/README.md`.

## Version web et statistiques (administration)

- Le site https://f-assene.github.io/NASMOST_Planning/ (dossier `web/`) lit les mêmes fichiers que
  l'application. L'action « Version web (GitHub Pages) » le publie à chaque modification de `web/`
  et toutes les 3 heures (actualités et offres des flux). Mise en ligne : 20 octobre 2026, 12:00.
- **Page d'administration** : https://f-assene.github.io/NASMOST_Planning/#/admin (lien discret en
  bas de *Infos*) — visites par pays sur une carte du monde, visites par jour, pages, navigateurs,
  systèmes, tailles d'écran. Elle n'est pas protégée par un mot de passe : un site statique ne le
  permet pas ; elle ne montre que des totaux.
- **Modifier un programme** : uniquement sur https://nasmost-planning.pages.dev/#/admin/programmes, avec
  un jeton GitHub « fine-grained » limité à ce dépôt (Contents : Read and write) et à durée courte. Il
  reste dans l'onglet et est oublié à sa fermeture ou après une heure.
- **Version 1.4** : `web/photo.js` anime l'eau des photos d'en-tête (`web/photos`, crédits dans `CREDITS.txt`) avec
  la houle de Kribi lue dans `feeds/mer.json` (Open-Meteo, CC BY 4.0), préparé par l'action du site. Pour changer
  une photo : déposer `CODE.jpg` dans un dossier et lancer `tools/build_photos.py`.
- **Page d'accueil** (`#/`) : « Bienvenue », suivi du nom enregistré dans « Mon parcours », et une entrée par rubrique ; le planning est sur `#/planning`.
- **Mer et météo à Kribi** (accueil du site et de l'application) : `tools/build_forecast.py` prépare `feeds/previsions.json` une fois par jour,
  à 4 h (heure de Kribi) : marées, vagues, vent, pluie, lune, pour le jour et les 5 suivants (Open-Meteo, CC BY 4.0). `web/mer.js` l'affiche.
  Les photos des onglets de l'accueil (`web/photos/tuile-….webp`) et de la zone mer (`mer-….webp`) viennent de `tools/build_home_tiles.py`.
- **Villes côtières** (1.4.1) : le même programme prépare `feeds/mer/<ville>.json` pour 26 autres villes, de Dakar au Cap. Pour en ajouter une :
  `CITIES` dans `tools/build_forecast.py`, `COUNTRIES` dans `web/mer.js` et `sea/SeaCity.kt` dans l'application ; drapeaux dans `web/drapeaux` (flag-icons, MIT).
- **Climat des villes** (1.4.1) : `tools/climat_era5.py` prend le vent et la température dans ERA5 (copie publique ARCO d'Earthmover), `tools/climat_villes.py` calcule `web/climat/<ville>.json` (moyennes 2016-2025, ERA5 et CHIRPS 3.0 ; pluie de Limbé : pluviomètre, 1985-2015 ; pluie d'Idenau : pluviomètre, 1982-2002) ; `web/climat.js` dessine les trois figures
  sur un fond Esri (`web/climat/<ville>.webp`) ; `tools/climat_android.py` en tire les images de l'application.
- **Annonces proposées par les utilisateurs** (1.4.1) : service `functions/api/[[route]].js` sur Cloudflare Pages (gratuit, sans carte), base D1 et fichiers KV déclarés dans
  `wrangler.toml`, tables dans `functions/schema.sql`. Formulaire : `#/annonces/proposer` ; modération : `#/admin/annonces`, avec le jeton GitHub de l'administrateur, qui y crée aussi les **clés** de l'application NASMOST Admin (une par personne ; seule leur empreinte est enregistrée, dans la table `cles`).
  Limites : 3 fichiers de 25 Mo par annonce, 48 h en ligne (prolongeables), effacement 7 jours après la fin.
- **Vœux 2027** : la carte du Directeur (`web/voeux-2027.webp`) suit l'ouverture du site pendant 2 s, jusqu'au 9 janvier 2027
  (`GREETING` dans `web/app.js`). Elle est aussi dans `announcements/`, lue par le site et l'application Android.
- **Sécurité** : la politique CSP (`web/index.html` et `web/_headers`) n'autorise que les scripts du
  site. Les bibliothèques sont dans `web/vendor/` ; ne pas ajouter de script externe ni de `onclick="…"`.
- Les visites sont comptées par **GoatCounter** (gratuit, sans cookies ni données personnelles).
  À faire une fois par l'administrateur :
  1. Créer le compte sur https://www.goatcounter.com/signup avec le code **`nasmost-planning`**
     (adresse `https://nasmost-planning.goatcounter.com`). Si ce code est pris, en choisir un autre
     et le remplacer dans `web/app.js` (`GOATCOUNTER_CODE`) et `.github/workflows/web.yml`.
  2. Dans GoatCounter : *Settings → API → New token*, cocher la lecture des statistiques.
  3. Dans ce dépôt GitHub : *Settings → Secrets and variables → Actions → New repository secret*,
     nom **`GOATCOUNTER_TOKEN`**, valeur = la clé. Elle n'est jamais publiée.
