import { create } from 'zustand'
import type { Product } from '@shared/types'
import type { CreateProductInput } from '../types/catalog'

interface CatalogStore {
  products: Product[]
  categories: string[]
  loading: boolean

  search: (query: string) => Promise<void>
  loadCategories: () => Promise<void>
  createProduct: (input: CreateProductInput) => Promise<Product>
  updateProduct: (id: string, changes: Partial<CreateProductInput>) => Promise<Product>
  deleteProduct: (id: string) => Promise<void>
}

export const useCatalog = create<CatalogStore>((set, get) => ({
  products: [],
  categories: [],
  loading: false,

  search: async (query) => {
    set({ loading: true })
    const products = await window.api.catalog.search(query, 200)
    set({ products, loading: false })
  },

  loadCategories: async () => {
    const categories = await window.api.catalog.getCategories()
    set({ categories })
  },

  createProduct: async (input) => {
    const product = await window.api.catalog.createProduct(input)
    await get().search('')
    return product
  },

  updateProduct: async (id, changes) => {
    const product = await window.api.catalog.updateProduct(id, changes)
    await get().search('')
    return product
  },

  deleteProduct: async (id) => {
    await window.api.catalog.deleteProduct(id)
    await get().search('')
  }
}))
