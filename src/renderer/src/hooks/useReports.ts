import { create } from 'zustand'
import type { CashClosure, Dashboard } from '@shared/types'

interface ReportsStore {
  dashboard: Dashboard | null
  cashClosures: CashClosure[]
  loading: boolean

  loadDashboard: () => Promise<void>
  loadCashClosures: () => Promise<void>
}

export const useReports = create<ReportsStore>((set) => ({
  dashboard: null,
  cashClosures: [],
  loading: false,

  loadDashboard: async () => {
    set({ loading: true })
    const dashboard = await window.api.reports.getDashboard()
    set({ dashboard, loading: false })
  },

  loadCashClosures: async () => {
    const cashClosures = await window.api.reports.getCashClosures()
    set({ cashClosures })
  }
}))
