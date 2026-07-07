import { app, BrowserWindow, shell } from 'electron'
import { join } from 'path'
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import { getIconPath } from './icon'
import { closeDatabase, getUserDataPath, initDatabase } from './database'
import { SalesService } from './services/SalesService'
import { StockService } from './services/StockService'
import { CatalogService } from './services/CatalogService'
import { ReportService } from './services/ReportService'
import { SettingsService } from './services/SettingsService'
import { BackupService } from './services/BackupService'
import { registerSalesHandlers } from './handlers/sales'
import { registerStockHandlers } from './handlers/stock'
import { registerCatalogHandlers } from './handlers/catalog'
import { registerReportsHandlers } from './handlers/reports'
import { registerSettingsHandlers } from './handlers/settings'
import { registerPrintingHandlers } from './handlers/printing'
import { buildAppMenu } from './menu'
import { initAutoUpdater } from './updater'
import { LicenseService } from './license/LicenseService'

// Filet de sécurité : une exception/rejet non intercepté ne doit jamais tuer
// silencieusement l'application en pleine vente. On log et on continue.
process.on('uncaughtException', (error) => {
  console.error('Exception non interceptée (process principal):', error)
})

process.on('unhandledRejection', (reason) => {
  console.error('Rejet de promesse non géré (process principal):', reason)
})

const VERIFICATION_BACKUP_MS = 6 * 60 * 60 * 1000 // 6h

let mainWindow: BrowserWindow | null = null

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    show: false,
    icon: getIconPath(),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.on('ready-to-show', () => {
    win.show()
  })

  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null
  })

  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('mg.appicerie.pos')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  const userDataPath = getUserDataPath()
  const db = initDatabase(userDataPath)
  const dbPath = join(userDataPath, 'pos-desktop.sqlite3')

  const salesService = new SalesService(db)
  const stockService = new StockService(db)
  const catalogService = new CatalogService(db)
  const reportService = new ReportService(db)
  const settingsService = new SettingsService(db)
  const backupService = new BackupService(settingsService, dbPath)
  const licenseService = new LicenseService(settingsService)

  registerSalesHandlers(salesService)
  registerStockHandlers(stockService, catalogService)
  registerCatalogHandlers(catalogService)
  registerReportsHandlers(reportService)
  registerSettingsHandlers(settingsService, backupService, licenseService, dbPath)
  registerPrintingHandlers(() => mainWindow, settingsService)

  buildAppMenu(() => mainWindow)

  mainWindow = createWindow()
  initAutoUpdater(() => mainWindow)

  // Sauvegarde automatique : une vérification peu après le démarrage, puis
  // en continu tant que l'application reste ouverte (poste de caisse allumé toute la journée).
  setTimeout(() => backupService.checkAndRun(), 10_000)
  setInterval(() => backupService.checkAndRun(), VERIFICATION_BACKUP_MS)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) mainWindow = createWindow()
  })
})

app.on('window-all-closed', () => {
  closeDatabase()
  if (process.platform !== 'darwin') app.quit()
})
