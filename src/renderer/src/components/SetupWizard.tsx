import React, { useEffect, useState } from 'react'
import type { PrinterInfo } from '@shared/types'
import { Button } from './common/Button'
import { getErrorMessage } from '../lib/errors'

interface SetupWizardProps {
  onComplete: () => void
}

export const SetupWizard: React.FC<SetupWizardProps> = ({ onComplete }) => {
  const [nomBoutique, setNomBoutique] = useState('')
  const [adresse, setAdresse] = useState('')
  const [nif, setNif] = useState('')
  const [tvaStandard, setTvaStandard] = useState('20')
  const [tvaReduite, setTvaReduite] = useState('5')
  const [printers, setPrinters] = useState<PrinterInfo[]>([])
  const [imprimanteNom, setImprimanteNom] = useState('')
  const [recuVirtuel, setRecuVirtuel] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    window.api.settings.getPrinters().then(setPrinters).catch(() => setPrinters([]))
  }, [])

  const handleSubmit = async (): Promise<void> => {
    setError(null)
    if (!nomBoutique.trim()) {
      setError('Le nom de la boutique est requis')
      return
    }

    setSubmitting(true)
    try {
      await window.api.settings.completeSetup({
        nom_boutique: nomBoutique.trim(),
        adresse_boutique: adresse.trim(),
        numero_nif: nif.trim(),
        tva_standard: tvaStandard.trim() || '0',
        tva_reduite: tvaReduite.trim() || '0',
        imprimante_nom: imprimanteNom,
        recu_virtuel: recuVirtuel
      })
      onComplete()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gray-50 overflow-y-auto py-8">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-lg p-8">
        <h1 className="text-2xl font-bold mb-1">Bienvenue dans Appicérie Caisse</h1>
        <p className="text-sm text-gray-500 mb-6">
          Quelques informations avant de commencer. Vous pourrez les modifier plus tard dans
          Configuration.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nom de la boutique *</label>
            <input
              value={nomBoutique}
              onChange={(e) => setNomBoutique(e.target.value)}
              className="w-full border rounded px-3 py-2"
              autoFocus
              placeholder="Ma Boutique"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Adresse</label>
            <input
              value={adresse}
              onChange={(e) => setAdresse(e.target.value)}
              className="w-full border rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Numéro NIF</label>
            <input
              value={nif}
              onChange={(e) => setNif(e.target.value)}
              className="w-full border rounded px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">TVA standard (%)</label>
              <input
                value={tvaStandard}
                onChange={(e) => setTvaStandard(e.target.value)}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">TVA réduite (%)</label>
              <input
                value={tvaReduite}
                onChange={(e) => setTvaReduite(e.target.value)}
                className="w-full border rounded px-3 py-2"
              />
            </div>
          </div>

          <hr />

          <div>
            <label className="block text-sm font-medium mb-1">Imprimante thermique</label>
            <select
              value={imprimanteNom}
              onChange={(e) => setImprimanteNom(e.target.value)}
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
                Aucune imprimante détectée pour le moment — le reçu virtuel sera utilisé. Vous
                pourrez brancher une imprimante et la sélectionner plus tard.
              </p>
            )}
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={recuVirtuel}
              onChange={(e) => setRecuVirtuel(e.target.checked)}
            />
            Toujours utiliser le reçu virtuel (pas d'impression physique)
          </label>
        </div>

        {error && <p className="text-red-600 text-sm mt-4">{error}</p>}

        <Button className="w-full mt-6" onClick={handleSubmit} disabled={submitting}>
          {submitting ? 'Configuration…' : 'Commencer à utiliser la caisse'}
        </Button>
      </div>
    </div>
  )
}
