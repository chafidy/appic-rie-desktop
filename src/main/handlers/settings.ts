import { app, dialog, ipcMain } from 'electron'
import { copyFileSync, existsSync, unlinkSync } from 'fs'
import { IPC } from '@shared/ipc-channels'
import type { RestoreBackupResult } from '@shared/types'
import { SettingsService } from '../services/SettingsService'
import { BackupService } from '../services/BackupService'
import { LicenseService } from '../license/LicenseService'
import { closeDatabase } from '../database'
import {
  activateLicenseSchema,
  completeSetupSchema,
  parseOrThrow,
  updateSettingSchema
} from '../validation'

export function registerSettingsHandlers(
  service: SettingsService,
  backupService: BackupService,
  licenseService: LicenseService,
  dbPath: string
): void {
  ipcMain.handle(IPC.settings.getAll, () => service.getAll())

  ipcMain.handle(IPC.settings.update, (_event, payload) => {
    const { key, value } = parseOrThrow(updateSettingSchema, payload)
    return service.update(key, value)
  })

  ipcMain.handle(IPC.settings.completeSetup, (_event, payload) => {
    const data = parseOrThrow(completeSetupSchema, payload)
    return service.updateMany({
      nom_boutique: data.nom_boutique,
      adresse_boutique: data.adresse_boutique ?? '',
      numero_nif: data.numero_nif ?? '',
      tva_standard: data.tva_standard,
      tva_reduite: data.tva_reduite,
      imprimante_nom: data.imprimante_nom ?? '',
      recu_virtuel: data.recu_virtuel ? '1' : '0',
      setup_termine: '1'
    })
  })

  ipcMain.handle(IPC.settings.exportBackup, async () => {
    const { filePath } = await dialog.showSaveDialog({
      defaultPath: `backup-${new Date().toISOString().slice(0, 10)}.sqlite3`,
      filters: [{ name: 'Base SQLite', extensions: ['sqlite3'] }]
    })
    if (!filePath) return { success: false, filePath: '' }
    return service.exportBackup(dbPath, filePath)
  })

  ipcMain.handle(IPC.settings.pickFile, async () => {
    const { filePaths } = await dialog.showOpenDialog({ properties: ['openFile'] })
    return filePaths[0] ?? null
  })

  ipcMain.handle(IPC.settings.pickFolder, async () => {
    const { filePaths } = await dialog.showOpenDialog({ properties: ['openDirectory'] })
    return filePaths[0] ?? null
  })

  ipcMain.handle(IPC.settings.runAutoBackupNow, () => {
    const dossier = service.getValue('backup_dossier', '')
    if (!dossier) throw new Error("Aucun dossier de sauvegarde n'est configuré")
    return backupService.runNow(dossier)
  })

  ipcMain.handle(IPC.settings.restoreBackup, async (): Promise<RestoreBackupResult> => {
    const { filePaths } = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Base SQLite', extensions: ['sqlite3'] }]
    })
    if (filePaths.length === 0) return { success: false, cancelled: true }

    const { response } = await dialog.showMessageBox({
      type: 'warning',
      buttons: ['Annuler', 'Restaurer et redémarrer'],
      defaultId: 0,
      cancelId: 0,
      title: 'Confirmer la restauration',
      message: 'Cette action va remplacer toutes les données actuelles par celles de la sauvegarde.',
      detail: "L'application va redémarrer pour finaliser la restauration. Cette action est irréversible."
    })
    if (response !== 1) return { success: false, cancelled: true }

    closeDatabase()
    for (const suffix of ['-wal', '-shm']) {
      const sidecar = dbPath + suffix
      if (existsSync(sidecar)) unlinkSync(sidecar)
    }
    copyFileSync(filePaths[0], dbPath)

    app.relaunch()
    app.exit(0)
    return { success: true }
  })

  ipcMain.handle(IPC.settings.getLicenseStatus, () => licenseService.getStatus())

  ipcMain.handle(IPC.settings.activateLicense, (_event, payload) => {
    const { key } = parseOrThrow(activateLicenseSchema, payload)
    return licenseService.activate(key)
  })
}
