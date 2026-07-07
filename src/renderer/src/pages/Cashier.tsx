import React, { useEffect, useState } from 'react'
import { useSales } from '../hooks/useSales'
import { useSettings } from '../hooks/useSettings'
import { ProductSearch } from '../components/ProductSearch'
import { Panier } from '../components/Panier'
import { PaymentModal } from '../components/PaymentModal'
import { ReceiptPreview } from '../components/ReceiptPreview'
import type { PaymentMethod, Product } from '@shared/types'

export const Cashier: React.FC = () => {
  const { cart, addItem, removeItem, updateQty, applyDiscount, checkout, lastReceipt, subtotal, discountValue, total } =
    useSales()
  const { get: getSetting, load: loadSettings, settings } = useSettings()
  const [showPayment, setShowPayment] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)

  useEffect(() => {
    if (settings.length === 0) loadSettings()
  }, [])

  const handleSelect = (product: Product): void => {
    if (product.qty_on_hand <= 0) return
    addItem(product, 1)
  }

  const handleConfirm = async (method: PaymentMethod, amountReceived?: number): Promise<void> => {
    await checkout(method, amountReceived)
    setShowPayment(false)
    setShowReceipt(true)
  }

  return (
    <div className="flex h-full bg-gray-50">
      <div className="flex-1 p-6 overflow-y-auto">
        <h1 className="text-2xl font-bold mb-4">Ajouter des articles</h1>
        <ProductSearch onSelect={handleSelect} />
        <p className="text-sm text-gray-400 mt-3">
          Astuce : scannez un code-barres ou tapez le nom du produit, puis Entrée.
        </p>
      </div>

      <div className="w-[420px] flex flex-col border-l bg-white">
        <Panier
          items={cart}
          subtotal={subtotal()}
          discount={discountValue()}
          total={total()}
          onRemoveItem={removeItem}
          onUpdateQty={updateQty}
          onApplyDiscount={applyDiscount}
        />

        <div className="p-4 border-t">
          <button
            onClick={() => setShowPayment(true)}
            disabled={cart.length === 0}
            className="w-full bg-primary-600 text-white py-3 rounded-lg font-bold text-lg disabled:bg-gray-300"
          >
            Payer
          </button>
        </div>
      </div>

      {showPayment && (
        <PaymentModal
          amount={total()}
          onConfirm={handleConfirm}
          onCancel={() => setShowPayment(false)}
        />
      )}

      {showReceipt && lastReceipt && (
        <ReceiptPreview
          receipt={lastReceipt}
          boutiqueName={getSetting('nom_boutique', 'Ma Boutique')}
          boutiqueAdresse={getSetting('adresse_boutique', '')}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </div>
  )
}
