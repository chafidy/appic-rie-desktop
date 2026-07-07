// Outil vendeur (à exécuter UNE FOIS, sur la machine du vendeur uniquement).
// Génère la paire de clés Ed25519 utilisée pour signer les licences :
//   - license-vendor/private-key.pem  → SECRET, ne jamais distribuer ni committer
//   - src/main/license/publicKey.ts   → embarquée dans l'app, sert uniquement à vérifier
const { generateKeyPairSync } = require('crypto')
const fs = require('fs')
const path = require('path')

const vendorDir = path.join(__dirname, '..', '..', 'license-vendor')
const publicKeyFile = path.join(__dirname, '..', '..', 'src', 'main', 'license', 'publicKey.ts')

if (fs.existsSync(path.join(vendorDir, 'private-key.pem'))) {
  console.error(
    'Une clé privée existe déjà dans license-vendor/private-key.pem.\n' +
      'La régénérer invaliderait toutes les licences déjà distribuées. Abandon.'
  )
  process.exit(1)
}

fs.mkdirSync(vendorDir, { recursive: true })

const { publicKey, privateKey } = generateKeyPairSync('ed25519')
const publicPem = publicKey.export({ type: 'spki', format: 'pem' })
const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' })

fs.writeFileSync(path.join(vendorDir, 'private-key.pem'), privatePem, { mode: 0o600 })

fs.writeFileSync(
  publicKeyFile,
  `// Clé publique de vérification des licences (générée par scripts/license/generate-keypair.js).
// Sans danger à distribuer : elle ne permet QUE de vérifier une licence, pas d'en créer.
export const PUBLIC_KEY_PEM = \`${publicPem.trim()}\`
`
)

console.log('Paire de clés générée avec succès.')
console.log('  - Clé privée (SECRÈTE) : license-vendor/private-key.pem')
console.log('  - Clé publique embarquée : src/main/license/publicKey.ts')
console.log('\nIMPORTANT : license-vendor/ ne doit jamais être commité ni distribué avec le logiciel.')
