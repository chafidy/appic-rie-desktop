import type Database from 'better-sqlite3'
import * as XLSX from 'xlsx'
import type {
  CashClosure,
  Dashboard,
  DailyStats,
  Product,
  ProfitAnalysis,
  TopProduct
} from '@shared/types'

export class ReportService {
  constructor(private db: Database.Database) {}

  getDailyStats(dateFrom: string, dateTo: string): DailyStats {
    const totals = this.db
      .prepare(
        `SELECT COUNT(*) as count, COALESCE(SUM(montant_ttc), 0) as total
         FROM transactions
         WHERE statut = 'completed' AND date(date) BETWEEN date(?) AND date(?)`
      )
      .get(dateFrom, dateTo) as { count: number; total: number }

    const byMethod = this.db
      .prepare(
        `SELECT methode_paiement, COALESCE(SUM(montant_ttc), 0) as total
         FROM transactions
         WHERE statut = 'completed' AND date(date) BETWEEN date(?) AND date(?)
         GROUP BY methode_paiement`
      )
      .all(dateFrom, dateTo) as { methode_paiement: string; total: number }[]

    const by_payment_method: Record<string, number> = {}
    for (const row of byMethod) {
      by_payment_method[row.methode_paiement] = row.total
    }

    return {
      total_transactions: totals.count,
      total_amount: totals.total,
      average_transaction: totals.count > 0 ? totals.total / totals.count : 0,
      by_payment_method
    }
  }

  getTopProducts(limit = 10, dateFrom?: string, dateTo?: string): TopProduct[] {
    let query = `
      SELECT p.*, SUM(ti.quantite) as qty_sold, SUM(ti.montant_ht) as revenue
      FROM transaction_items ti
      JOIN products p ON p.id = ti.product_id
      JOIN transactions t ON t.id = ti.transaction_id
      WHERE t.statut = 'completed'
    `
    const args: (string | number)[] = []
    if (dateFrom) {
      query += ' AND date(t.date) >= date(?)'
      args.push(dateFrom)
    }
    if (dateTo) {
      query += ' AND date(t.date) <= date(?)'
      args.push(dateTo)
    }
    query += ' GROUP BY p.id ORDER BY qty_sold DESC LIMIT ?'
    args.push(limit)

    const rows = this.db.prepare(query).all(...args) as (Product & {
      qty_sold: number
      revenue: number
    })[]

    return rows.map((row) => {
      const { qty_sold, revenue, ...product } = row
      const marginAmount = (product.prix_ht - (product.cout_unitaire ?? 0)) * qty_sold
      return {
        product,
        qty_sold,
        total_revenue: revenue,
        margin_amount: marginAmount
      }
    })
  }

  getProfitAnalysis(dateFrom: string, dateTo: string): ProfitAnalysis {
    const row = this.db
      .prepare(
        `SELECT
           COALESCE(SUM(ti.quantite * p.prix_ht), 0) as revenue_ht,
           COALESCE(SUM(ti.quantite * p.cout_unitaire), 0) as cost
         FROM transaction_items ti
         JOIN products p ON p.id = ti.product_id
         JOIN transactions t ON t.id = ti.transaction_id
         WHERE t.statut = 'completed' AND date(t.date) BETWEEN date(?) AND date(?)`
      )
      .get(dateFrom, dateTo) as { revenue_ht: number; cost: number }

    const margin = row.revenue_ht - row.cost
    return {
      total_revenue_ht: row.revenue_ht,
      total_cost: row.cost,
      total_margin: margin,
      margin_percent: row.revenue_ht > 0 ? (margin / row.revenue_ht) * 100 : 0
    }
  }

  getCashClosures(limit = 30): CashClosure[] {
    return this.db
      .prepare('SELECT * FROM cash_closures ORDER BY date DESC LIMIT ?')
      .all(limit) as CashClosure[]
  }

  exportForAccounting(filePath: string, dateFrom: string, dateTo: string): { filePath: string } {
    const rows = this.db
      .prepare(
        `SELECT date, numero_ticket, montant_ht, montant_tva, montant_ttc,
                remise_montant, methode_paiement, statut
         FROM transactions
         WHERE date(date) BETWEEN date(?) AND date(?)
         ORDER BY date ASC`
      )
      .all(dateFrom, dateTo)

    const worksheet = XLSX.utils.json_to_sheet(rows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Comptabilité')
    XLSX.writeFile(workbook, filePath, { bookType: 'csv' })
    return { filePath }
  }

  getDashboard(): Dashboard {
    const today = new Date()
    const todayStr = today.toISOString().slice(0, 10)

    const weekAgo = new Date(today)
    weekAgo.setDate(weekAgo.getDate() - 7)
    const weekAgoStr = weekAgo.toISOString().slice(0, 10)

    const monthAgo = new Date(today)
    monthAgo.setDate(monthAgo.getDate() - 30)
    const monthAgoStr = monthAgo.toISOString().slice(0, 10)

    const lowStock = this.db
      .prepare(
        'SELECT * FROM products WHERE actif = 1 AND qty_on_hand <= seuil_alerte_stock ORDER BY qty_on_hand ASC LIMIT 10'
      )
      .all() as Product[]

    const lastClosure = this.db
      .prepare('SELECT * FROM cash_closures ORDER BY date DESC LIMIT 1')
      .get() as CashClosure | undefined

    const todayStats = this.getDailyStats(todayStr, todayStr)

    return {
      today: todayStats,
      week: this.getDailyStats(weekAgoStr, todayStr),
      month: this.getDailyStats(monthAgoStr, todayStr),
      top_products: this.getTopProducts(5, monthAgoStr, todayStr),
      cash_status: {
        ouverte: !lastClosure || lastClosure.date !== todayStr,
        montant_ventes_jour: todayStats.total_amount,
        derniere_cloture: lastClosure ?? null
      },
      low_stock: lowStock
    }
  }
}
