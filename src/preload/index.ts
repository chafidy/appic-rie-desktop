import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '@shared/ipc-channels'
import type {
  CloseCashPayload,
  FinalizeSalePayload,
  PageKey
} from '@shared/types'

const api = {
  app: {
    onNavigate: (callback: (page: PageKey) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, page: PageKey): void => callback(page)
      ipcRenderer.on(IPC.app.navigate, listener)
      return () => {
        ipcRenderer.removeListener(IPC.app.navigate, listener)
      }
    }
  },
  sales: {
    finalize: (payload: FinalizeSalePayload) => ipcRenderer.invoke(IPC.sales.finalize, payload),
    closeCash: (payload: CloseCashPayload) => ipcRenderer.invoke(IPC.sales.closeCash, payload),
    getOpenCashStatus: () => ipcRenderer.invoke(IPC.sales.getOpenCashStatus),
    getTransactions: (params: { dateFrom?: string; dateTo?: string; limit?: number }) =>
      ipcRenderer.invoke(IPC.sales.getTransactions, params),
    getTransaction: (id: string) => ipcRenderer.invoke(IPC.sales.getTransaction, id),
    cancelTransaction: (id: string) => ipcRenderer.invoke(IPC.sales.cancelTransaction, id),
    printReceipt: () => ipcRenderer.invoke(IPC.sales.printReceipt)
  },
  stock: {
    getInventory: () => ipcRenderer.invoke(IPC.stock.getInventory),
    recordInbound: (productId: string, qty: number, notes?: string) =>
      ipcRenderer.invoke(IPC.stock.recordInbound, { productId, qty, notes }),
    recordLoss: (
      productId: string,
      qty: number,
      reason: 'perte' | 'casse' | 'ajustement',
      notes?: string
    ) => ipcRenderer.invoke(IPC.stock.recordLoss, { productId, qty, reason, notes }),
    getLowStockAlerts: () => ipcRenderer.invoke(IPC.stock.getLowStockAlerts),
    getMovements: (params: { productId?: string; dateFrom?: string; dateTo?: string }) =>
      ipcRenderer.invoke(IPC.stock.getMovements, params),
    exportInventory: (format: 'csv' | 'pdf') =>
      ipcRenderer.invoke(IPC.stock.exportInventory, { format })
  },
  catalog: {
    createProduct: (input: unknown) => ipcRenderer.invoke(IPC.catalog.createProduct, input),
    updateProduct: (id: string, changes: unknown) =>
      ipcRenderer.invoke(IPC.catalog.updateProduct, { id, changes }),
    deleteProduct: (id: string) => ipcRenderer.invoke(IPC.catalog.deleteProduct, { id }),
    search: (query: string, limit?: number) =>
      ipcRenderer.invoke(IPC.catalog.search, { query, limit }),
    getByBarcode: (barcode: string) => ipcRenderer.invoke(IPC.catalog.getByBarcode, { barcode }),
    getCategories: () => ipcRenderer.invoke(IPC.catalog.getCategories),
    importFromFile: () => ipcRenderer.invoke(IPC.catalog.importFromFile),
    export: (format: 'csv' | 'xlsx') => ipcRenderer.invoke(IPC.catalog.export, { format })
  },
  reports: {
    getDailyStats: (dateFrom: string, dateTo: string) =>
      ipcRenderer.invoke(IPC.reports.getDailyStats, { dateFrom, dateTo }),
    getTopProducts: (limit?: number, dateFrom?: string, dateTo?: string) =>
      ipcRenderer.invoke(IPC.reports.getTopProducts, { limit, dateFrom, dateTo }),
    getProfitAnalysis: (dateFrom: string, dateTo: string) =>
      ipcRenderer.invoke(IPC.reports.getProfitAnalysis, { dateFrom, dateTo }),
    getCashClosures: (limit?: number) => ipcRenderer.invoke(IPC.reports.getCashClosures, { limit }),
    exportForAccounting: (dateFrom: string, dateTo: string) =>
      ipcRenderer.invoke(IPC.reports.exportForAccounting, { dateFrom, dateTo }),
    getDashboard: () => ipcRenderer.invoke(IPC.reports.getDashboard)
  },
  settings: {
    getAll: () => ipcRenderer.invoke(IPC.settings.getAll),
    update: (key: string, value: string) => ipcRenderer.invoke(IPC.settings.update, { key, value }),
    completeSetup: (payload: {
      nom_boutique: string
      adresse_boutique?: string
      numero_nif?: string
      tva_standard: string
      tva_reduite: string
      imprimante_nom?: string
      recu_virtuel: boolean
    }) => ipcRenderer.invoke(IPC.settings.completeSetup, payload),
    exportBackup: () => ipcRenderer.invoke(IPC.settings.exportBackup),
    restoreBackup: () => ipcRenderer.invoke(IPC.settings.restoreBackup),
    pickFile: () => ipcRenderer.invoke(IPC.settings.pickFile),
    pickFolder: () => ipcRenderer.invoke(IPC.settings.pickFolder),
    runAutoBackupNow: () => ipcRenderer.invoke(IPC.settings.runAutoBackupNow),
    getPrinters: () => ipcRenderer.invoke(IPC.settings.getPrinters),
    getLicenseStatus: () => ipcRenderer.invoke(IPC.settings.getLicenseStatus),
    activateLicense: (key: string) => ipcRenderer.invoke(IPC.settings.activateLicense, { key })
  }
}

export type PosApi = typeof api

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.api = api
}
