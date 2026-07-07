import { app, BrowserWindow, dialog, Menu, type MenuItemConstructorOptions, shell } from 'electron'
import { is } from '@electron-toolkit/utils'
import { IPC } from '@shared/ipc-channels'
import type { PageKey } from '@shared/types'

function navigate(getWindow: () => BrowserWindow | null, page: PageKey): void {
  getWindow()?.webContents.send(IPC.app.navigate, page)
}

export function buildAppMenu(getWindow: () => BrowserWindow | null): void {
  const isMac = process.platform === 'darwin'

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.getName(),
            submenu: [
              { role: 'about' as const },
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const }
            ]
          }
        ]
      : []),
    {
      label: 'Fichier',
      submenu: [
        {
          label: 'Nouvelle vente',
          accelerator: 'CmdOrCtrl+N',
          click: () => navigate(getWindow, 'caisse')
        },
        { type: 'separator' },
        {
          label: 'Ouvrir le dossier des données',
          click: () => shell.openPath(app.getPath('userData'))
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit', label: 'Quitter' }
      ]
    },
    {
      label: 'Édition',
      submenu: [
        { role: 'undo', label: 'Annuler' },
        { role: 'redo', label: 'Rétablir' },
        { type: 'separator' },
        { role: 'cut', label: 'Couper' },
        { role: 'copy', label: 'Copier' },
        { role: 'paste', label: 'Coller' },
        { role: 'selectAll', label: 'Tout sélectionner' }
      ]
    },
    {
      label: 'Fenêtre',
      submenu: [
        { role: 'minimize', label: 'Réduire' },
        { role: 'zoom', label: 'Agrandir' },
        { role: 'togglefullscreen', label: 'Plein écran' },
        ...(is.dev
          ? [
              { type: 'separator' as const },
              { role: 'reload' as const, label: 'Recharger' },
              { role: 'toggleDevTools' as const, label: 'Outils de développement' }
            ]
          : []),
        { type: 'separator' },
        { role: 'close', label: 'Fermer' }
      ]
    },
    {
      label: 'Paramètres',
      submenu: [
        {
          label: 'Configuration…',
          accelerator: 'CmdOrCtrl+,',
          click: () => navigate(getWindow, 'configuration')
        }
      ]
    },
    {
      label: 'Aide',
      submenu: [
        {
          label: 'À propos d\'Appicérie Caisse',
          click: () => {
            const win = getWindow()
            const options = {
              type: 'info' as const,
              title: 'À propos',
              message: 'Appicérie Caisse',
              detail: `Version ${app.getVersion()}\nLogiciel de caisse desktop hors-ligne pour Madagascar.\nDevise : Ariary (Ar)`
            }
            if (win) dialog.showMessageBox(win, options)
            else dialog.showMessageBox(options)
          }
        }
      ]
    }
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
