import React, { useEffect, useState } from 'react'
import { useReports } from '../hooks/useReports'
import { Table, type Column } from '../components/common/Table'
import { Button } from '../components/common/Button'
import { Modal } from '../components/common/Modal'
import { formatAriary, formatDate, todayISO } from '../lib/format'
import type { CashClosure, TopProduct } from '@shared/types'
import { useToast } from '../hooks/useToast'
import { getErrorMessage } from '../lib/errors'

export const Reports: React.FC = () => {
  const { dashboard, cashClosures, loadDashboard, loadCashClosures } = useReports()
  const toast = useToast()
  const [showClosure, setShowClosure] = useState(false)
  const [countedAmount, setCountedAmount] = useState('')
  const [closureError, setClosureError] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const [dateFrom, setDateFrom] = useState(todayISO())
  const [dateTo, setDateTo] = useState(todayISO())

  useEffect(() => {
    loadDashboard()
    loadCashClosures()
  }, [])

  const submitClosure = async (): Promise<void> => {
    setClosureError(null)

    const amount = Number(countedAmount)
    if (!countedAmount.trim() || Number.isNaN(amount) || amount < 0) {
      setClosureError('Le montant compté doit être un nombre positif')
      return
    }

    setClosing(true)
    try {
      await window.api.sales.closeCash({ amount_counted: amount })
      setShowClosure(false)
      setCountedAmount('')
      toast.success('Caisse clôturée')
      await loadDashboard()
      await loadCashClosures()
    } catch (err) {
      setClosureError(getErrorMessage(err))
    } finally {
      setClosing(false)
    }
  }

  const handleExport = async (): Promise<void> => {
    try {
      const result = await window.api.reports.exportForAccounting(dateFrom, dateTo)
      if (result.success) toast.success('Export comptabilité généré')
    } catch (err) {
      toast.error(err)
    }
  }

  const topColumns: Column<TopProduct>[] = [
    { header: 'Produit', accessor: (t) => t.product.nom },
    { header: 'Qté vendue', align: 'right', accessor: (t) => t.qty_sold },
    { header: 'Chiffre d\'affaires', align: 'right', accessor: (t) => formatAriary(t.total_revenue) },
    { header: 'Marge', align: 'right', accessor: (t) => formatAriary(t.margin_amount) }
  ]

  const closureColumns: Column<CashClosure>[] = [
    { header: 'Date', accessor: (c) => formatDate(c.date) },
    { header: 'Ventes', align: 'right', accessor: (c) => formatAriary(c.montant_total_ventes) },
    { header: 'Compté', align: 'right', accessor: (c) => formatAriary(c.montant_compte) },
    {
      header: 'Écart',
      align: 'right',
      accessor: (c) => (
        <span className={c.difference !== 0 ? 'text-red-600 font-semibold' : 'text-green-600'}>
          {formatAriary(c.difference)}
        </span>
      )
    },
    { header: 'Statut', accessor: (c) => c.statut }
  ]

  if (!dashboard) return <div className="p-6">Chargement…</div>

  return (
    <div className="p-6 h-full overflow-y-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tableaux de bord</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setShowClosure(true)}>
            Clôture de caisse
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <div className="text-sm text-gray-500">Aujourd'hui</div>
          <div className="text-2xl font-bold">{formatAriary(dashboard.today.total_amount)}</div>
          <div className="text-xs text-gray-400">{dashboard.today.total_transactions} tickets</div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="text-sm text-gray-500">7 derniers jours</div>
          <div className="text-2xl font-bold">{formatAriary(dashboard.week.total_amount)}</div>
          <div className="text-xs text-gray-400">{dashboard.week.total_transactions} tickets</div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="text-sm text-gray-500">30 derniers jours</div>
          <div className="text-2xl font-bold">{formatAriary(dashboard.month.total_amount)}</div>
          <div className="text-xs text-gray-400">{dashboard.month.total_transactions} tickets</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <h2 className="font-bold mb-2">Top produits (30 jours)</h2>
          <div className="bg-white rounded-lg border">
            <Table
              columns={topColumns}
              data={dashboard.top_products}
              keyExtractor={(t) => t.product.id}
            />
          </div>
        </div>
        <div>
          <h2 className="font-bold mb-2">Stock bas</h2>
          <div className="bg-white rounded-lg border">
            <Table
              columns={[
                { header: 'Produit', accessor: (p) => p.nom },
                { header: 'Stock', align: 'right', accessor: (p) => `${p.qty_on_hand} ${p.unite}` },
                { header: 'Seuil', align: 'right', accessor: (p) => p.seuil_alerte_stock }
              ]}
              data={dashboard.low_stock}
              keyExtractor={(p) => p.id}
              emptyMessage="Aucune alerte"
            />
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold">Historique des clôtures</h2>
          <div className="flex items-center gap-2">
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="border rounded px-2 py-1 text-sm" />
            <span className="text-sm text-gray-400">à</span>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="border rounded px-2 py-1 text-sm" />
            <Button variant="secondary" className="text-sm" onClick={handleExport}>
              Export comptabilité (CSV)
            </Button>
          </div>
        </div>
        <div className="bg-white rounded-lg border">
          <Table columns={closureColumns} data={cashClosures} keyExtractor={(c) => c.id} />
        </div>
      </div>

      {showClosure && (
        <Modal title="Clôture de caisse" onClose={() => setShowClosure(false)}>
          <p className="text-sm text-gray-600 mb-3">
            Ventes du jour : <span className="font-semibold">{formatAriary(dashboard.today.total_amount)}</span>
          </p>
          <label className="block text-sm font-medium mb-1">Montant compté en caisse</label>
          <input
            type="number"
            autoFocus
            value={countedAmount}
            onChange={(e) => setCountedAmount(e.target.value)}
            className="w-full border rounded px-3 py-2 mb-3"
          />
          {closureError && <p className="text-red-600 text-sm mb-3">{closureError}</p>}
          <div className="flex gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setShowClosure(false)}
              disabled={closing}
            >
              Annuler
            </Button>
            <Button className="flex-1" onClick={submitClosure} disabled={closing}>
              {closing ? 'Validation…' : 'Valider la clôture'}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
