// Certains environnements Windows définissent ELECTRON_RUN_AS_NODE=1 au niveau
// utilisateur (utilisé par d'autres outils), ce qui empêche Electron de démarrer
// en mode application (il se comporte alors comme un simple interpréteur Node).
// On supprime la variable avant de lancer electron-vite pour garantir un vrai
// lancement GUI, quel que soit l'environnement de la machine.
delete process.env.ELECTRON_RUN_AS_NODE

const { spawnSync } = require('child_process')
const path = require('path')

const command = process.argv[2]
const bin = path.join(__dirname, '..', 'node_modules', 'electron-vite', 'bin', 'electron-vite.js')

const result = spawnSync(process.execPath, [bin, command], { stdio: 'inherit', env: process.env })
process.exit(result.status ?? 1)
