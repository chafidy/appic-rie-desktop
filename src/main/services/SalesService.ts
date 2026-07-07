import type Database from 'better-sqlite3'
import { generateId } from './utils'
import type {
  CartItem,
  CashClosure,
  CloseCashPayload,
  CloseCashResult,
  FinalizeSalePayload,
  FinalizeSaleResult,
  Transaction,
  TransactionWithItems
} from '@shared/types'

interface ProductRow {
  id: string
  prix_ht: number
  prix_ttc: number
  qty_on_hand: number
}

export class SalesService {
  constructor(private db: Database.Database) {}

  private getNextTicketNumber(): number {
    const row = this.db
      .prepare('SELECT COALESCE(MAX(numero_ticket), 0) + 1 AS next FROM transactions')
      .get() as { next: number }
    return row.next
  }

  finalizeSale(payload: FinalizeSalePayload): FinalizeSaleResult {
    if (payload.items.length === 0) {
      throw new Error('Le panier est vide')
    }

    const run = this.db.transaction((items: CartItem[]) => {
      const productStmt = this.db.prepare<[string]>(
        'SELECT id, prix_ht, prix_ttc, qty_on_hand FROM products WHERE id = ?'
      )

      let subtotalTtc = 0
      let subtotalHt = 0
      const products: Record<string, ProductRow> = {}

      for (const item of items) {
        const product = productStmt.get(item.productId) as ProductRow | undefined
        if (!product) throw new Error(`Produit introuvable: ${item.nom}`)
        if (product.qty_on_hand < item.qty) {
          throw new Error(`Stock insuffisant pour ${item.nom} (disponible: ${product.qty_on_hand})`)
        }
        products[item.productId] = product
        subtotalTtc += item.qty * item.price
        subtotalHt += item.qty * product.prix_ht
      }

      const discount = payload.discount_amount + (subtotalTtc * payload.discount_percent) / 100
      const totalTtc = Math.max(0, subtotalTtc - discount)
      const discountRatio = subtotalTtc > 0 ? totalTtc / subtotalTtc : 0
      const montantHt = subtotalHt * discountRatio
      const montantTva = totalTtc - montantHt

      if (payload.payment_method === 'espèces') {
        if (payload.amount_received === undefined || payload.amount_received < totalTtc) {
          throw new Error('Montant reçu insuffisant')
        }
      }

      const monnaie =
        payload.payment_method === 'espèces' && payload.amount_received !== undefined
          ? payload.amount_received - totalTtc
          : 0

      const txId = generateId()
      const numeroTicket = this.getNextTicketNumber()

      this.db
        .prepare(
          `INSERT INTO transactions (
            id, date, numero_ticket, items_count, montant_ht, montant_tva, montant_ttc,
            remise_montant, remise_percent, methode_paiement, montant_recu, monnaie, statut
          ) VALUES (?, datetime('now','localtime'), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed')`
        )
        .run(
          txId,
          numeroTicket,
          items.length,
          montantHt,
          montantTva,
          totalTtc,
          payload.discount_amount,
          payload.discount_percent,
          payload.payment_method,
          payload.amount_received ?? null,
          monnaie
        )

      const itemStmt = this.db.prepare(
        `INSERT INTO transaction_items (id, transaction_id, product_id, quantite, prix_unitaire)
         VALUES (?, ?, ?, ?, ?)`
      )
      const updateStockStmt = this.db.prepare('UPDATE products SET qty_on_hand = ? WHERE id = ?')
      const moveStmt = this.db.prepare(
        `INSERT INTO stock_movements (id, product_id, type, qty_before, qty_change, reference_tx_id)
         VALUES (?, ?, 'vente', ?, ?, ?)`
      )

      for (const item of items) {
        itemStmt.run(generateId(), txId, item.productId, item.qty, item.price)

        const product = products[item.productId]
        const newQty = product.qty_on_hand - item.qty
        updateStockStmt.run(newQty, item.productId)
        moveStmt.run(generateId(), item.productId, product.qty_on_hand, -item.qty, txId)
      }

      return { txId, numeroTicket, monnaie }
    })

    const result = run(payload.items)

    return {
      success: true,
      transaction_id: result.txId,
      numero_ticket: result.numeroTicket,
      monnaie: result.monnaie
    }
  }

  cancelTransaction(transactionId: string): { success: boolean } {
    const run = this.db.transaction((txId: string) => {
      const tx = this.db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId) as
        | Transaction
        | undefined
      if (!tx) throw new Error('Transaction introuvable')
      if (tx.statut === 'cancelled') throw new Error('Transaction déjà annulée')

      const items = this.db
        .prepare('SELECT product_id, quantite FROM transaction_items WHERE transaction_id = ?')
        .all(txId) as { product_id: string; quantite: number }[]

      const productStmt = this.db.prepare('SELECT qty_on_hand FROM products WHERE id = ?')
      const updateStmt = this.db.prepare('UPDATE products SET qty_on_hand = ? WHERE id = ?')
      const moveStmt = this.db.prepare(
        `INSERT INTO stock_movements (id, product_id, type, qty_before, qty_change, reference_tx_id, notes)
         VALUES (?, ?, 'ajustement', ?, ?, ?, 'Annulation transaction')`
      )

      for (const item of items) {
        const product = productStmt.get(item.product_id) as { qty_on_hand: number }
        const newQty = product.qty_on_hand + item.quantite
        updateStmt.run(newQty, item.product_id)
        moveStmt.run(generateId(), item.product_id, product.qty_on_hand, item.quantite, txId)
      }

      this.db.prepare("UPDATE transactions SET statut = 'cancelled' WHERE id = ?").run(txId)
    })

    run(transactionId)
    return { success: true }
  }

  getTransactions(params: { dateFrom?: string; dateTo?: string; limit?: number }): Transaction[] {
    const limit = params.limit ?? 100
    let query = 'SELECT * FROM transactions WHERE 1=1'
    const args: (string | number)[] = []

    if (params.dateFrom) {
      query += ' AND date >= ?'
      args.push(params.dateFrom)
    }
    if (params.dateTo) {
      query += ' AND date <= ?'
      args.push(params.dateTo)
    }
    query += ' ORDER BY date DESC LIMIT ?'
    args.push(limit)

    return this.db.prepare(query).all(...args) as Transaction[]
  }

  getTransaction(id: string): TransactionWithItems | null {
    const tx = this.db.prepare('SELECT * FROM transactions WHERE id = ?').get(id) as
      | Transaction
      | undefined
    if (!tx) return null

    const items = this.db
      .prepare(
        `SELECT ti.*, p.nom FROM transaction_items ti
         JOIN products p ON p.id = ti.product_id
         WHERE ti.transaction_id = ?`
      )
      .all(id) as TransactionWithItems['items']

    return { ...tx, items }
  }

  getOpenCashStatus(): { montant_ventes_jour: number; nombre_transactions: number } {
    const today = new Date().toISOString().slice(0, 10)
    const row = this.db
      .prepare(
        `SELECT COALESCE(SUM(montant_ttc), 0) as total, COUNT(*) as count
         FROM transactions
         WHERE statut = 'completed' AND date(date) = ?`
      )
      .get(today) as { total: number; count: number }

    return { montant_ventes_jour: row.total, nombre_transactions: row.count }
  }

  closeCash(payload: CloseCashPayload): CloseCashResult {
    const today = new Date().toISOString().slice(0, 10)

    const existing = this.db
      .prepare('SELECT * FROM cash_closures WHERE date = ?')
      .get(today) as CashClosure | undefined
    if (existing) {
      throw new Error('La caisse a déjà été clôturée aujourd\'hui')
    }

    const lastClosure = this.db
      .prepare('SELECT * FROM cash_closures ORDER BY date DESC LIMIT 1')
      .get() as CashClosure | undefined
    const montantOuverture = lastClosure?.montant_compte ?? 0

    const salesStats = this.db
      .prepare(
        `SELECT COALESCE(SUM(montant_ttc), 0) as total, COUNT(*) as count
         FROM transactions WHERE statut = 'completed' AND date(date) = ?`
      )
      .get(today) as { total: number; count: number }

    const montantFermeture = montantOuverture + salesStats.total
    const diff = payload.amount_counted - montantFermeture
    const statut = Math.abs(diff) < 0.01 ? 'validee' : 'discrepance'

    const id = generateId()
    this.db
      .prepare(
        `INSERT INTO cash_closures (
          id, date, montant_ouverture, montant_fermeture, montant_compte,
          nombre_transactions, montant_total_ventes, statut, notes, validated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now','localtime'))`
      )
      .run(
        id,
        today,
        montantOuverture,
        montantFermeture,
        payload.amount_counted,
        salesStats.count,
        salesStats.total,
        statut,
        payload.notes ?? null
      )

    const closure = this.db.prepare('SELECT * FROM cash_closures WHERE id = ?').get(id) as CashClosure

    return { success: true, difference: closure.difference, closure }
  }
}
