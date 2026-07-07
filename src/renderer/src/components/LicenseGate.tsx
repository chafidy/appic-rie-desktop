import React, { useState } from 'react'
import { Button } from './common/Button'
import { getErrorMessage } from '../lib/errors'

interface LicenseGateProps {
  onActivated: () => void
}

export const LicenseGate: React.FC<LicenseGateProps> = ({ onActivated }) => {
  const [key, setKey] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleActivate = async (): Promise<void> => {
    setError(null)
    if (!key.trim()) {
      setError('Veuillez saisir une clé de licence')
      return
    }
    setSubmitting(true)
    try {
      await window.api.settings.activateLicense(key.trim())
      onActivated()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-8 text-center">
        <h1 className="text-xl font-bold mb-2">Période d'essai terminée</h1>
        <p className="text-sm text-gray-500 mb-6">
          Votre période d'essai de 14 jours est arrivée à son terme. Saisissez votre clé de
          licence pour continuer à utiliser Appicérie Caisse.
        </p>

        <textarea
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="Collez votre clé de licence ici"
          rows={4}
          className="w-full border rounded px-3 py-2 font-mono text-xs text-left mb-3"
          autoFocus
        />

        {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

        <Button className="w-full" onClick={handleActivate} disabled={submitting}>
          {submitting ? 'Vérification…' : 'Activer'}
        </Button>

        <p className="text-xs text-gray-400 mt-4">
          Pas encore de licence ? Contactez votre revendeur pour en obtenir une.
        </p>
      </div>
    </div>
  )
}
