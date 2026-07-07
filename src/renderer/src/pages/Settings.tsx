import React, { useEffect, useState } from 'react'
import { useSettings } from '../hooks/useSettings'
import { Button } from '../components/common/Button'
import { useToast } from '../hooks/useToast'
import { formatDateTime } from '../lib/format'
import { getErrorMessage } from '../lib/errors'
import type { LicenseStatus, PrinterInfo } from '@shared/types'

interface FieldConfig {
  key: string
  label: string
  type: 'text' | 'select' | 'toggle'
  options?: { value: string; label: string }[]
}

const generalFields: FieldConfig[] = [
  { key: 'nom_boutique', label: 'Nom de la boutique', type: 'text' },
  { key: 'adresse_boutique', label: 'Adresse', type: 'text' },
  { key: 'numero_nif', label: 'Numéro NIF', type: 'text' },
  { key: 'tva_standard', label: 'TVA standard (%)', type: 'text' },
  { key: 'tva_reduite', label: 'TVA réduite (%)', type: 'text' },
  {
    key: 'format_ticket',
    label: 'Format de ticket',
    type: 'select',
    options: [
      { value: 'thermal', label: 'Thermique (80mm)' },
      { value: 'A4', label: 'A4' }
    ]
  }
]

const backupFrequenceOptions = [
  { value: 'quotidien', label: 'Quotidienne' },
  { value: 'hebdomadaire', label: 'Hebdomadaire' }
]

interface SettingsProps {
  onLicenseChange?: () => void
}

export const Settings: React.FC<SettingsProps> = ({ onLicenseChange }) => {
  const { settings, load, update, get } = useSettings()
  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [printers, setPrinters] = useState<PrinterInfo[]>([])
  const [backupBusy, setBackupBusy] = useState(false)
  const [license, setLicense] = useState<LicenseStatus | null>(null)
  const [licenseKeyInput, setLicenseKeyInput] = useState('')
  const [licenseError, setLicenseError] = useState<string | null>(null)
  const [licenseBusy, setLicenseBusy] = useState(false)

  const managedKeys = [
    ...generalFields.map((f) => f.key),
    'imprimante_nom',
    'recu_virtuel',
    'backup_auto_active',
    'backup_dossier',
    'backup_frequence'
  ]

  const loadLicense = (): void => {
    window.api.settings.getLicenseStatus().then(setLicense)
  }

  useEffect(() => {
    load()
    window.api.settings.getPrinters().then(setPrinters).catch(() => setPrinters([]))
    loadLicense()
  }, [])

  useEffect(() => {
    const initial: Record<string, string> = {}
    for (const key of managedKeys) initial[key] = get(key)
    setValues(initial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings])

  const handleSave = async (): Promise<void> => {
    setSaving(true)
    try {
      for (const key of managedKeys) {
        if (values[key] !== get(key)) {
          await update(key, values[key] ?? '')
        }
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      toast.error(err)
    } finally {
      setSaving(false)
    }
  }

  const handleExportBackup = async (): Promise<void> => {
    try {
      const result = await window.api.settings.exportBackup()
      if (result.success) toast.success('Sauvegarde exportée avec succès')
    } catch (err) {
      toast.error(err)
    }
  }

  const handlePickBackupFolder = async (): Promise<void> => {
    const folder = await window.api.settings.pickFolder()
    if (folder) setValues((v) => ({ ...v, backup_dossier: folder }))
  }

  const handleRunBackupNow = async (): Promise<void> => {
    setBackupBusy(true)
    try {
      if (values.backup_dossier !== get('backup_dossier')) {
        await update('backup_dossier', values.backup_dossier ?? '')
      }
      await window.api.settings.runAutoBackupNow()
      toast.success('Sauvegarde effectuée')
      await load()
    } catch (err) {
      toast.error(err)
    } finally {
      setBackupBusy(false)
    }
  }

  const handleRestore = async (): Promise<void> => {
    try {
      const result = await window.api.settings.restoreBackup()
      if (!result.success && !result.cancelled) {
        toast.push('error', 'La restauration a échoué')
      }
      // Si succès : l'application redémarre d'elle-même côté main process.
    } catch (err) {
      toast.error(err)
    }
  }

  const handleActivateLicense = async (): Promise<void> => {
    setLicenseError(null)
    if (!licenseKeyInput.trim()) {
      setLicenseError('Veuillez saisir une clé de licence')
      return
    }
    setLicenseBusy(true)
    try {
      await window.api.settings.activateLicense(licenseKeyInput.trim())
      setLicenseKeyInput('')
      toast.success('Licence activée')
      loadLicense()
      onLicenseChange?.()
    } catch (err) {
      setLicenseError(getErrorMessage(err))
    } finally {
      setLicenseBusy(false)
    }
  }

  const renderField = (field: FieldConfig): React.ReactNode => {
    if (field.type === 'select') {
      return (
        <select
          value={values[field.key] ?? ''}
          onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
          className="w-full border rounded px-3 py-2"
        >
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )
    }
    return (
      <input
        value={values[field.key] ?? ''}
        onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
        className="w-full border rounded px-3 py-2"
      />
    )
  }

  const derniereBackup = get('backup_derniere_date', '')

  return (
    <div className="p-6 h-full overflow-y-auto max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Configuration</h1>

      <div className="bg-white rounded-lg border p-6 space-y-4">
        <div className="text-sm text-gray-500 mb-2">
          Devise utilisée : <span className="font-semibold">Ariary (Ar)</span>
        </div>
        {generalFields.map((f) => (
          <div key={f.key}>
            <label className="block text-sm font-medium mb-1">{f.label}</label>
            {renderField(f)}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg border p-6 mt-6 space-y-4">
        <h2 className="font-bold">Imprimante</h2>
        <div>
          <label className="block text-sm font-medium mb-1">Imprimante thermique</label>
          <select
            value={values.imprimante_nom ?? ''}
            onChange={(e) => setValues({ ...values, imprimante_nom: e.target.value })}
            className="w-full border rounded px-3 py-2"
          >
            <option value="">Aucune (reçu virtuel)</option>
            {printers.map((p) => (
              <option key={p.name} value={p.name}>
                {p.displayName} {p.isDefault ? '(par défaut)' : ''}
              </option>
            ))}
          </select>
          {printers.length === 0 && (
            <p className="text-xs text-gray-400 mt-1">
              Aucune imprimante détectée sur ce poste — le reçu virtuel sera utilisé.
            </p>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={(values.recu_virtuel ?? '1') === '1'}
            onChange={(e) =>
              setValues({ ...values, recu_virtuel: e.target.checked ? '1' : '0' })
            }
          />
          Toujours utiliser le reçu virtuel (pas d'impression physique)
        </label>
        <p className="text-xs text-gray-400">
          Si aucune imprimante n'est disponible ou que cette case est cochée, le bouton "Imprimer"
          ouvre la boîte de dialogue d'impression système (ou export PDF) au lieu d'imprimer
          directement sur le ticket thermique.
        </p>
      </div>

      <div className="flex items-center gap-3 mt-4">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
        {saved && <span className="text-green-600 text-sm">Paramètres enregistrés</span>}
      </div>

      <div className="bg-white rounded-lg border p-6 mt-6 space-y-4">
        <h2 className="font-bold">Sauvegarde</h2>

        <div>
          <p className="text-sm text-gray-500 mb-2">
            Export manuel de la base de données (fichier .sqlite3) vers un support externe.
          </p>
          <Button variant="secondary" onClick={handleExportBackup}>
            Exporter une sauvegarde
          </Button>
        </div>

        <hr />

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={(values.backup_auto_active ?? '0') === '1'}
            onChange={(e) =>
              setValues({ ...values, backup_auto_active: e.target.checked ? '1' : '0' })
            }
          />
          Activer la sauvegarde automatique
        </label>

        <div>
          <label className="block text-sm font-medium mb-1">Dossier de destination</label>
          <div className="flex gap-2">
            <input
              value={values.backup_dossier ?? ''}
              readOnly
              placeholder="Aucun dossier sélectionné"
              className="w-full border rounded px-3 py-2 bg-gray-50 text-gray-600"
            />
            <Button variant="secondary" onClick={handlePickBackupFolder} className="whitespace-nowrap">
              Choisir…
            </Button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Fréquence</label>
          <select
            value={values.backup_frequence ?? 'quotidien'}
            onChange={(e) => setValues({ ...values, backup_frequence: e.target.value })}
            className="w-full border rounded px-3 py-2"
          >
            {backupFrequenceOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-gray-400">
          Dernière sauvegarde automatique :{' '}
          {derniereBackup ? formatDateTime(derniereBackup) : 'jamais'}
        </p>

        <div className="flex gap-3">
          <Button variant="secondary" onClick={handleRunBackupNow} disabled={backupBusy}>
            {backupBusy ? 'Sauvegarde…' : 'Sauvegarder maintenant'}
          </Button>
          <Button variant="danger" onClick={handleRestore}>
            Restaurer une sauvegarde…
          </Button>
        </div>
        <p className="text-xs text-gray-400">
          La restauration remplace toutes les données actuelles et redémarre l'application.
        </p>
      </div>

      <div className="bg-white rounded-lg border p-6 mt-6 space-y-4">
        <h2 className="font-bold">Licence</h2>

        {license?.activated && (
          <p className="text-sm text-green-700 bg-green-50 rounded px-3 py-2">
            Licence activée{license.client ? ` pour "${license.client}"` : ''}.
            {license.expiresAt && ` Expire le ${formatDateTime(license.expiresAt)}.`}
          </p>
        )}
        {license && !license.activated && license.trialActive && (
          <p className="text-sm text-amber-700 bg-amber-50 rounded px-3 py-2">
            Version d'essai — {license.trialDaysLeft} jour{license.trialDaysLeft > 1 ? 's' : ''}{' '}
            restant{license.trialDaysLeft > 1 ? 's' : ''}.
          </p>
        )}
        {license?.blocked && (
          <p className="text-sm text-red-700 bg-red-50 rounded px-3 py-2">
            Période d'essai terminée. Une clé de licence est requise.
          </p>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Clé de licence</label>
          <textarea
            value={licenseKeyInput}
            onChange={(e) => setLicenseKeyInput(e.target.value)}
            placeholder="Collez votre clé de licence pour l'activer ou la remplacer"
            rows={3}
            className="w-full border rounded px-3 py-2 font-mono text-xs"
          />
        </div>

        {licenseError && <p className="text-red-600 text-sm">{licenseError}</p>}

        <Button onClick={handleActivateLicense} disabled={licenseBusy}>
          {licenseBusy ? 'Vérification…' : 'Activer'}
        </Button>
      </div>
    </div>
  )
}
