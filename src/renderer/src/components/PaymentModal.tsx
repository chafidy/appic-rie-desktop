import React, { useState } from 'react'
import type { PaymentMethod } from '@shared/types'
import { formatAriary } from '../lib/format'
import { Modal } from './common/Modal'
import { Button } from './common/Button'
import { getErrorMessage } from '../lib/errors'

interface PaymentModalProps {
  amount: number
  onConfirm: (method: PaymentMethod, amountReceived?: number) => Promise<void>
  onCancel: () => void
}

const methods: { value: PaymentMethod; label: string }[] = [
  { value: 'espèces', label: 'Espèces' },
  { value: 'carte', label: 'Carte' },
  { value: 'mobile', label: 'Mobile Money' }
]

export const PaymentModal: React.FC<PaymentModalProps> = ({ amount, onConfirm, onCancel }) => {
  const [method, setMethod] = useState<PaymentMethod>('espèces')
  const [received, setReceived] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const receivedAmount = Number(received) || 0
  const monnaie = receivedAmount - amount

  const handleConfirm = async (): Promise<void> => {
    setError(null)
    if (method === 'espèces' && receivedAmount < amount) {
      setError('Le montant reçu est inférieur au total à payer')
      return
    }
    setLoading(true)
    try {
      await onConfirm(method, method === 'espèces' ? receivedAmount : undefined)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title="Paiement" onClose={onCancel}>
      <div className="text-center mb-6">
        <div className="text-sm text-gray-500">Montant à payer</div>
        <div className="text-3xl font-bold">{formatAriary(amount)}</div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        {methods.map((m) => (
          <button
            key={m.value}
            onClick={() => setMethod(m.value)}
            className={`py-3 rounded-lg border font-medium ${
              method === m.value
                ? 'border-primary-600 bg-primary-50 text-primary-700'
                : 'border-gray-200 hover:bg-gray-50'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {method === 'espèces' && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Montant reçu</label>
          <input
            type="number"
            autoFocus
            value={received}
            onChange={(e) => setReceived(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-lg"
            placeholder="0"
          />
          {receivedAmount > 0 && (
            <div className="mt-2 text-right text-sm">
              Monnaie à rendre :{' '}
              <span className={`font-semibold ${monnaie < 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatAriary(Math.max(0, monnaie))}
              </span>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      <div className="flex gap-3">
        <Button variant="secondary" className="flex-1" onClick={onCancel} disabled={loading}>
          Annuler
        </Button>
        <Button className="flex-1" onClick={handleConfirm} disabled={loading}>
          {loading ? 'Traitement…' : 'Valider'}
        </Button>
      </div>
    </Modal>
  )
}
