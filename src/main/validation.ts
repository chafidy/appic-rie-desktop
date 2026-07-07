import { z, ZodError, type ZodType } from 'zod'

/** Parse les données IPC entrantes et lève une erreur claire (FR) en cas d'échec. */
export function parseOrThrow<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new Error(firstIssueMessage(result.error))
  }
  return result.data
}

function firstIssueMessage(error: ZodError): string {
  const issue = error.issues[0]
  if (!issue) return 'Données invalides'
  const path = issue.path.join('.')
  return path ? `${issue.message} (${path})` : issue.message
}

const cartItemSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  nom: z.string().min(1),
  unite: z.string().min(1),
  qty: z.number().finite().positive('La quantité doit être supérieure à 0'),
  price: z.number().finite().min(0),
  total: z.number().finite().min(0)
})

export const finalizeSaleSchema = z.object({
  items: z.array(cartItemSchema).min(1, 'Le panier est vide'),
  discount_amount: z.number().finite().min(0),
  discount_percent: z.number().finite().min(0).max(100),
  payment_method: z.enum(['espèces', 'carte', 'mobile']),
  amount_received: z.number().finite().min(0).optional()
})

export const closeCashSchema = z.object({
  amount_counted: z.number().finite().min(0, 'Le montant compté doit être positif'),
  notes: z.string().optional()
})

export const transactionIdSchema = z.string().min(1, 'Identifiant de transaction requis')

export const getTransactionsSchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  limit: z.number().int().positive().optional()
})

export const productIdQtySchema = z.object({
  productId: z.string().min(1, 'Produit requis'),
  qty: z.number().finite().positive('La quantité doit être supérieure à 0'),
  notes: z.string().optional()
})

export const recordLossSchema = productIdQtySchema.extend({
  reason: z.enum(['perte', 'casse', 'ajustement'])
})

export const getMovementsSchema = z.object({
  productId: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional()
})

export const exportFormatSchema = z.object({
  format: z.enum(['csv', 'pdf'])
})

const productFieldsSchema = {
  barcode: z.string().nullable().optional(),
  nom: z.string().min(1, 'Le nom du produit est requis'),
  description: z.string().nullable().optional(),
  categorie: z.string().nullable().optional(),
  prix_ht: z.number().finite().min(0, 'Le prix HT doit être positif'),
  prix_ttc: z.number().finite().min(0.01, 'Le prix TTC doit être supérieur à 0'),
  cout_unitaire: z.number().finite().min(0).nullable().optional(),
  unite: z.string().min(1).optional(),
  qty_on_hand: z.number().finite().int().min(0).optional(),
  seuil_alerte_stock: z.number().finite().int().min(0).optional(),
  photo_path: z.string().nullable().optional()
}

export const createProductSchema = z.object(productFieldsSchema)

export const updateProductSchema = z.object({
  id: z.string().min(1),
  changes: z.object(productFieldsSchema).partial()
})

export const deleteProductSchema = z.object({ id: z.string().min(1) })

export const searchSchema = z.object({
  query: z.string(),
  limit: z.number().int().positive().optional()
})

export const getByBarcodeSchema = z.object({ barcode: z.string().min(1) })

export const catalogExportSchema = z.object({ format: z.enum(['csv', 'xlsx']) })

export const dateRangeSchema = z.object({
  dateFrom: z.string().min(1, 'Date de début requise'),
  dateTo: z.string().min(1, 'Date de fin requise')
})

export const getTopProductsSchema = z.object({
  limit: z.number().int().positive().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional()
})

export const getCashClosuresSchema = z.object({
  limit: z.number().int().positive().optional()
})

export const updateSettingSchema = z.object({
  key: z.string().min(1),
  value: z.string()
})

export const completeSetupSchema = z.object({
  nom_boutique: z.string().min(1, 'Le nom de la boutique est requis'),
  adresse_boutique: z.string().optional(),
  numero_nif: z.string().optional(),
  tva_standard: z.string().min(1, 'Le taux de TVA standard est requis'),
  tva_reduite: z.string().min(1, 'Le taux de TVA réduite est requis'),
  imprimante_nom: z.string().optional(),
  recu_virtuel: z.boolean()
})

export const activateLicenseSchema = z.object({
  key: z.string().min(1, 'Veuillez saisir une clé de licence')
})
