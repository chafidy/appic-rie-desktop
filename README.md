# Appicérie Caisse

Logiciel de caisse desktop autonome (Electron + React + TypeScript + SQLite), 100% hors-ligne.
Devise : **Ariary malgache (Ar)**. Langue : **Français**.

## Prérequis

- Node.js 20+ et npm

## Démarrage

```bash
npm install       # installe les dépendances + recompile better-sqlite3 pour Electron
npm run dev       # lance l'app en mode développement (hot-reload)
```

## Build de production

```bash
npm run build         # compile main/preload/renderer dans out/
npm run build:win     # + génère l'installeur Windows (.exe) dans dist/
npm run build:mac     # macOS (.dmg)
npm run build:linux   # Linux (.AppImage)
```

## Structure

- `src/main/` — process principal Electron : base SQLite, services métier, handlers IPC
- `src/preload/` — pont sécurisé (contextBridge) entre le renderer et le main
- `src/renderer/` — interface React (pages Caisse, Stock, Catalogue, Rapports, Configuration)
- `src/shared/` — types et noms de canaux IPC partagés entre main et renderer

## Modules

- **Caisse** : recherche produit (scan code-barres ou nom), panier, remises, paiement (espèces/carte/mobile money), ticket, clôture de caisse
- **Stock** : inventaire, entrées, pertes/ajustements, alertes seuil bas, export
- **Catalogue** : CRUD produits, import/export CSV/Excel, recherche
- **Rapports** : tableaux de bord jour/semaine/mois, top produits, marges, historique de clôtures, export comptabilité (CSV)
- **Configuration** : nom/adresse boutique, NIF, TVA, sauvegarde de la base

## Icône de l'application

`resources/icon.svg` est la source vectorielle du logo (chariot + bandes dégradées) ; `resources/icon.png`
(1024x1024, généré à partir du SVG) est utilisé comme icône de fenêtre/taskbar en développement et comme
source pour les icônes `.ico`/`.icns` générées automatiquement par electron-builder au packaging.
Pour régénérer le PNG après une modification du SVG :

```bash
node node_modules/electron/dist/electron.exe scripts/gen-icon.js   # ou électron.exe direct sous Windows
```

## Distribution commerciale

### Installeur Windows (non signé)

`npm run build:win` génère un installeur NSIS non signé dans `dist/`. Windows SmartScreen
affichera "Éditeur inconnu" à l'installation — choix assumé pour l'instant (pas de certificat
de signature de code acheté).

Si tu changes d'avis plus tard : achète un certificat (ex. DigiCert, Sectigo, ~100-400$/an),
puis définis `CSC_LINK`/`CSC_KEY_PASSWORD` avant le build — electron-builder signera
automatiquement, sans modification de code.

### Mises à jour automatiques (electron-updater)

Configuré pour publier via **GitHub Releases** sur
[chafidy/appic-rie-desktop](https://github.com/chafidy/appic-rie-desktop) (`electron-builder.yml`,
clé `publish`). Pour publier une nouvelle version :

1. Génère un token GitHub (Settings → Developer settings → Personal access tokens) avec les
   droits `repo`.
2. Publie :
   ```bash
   GH_TOKEN=ton_token npm run build:win -- --publish always
   ```

L'application vérifie les mises à jour au démarrage puis toutes les 4h (uniquement en
version packagée, jamais en dev). Hors-ligne, la vérification échoue silencieusement — la
caisse reste 100% utilisable sans connexion.

### Licence / anti-copie

Système de licence hors-ligne par clé signée (Ed25519), sans serveur — cohérent avec le
fonctionnement 100% hors-ligne du logiciel.

- **Essai gratuit** : 14 jours à partir du premier lancement, sans restriction.
- **Après l'essai** : l'application est bloquée par un écran d'activation tant qu'aucune
  clé valide n'est saisie.
- **Générer une licence pour un client** :
  ```bash
  node scripts/license/generate-license.js "Nom du client" [YYYY-MM-DD optionnel]
  ```
  Affiche la clé à transmettre au client (à coller dans Configuration → Licence, ou sur
  l'écran d'activation après l'essai).

**Important** : `license-vendor/private-key.pem` contient la clé privée qui permet de
générer des licences valides. Elle est déjà exclue de git (`.gitignore`) — ne la partage
jamais, ne la commite jamais. Si tu la perds, régénère une nouvelle paire de clés
(`node scripts/license/generate-keypair.js`) mais toutes les licences déjà émises avec
l'ancienne clé publique cesseront de fonctionner (il faudra republier l'app avec la
nouvelle clé publique intégrée).

## Note technique (Windows)

Le script `npm run dev` passe par `scripts/run-electron-vite.js`, qui supprime la variable
d'environnement `ELECTRON_RUN_AS_NODE` avant de lancer Electron. Sur certaines machines Windows,
cette variable est définie globalement (par un autre outil) et empêche Electron de démarrer en
mode application graphique — ce script neutralise le problème automatiquement.
