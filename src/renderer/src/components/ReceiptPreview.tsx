import React, { useState } from 'react'
import type { Receipt } from '../hooks/useSales'
import { formatAriary, formatDateTime } from '../lib/format'
import { Modal } from './common/Modal'
import { Button } from './common/Button'
import { useToast } from '../hooks/useToast'

interface ReceiptPreviewProps {
  receipt: Receipt
  boutiqueName: string
  boutiqueAdresse: string
  onClose: () => void
}

export const ReceiptPreview: React.FC<ReceiptPreviewProps> = ({
  receipt,
  boutiqueName,
  boutiqueAdresse,
  onClose
}) => {
  const toast = useToast()
  const [printing, setPrinting] = useState(false)

  const handlePrint = async (): Promise<void> => {
    setPrinting(true)
    try {
      const result = await window.api.sales.printReceipt()
      if (result.success) {
        if (result.method === 'thermal') toast.success('Ticket envoyé à l\'imprimante')
      } else {
        toast.push('error', result.error)
      }
    } catch (err) {
      toast.error(err)
    } finally {
      setPrinting(false)
    }
  }

  return (
    <Modal title={`Ticket n°${receipt.numero_ticket}`} onClose={onClose}>
      <div id="receipt-content" className="font-mono text-sm space-y-2">
        <div className="text-center mb-2">
          <div className="font-bold text-base">{boutiqueName}</div>
          {boutiqueAdresse && <div className="text-xs">{boutiqueAdresse}</div>}
          <div className="text-xs">{formatDateTime(receipt.date)}</div>
          <div className="text-xs">Ticket n°{receipt.numero_ticket}</div>
        </div>
        <hr className="border-dashed" />
        {receipt.items.map((item) => (
          <div key={item.id} className="flex justify-between">
            <span>
              {item.qty} {item.unite} x {item.nom}
            </span>
            <span>{formatAriary(item.total)}</span>
          </div>
        ))}
        <hr className="border-dashed" />
        <div className="flex justify-between">
          <span>Sous-total</span>
          <span>{formatAriary(receipt.subtotal)}</span>
        </div>
        {receipt.discount > 0 && (
          <div className="flex justify-between">
            <span>Remise</span>
            <span>-{formatAriary(receipt.discount)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-base">
          <span>Total</span>
          <span>{formatAriary(receipt.total)}</span>
        </div>
        <hr className="border-dashed" />
        <div className="flex justify-between">
          <span>Paiement</span>
          <span className="capitalize">{receipt.method}</span>
        </div>
        {receipt.amountReceived !== undefined && (
          <>
            <div className="flex justify-between">
              <span>Reçu</span>
              <span>{formatAriary(receipt.amountReceived)}</span>
            </div>
            <div className="flex justify-between">
              <span>Monnaie</span>
              <span>{formatAriary(receipt.monnaie)}</span>
            </div>
          </>
        )}
        <hr className="border-dashed" />
        <div className="text-center text-xs pt-2">Merci de votre visite !</div>
      </div>

      <div className="flex gap-3 mt-6">
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          Fermer
        </Button>
        <Button className="flex-1" onClick={handlePrint} disabled={printing}>
          {printing ? 'Impression…' : 'Imprimer'}
        </Button>
      </div>
    </Modal>
  )
}
