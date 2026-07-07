import type Database from 'better-sqlite3'
import { generateId } from './utils'
import type { Product, StockMovement, StockMovementType } from '@shared/types'

export class StockService {
  constructor(private db: Database.Database) {}

  getInventory(): Product[] {
    return this.db
      .prepare('SELECT * FROM products WHERE actif = 1 ORDER BY nom ASC')
      .all() as Product[]
  }

  private applyMovement(
    productId: string,
    qtyChange: number,
    type: StockMovementType,
    referenceTxId: string | null,
    notes: string | null
  ): void {
    const run = this.db.transaction(() => {
      const product = this.db
        .prepare('SELECT qty_on_hand FROM products WHERE id = ?')
        .get(productId) as { qty_on_hand: number } | undefined
      if (!product) throw new Error('Produit introuvable')

      const newQty = product.qty_on_hand + qtyChange
      if (newQty < 0) throw new Error('Stock insuffisant pour cette opération')

      this.db.prepare('UPDATE products SET qty_on_hand = ?, updated_at = datetime(\'now\',\'localtime\') WHERE id = ?').run(newQty, productId)
      this.db
        .prepare(
          `INSERT INTO stock_movements (id, product_id, type, qty_before, qty_change, reference_tx_id, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(generateId(), productId, type, product.qty_on_hand, qtyChange, referenceTxId, notes)
    })
    run()
  }

  recordInbound(productId: string, qty: number, notes?: string): { success: boolean } {
    if (qty <= 0) throw new Error('La quantité doit être positive')
    this.applyMovement(productId, qty, 'entree', null, notes ?? null)
    return { success: true }
  }

  recordLoss(
    productId: string,
    qty: number,
    reason: 'perte' | 'casse' | 'ajustement',
    notes?: string
  ): { success: boolean } {
    if (qty <= 0) throw new Error('La quantité doit être positive')
    const label = reason === 'ajustement' ? 'ajustement' : `perte (${reason})`
    this.applyMovement(productId, -qty, 'perte', null, notes ? `${label}: ${notes}` : label)
    return { success: true }
  }

  getLowStockAlerts(): Product[] {
    return this.db
      .prepare(
        'SELECT * FROM products WHERE actif = 1 AND qty_on_hand <= seuil_alerte_stock ORDER BY qty_on_hand ASC'
      )
      .all() as Product[]
  }

  getMovements(params: { productId?: string; dateFrom?: string; dateTo?: string }): StockMovement[] {
    let query = 'SELECT * FROM stock_movements WHERE 1=1'
    const args: string[] = []

    if (params.productId) {
      query += ' AND product_id = ?'
      args.push(params.productId)
    }
    if (params.dateFrom) {
      query += ' AND created_at >= ?'
      args.push(params.dateFrom)
    }
    if (params.dateTo) {
      query += ' AND created_at <= ?'
      args.push(params.dateTo)
    }
    query += ' ORDER BY created_at DESC LIMIT 500'

    return this.db.prepare(query).all(...args) as StockMovement[]
  }
}
