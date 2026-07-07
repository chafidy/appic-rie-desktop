import type Database from 'better-sqlite3'
import { copyFileSync } from 'fs'
import type { Setting } from '@shared/types'

export class SettingsService {
  constructor(private db: Database.Database) {}

  getAll(): Setting[] {
    return this.db.prepare('SELECT * FROM settings ORDER BY category, key').all() as Setting[]
  }

  getValue(key: string, fallback = ''): string {
    const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
      | { value: string }
      | undefined
    return row?.value ?? fallback
  }

  update(key: string, value: string): { success: boolean } {
    this.db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(value, key)
    return { success: true }
  }

  updateMany(values: Record<string, string>): { success: boolean } {
    const run = this.db.transaction(() => {
      for (const [key, value] of Object.entries(values)) {
        this.db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(value, key)
      }
    })
    run()
    return { success: true }
  }

  /** Force l'écriture du WAL dans le fichier principal avant toute copie de la base. */
  checkpoint(): void {
    this.db.pragma('wal_checkpoint(FULL)')
  }

  exportBackup(dbPath: string, destPath: string): { success: boolean; filePath: string } {
    this.checkpoint()
    copyFileSync(dbPath, destPath)
    return { success: true, filePath: destPath }
  }
}
