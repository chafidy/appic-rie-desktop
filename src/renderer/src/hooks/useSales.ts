import { create } from 'zustand'
import type { CartItem, PaymentMethod } from '@shared/types'

interface CheckoutResult {
  transaction_id: string
  numero_ticket: number
  monnaie: number
}

export interface Receipt extends CheckoutResult {
  items: CartItem[]
  subtotal: number
  discount: number
  total: number
  method: PaymentMethod
  amountReceived?: number
  date: string
}

interface SalesStore {
  cart: CartItem[]
  discountAmount: number
  discountPercent: number
  lastReceipt: Receipt | null

  subtotal: () => number
  discountValue: () => number
  total: () => number

  addItem: (
    product: { id: string; nom: string; prix_ttc: number; unite: string },
    qty: number
  ) => void
  removeItem: (cartItemId: string) => void
  updateQty: (cartItemId: string, qty: number) => void
  applyDiscount: (amount: number, percent: number) => void
  checkout: (method: PaymentMethod, amountReceived?: number) => Promise<CheckoutResult>
  clearCart: () => void
}

export const useSales = create<SalesStore>((set, get) => ({
  cart: [],
  discountAmount: 0,
  discountPercent: 0,
  lastReceipt: null,

  subtotal: () => get().cart.reduce((sum, item) => sum + item.total, 0),

  discountValue: () => {
    const subtotal = get().subtotal()
    return get().discountAmount + (subtotal * get().discountPercent) / 100
  },

  total: () => Math.max(0, get().subtotal() - get().discountValue()),

  addItem: (product, qty) =>
    set((state) => {
      const existing = state.cart.find((item) => item.productId === product.id)
      if (existing) {
        return {
          cart: state.cart.map((item) =>
            item.id === existing.id
              ? { ...item, qty: item.qty + qty, total: (item.qty + qty) * item.price }
              : item
          )
        }
      }
      const newItem: CartItem = {
        id: crypto.randomUUID(),
        productId: product.id,
        nom: product.nom,
        unite: product.unite,
        qty,
        price: product.prix_ttc,
        total: product.prix_ttc * qty
      }
      return { cart: [...state.cart, newItem] }
    }),

  removeItem: (cartItemId) =>
    set((state) => ({ cart: state.cart.filter((item) => item.id !== cartItemId) })),

  updateQty: (cartItemId, qty) =>
    set((state) => ({
      cart: state.cart.map((item) =>
        item.id === cartItemId && qty > 0 ? { ...item, qty, total: item.price * qty } : item
      )
    })),

  applyDiscount: (amount, percent) => set({ discountAmount: amount, discountPercent: percent }),

  checkout: async (method, amountReceived) => {
    const state = get()
    const subtotal = state.subtotal()
    const discount = state.discountValue()
    const total = state.total()

    const result = await window.api.sales.finalize({
      items: state.cart,
      discount_amount: state.discountAmount,
      discount_percent: state.discountPercent,
      payment_method: method,
      amount_received: amountReceived
    })

    const receipt: Receipt = {
      transaction_id: result.transaction_id,
      numero_ticket: result.numero_ticket,
      monnaie: result.monnaie,
      items: state.cart,
      subtotal,
      discount,
      total,
      method,
      amountReceived,
      date: new Date().toISOString()
    }
    set({ cart: [], discountAmount: 0, discountPercent: 0, lastReceipt: receipt })
    return result
  },

  clearCart: () => set({ cart: [], discountAmount: 0, discountPercent: 0 })
}))
