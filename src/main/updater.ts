import { app, BrowserWindow, dialog } from 'electron'
import { autoUpdater } from 'electron-updater'

const VERIFICATION_MAJ_MS = 4 * 60 * 60 * 1000 // 4h

/**
 * Vérifie les mises à jour via GitHub Releases (voir "publish" dans electron-builder.yml).
 * L'application reste 100% fonctionnelle hors-ligne : un échec de vérification
 * (pas d'internet) est simplement ignoré, sans impacter l'usage normal de la caisse.
 */
export function initAutoUpdater(getWindow: () => BrowserWindow | null): void {
  if (!app.isPackaged) return

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('update-downloaded', (info) => {
    const win = getWindow()
    const options = {
      type: 'info' as const,
      title: 'Mise à jour disponible',
      message: `Une nouvelle version (${info.version}) a été téléchargée.`,
      detail: 'Elle sera installée au prochain redémarrage. Redémarrer maintenant ?',
      buttons: ['Redémarrer maintenant', 'Plus tard'],
      defaultId: 0,
      cancelId: 1
    }

    const promise = win ? dialog.showMessageBox(win, options) : dialog.showMessageBox(options)
    promise.then(({ response }) => {
      if (response === 0) autoUpdater.quitAndInstall()
    })
  })

  autoUpdater.on('error', (err) => {
    console.error('Vérification des mises à jour impossible (hors-ligne ?):', err.message)
  })

  const check = (): void => {
    autoUpdater.checkForUpdates().catch((err) => {
      console.error('Vérification des mises à jour impossible (hors-ligne ?):', err.message)
    })
  }

  setTimeout(check, 15_000)
  setInterval(check, VERIFICATION_MAJ_MS)
}
