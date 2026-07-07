import { dialog, ipcMain } from 'electron'
import { IPC } from '@shared/ipc-channels'
import { StockService } from '../services/StockService'
import { CatalogService } from '../services/CatalogService'
import {
  exportFormatSchema,
  getMovementsSchema,
  parseOrThrow,
  productIdQtySchema,
  recordLossSchema
} from '../validation'

export function registerStockHandlers(
  service: StockService,
  catalogService: CatalogService
): void {
  ipcMain.handle(IPC.stock.getInventory, () => service.getInventory())

  ipcMain.handle(IPC.stock.recordInbound, (_event, payload) => {
    const { productId, qty, notes } = parseOrThrow(productIdQtySchema, payload)
    return service.recordInbound(productId, qty, notes)
  })

  ipcMain.handle(IPC.stock.recordLoss, (_event, payload) => {
    const { productId, qty, reason, notes } = parseOrThrow(recordLossSchema, payload)
    return service.recordLoss(productId, qty, reason, notes)
  })

  ipcMain.handle(IPC.stock.getLowStockAlerts, () => service.getLowStockAlerts())

  ipcMain.handle(IPC.stock.getMovements, (_event, params) =>
    service.getMovements(parseOrThrow(getMovementsSchema, params ?? {}))
  )

  ipcMain.handle(IPC.stock.exportInventory, async (_event, payload) => {
    const { format } = parseOrThrow(exportFormatSchema, payload)
    const { filePath } = await dialog.showSaveDialog({
      defaultPath: `inventaire.${format === 'csv' ? 'csv' : 'xlsx'}`,
      filters: [{ name: format.toUpperCase(), extensions: [format === 'csv' ? 'csv' : 'xlsx'] }]
    })
    if (!filePath) return { success: false, filePath: '' }
    return { success: true, ...catalogService.exportToFile(filePath) }
  })
}
