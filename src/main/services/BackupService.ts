import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'fs'
import { join } from 'path'
import { SettingsService } from './SettingsService'

const MAX_BACKUPS_CONSERVES = 14

export class BackupService {
  constructor(
    private settingsService: SettingsService,
    private dbPath: string
  ) {}

  private isDue(): boolean {
    const frequence = this.settingsService.getValue('backup_frequence', 'quotidien')
    const derniere = this.settingsService.getValue('backup_derniere_date', '')
    if (!derniere) return true

    const derniereDate = new Date(derniere)
    const joursEcoules = (Date.now() - derniereDate.getTime()) / (1000 * 60 * 60 * 24)
    return frequence === 'hebdomadaire' ? joursEcoules >= 7 : joursEcoules >= 1
  }

  /** Vérifie si une sauvegarde automatique est due et l'exécute le cas échéant. */
  checkAndRun(): { ran: boolean } {
    const active = this.settingsService.getValue('backup_auto_active', '0') === '1'
    const dossier = this.settingsService.getValue('backup_dossier', '')
    if (!active || !dossier || !this.isDue()) return { ran: false }

    this.runNow(dossier)
    return { ran: true }
  }

  /** Exécute une sauvegarde immédiatement, indépendamment de la planification. */
  runNow(dossier: string): { success: boolean; filePath: string } {
    if (!existsSync(dossier)) {
      mkdirSync(dossier, { recursive: true })
    }

    this.settingsService.checkpoint()

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const filePath = join(dossier, `pos-desktop-backup-${timestamp}.sqlite3`)
    copyFileSync(this.dbPath, filePath)

    this.settingsService.update('backup_derniere_date', new Date().toISOString())
    this.pruneOldBackups(dossier)

    return { success: true, filePath }
  }

  private pruneOldBackups(dossier: string): void {
    const files = readdirSync(dossier)
      .filter((f) => f.startsWith('pos-desktop-backup-') && f.endsWith('.sqlite3'))
      .map((f) => ({ name: f, mtime: statSync(join(dossier, f)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime)

    for (const file of files.slice(MAX_BACKUPS_CONSERVES)) {
      unlinkSync(join(dossier, file.name))
    }
  }
}
