import React, { useEffect, useState } from 'react'
import { useCatalog } from '../hooks/useCatalog'
import { Table, type Column } from '../components/common/Table'
import { Button } from '../components/common/Button'
import { Modal } from '../components/common/Modal'
import { formatAriary } from '../lib/format'
import type { Product } from '@shared/types'
import { UNITES_MESURE } from '@shared/types'
import type { CreateProductInput } from '../types/catalog'
import { useToast } from '../hooks/useToast'
import { getErrorMessage } from '../lib/errors'

const emptyForm: CreateProductInput = {
  barcode: '',
  nom: '',
  categorie: '',
  prix_ht: 0,
  prix_ttc: 0,
  cout_unitaire: 0,
  unite: 'pièce',
  qty_on_hand: 0,
  seuil_alerte_stock: 5
}

export const Catalog: React.FC = () => {
  const { products, search, createProduct, updateProduct, deleteProduct } = useCatalog()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<CreateProductInput>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [importResult, setImportResult] = useState<{ inserted: number; errors: string[] } | null>(
    null
  )

  useEffect(() => {
    search('')
  }, [])

  useEffect(() => {
    const timeout = setTimeout(() => search(query), 200)
    return () => clearTimeout(timeout)
  }, [query])

  const openCreate = (): void => {
    setEditingId(null)
    setForm(emptyForm)
    setFormError(null)
    setShowForm(true)
  }

  const openEdit = (product: Product): void => {
    setEditingId(product.id)
    setForm({
      barcode: product.barcode ?? '',
      nom: product.nom,
      categorie: product.categorie ?? '',
      prix_ht: product.prix_ht,
      prix_ttc: product.prix_ttc,
      cout_unitaire: product.cout_unitaire ?? 0,
      unite: product.unite,
      qty_on_hand: product.qty_on_hand,
      seuil_alerte_stock: product.seuil_alerte_stock
    })
    setFormError(null)
    setShowForm(true)
  }

  const submitForm = async (): Promise<void> => {
    setFormError(null)
    if (!form.nom.trim()) {
      setFormError('Le nom du produit est requis')
      return
    }
    if (!form.prix_ttc || form.prix_ttc <= 0) {
      setFormError('Le prix TTC doit être supérieur à 0')
      return
    }

    setSubmitting(true)
    try {
      if (editingId) {
        await updateProduct(editingId, form)
        toast.success('Produit modifié')
      } else {
        await createProduct(form)
        toast.success('Produit créé')
      }
      setShowForm(false)
    } catch (err) {
      setFormError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (product: Product): Promise<void> => {
    if (!confirm(`Supprimer "${product.nom}" du catalogue ?`)) return
    try {
      await deleteProduct(product.id)
      toast.success('Produit supprimé')
    } catch (err) {
      toast.error(err)
    }
  }

  const handleImport = async (): Promise<void> => {
    try {
      const result = await window.api.catalog.importFromFile()
      setImportResult(result)
      await search(query)
    } catch (err) {
      toast.error(err)
    }
  }

  const handleExport = async (): Promise<void> => {
    try {
      await window.api.catalog.export('xlsx')
    } catch (err) {
      toast.error(err)
    }
  }

  const columns: Column<Product>[] = [
    { header: 'Code-barres', accessor: (p) => p.barcode ?? '—' },
    { header: 'Nom', accessor: (p) => p.nom },
    { header: 'Catégorie', accessor: (p) => p.categorie ?? '—' },
    { header: 'Unité', accessor: (p) => p.unite },
    { header: 'Prix TTC', align: 'right', accessor: (p) => formatAriary(p.prix_ttc) },
    { header: 'Marge %', align: 'right', accessor: (p) => `${p.marge_percent.toFixed(1)}%` },
    { header: 'Stock', align: 'right', accessor: (p) => p.qty_on_hand },
    {
      header: 'Actions',
      align: 'right',
      accessor: (p) => (
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" className="text-xs px-2 py-1" onClick={() => openEdit(p)}>
            Modifier
          </Button>
          <Button variant="danger" className="text-xs px-2 py-1" onClick={() => handleDelete(p)}>
            Supprimer
          </Button>
        </div>
      )
    }
  ]

  return (
    <div className="p-6 h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Catalogue</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handleImport}>
            Importer CSV/Excel
          </Button>
          <Button variant="secondary" onClick={handleExport}>
            Exporter
          </Button>
          <Button onClick={openCreate}>+ Produit</Button>
        </div>
      </div>

      {importResult && (
        <div className="mb-4 p-3 rounded bg-blue-50 text-sm text-blue-800">
          {importResult.inserted} produit(s) importé(s).
          {importResult.errors.length > 0 && (
            <ul className="list-disc pl-5 mt-1 text-red-600">
              {importResult.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rechercher par nom, code-barres, catégorie…"
        className="border rounded-lg px-3 py-2 w-full mb-4"
      />

      <div className="bg-white rounded-lg border">
        <Table columns={columns} data={products} keyExtractor={(p) => p.id} />
      </div>

      {showForm && (
        <Modal title={editingId ? 'Modifier le produit' : 'Nouveau produit'} onClose={() => setShowForm(false)}>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Nom *</label>
              <input
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                className="w-full border rounded px-3 py-2"
                autoFocus
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Code-barres</label>
                <input
                  value={form.barcode ?? ''}
                  onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Catégorie</label>
                <input
                  value={form.categorie ?? ''}
                  onChange={(e) => setForm({ ...form, categorie: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Unité de mesure</label>
              <select
                value={form.unite ?? 'pièce'}
                onChange={(e) => setForm({ ...form, unite: e.target.value })}
                className="w-full border rounded px-3 py-2"
              >
                {UNITES_MESURE.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Prix HT (Ar)</label>
                <input
                  type="number"
                  value={form.prix_ht}
                  onChange={(e) => setForm({ ...form, prix_ht: Number(e.target.value) })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Prix TTC (Ar) *</label>
                <input
                  type="number"
                  value={form.prix_ttc}
                  onChange={(e) => setForm({ ...form, prix_ttc: Number(e.target.value) })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Coût unitaire (Ar)</label>
                <input
                  type="number"
                  value={form.cout_unitaire ?? 0}
                  onChange={(e) => setForm({ ...form, cout_unitaire: Number(e.target.value) })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Quantité en stock</label>
                <input
                  type="number"
                  value={form.qty_on_hand ?? 0}
                  onChange={(e) => setForm({ ...form, qty_on_hand: Number(e.target.value) })}
                  className="w-full border rounded px-3 py-2"
                  disabled={!!editingId}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Seuil alerte stock</label>
                <input
                  type="number"
                  value={form.seuil_alerte_stock ?? 5}
                  onChange={(e) => setForm({ ...form, seuil_alerte_stock: Number(e.target.value) })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
            </div>
          </div>

          {formError && <p className="text-red-600 text-sm mt-3">{formError}</p>}

          <div className="flex gap-3 mt-6">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setShowForm(false)}
              disabled={submitting}
            >
              Annuler
            </Button>
            <Button className="flex-1" onClick={submitForm} disabled={submitting}>
              {submitting ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
