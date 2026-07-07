import { dialog, ipcMain } from 'electron'
import { IPC } from '@shared/ipc-channels'
import { ReportService } from '../services/ReportService'
import {
  dateRangeSchema,
  getCashClosuresSchema,
  getTopProductsSchema,
  parseOrThrow
} from '../validation'

export function registerReportsHandlers(service: ReportService): void {
  ipcMain.handle(IPC.reports.getDailyStats, (_event, payload) => {
    const { dateFrom, dateTo } = parseOrThrow(dateRangeSchema, payload)
    return service.getDailyStats(dateFrom, dateTo)
  })

  ipcMain.handle(IPC.reports.getTopProducts, (_event, payload) => {
    const { limit, dateFrom, dateTo } = parseOrThrow(getTopProductsSchema, payload)
    return service.getTopProducts(limit, dateFrom, dateTo)
  })

  ipcMain.handle(IPC.reports.getProfitAnalysis, (_event, payload) => {
    const { dateFrom, dateTo } = parseOrThrow(dateRangeSchema, payload)
    return service.getProfitAnalysis(dateFrom, dateTo)
  })

  ipcMain.handle(IPC.reports.getCashClosures, (_event, payload) => {
    const { limit } = parseOrThrow(getCashClosuresSchema, payload ?? {})
    return service.getCashClosures(limit)
  })

  ipcMain.handle(IPC.reports.exportForAccounting, async (_event, payload) => {
    const { dateFrom, dateTo } = parseOrThrow(dateRangeSchema, payload)
    const { filePath } = await dialog.showSaveDialog({
      defaultPath: 'export-comptabilite.csv',
      filters: [{ name: 'CSV', extensions: ['csv'] }]
    })
    if (!filePath) return { success: false, filePath: '' }
    return { success: true, ...service.exportForAccounting(filePath, dateFrom, dateTo) }
  })

  ipcMain.handle(IPC.reports.getDashboard, () => service.getDashboard())
}
