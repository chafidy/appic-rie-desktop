import { verify } from 'crypto'
import { PUBLIC_KEY_PEM } from './publicKey'
import { SettingsService } from '../services/SettingsService'

const TRIAL_DAYS = 14

export interface LicensePayload {
  client: string
  issuedAt: string
  expiresAt: string | null
}

export interface LicenseCheckResult {
  valid: boolean
  payload?: LicensePayload
  reason?: string
}

export interface LicenseStatus {
  activated: boolean
  client: string | null
  expiresAt: string | null
  trialActive: boolean
  trialDaysLeft: number
  blocked: boolean
}

export function verifyLicenseKey(key: string): LicenseCheckResult {
  const parts = key.trim().split('.')
  if (parts.length !== 2) return { valid: false, reason: 'Format de clé invalide' }

  const [payloadB64, sigB64] = parts

  let payload: LicensePayload
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'))
  } catch {
    return { valid: false, reason: 'Clé illisible' }
  }

  let signatureOk = false
  try {
    signatureOk = verify(null, Buffer.from(payloadB64), PUBLIC_KEY_PEM, Buffer.from(sigB64, 'base64url'))
  } catch {
    return { valid: false, reason: 'Signature invalide' }
  }
  if (!signatureOk) return { valid: false, reason: 'Signature invalide' }

  if (payload.expiresAt && new Date(payload.expiresAt).getTime() < Date.now()) {
    return { valid: false, reason: 'Licence expirée', payload }
  }

  return { valid: true, payload }
}

export class LicenseService {
  constructor(private settingsService: SettingsService) {}

  getStatus(): LicenseStatus {
    let firstLaunch = this.settingsService.getValue('licence_premier_lancement', '')
    if (!firstLaunch) {
      firstLaunch = new Date().toISOString()
      this.settingsService.update('licence_premier_lancement', firstLaunch)
    }

    const key = this.settingsService.getValue('licence_cle', '')
    const check = key ? verifyLicenseKey(key) : { valid: false }

    const joursEcoules = (Date.now() - new Date(firstLaunch).getTime()) / (1000 * 60 * 60 * 24)
    const trialDaysLeft = Math.max(0, Math.ceil(TRIAL_DAYS - joursEcoules))

    return {
      activated: check.valid,
      client: check.payload?.client ?? null,
      expiresAt: check.payload?.expiresAt ?? null,
      trialActive: !check.valid && trialDaysLeft > 0,
      trialDaysLeft,
      blocked: !check.valid && trialDaysLeft <= 0
    }
  }

  activate(key: string): LicenseStatus {
    const check = verifyLicenseKey(key)
    if (!check.valid) {
      throw new Error(check.reason ?? 'Clé de licence invalide')
    }
    this.settingsService.update('licence_cle', key.trim())
    return this.getStatus()
  }
}
