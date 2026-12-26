# Zettelium Plugins

Système de greffons pour étendre les fonctionnalités de Zettelium, sur trois
plateformes (`../zettelium-android`, `../zettelium-web`, `../zettelium-desktop` —
Tcl explicitement reporté, pas de moteur JS mûr disponible pour ce
port). **Aucun code n'existe dans ce dossier lui-même** — c'est un point de
documentation partagé entre les vrais projets ; le code vit dans
`../zettelium-android` (`plugin/PluginHost.kt`, QuickJS), `../zettelium-web`
(`src/plugins.js`, Worker) et `../zettelium-desktop`
(`plugin/PluginHost.kt`, GraalJS). Ce fichier documente l'étude menée le
2026-08-03 (choix du langage, esquisse de l'architecture), la première
version livrée le même jour (Android/web), puis le port desktop et trois
améliorations communes ajoutés le 2026-09-10.

## Statut

**V1 livrée (2026-08-03)**, **contrat étendu avec la position du curseur
(2026-08-04)** : un greffon = un script JS assignant un objet global
`Plugin` avec une fonction `action(text, cursor)`, exécuté sur le contenu de
la note ouverte depuis le menu "Plus d'actions" (⋮). Un seul hook (action
manuelle sur tout le texte) — pas encore de cycle de vie automatique
(`onNoteOpen`/`onNoteSave`), pas de menu contextuel, pas de stockage par
greffon (voir "Questions ouvertes" plus bas, toujours ouvertes après cette
v1). **Non testé fonctionnellement sur device/navigateur réel par Claude**
(pas d'émulateur Android ni de vraie interaction utilisateur possible dans
cet environnement) — seulement vérifié par compilation Kotlin réelle
(`./gradlew compileDebugKotlin testDebugUnitTest assembleDebug`) côté
Android et par `make all` (bundle) + un chargement headless Chrome + `node
test/run.js` côté web. À confirmer par l'utilisateur : copier
`plugins/todays-date.js` (voir "Exemples" plus bas) dans le sous-dossier
`plugins/` d'un dépôt réel, vérifier qu'il apparaît dans le menu "Greffons"
et insère bien un titre à la date du jour AU CURSEUR des deux côtés.

**Extension du contrat (2026-08-04, demande explicite : "je veux que cela
s'insère au curseur" à propos de `todays-date.js`)** : `action` reçoit
maintenant un second paramètre, `cursor` (décalage de caractère dans
`text`, la position du curseur — ou le début de la sélection s'il y en a
une — au moment de l'exécution). Un greffon qui n'en a pas besoin peut
l'ignorer sans rien changer (paramètre JS surnuméraire, sans effet — donc
rétrocompatible avec un greffon `action(text)` à un seul paramètre écrit
pour la v1 initiale). Pour repositionner le curseur après application (plutôt
que de le laisser à sa position d'avant l'exécution, clampée à la nouvelle
longueur — comportement par défaut, ex. "Majuscules"), le greffon peut
inclure UNE FOIS le marqueur `"{{cursor}}"` dans le texte qu'il renvoie ;
l'hôte le retire et place le curseur exactement là (`PLUGIN_CURSOR_MARKER`/
`stripPluginCursorMarker` côté Android, `CURSOR_MARKER`/`stripCursorMarker`
côté web — même convention, deux implémentations, comme le reste de ce
contrat). Voir "Architecture livrée" plus bas pour le détail par plateforme.

## Exemples

- **`plugins/todays-date.js`** (créé 2026-08-03, mis à jour 2026-08-04
  pour insérer au curseur) : insère un titre txt2tags avec la date du jour
  au format ISO (ex. `== 2026-08-04 ==`) à la position du curseur dans la
  note ouverte — utilise `cursor` (second paramètre de `action`) pour
  découper le texte et `"{{cursor}}"` pour repositionner le curseur juste
  après le titre inséré. Sert aussi de test de fumée pour vérifier qu'un
  greffon fonctionne réellement dans un dépôt, sur les deux plateformes.
  Testé (le fichier réel, pas juste l'idée) avec `node --check` + une
  exécution directe simulant l'appel `Plugin.action(text, cursor)` fait par
  `PluginHost.kt`/`plugins.js` — sortie vérifiée caractère pour caractère.
  - Pour l'installer : copier le fichier dans `<dépôt>/plugins/
    todays-date.js` (créer le dossier `plugins` à la racine du dépôt s'il
    n'existe pas), puis rouvrir une note et utiliser "Plus d'actions" (⋮)
    → "Greffons".

- **`plugins/barcodes.js`** (2026-10-08) : affiche la sélection en QR code ou Code 128,
  voir "Contrat v2" plus bas.

- **`plugins/reference-template.js`** (2026-10-15) : insère au curseur un modèle de note
  "Références" (titre, bloc `%---` avec un nouvel id Zettelkasten `idAAAAMMJJxHHMMSS` à l'heure
  locale, "Voir également :", `#tag`, `%EOF`), curseur sur le premier item. Sortie vérifiée sous
  Node, pas essayé dans l'appli.

## Note dérivée (desktop 2026-11-28, Android et web 2026-11-29)

- `action` reçoit un 6e paramètre `noteName` : nom de la note courante, sans extension.
- Nouveau résultat `{newNote: {name, selectStart}}` : ouvre "Nouvelle note" avec `name` (sans
  extension ni `/`), sélectionné de `selectStart` à la fin. La note est créée dans le dossier de
  la note courante, avec la première extension configurée ; si le nom existe, l'hôte incrémente
  le numéro final (01, 02...).
- Android et web ne connaissent ni l'un ni l'autre : `plugins/derived-note.js` y affiche un
  message "non pris en charge".

## Listes de lancement et options (2026-12-22)

Remplace la case "À la création" par greffon (2026-12-21).

- Gestionnaire de greffons (mode "gérer") : deux entrées, "Au démarrage de l'app" et "À la création d'une
  note". Chacune ouvre une liste ordonnée (ajouter, retirer, monter, descendre) ; l'ordre est indépendant de celui
  du gestionnaire ; un greffon peut figurer dans les deux listes.
- Stockage dans `zettelium.json` (clé `plugins`) du dépôt "maison" : le dépôt de greffons partagés s'il est
  désigné, sinon le dépôt courant. Les autres clés du fichier sont conservées.
  ```json
  "plugins": {
    "startup":  ["a.js"],
    "onCreate": ["reference-template.js"],
    "options":  {"reference-template.js": {"active": "markdown", "markdown": "# Réf\n{{id}}"}}
  }
  ```
  Un greffon retiré est oublié des listes et des options. Les greffons désactivés sont ignorés.
- À la création d'une note (navigateur ; desktop aussi recherche Ctrl+Maj+O et note dérivée) : les greffons de la
  liste "onCreate" s'exécutent à la suite sur un texte vide (curseur = fin, `noteName` = nom sans extension) ;
  seuls les résultats texte comptent. `{{cursor}}` règle la position initiale du curseur.
  Code : desktop `ui/PluginManager.kt` (`newNoteTemplate`, `writeNewNote`), Android `plugin/NoteTemplate.kt`,
  web `EditorPlugins.buildNewNoteTemplate`.
- Au démarrage de l'appli : les greffons de la liste "startup" s'exécutent dans l'ordre, sans note (texte vide) ;
  seuls message, image (`display`), page (`html`) et minuteur sont présentés, le texte est ignoré. Dépôt de base :
  greffons partagés, sinon dernier dépôt ouvert (web : seulement si l'autorisation est déjà accordée).
  Code : desktop `ui/StartupPlugins.kt`, Android `ui/StartupPlugins.kt`, web `EditorPlugins.runStartupPlugins`.
- Options déclarées par le greffon (champs fixes) : `Plugin.options = [{key, label, type, default, choices}]`,
  `type` = `text`, `longtext` (zone multiligne), `bool`, `choice` (`choices` = `[{id, label}]` ou ids simples) ;
  `label` peut être `{en, fr}`. Le gestionnaire affiche un bouton "Options" qui ouvre un formulaire généré. L'action
  reçoit les valeurs effectives (enregistrées, sinon `default`) dans un 7e paramètre :
  `action(text, cursor, selection, choice, lang, noteName, options)`. Les anciens greffons restent compatibles.
- Exemple : `plugins/reference-template.js` propose trois modèles (txt2tags, Markdown, personnalisé) éditables et un
  choix du modèle actif (`auto` par défaut : suit `markup`, voir le niveau 7) ; marqueurs `{{id}}` (nouvel id Zettelkasten) et `{{cursor}}`.
- Vérifié : compilation + tests desktop (`PluginSettingsTest`), compilation Android, `make test` web + lecture des
  options et exécution réelle de `reference-template.js` en navigateur headless. Non essayé à la main dans
  l'interface des trois ports.

## Origine et contexte

Demande initiale : un système de greffons "un peu comme le fait KOReader"
(lecteur de livres électroniques, entièrement écrit en Lua, dont les
greffons sont eux-mêmes des scripts Lua). Objectif : permettre à
l'utilisateur (ou à des tiers) d'étendre Zettelium sans toucher au code
source de l'appli elle-même.

**Point clé qui structure toute l'étude** : KOReader choisit Lua pour ses
greffons parce que Lua est déjà *son propre* langage d'implémentation
(architecture C/SDL + Lua, dans la tradition Redis/nginx/Neovim — Lua comme
langage de "glue" pour un hôte natif). Cette raison ne s'applique PAS à
Zettelium, qui est implémenté en Kotlin (Android) + JavaScript (Web), pas en
Lua — l'analogie avec KOReader est donc à prendre comme référence
d'ergonomie (script texte, édité et exécuté directement, sans étape de
compilation), pas comme argument technique en faveur de Lua spécifiquement.

## Comment fonctionne le système de greffons de KOReader (référence)

Chaque greffon est un dossier `*.koplugin/main.lua`, découvert par un
`PluginLoader` qui scanne `plugins/` + `extra_plugin_paths`
(`plugins_disabled` permet de désactiver un greffon individuellement). Un
greffon s'enregistre dans le menu principal et/ou le `Dispatcher` (système
d'actions) ; les gestionnaires d'événements sont enveloppés dans un
`HandlerSandbox` — pas une vraie isolation, plutôt une protection contre les
crashs (stack traces propres) tout en gardant un accès large aux internes de
l'appli.

## Comparatif des langages envisagés

Trois options étudiées, dans l'ordre où elles ont été évaluées.

### Lua (écarté)

- **Android** : `LuaJ` (pur Java, pas de NDK, mais Lua 5.1 seulement, peu
  actif) ou `luajava` (gudzpoz/luajava, multi-versions 5.1-5.5, plus
  maintenu, mais son backend natif/LuaJIT retombe sur la complexité NDK/.so
  par ABI).
- **Web** : `Fengari` (VM Lua en JS pur, ~200-300 Ko) ou `wasmoon` (Lua 5.4
  en WASM, plus rapide) — serait la **toute première dépendance externe**
  de `zettelium-web`, qui n'en a aujourd'hui aucune (convention "pas de
  bundler/modules ES" documentée dans son propre `Makefile`/`build.py`).
- **Écarté parce que** : zéro réutilisation de code existant sur les deux
  plateformes (ni Kotlin ni JS ne sont du Lua) — les auteurs de greffons
  repartiraient de zéro, sans pouvoir s'appuyer sur la lecture du code
  source de l'appli comme référence. Troisième langage dans une famille de
  projets qui n'en a que deux, pour un bénéfice (fidélité à KOReader) qui ne
  tient pas à la même raison technique que chez KOReader (voir ci-dessus).

### WebAssembly (écarté pour la v1, à reconsidérer si le besoin change)

- **Web** : natif, zéro dépendance.
- **Android** : `Chicory` (dylibso) — runtime WASM **100% JVM pur, aucun
  code natif/JNI** ; portage Android spécifiquement durci en 2025 (tests de
  la spec passants). Élimine le problème pratique des options JS
  (binaires `.so` par ABI).
- **Sandboxing** : structurellement le meilleur des trois — mémoire linéaire
  isolée, capacités explicites (un module ne peut appeler QUE les fonctions
  hôtes exposées), plus strict que Lua (table d'environnement) ou QuickJS
  (peu de globales par défaut).
- **Écarté pour la v1 parce que** : écrire un greffon exige une chaîne de
  compilation (Rust+wasm-pack, TinyGo, AssemblyScript...), pas un script
  texte édité-et-exécuté directement — casse l'ergonomie "on dépose un
  fichier dans un dossier et ça marche" qui fait l'attrait du modèle
  KOReader. Question posée à l'utilisateur (simplicité d'auteur vs
  isolation maximale + choix de langage libre) — **simplicité d'auteur
  retenue explicitement**.

### JavaScript (retenu)

- **Web** : natif, zéro coût. Isolation via `Web Worker` (créé depuis une
  URL Blob — pas de fichier séparé à servir, cohérent avec le
  `zettelium.html` autonome) plutôt que `<iframe sandbox>` : primitive
  standard du navigateur, pas de bibliothèque supplémentaire nécessaire.
- **Android** : `QuickJS`. **Choix réel fait pendant l'implémentation,
  différent de ce qui était envisagé pendant l'étude** — trois bibliothèques
  essayées dans cet ordre :
  1. `io.github.dokar3:quickjs-kt` (la plus moderne, coroutines-friendly,
     mise à jour la veille du jour où testée) — **rejetée** : exige
     `compileSdk 36`, alors que ce projet est encore sur `compileSdk 35`
     (AGP 8.7.2 ne supporte de toute façon pas 36). Bump possible plus
     tard si fait pour d'autres raisons, pas pour ce seul besoin.
  2. `io.github.zhanghai`/`quickjs-java` envisagé pendant l'étude —
     **jamais trouvé publié sur Maven Central sous ce nom** en pratique
     (recherche infructueuse), abandonné sans même être essayé.
  3. `app.cash.quickjs:quickjs-android:0.9.2` — **retenu**. Dernière
     version publiée avant que le dépôt d'origine (cashapp) ne pivote vers
     Zipline (un système différent, orienté Kotlin/JS compilé vers du
     JS puis exécuté — pas des scripts JS écrits à la main, ne convient
     pas à ce besoin). Cette version 0.9.2 est donc figée/non maintenue,
     mais résout et compile sans problème contre `compileSdk 35`, et son
     API simple (`QuickJs.create()`, `.evaluate()`, `.get(name,
     Interface::class.java)`) est exactement ce qu'il faut pour exécuter
     un court script écrit à la main. **Leçon pour la suite** : si
     `compileSdk`/AGP sont bump pour d'autres raisons un jour, reconsidérer
     `quickjs-kt` (plus activement maintenu).
- **Retenu parce que** : réutilisation possible du code existant (un
  greffon côté web pourrait potentiellement appeler directement les mêmes
  fonctions pures déjà en portée globale — `ZettelkastenLinks`,
  `Txt2TagsParser`, etc.) ; script texte simple, pas de compilation,
  édition/rechargement immédiat — même ergonomie que les `.lua` de
  KOReader ; sandboxing par défaut comparable à Lua (QuickJS démarre sans
  DOM/I/O, comme un script Lua sans bibliothèques importées) ; pas de
  troisième langage à outiller/documenter/déboguer dans la famille de
  projets.

## Architecture livrée (v1)

Un seul hook, choisi comme le plus simple à valider de bout en bout avant
d'ajouter les autres esquissés pendant l'étude (cycle de vie, menu
contextuel) :

- **Contrat du greffon** (identique sur les deux plateformes) : un fichier
  `.js` assigne un objet global `Plugin` avec au moins `action(text,
  cursor)` :
  ```js
  var Plugin = {
      name: "Majuscules",
      description: "Met le texte de la note en majuscules.",
      action: function (text, cursor) { return text.toUpperCase(); }
  };
  ```
  `action` reçoit le texte COMPLET de la note ouverte et la position du
  curseur (`cursor`, un décalage de caractère — deuxième paramètre, ignorable
  par un greffon qui n'en a pas besoin), et renvoie le texte transformé (ou
  `null`/une exception = échec, contenu de la note inchangé). Pour placer le
  curseur avec précision après application, inclure UNE FOIS le marqueur
  `"{{cursor}}"` dans le texte renvoyé (voir "Statut" plus haut) — sinon le
  curseur reste à sa position d'avant l'exécution, clampée à la nouvelle
  longueur.
- **Découverte** : sous-dossier `plugins/` à la racine du dépôt (comme
  `backups/`), exclu de la navigation/l'indexation sur les deux
  plateformes (`SafRepositoryAccess.PLUGINS_DIR_NAME` /
  `FSA.PLUGINS_DIR_NAME`). Tout fichier `.js` dedans est listé comme
  greffon disponible — pas de fichier de métadonnées séparé (contrairement
  à KOReader, qui a un `_meta.lua` optionnel) : `Plugin.name`/`.description`
  suffisent, lus après exécution du script.
- **Point d'entrée UI** : nouvelle entrée "Greffons" dans le menu "Plus
  d'actions" (⋮) de l'éditeur, juste après "Restaurer une sauvegarde" —
  ouvre une liste des `.js` trouvés dans `plugins/` ; tap/clic capture la
  position du curseur, exécute `Plugin.action(text, cursor)` sur le texte
  actuel de la note, retire le marqueur `"{{cursor}}"` du résultat s'il est
  présent, puis applique le texte ET la position de curseur obtenus comme
  une frappe normale — Android : `applyFormatting` (mute l'`Editable`
  directement, le `TextWatcher` existant propage vers `updateContent` :
  dirty, autosave, pile annuler/rétablir) ; web : `applyFormattingResult`
  (remplacement de plage `[0, ancienne longueur)` via `execCommand
  ('insertText')` pour l'intégration à l'undo natif du navigateur, comme le
  reste des actions de mise en forme). Dans les deux cas, rien n'est écrit
  directement sur le disque — l'utilisateur garde la main via "Enregistrer"
  et les garde-fous existants, conflit externe compris.
- **Exécution isolée, une instance jetable par appel** (pas de mémoire
  persistante d'un appel à l'autre, v1) :
  - Android : `plugin/PluginHost.kt`, `QuickJs.create()` (voir choix de
    bibliothèque ci-dessus) — `engine.get("Plugin", PluginAction::class
    .java)` pour appeler `Plugin.action` depuis Kotlin. Isolation NATIVE
    du moteur (aucune capacité ambiante — pas de réseau, pas de fichiers,
    rien que ce que QuickJS fournit par défaut).
  - Web : `src/plugins.js`, un `Worker` créé depuis une URL Blob
    (`WORKER_BODY`, indirect `eval`) — timeout de 5s pour éviter qu'un
    greffon qui boucle bloque l'éditeur. **Limite connue et DIFFÉRENTE
    d'Android** : un Worker garde un accès réseau (`fetch`/
    `XMLHttpRequest`) par défaut, contrairement à QuickJS — un greffon web
    pourrait donc faire des requêtes externes, pas un greffon Android.
    Pas traité dans cette v1 (nécessiterait un Content-Security-Policy ou
    un proxy `fetch` désactivé explicitement dans le Worker).

**Explicitement hors périmètre v1** (reporté, pas oublié) :
- Cycle de vie automatique (`onNoteOpen`/`onNoteSave`/`onNoteClose`) — le
  greffon ne s'exécute qu'à la demande explicite de l'utilisateur pour
  l'instant, jamais automatiquement à l'ouverture/l'enregistrement.
- Entrée dans le menu contextuel (long appui/clic droit), à côté de Titre/
  Gras/Italique.
- Stockage propre au greffon (clé/valeur isolée).
- Toucher au parseur txt2tags lui-même (partagé avec la coloration
  syntaxique, sensible à la performance, risque de régression sur les
  deux plateformes) — un greffon peut transformer du texte AVANT/APRÈS le
  passage dans le parseur, pas réécrire la grammaire elle-même.

## Extensions communes (2026-09-10) — Android puis répercutées web/desktop

Trois améliorations, nées d'un retour utilisateur sur Android (testé en
direct sur device — voir `../zettelium-android/HISTORY.md` round 51) puis
portées le même jour à `../zettelium-web` (CLAUDE.md round 43) et
`../zettelium-desktop` (CLAUDE.md round 11, qui a aussi livré le moteur
GraalJS lui-même à cette occasion) :

- **Dépôt de greffons partagés** (Réglages > Greffons — `AppSettings
  .globalPluginsRepositoryId` Android, `State.settings
  .globalPluginsRepositoryId` web, `AppConfigState.globalPluginsRepositoryId`
  desktop) : un dépôt "source" désigné voit son `plugins/` fusionné dans le
  menu "Greffons" de tous les dépôts — évite de dupliquer un greffon dans
  chaque dépôt. Fusion à deux (dépôt courant + le désigné), pas N-vers-N
  entre tous les dépôts ; dépôt courant prioritaire en cas de nom de fichier
  identique. L'id de dépôt étant local (autogénéré/UUID selon la
  plateforme), ce réglage est volontairement absent de chaque export
  durable `zettelium.ini`.
- **`plugins/` n'est plus exclu de la navigation/l'indexation**, sur les
  trois plateformes — contrairement à `backups/` (zips/copies horodatées,
  pas du contenu à éditer, qui reste exclu partout). Un greffon `.js` est
  donc éditable directement dans l'appli, à condition que son extension
  soit reconnue comme note (réglage Extensions/Fichiers de chaque
  plateforme, ou son option "tous les fichiers").
- **Le menu "Greffons" affiche `Plugin.name`**, pas le nom de fichier
  (`PluginHost.readName` Android/desktop, `Plugins.readName` web — lit
  cette seule propriété sans exécuter `action`) ; repli sur le nom de
  fichier si absent/invalide.

## Contrat v2 (2026-10-08) - choix, sélection, affichage

Demande explicite ("étends les possibilités du mode greffon, il ne faut pas se limiter à du
remplacement de texte" ; premier cas d'usage : afficher la sélection en QR code ou Code 128).
Trois extensions, toutes rétrocompatibles (un greffon v1 `action(text, cursor)` renvoyant une
chaîne marche inchangé) :

- **`Plugin.choices`** : `[{id: "qr", label: "QR code"}, ...]`. Si présent, l'hôte demande le
  choix à l'utilisateur APRÈS sélection du greffon dans le menu (Android : second bottom sheet,
  desktop : `PluginChoiceDialog`, web : `plugin-choice-dlg`), puis passe l'id à `action`.
  Lu sans exécuter `action` (`PluginHost.readChoices` / `Plugins.readMetadata`).
- **`action(text, cursor, selection, choice)`** : `selection` = texte sélectionné (`""` si
  aucun), `choice` = id choisi (`""` si le greffon n'a pas de `choices`).
- **Types de retour** (en plus d'une chaîne = remplacement du texte de la note) :
  - `{message: "..."}` : message transitoire (snackbar Android, `editorMessage` desktop,
    `alert` web), la note n'est pas modifiée. Sert aussi à signaler une erreur utilisateur
    ("Sélectionnez d'abord du texte.") sans passer par le "Échec du greffon" générique.
  - `{display: {kind: "matrix"|"bars", title, caption, modules: ["0101", ...]}}` : image faite
    de modules noir/blanc (`"1"` = noir), affichée dans un dialogue, note non modifiée.
    `matrix` = grille de modules carrés (QR), `bars` = UNE ligne étirée en hauteur
    (code-barres). L'hôte dessine des rectangles (Canvas Compose / `<canvas>`), toujours noir
    sur blanc quel que soit le thème, avec la zone de silence (4 modules matrix, 10 bars) ;
    c'est un choix délibéré de renvoyer des modules plutôt que du SVG, pour ne pas exiger de
    moteur SVG sur Android.
  - `null`/exception/objet sans `message` ni `display` = échec, comme avant.

**Implémentation** : le résultat d'`action` est normalisé côté hôte par un petit script
d'enveloppe JS (`RUN_SCRIPT`, dupliqué Android/desktop ; `normalizeResult` côté web, injecté
dans le Worker via `toString()`). Android/desktop le sérialisent en lignes (`T\n<texte>`,
`M\n<msg>`, `D\n<kind>\n<titre>\n<légende>\n<modules...>`) parsées par `parsePluginOutput`
(`plugin/PluginOutcome.kt`, identique dans les deux) - évite tout parseur JSON côté Kotlin et
tout quoting d'arguments pour QuickJS (appel via une interface `PluginRunner`).

**Exemple : `plugins/barcodes.js`** - un seul greffon, deux choix (QR code / Code 128), JS
pur sans dépendance (encodeurs embarqués). Vérifié :
- QR (mode octets UTF-8, correction M, versions 1-40) : matrices identiques bit à bit à celles
  de la bibliothèque Python `qrcode` (masque forcé) sur 19 textes de 1 à 2100 caractères
  (toutes versions utiles, y compris version/alignement), capacités par version conformes.
- Code 128 (jeux A/B/C, bascule automatique) : 323 textes ré-décodés avec la table de
  `python-barcode` (ASCII 0-127, contrôles, séries de chiffres), checksum vérifié.
- Exécuté pour de vrai dans GraalJS (`PluginHostTest`, desktop) et dans un Worker de Brave
  headless (CDP) puis rendu dans un `<canvas>`, image relue. **Jamais scanné avec un vrai
  lecteur** (aucun décodeur disponible ici) et **QuickJS (Android) non exécuté** (pas
  d'appareil branché) : compilation + tests de parsing seulement.
- EAN-13 (12 chiffres + clé calculée, ou 13 vérifiés) : modules identiques à ceux de
  `python-barcode` sur 4 codes. Ses 3 repères (début 101, milieu 01010, fin 101) sont présents
  mais tracés à la même hauteur que les barres (pas de barres de garde plus longues).
- Limites : texte non ASCII refusé en Code 128 (message) ; QR plafonné à ~2331 octets.

**Textes localisés (2026-10-08, demande : noms en anglais, si possible bilingue)** : `name`,
`description` et les `label` des choix sont une chaîne OU un objet `{en: "...", fr: "..."}`
(langue de l'application, repli sur `en`, puis sur la première clé) ; `action` reçoit la langue
(`"en"`/`"fr"`) en 5e paramètre pour ses propres messages. `readName`/`readChoices`/
`runAction` (Android, desktop) et `readMetadata`/`runAction` (web) prennent la langue ;
Android utilise `Locale.getDefault().language`, desktop `Strings.currentLocale`, web
`I18n.effectiveLanguage()`. Les exemples sont bilingues (nom par défaut en anglais).

## Greffon de partitions ABC (2026-10-08, Android seulement pour l'instant)

Demande : afficher et jouer des partitions au format ABC, avec une bibliothèque open source type
[abcjs](https://www.abcjs.net/). Constats (mesurés sur `abcjs@6.7.0` du registre npm) :

- **Licence MIT**, `abcjs-basic-min.js` = **512 Ko** (rendu + synthèse). Rendu SVG et audio
  (Web Audio) exigent un navigateur : abcjs ne peut PAS s'exécuter dans le bac à sable des
  greffons (QuickJS/GraalJS/Worker, sans DOM).
- **Mais** `abcjs.parseOnly(abc)` et `tune.setUpAudio()` marchent sans DOM (testé sous Node) :
  ils donnent la partition analysée et la liste des notes (`pitch` MIDI, `start`/`duration`
  en fractions de ronde, `tempo`). Le son peut donc être produit sans soundfont par un petit
  synthé à oscillateurs écrit à la main, au lieu des échantillons d'abcjs (chargés par défaut
  depuis le réseau, plusieurs Mo par instrument, `soundFontUrl` pour les héberger).
- Aucun hôte n'a de vue HTML aujourd'hui : le contrat v2 sait afficher des modules noir/blanc,
  pas une page. Il faut donc un **nouveau type de retour** `{display: {kind: "html", html}}`.

**Architecture proposée** : le greffon embarque abcjs (fichier d'environ 520 Ko), détecte la
tablature (sélection, sinon le bloc `X:` autour du curseur) et renvoie une page HTML autonome
(abcjs + ABC + boutons lecture/pause + synthé oscillateurs). Chaque hôte l'affiche dans une vue
isolée :
- **Android** : `WebView` dans un dialogue plein écran, JS activé, réseau et fichiers bloqués
  (`blockNetworkLoads`, `allowFileAccess = false`), aucun pont JS.
- **Web** : `<iframe sandbox="allow-scripts" srcdoc>` ; le tout reste hors de `zettelium.html`
  (qui garde zéro dépendance).
- **Desktop** : pas de WebView dans Compose Desktop (JavaFX/JCEF = dizaines de Mo). Plus simple :
  écrire la page dans un fichier temporaire et l'ouvrir dans le navigateur (`Desktop.browse`).
- **Tcl** : hors périmètre (pas de moteur JS).
Dans tous les cas l'hôte préfixe la page d'une CSP restrictive (`default-src 'none'`, scripts et
styles inline seulement) : un greffon HTML ne doit pas rouvrir l'accès réseau que QuickJS refuse.

**Réalisé (Android)** : type de retour `{display: {kind: "html", title, html}}` (`html` = CORPS de
page, l'hôte l'enveloppe dans un document complet avec la CSP ; protocole `H\n<titre>\n<html>`,
`PluginOutcome.Html`), `PluginHtmlDialog` (WebView plein écran : JS activé, réseau/fichiers/
navigation bloqués, pas de pont JS, lecture audio après un geste), greffon
`plugins/abc-music.js` (~540 Ko, GÉNÉRÉ : modifier `tools/abc-music.template.js` puis lancer
`tools/build-abc-music.py <abcjs-basic-min.js> <LICENSE>`, fichiers issus de `npm pack abcjs`).
Il prend la sélection, sinon le bloc `X:` autour du curseur (jusqu'à la ligne vide ou la clôture
```), ajoute `X:1`/`K:C` si absents, affiche la partition (abcjs), bouton Lecture/Pause/Arrêt,
curseur de tempo, note jouée surlignée. Trois modes (menu déroulant DANS la page, plus de menu au lancement) : partition seule,
+ tablature guitare (EADGBE), + tablature mandoline/violon (GDAE, même accordage) via l'option
`tablature` d'abcjs (vérifié dans Brave headless) ; Quatrième et cinquième modes, **tin whistle (Ré)** et **(Do)** (mêmes doigtés, seule la note grave change : MIDI 62 / 60) : abcjs n'a pas de tablature de flûte et son système de plugins
de tablature n'est pas exposé, donc chaque note reçoit une annotation ABC `"_..."` sous elle (colonne
de 6 trous, rond plein = fermé, vide = ouvert, 1re ligne = marqueur d'octave `·`/`+`), alignée et
espacée par abcjs ; les hauteurs viennent de `parseOnly` + `setUpAudio` (clé `startChar`). Seuls la
gamme de Ré majeur et le Do naturel (doigté fourchu 011000) sont connus ; le Ré aigu est 011111 ;
les autres notes (altérations hors gamme, hors des 2 octaves) affichent `?`. Doigtés écrits de
mémoire et recoupés avec Wikipédia seulement pour le principe (le tableau y est une image) : à
relire par un joueur. Vérifié dans Brave headless (alignement, `?`, lecture), pas sur le téléphone
(glyphes ●/○ dépendants de la police système). Changer de mode re-dessine la partition
et arrête la lecture. Boutons - / + dans la page : zoom = largeur de portée (`staffwidth`),
plus large = plus de mesures par ligne, notes plus petites. WebView : pincement pour zoomer/dézoomer
(`minimum-scale=0.2`, `loadWithOverviewMode`). Affichage en SUPERPOSITION dans la fenêtre de
l'activité (`PluginHtmlOverlay`), pas en `Dialog` : une fenêtre de dialogue était décalée par
l'encoche caméra et la page était coupée à droite en paysage (confirmé corrigé par l'utilisateur).
Icône plein écran (masque titre et barres système, `safeDrawingPadding` garde la marge d'encoche). Vérifié dans Brave headless avec la même CSP :
partition rendue, lecture/pause/arrêt, surlignage, aucune erreur JS ; évaluation du fichier de
540 Ko : 8 ms (Node). **Non vérifié** : rendu/son/tactile dans la WebView du téléphone. Web porté
le 2026-10-08 (`<iframe sandbox="allow-scripts" srcdoc>`, voir le CLAUDE.md web round 48). Desktop
porté le 2026-10-11 (fichier temporaire ouvert dans le navigateur système, `PluginHtmlPage.kt`).

**Tablatures d'ocarina (2026-10-11)** : deux modes de plus dans `abc-music.js`, **ocarina 12 trous (La)** et **6 trous (Do)**, doigtés absolus relevés sur les tableaux fournis par l'utilisateur (12 trous : STL Ocarina, La4 à Fa6 ; 6 trous : Do5 à Mi6, avec trous demi-couverts pour les dièses ; décodés par analyse de pixels des images, pas de mémoire). Même mécanisme que le tin whistle (annotation sous chaque note, `annotatedAbc`, police `monospace`), diagrammes volontairement étroits (2 colonnes main gauche | main droite, `●` fermé, `○` ouvert, `◐` demi, petits ronds pour les petits trous/pouces) car abcjs n'élargit pas l'espacement des notes : des diagrammes plus larges se chevauchaient. Hors tessiture : `?`. Vérifié rendu dans Chrome headless (gamme en croches, accord des diagrammes A4/A#4/C#5 avec les images) ; non écouté/joué sur un vrai instrument ni sur téléphone. Autres tonalités d'ocarina (Fa, Sol...) non gérées (doigtés absolus).

**Transposition en direct (2026-10-11)** : boutons `-1` / valeur / `+1` dans la barre de la page ABC (clic sur la valeur = retour à 0, bornes ±24 demi-tons). `visualTranspose` d'abcjs pour la partition et la tablature guitare/violon, `midiTranspose` pour le son (`visualTranspose` ne change PAS la hauteur jouée, vérifié sous Node), et le décalage est ajouté aux hauteurs des diagrammes tin whistle/ocarina. Rendu vérifié dans Chrome headless (+2 : armure de Ré, diagrammes décalés) ; non écouté.

**Désactiver des greffons (Android)** : dans la feuille ⋮ > Greffons, l'icône de réglage passe en
mode "gérer" avec une case à cocher par greffon ; un greffon décoché reste installé mais disparaît
de la liste. Persisté par nom de fichier (`AppSettings.disabledPlugins`, valable pour tous les
dépôts). Porté sur web (2026-10-08) et desktop (2026-10-11, `AppConfigState.disabledPlugins`).

**Risques / inconnues** : performance de lecture d'un greffon de 520 Ko à chaque ouverture du
menu (3 évaluations par greffon : nom, choix, action) ; audio dans une WebView sans geste
utilisateur (un bouton Lecture suffit) ; rendu et saisie tactile à valider sur appareil ;
qualité sonore des oscillateurs (suffisante pour relire une mélodie, pas pour de la musique
d'ensemble). Hors périmètre : rendu des blocs ABC directement dans l'aperçu des notes (fonction
de l'hôte, pas d'un greffon).

## Questions ouvertes, non tranchées

Toujours ouvertes après la v1 (le hook unique livré n'en avait pas besoin) :

- Mécanisme de distribution/installation d'un greffon au-delà de "copier
  le fichier `.js` dans `plugins/`" (un genre de "market" ? partage entre
  utilisateurs ?).
- Modèle de permissions au-delà du sandboxing de base — en particulier
  l'asymétrie réseau notée ci-dessus (Worker web = `fetch` disponible,
  QuickJS Android = aucun accès réseau).
- Forme de l'API si/quand le cycle de vie automatique
  (`onNoteOpen`/`onNoteSave`) est ajouté — actuellement `Plugin.action`
  est la SEULE fonction que l'hôte appelle, pas encore de convention pour
  plusieurs hooks nommés sur le même objet `Plugin`.
- Un greffon écrit pour une plateforme tourne-t-il tel quel sur l'autre ?
  Réponse de fait après la v1 : OUI pour un greffon qui ne fait que
  `Plugin.action(text)` avec du JS standard (pas d'API navigateur/Android
  spécifique) — confirmé par construction (même contrat, même absence
  d'API hôte exposée au script dans cette v1), mais jamais vérifié avec
  un greffon réel copié d'une plateforme à l'autre par l'utilisateur.

## Décision

**Langage tranché : JavaScript** (pas Lua, pas WASM). **V1 livrée sur 3
plateformes** (Android/web 2026-08-03, desktop 2026-09-10 — voir
"Architecture livrée" ci-dessus) : un hook (`Plugin.action`), découverte
par dossier `plugins/`, exécution isolée (QuickJS/Worker/GraalJS). Tcl
reporté (pas de moteur JS mûr disponible). Prochaine étape à discuter avec
l'utilisateur : cycle de vie automatique, menu contextuel, ou autre chose
selon ce qui s'avère le plus utile à l'usage.

## Voir aussi

- `../zettelium-android/CLAUDE.md` — architecture Kotlin de l'app source
  (Compose, Room, SAF), points d'extension potentiels côté éditeur
  (`EditorViewModel`, `EditorFormatting.kt`).
- `../zettelium-web/CLAUDE.md` — architecture JS de la version web (pas de
  bundler, portée globale par IIFE), points d'extension équivalents
  (`editor.js`, `editor-formatting.js`).
- `../zettelium-desktop/CLAUDE.md` — architecture Kotlin/Compose Desktop
  (JVM, `java.io.File`), moteur GraalJS (`plugin/PluginHost.kt`).

**Ocarina 12 trous, correction (2026-10-11)** : l'instrument de l'utilisateur est « en La » et sa note la plus grave (tous trous fermés) est le La sous le Do du milieu (A3, MIDI 57), une octave sous le A4 du tableau STL : `OCARINA12_SHIFT = 12` dans le gabarit (mettre 24 pour un A2). Diagramme redessiné comme le croquis de l'utilisateur : colonne gauche décalée d'une ligne par rapport à la droite, petit trou droit à gauche du 3e trou droit, petit trou gauche à droite du 3e trou gauche, ligne vide puis les deux trous du bas (11 lignes, 3 glyphes de large). Rendu vérifié en Chrome headless, pas sur un instrument.

**Raccourci Ctrl+G (2026-10-11)** : ouvre le menu Greffons depuis l'éditeur sur desktop (`Main.kt` + `ZetteliumAppState.openPluginMenu`), web (`keydown` du textarea, remplace le "suivant" natif du navigateur dans l'éditeur seulement) et Android (clavier physique, `FlingEditText.onKeyShortcut`). Aucun conflit dans l'appli (seuls Ctrl+S et Ctrl+F existaient). Tcl : pas de greffons, rien à faire. Compilé, non essayé au clavier.

**Ocarina : diagrammes en SVG (2026-10-11)** : les diagrammes texte (●/○) sont remplacés par de vrais SVG dessinés après le rendu (`decorateOcarina`) : cadre arrondi par note, trous d'une même main rapprochés (colonnes décalées, petits trous entre les deux colonnes), trait horizontal avant les trous du bas (pouces), demi-trou dessiné en demi-disque (6 trous). L'annotation abcjs ne porte plus qu'un jeton (`Ω12:<clé>` / `Ω6:<midi>`) et des lignes vides qui réservent la hauteur ; le jeton est remplacé dans le DOM, tous les diagrammes d'une ligne de portée sont alignés sur le plus bas. Largeur limitée (~32 px) car abcjs n'écarte pas les notes : à échelle plus grande les cadres se chevauchaient sur des croches. Vérifié en Chrome headless, pas sur téléphone ; le surlignage rouge de la lecture ne colore pas ces SVG.

Ocarina 12 trous (2026-10-11) : les deux petits trous touchent à peine le grand trou voisin (3e de leur colonne, validé par l'utilisateur) dans `ocarina12Diagram`, pour montrer le lien. Vérifié en Chrome headless.

## Ordre, puces de couleur, octave (2026-10-30)

- Liste des greffons (Android, desktop, web) : en mode "gérer", flèches haut/bas pour réordonner et puce de couleur (un tap passe à la teinte suivante parmi les 8 de `REPOSITORY_COLOR_SWATCHES`, puis aucune). L'ordre (`pluginOrder`) et les couleurs (`pluginColors`) sont par nom de fichier, locaux à l'appareil ; les greffons absents de l'ordre viennent après, par nom. Tcl n'a pas de greffons. Vérifié par compilation seulement (Android, desktop), `make test` (web) ; rendu non vu.
- `abc-music.js` : boutons `-8` / `+8` (octave = 12 demi-tons) autour des `-1`/`+1`, mêmes bornes ±24. Gabarit et fichier construit modifiés à l'identique. Non rendu ni écouté.
- Web : l'étoile du navigateur, si active et champ de recherche vide, liste tous les favoris de la portée (dépôt ou tous). Android/desktop le faisaient déjà.

## clipboardFallback, menu ⋮, sélection desktop (2026-10-30)

- `Plugin.clipboardFallback: true` : si la sélection est vide, l'hôte la remplace par le contenu du presse-papiers avant d'appeler `action`. Détecté par regex sur le source (`PluginHost.usesClipboard` en Android/desktop, `/clipboardFallback\s*:\s*true/` en web), donc à écrire littéralement. Utilisé par `barcodes.js` (message « Sélectionnez du texte ou copiez-le d'abord. »). Web : `navigator.clipboard.readText()` (permission navigateur) ; desktop : `java.awt.Toolkit` ; Android : `ClipboardManager`.
- Menu ⋮ de la note (Android, desktop, web) : ordre « Greffons », puis « Chiffrer/Déchiffrer la note », puis « Créer une sauvegarde ». Tcl n'a pas ce menu.
- Desktop : ouvrir le menu ⋮ ou la boîte Greffons faisait replier la sélection du `BasicTextField` (perte de focus). `EditorScreen.kt` ignore ce repli (`editorFocused`, `collapsedFrom`) et rétablit la sélection à la perte de focus. Repli détecté si le curseur retombe n'importe où dans l'ancienne sélection (pas seulement à sa fin, sinon la sélection de haut en bas se perdait). Compilé, non vérifié à l'écran.

## Greffon d'échecs (2026-11-29)

`plugins/chess.js` est GÉNÉRÉ : modifier `tools/chess.template.html` (page, pièces SVG) ou `tools/chess-engine.js` (règles, recherche), puis `python3 tools/build-chess.py` ; `node tools/test-chess.js` (perft) après toute modification du moteur. Quatre niveaux, rien n'est sauvegardé. La CSP des hôtes interdit les Workers : la recherche tourne sur le thread de la page, avec une limite de temps. Android l'affiche en superposition, desktop dans le navigateur système.

## Recherche en ligne

Android et desktop listent les `.js` de `plugins/` sur GitHub (`luginf/zettelium-plugins`, branche par défaut) : un greffon n'apparaît qu'une fois poussé. `Plugin.description` (chaîne ou `{en, fr, ...}`) est affichée ; le script est évalué dans le bac à sable pour la lire. Web : pas porté.

## Renommage d'images (2026-11-29)

- Résultat `{renameImages: "note" | "id" | "free"}` : le greffon ne fait que demander. L'hôte prend les
  images citées dans la note et présentes dans le dépôt, calcule les noms (`base.NN.ext`), demande le nom
  libre au besoin, affiche la liste à confirmer, renomme sans jamais écraser et met à jour les liens de
  toutes les notes. Un greffon ne choisit ni les fichiers ni les noms (greffons tiers installables en ligne).
- Exemple : `plugins/rename-images.js`. Android, desktop, web.

## Minuteur dans l'éditeur (2026-12-03)

- Résultat `{timer: {title, phases: [{seconds, label}], repeat}}` : l'hôte affiche un minuteur dans
  la barre de l'éditeur (pastille desktop/web, bande sous la barre Android) et on continue à écrire.
  Sans phase = chronomètre ; une phase = compte à rebours ; `repeat` = phases en boucle (pomodoro).
- Un seul minuteur à la fois, gardé en changeant de note (perdu à la fermeture de l'appli). Clic =
  pause/reprise, croix = arrêt. Calculé depuis l'horloge, pas par tics : reste juste après une veille.
- Changement de phase : bip (2 bips, 3 à la fin) et pastille mise en évidence 8 s ; un compte à
  rebours fini reste sur « Terminé 0:00 » jusqu'à la croix.
- Protocole Kotlin `C\n<repeat 0|1>\n<titre>\n<secondes>\t<libellé>...` (`PluginTimer.kt`, identique
  Android/desktop, `parseTimerSpec`) ; web `kind: 'timer'` (`normalizeResult`/`sanitizeResult`,
  `src/plugin-timer.js`). Au plus 100 phases de 100 h.
- Exemples : `plugins/pomodoro.js` (25/5, 50/10, 15/3, pause longue après 4) et `plugins/timer.js`
  (chronomètre, 1 min à 1 h, ou durée sélectionnée : `90` = minutes, `2:30` = m:ss, `1:02:03`, `1h30`,
  `45s`, `10m30s`).
- Vérifié : greffons sous Node et GraalJS (`PluginHostTest`), logique (`PluginTimerTest` JVM, tests web),
  desktop sous Xvfb avec vrais clics (pastille, pause, 5 s jusqu'à « Terminé »), web dans Brave headless
  (bac à sable réel, pause, fin, arrêt). Non vérifié : le son (aucune sortie audio ici), Android sur
  téléphone (compilé et tests JVM seulement), QuickJS.
- Android : pas de notification si l'appli est en arrière-plan ; le bip sonne si le processus vit encore.

## Version et mise à jour (2026-12-03)

- Chaque greffon porte `version: "AAAA-MM-JJ"` (première propriété de `Plugin`), lu par une simple
  regex sur le texte, sans exécuter le script (`PluginVersion` Android/desktop,
  `PluginCatalog.version` web). **Monter la date à chaque changement publié.**
- Liste en ligne : absent = "Installer" ; fichier identique (fins de ligne normalisées) =
  "Installé" ; sinon "Mettre à jour" (confirmation, le fichier local est écrasé), SAUF si les deux
  copies ont une date et que celle en ligne n'est pas plus récente (copie modifiée à la main).
  Sans date d'un côté : la différence de contenu suffit.
- Corbeille dans la boîte de gestion (éditeur et réglages) : retire le fichier et oublie ses
  réglages (désactivé, ordre, couleur).

## Niveau de contrat `api` (2026-12-26)

Un greffon écrit pour un Zettelium plus récent échouait sans explication. Désormais il peut déclarer
`api: N` (nombre écrit littéralement dans le fichier, lu par regex sans exécuter le script, comme `version`). Si
`N` dépasse le niveau connu de l'appli, le greffon n'est PAS exécuté et l'appli demande de mettre Zettelium à
jour ; la liste le signale, et la liste en ligne ne propose ni installation ni mise à jour (la copie locale
qui marche est gardée).

- Niveau actuel des trois ports : **7**. 1 = texte et curseur ; 2 = choix, sélection, langue, `message`,
  `display`, `html` ; 3 = `noteName`, `newNote` ; 4 = `renameImages` ; 5 = `timer` ; 6 = `options` ; 7 = `markup`.
- **À toute extension du contrat** : augmenter la constante dans les trois ports (`PluginApi.CURRENT` Android et
  desktop, `API` dans `src/plugins.js`), compléter cette liste, et mettre `api: N` dans les greffons qui s'en
  servent. Un greffon sans `api` est exécuté comme avant.
- `markup` (8e paramètre d'`action`, niveau 7) : balisage choisi dans les réglages de l'éditeur, `"txt2tags"`,
  `"markdown"` ou `"custom"`. `reference-template.js` s'en sert SANS déclarer `api: 7` : sur un Zettelium plus
  ancien il vaut `undefined` et le modèle txt2tags est inséré, comme avant.
- Enregistrer les options garde celles que la version installée du greffon ne déclare pas (`withOptions`) :
  une mise à jour ne fait perdre aucune valeur saisie. Retirer le greffon les efface toujours.
- Inutile de déclarer 6 ou moins : toute appli qui lit `api` connaît déjà le niveau 6. Les greffons publiés
  n'ont donc pas été modifiés. Les versions de Zettelium déjà distribuées ignorent `api` et ne peuvent pas
  afficher le message.
