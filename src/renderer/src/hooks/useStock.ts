import { create } from 'zustand'
import type { Product, StockMovement } from '@shared/types'

interface StockStore {
  inventory: Product[]
  lowStock: Product[]
  movements: StockMovement[]
  loading: boolean

  loadInventory: () => Promise<void>
  loadLowStock: () => Promise<void>
  loadMovements: (productId?: string) => Promise<void>
  recordInbound: (productId: string, qty: number, notes?: string) => Promise<void>
  recordLoss: (
    productId: string,
    qty: number,
    reason: 'perte' | 'casse' | 'ajustement',
    notes?: string
  ) => Promise<void>
}

export const useStock = create<StockStore>((set, get) => ({
  inventory: [],
  lowStock: [],
  movements: [],
  loading: false,

  loadInventory: async () => {
    set({ loading: true })
    const inventory = await window.api.stock.getInventory()
    set({ inventory, loading: false })
  },

  loadLowStock: async () => {
    const lowStock = await window.api.stock.getLowStockAlerts()
    set({ lowStock })
  },

  loadMovements: async (productId) => {
    const movements = await window.api.stock.getMovements({ productId })
    set({ movements })
  },

  recordInbound: async (productId, qty, notes) => {
    await window.api.stock.recordInbound(productId, qty, notes)
    await get().loadInventory()
    await get().loadLowStock()
  },

  recordLoss: async (productId, qty, reason, notes) => {
    await window.api.stock.recordLoss(productId, qty, reason, notes)
    await get().loadInventory()
    await get().loadLowStock()
  }
}))
