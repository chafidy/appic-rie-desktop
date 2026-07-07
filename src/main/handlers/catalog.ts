import { dialog, ipcMain } from 'electron'
import { IPC } from '@shared/ipc-channels'
import { CatalogService } from '../services/CatalogService'
import {
  catalogExportSchema,
  createProductSchema,
  deleteProductSchema,
  getByBarcodeSchema,
  parseOrThrow,
  searchSchema,
  updateProductSchema
} from '../validation'

export function registerCatalogHandlers(service: CatalogService): void {
  ipcMain.handle(IPC.catalog.createProduct, (_event, input) =>
    service.createProduct(parseOrThrow(createProductSchema, input))
  )

  ipcMain.handle(IPC.catalog.updateProduct, (_event, payload) => {
    const { id, changes } = parseOrThrow(updateProductSchema, payload)
    return service.updateProduct(id, changes)
  })

  ipcMain.handle(IPC.catalog.deleteProduct, (_event, payload) => {
    const { id } = parseOrThrow(deleteProductSchema, payload)
    return service.deleteProduct(id)
  })

  ipcMain.handle(IPC.catalog.search, (_event, payload) => {
    const { query, limit } = parseOrThrow(searchSchema, payload)
    return service.search(query, limit)
  })

  ipcMain.handle(IPC.catalog.getByBarcode, (_event, payload) => {
    const { barcode } = parseOrThrow(getByBarcodeSchema, payload)
    return service.getByBarcode(barcode)
  })

  ipcMain.handle(IPC.catalog.getCategories, () => service.getCategories())

  ipcMain.handle(IPC.catalog.importFromFile, async () => {
    const { filePaths } = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Fichiers tableur', extensions: ['csv', 'xlsx', 'xls'] }]
    })
    if (filePaths.length === 0) return { inserted: 0, errors: ['Aucun fichier sélectionné'] }
    return service.importFromFile(filePaths[0])
  })

  ipcMain.handle(IPC.catalog.export, async (_event, payload) => {
    const { format } = parseOrThrow(catalogExportSchema, payload)
    const { filePath } = await dialog.showSaveDialog({
      defaultPath: `catalogue.${format}`,
      filters: [{ name: format.toUpperCase(), extensions: [format] }]
    })
    if (!filePath) return { success: false, filePath: '' }
    return { success: true, ...service.exportToFile(filePath) }
  })
}
