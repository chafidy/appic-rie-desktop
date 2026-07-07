import React, { useState } from 'react'
import type { CartItem } from '@shared/types'
import { formatAriary } from '../lib/format'
import { Button } from './common/Button'

interface PanierProps {
  items: CartItem[]
  subtotal: number
  discount: number
  total: number
  onRemoveItem: (id: string) => void
  onUpdateQty: (id: string, qty: number) => void
  onApplyDiscount: (amount: number, percent: number) => void
}

export const Panier: React.FC<PanierProps> = ({
  items,
  subtotal,
  discount,
  total,
  onRemoveItem,
  onUpdateQty,
  onApplyDiscount
}) => {
  const [showDiscount, setShowDiscount] = useState(false)
  const [discountInput, setDiscountInput] = useState('')
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('percent')

  const submitDiscount = (): void => {
    const value = Number(discountInput) || 0
    if (discountType === 'fixed') onApplyDiscount(value, 0)
    else onApplyDiscount(0, value)
    setShowDiscount(false)
    setDiscountInput('')
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="px-4 py-3 border-b flex items-center justify-between">
        <h2 className="font-bold text-lg">Panier</h2>
        <span className="text-sm text-gray-500">{items.length} article(s)</span>
      </div>

      <div className="flex-1 overflow-y-auto px-4">
        {items.length === 0 && (
          <p className="text-gray-400 text-center mt-8">Le panier est vide</p>
        )}
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between py-3 border-b">
            <div className="flex-1">
              <div className="font-medium">{item.nom}</div>
              <div className="text-xs text-gray-500">
                {formatAriary(item.price)} / {item.unite}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                value={item.qty}
                onChange={(e) => onUpdateQty(item.id, Number(e.target.value))}
                className="w-14 border rounded px-2 py-1 text-center"
              />
              <span className="text-xs text-gray-400 w-10">{item.unite}</span>
              <span className="w-24 text-right font-semibold">{formatAriary(item.total)}</span>
              <button
                onClick={() => onRemoveItem(item.id)}
                className="text-red-500 hover:text-red-700 px-2"
                aria-label="Supprimer"
              >
                &times;
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t px-4 py-3 space-y-1">
        <div className="flex justify-between text-sm text-gray-600">
          <span>Sous-total</span>
          <span>{formatAriary(subtotal)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-sm text-red-600">
            <span>Remise</span>
            <span>-{formatAriary(discount)}</span>
          </div>
        )}
        <div className="flex justify-between text-xl font-bold pt-1">
          <span>Total</span>
          <span>{formatAriary(total)}</span>
        </div>

        {!showDiscount ? (
          <button
            onClick={() => setShowDiscount(true)}
            className="text-sm text-primary-600 hover:underline mt-2"
          >
            + Appliquer une remise
          </button>
        ) : (
          <div className="flex gap-2 mt-2 items-center">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'fixed' | 'percent')}
              className="border rounded px-2 py-1 text-sm"
            >
              <option value="percent">%</option>
              <option value="fixed">Ar</option>
            </select>
            <input
              type="number"
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
              className="border rounded px-2 py-1 w-24 text-sm"
              placeholder="Valeur"
            />
            <Button variant="secondary" className="px-2 py-1 text-sm" onClick={submitDiscount}>
              OK
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
