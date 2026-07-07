import type Database from 'better-sqlite3'
import * as XLSX from 'xlsx'
import { generateId } from './utils'
import type { ImportResult, Product } from '@shared/types'

export interface CreateProductInput {
  barcode?: string | null
  nom: string
  description?: string | null
  categorie?: string | null
  prix_ht: number
  prix_ttc: number
  cout_unitaire?: number | null
  unite?: string
  qty_on_hand?: number
  seuil_alerte_stock?: number
  photo_path?: string | null
}

export class CatalogService {
  constructor(private db: Database.Database) {}

  createProduct(input: CreateProductInput): Product {
    const id = generateId()
    try {
      this.db
        .prepare(
          `INSERT INTO products (
            id, barcode, nom, description, categorie, prix_ht, prix_ttc,
            cout_unitaire, unite, qty_on_hand, seuil_alerte_stock, photo_path
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          input.barcode || null,
          input.nom,
          input.description || null,
          input.categorie || null,
          input.prix_ht,
          input.prix_ttc,
          input.cout_unitaire ?? 0,
          input.unite || 'pièce',
          input.qty_on_hand ?? 0,
          input.seuil_alerte_stock ?? 5,
          input.photo_path || null
        )
    } catch (err) {
      throw toFriendlyProductError(err)
    }

    return this.db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Product
  }

  updateProduct(id: string, changes: Partial<CreateProductInput>): Product {
    const existing = this.db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
      | Product
      | undefined
    if (!existing) throw new Error('Produit introuvable')

    const fields = Object.keys(changes) as (keyof CreateProductInput)[]
    if (fields.length === 0) return existing

    const allowedFields = new Set([
      'barcode',
      'nom',
      'description',
      'categorie',
      'prix_ht',
      'prix_ttc',
      'cout_unitaire',
      'unite',
      'qty_on_hand',
      'seuil_alerte_stock',
      'photo_path'
    ])

    const setClauses: string[] = []
    const args: unknown[] = []
    for (const field of fields) {
      if (!allowedFields.has(field)) continue
      setClauses.push(`${field} = ?`)
      args.push(changes[field])
    }
    setClauses.push("updated_at = datetime('now','localtime')")
    args.push(id)

    try {
      this.db.prepare(`UPDATE products SET ${setClauses.join(', ')} WHERE id = ?`).run(...args)
    } catch (err) {
      throw toFriendlyProductError(err)
    }
    return this.db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Product
  }

  deleteProduct(id: string): { success: boolean } {
    this.db.prepare('UPDATE products SET actif = 0 WHERE id = ?').run(id)
    return { success: true }
  }

  search(query: string, limit = 20): Product[] {
    const like = `%${query}%`
    return this.db
      .prepare(
        `SELECT * FROM products
         WHERE actif = 1 AND (nom LIKE ? OR barcode LIKE ? OR categorie LIKE ?)
         ORDER BY nom ASC LIMIT ?`
      )
      .all(like, like, like, limit) as Product[]
  }

  getByBarcode(barcode: string): Product | null {
    const product = this.db
      .prepare('SELECT * FROM products WHERE barcode = ? AND actif = 1')
      .get(barcode) as Product | undefined
    return product ?? null
  }

  getCategories(): string[] {
    const rows = this.db
      .prepare(
        "SELECT DISTINCT categorie FROM products WHERE categorie IS NOT NULL AND categorie != '' ORDER BY categorie ASC"
      )
      .all() as { categorie: string }[]
    return rows.map((r) => r.categorie)
  }

  importFromFile(filePath: string): ImportResult {
    const workbook = XLSX.readFile(filePath)
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet)

    let inserted = 0
    const errors: string[] = []

    const insertStmt = this.db.prepare(
      `INSERT INTO products (id, barcode, nom, categorie, prix_ht, prix_ttc, cout_unitaire, unite, qty_on_hand, seuil_alerte_stock)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )

    const run = this.db.transaction(() => {
      rows.forEach((row, index) => {
        try {
          const nom = String(row.nom ?? row.Nom ?? '').trim()
          if (!nom) throw new Error('nom manquant')

          const prixTtc = Number(row.prix_ttc ?? row.Prix_TTC ?? row.prix ?? 0)
          const prixHt = Number(row.prix_ht ?? row.Prix_HT ?? prixTtc)

          insertStmt.run(
            generateId(),
            row.barcode ? String(row.barcode) : null,
            nom,
            row.categorie ? String(row.categorie) : null,
            prixHt,
            prixTtc,
            Number(row.cout_unitaire ?? 0),
            row.unite ? String(row.unite) : 'pièce',
            Number(row.qty_on_hand ?? row.quantite ?? 0),
            Number(row.seuil_alerte_stock ?? 5)
          )
          inserted++
        } catch (err) {
          errors.push(`Ligne ${index + 2}: ${(err as Error).message}`)
        }
      })
    })
    run()

    return { inserted, errors }
  }

  exportToFile(filePath: string): { filePath: string } {
    const products = this.db.prepare('SELECT * FROM products WHERE actif = 1').all() as Product[]
    const worksheet = XLSX.utils.json_to_sheet(
      products.map((p) => ({
        barcode: p.barcode,
        nom: p.nom,
        categorie: p.categorie,
        prix_ht: p.prix_ht,
        prix_ttc: p.prix_ttc,
        cout_unitaire: p.cout_unitaire,
        unite: p.unite,
        qty_on_hand: p.qty_on_hand,
        seuil_alerte_stock: p.seuil_alerte_stock
      }))
    )
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Catalogue')
    XLSX.writeFile(workbook, filePath)
    return { filePath }
  }
}

function toFriendlyProductError(err: unknown): Error {
  const message = err instanceof Error ? err.message : String(err)
  if (message.includes('UNIQUE constraint failed: products.barcode')) {
    return new Error('Un produit avec ce code-barres existe déjà')
  }
  return err instanceof Error ? err : new Error(message)
}
