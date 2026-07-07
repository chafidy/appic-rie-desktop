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
