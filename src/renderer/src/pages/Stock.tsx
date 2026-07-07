import React, { useEffect, useState } from 'react'
import { useStock } from '../hooks/useStock'
import { Table, type Column } from '../components/common/Table'
import { Button } from '../components/common/Button'
import { Modal } from '../components/common/Modal'
import { AlertTriangleIcon } from '../components/common/Icons'
import { formatAriary } from '../lib/format'
import type { Product } from '@shared/types'
import { useToast } from '../hooks/useToast'
import { getErrorMessage } from '../lib/errors'

type ModalKind = 'entree' | 'perte' | null

export const Stock: React.FC = () => {
  const { inventory, lowStock, loadInventory, loadLowStock, recordInbound, recordLoss } =
    useStock()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [modalKind, setModalKind] = useState<ModalKind>(null)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [qty, setQty] = useState('')
  const [reason, setReason] = useState<'perte' | 'casse' | 'ajustement'>('perte')
  const [notes, setNotes] = useState('')
  const [modalError, setModalError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [onlyAlerts, setOnlyAlerts] = useState(false)

  useEffect(() => {
    loadInventory()
    loadLowStock()
  }, [])

  const filtered = (onlyAlerts ? lowStock : inventory).filter((p) =>
    p.nom.toLowerCase().includes(search.toLowerCase())
  )

  const openModal = (kind: ModalKind, product: Product): void => {
    setModalKind(kind)
    setSelectedProduct(product)
    setQty('')
    setNotes('')
    setModalError(null)
  }

  const submit = async (): Promise<void> => {
    if (!selectedProduct) return
    setModalError(null)

    const value = Number(qty)
    if (!qty.trim() || Number.isNaN(value) || value <= 0) {
      setModalError('La quantité doit être un nombre supérieur à 0')
      return
    }

    setSubmitting(true)
    try {
      if (modalKind === 'entree') {
        await recordInbound(selectedProduct.id, value, notes)
        toast.success('Entrée de stock enregistrée')
      } else if (modalKind === 'perte') {
        await recordLoss(selectedProduct.id, value, reason, notes)
        toast.success('Mouvement de stock enregistré')
      }
      setModalKind(null)
      setSelectedProduct(null)
    } catch (err) {
      setModalError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const columns: Column<Product>[] = [
    { header: 'Produit', accessor: (p) => p.nom },
    { header: 'Catégorie', accessor: (p) => p.categorie ?? '—' },
    {
      header: 'Quantité',
      align: 'right',
      accessor: (p) => (
        <span
          className={
            p.qty_on_hand <= p.seuil_alerte_stock
              ? 'text-red-600 font-semibold inline-flex items-center gap-1 justify-end'
              : ''
          }
        >
          {p.qty_on_hand} {p.unite}
          {p.qty_on_hand <= p.seuil_alerte_stock && <AlertTriangleIcon className="w-3.5 h-3.5" />}
        </span>
      )
    },
    { header: 'Seuil alerte', align: 'right', accessor: (p) => p.seuil_alerte_stock },
    { header: 'Prix TTC', align: 'right', accessor: (p) => formatAriary(p.prix_ttc) },
    {
      header: 'Actions',
      align: 'right',
      accessor: (p) => (
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" className="text-xs px-2 py-1" onClick={() => openModal('entree', p)}>
            + Entrée
          </Button>
          <Button variant="danger" className="text-xs px-2 py-1" onClick={() => openModal('perte', p)}>
            - Perte
          </Button>
        </div>
      )
    }
  ]

  const exportInventory = async (): Promise<void> => {
    try {
      await window.api.stock.exportInventory('csv')
    } catch (err) {
      toast.error(err)
    }
  }

  return (
    <div className="p-6 h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Inventaire</h1>
        <Button variant="secondary" onClick={exportInventory}>
          Exporter l'inventaire
        </Button>
      </div>

      <div className="flex gap-3 mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un produit…"
          className="border rounded-lg px-3 py-2 flex-1"
        />
        <Button
          variant={onlyAlerts ? 'primary' : 'secondary'}
          onClick={() => setOnlyAlerts((v) => !v)}
        >
          Alertes ({lowStock.length})
        </Button>
      </div>

      <div className="bg-white rounded-lg border">
        <Table columns={columns} data={filtered} keyExtractor={(p) => p.id} />
      </div>

      {modalKind && selectedProduct && (
        <Modal
          title={modalKind === 'entree' ? 'Entrée de stock' : 'Perte / Ajustement'}
          onClose={() => setModalKind(null)}
        >
          <p className="mb-3 text-sm text-gray-600">
            Produit : <span className="font-medium">{selectedProduct.nom}</span> (stock actuel :{' '}
            {selectedProduct.qty_on_hand})
          </p>

          {modalKind === 'perte' && (
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Motif</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as typeof reason)}
                className="w-full border rounded px-3 py-2"
              >
                <option value="perte">Perte</option>
                <option value="casse">Casse</option>
                <option value="ajustement">Ajustement</option>
              </select>
            </div>
          )}

          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">
              Quantité ({selectedProduct.unite})
            </label>
            <input
              type="number"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full border rounded px-3 py-2"
              autoFocus
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Notes (optionnel)</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full border rounded px-3 py-2"
            />
          </div>

          {modalError && <p className="text-red-600 text-sm mb-3">{modalError}</p>}

          <div className="flex gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setModalKind(null)}
              disabled={submitting}
            >
              Annuler
            </Button>
            <Button className="flex-1" onClick={submit} disabled={submitting}>
              {submitting ? 'Validation…' : 'Valider'}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
