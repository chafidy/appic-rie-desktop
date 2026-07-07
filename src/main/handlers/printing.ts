import { BrowserWindow, ipcMain } from 'electron'
import { IPC } from '@shared/ipc-channels'
import type { PrintResult, PrinterInfo } from '@shared/types'
import { SettingsService } from '../services/SettingsService'

export function registerPrintingHandlers(
  getWindow: () => BrowserWindow | null,
  settingsService: SettingsService
): void {
  ipcMain.handle(IPC.settings.getPrinters, async (): Promise<PrinterInfo[]> => {
    const win = getWindow()
    if (!win) return []
    const printers = await win.webContents.getPrintersAsync()
    return printers.map((p) => ({
      name: p.name,
      displayName: p.displayName,
      isDefault: p.isDefault
    }))
  })

  ipcMain.handle(IPC.sales.printReceipt, async (): Promise<PrintResult> => {
    const win = getWindow()
    if (!win) return { success: false, error: 'Fenêtre principale introuvable' }

    const recuVirtuel = settingsService.getValue('recu_virtuel', '1') === '1'
    const imprimanteNom = settingsService.getValue('imprimante_nom', '')

    if (recuVirtuel || !imprimanteNom) {
      return new Promise((resolve) => {
        win.webContents.print({ silent: false, printBackground: true }, (success, error) => {
          resolve(
            success
              ? { success: true, method: 'virtuel' }
              : { success: false, error: error || 'Impression annulée' }
          )
        })
      })
    }

    return new Promise((resolve) => {
      win.webContents.print(
        {
          silent: true,
          deviceName: imprimanteNom,
          printBackground: true,
          margins: { marginType: 'none' }
        },
        (success, error) => {
          resolve(
            success
              ? { success: true, method: 'thermal' }
              : { success: false, error: error || "Échec de l'impression thermique" }
          )
        }
      )
    })
  })
}
