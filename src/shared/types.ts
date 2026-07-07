// Types métier partagés entre le processus main et le renderer

export interface Product {
  id: string
  barcode: string | null
  nom: string
  description: string | null
  categorie: string | null
  prix_ht: number
  prix_ttc: number
  cout_unitaire: number | null
  unite: string
  marge_percent: number
  qty_on_hand: number
  seuil_alerte_stock: number
  photo_path: string | null
  actif: boolean
  created_at: string
  updated_at: string
}

export type PaymentMethod = 'espèces' | 'carte' | 'mobile'

export interface Transaction {
  id: string
  date: string
  numero_ticket: number
  items_count: number
  montant_ht: number
  montant_tva: number
  montant_ttc: number
  remise_montant: number
  remise_percent: number
  methode_paiement: PaymentMethod
  montant_recu: number | null
  monnaie: number | null
  statut: 'completed' | 'cancelled'
  notes: string | null
  vendeur_id: string
}

export interface TransactionItem {
  id: string
  transaction_id: string
  product_id: string
  quantite: number
  prix_unitaire: number
  montant_ht: number
}

export interface TransactionWithItems extends Transaction {
  items: (TransactionItem & { nom: string })[]
}

export type StockMovementType = 'vente' | 'entree' | 'perte' | 'ajustement'

export interface StockMovement {
  id: string
  product_id: string
  type: StockMovementType
  qty_before: number
  qty_change: number
  qty_after: number
  reference_tx_id: string | null
  notes: string | null
  created_at: string
}

export interface CashClosure {
  id: string
  date: string
  montant_ouverture: number
  montant_fermeture: number
  montant_compte: number
  difference: number
  nombre_transactions: number
  montant_total_ventes: number
  statut: 'pending' | 'validee' | 'discrepance'
  notes: string | null
  created_at: string
  validated_at: string | null
}

export interface Setting {
  key: string
  value: string
  category: string | null
  description: string | null
}

// --- Panier (côté renderer, avant finalisation) ---

export interface CartItem {
  id: string
  productId: string
  nom: string
  unite: string
  qty: number
  price: number
  total: number
}

// Unités de mesure courantes proposées dans le catalogue (épicerie/commerce général)
export const UNITES_MESURE = [
  'pièce',
  'kg',
  'g',
  'L',
  'ml',
  'paquet',
  'sachet',
  'carton',
  'boîte',
  'douzaine'
] as const

export type UniteMesure = (typeof UNITES_MESURE)[number]

// --- Payloads / résultats IPC ---

export interface FinalizeSalePayload {
  items: CartItem[]
  discount_amount: number
  discount_percent: number
  payment_method: PaymentMethod
  amount_received?: number
}

export interface FinalizeSaleResult {
  success: boolean
  transaction_id: string
  numero_ticket: number
  monnaie: number
}

export interface CloseCashPayload {
  amount_counted: number
  notes?: string
}

export interface CloseCashResult {
  success: boolean
  difference: number
  closure: CashClosure
}

export interface DailyStats {
  total_transactions: number
  total_amount: number
  average_transaction: number
  by_payment_method: Record<string, number>
}

export interface TopProduct {
  product: Product
  qty_sold: number
  total_revenue: number
  margin_amount: number
}

export interface ProfitAnalysis {
  total_revenue_ht: number
  total_cost: number
  total_margin: number
  margin_percent: number
}

export interface Dashboard {
  today: DailyStats
  week: DailyStats
  month: DailyStats
  top_products: TopProduct[]
  cash_status: {
    ouverte: boolean
    montant_ventes_jour: number
    derniere_cloture: CashClosure | null
  }
  low_stock: Product[]
}

export interface ImportResult {
  inserted: number
  errors: string[]
}

export interface ExportResult {
  success: boolean
  filePath: string
}

export interface PrinterInfo {
  name: string
  displayName: string
  isDefault: boolean
}

export type PrintResult =
  | { success: true; method: 'thermal' | 'virtuel' }
  | { success: false; error: string }

// Pages de l'application, utilisées à la fois par la navigation (sidebar) et
// par le menu natif Electron (main process) pour demander un changement de page.
export type PageKey = 'caisse' | 'stock' | 'catalogue' | 'rapports' | 'configuration'

export interface LicenseStatus {
  activated: boolean
  client: string | null
  expiresAt: string | null
  trialActive: boolean
  trialDaysLeft: number
  blocked: boolean
}

export interface RestoreBackupResult {
  success: boolean
  cancelled?: boolean
}

export const CURRENCY = 'Ar'
export const LOCALE = 'fr-MG'
