// Outil vendeur : génère une clé de licence pour un client donné.
// Usage : node scripts/license/generate-license.js "Nom du client" [YYYY-MM-DD]
//   - Le 2e argument (date d'expiration) est optionnel ; sans lui, la licence est perpétuelle.
const { sign } = require('crypto')
const fs = require('fs')
const path = require('path')

const client = process.argv[2]
const expiresAtArg = process.argv[3]

if (!client) {
  console.error('Usage : node scripts/license/generate-license.js "Nom du client" [YYYY-MM-DD]')
  process.exit(1)
}

const privateKeyPath = path.join(__dirname, '..', '..', 'license-vendor', 'private-key.pem')
if (!fs.existsSync(privateKeyPath)) {
  console.error(
    "Clé privée introuvable (license-vendor/private-key.pem).\n" +
      'Exécute d\'abord : node scripts/license/generate-keypair.js'
  )
  process.exit(1)
}

let expiresAt = null
if (expiresAtArg) {
  const date = new Date(expiresAtArg)
  if (Number.isNaN(date.getTime())) {
    console.error(`Date d'expiration invalide : ${expiresAtArg} (attendu : YYYY-MM-DD)`)
    process.exit(1)
  }
  expiresAt = date.toISOString()
}

const privateKey = fs.readFileSync(privateKeyPath, 'utf-8')

const payload = { client, issuedAt: new Date().toISOString(), expiresAt }
const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url')
const signature = sign(null, Buffer.from(payloadB64), privateKey)
const licenseKey = `${payloadB64}.${signature.toString('base64url')}`

console.log('\nLicence générée pour :', client)
console.log("Expiration :", expiresAt ?? 'aucune (perpétuelle)')
console.log('\nClé de licence à transmettre au client :\n')
console.log(licenseKey)
console.log('')
