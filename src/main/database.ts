import Database from 'better-sqlite3'
import { join } from 'path'
import { readFileSync } from 'fs'
import { is } from '@electron-toolkit/utils'
import { app } from 'electron'

let db: Database.Database | null = null

export function initDatabase(userDataPath: string): Database.Database {
  const dbPath = join(userDataPath, 'pos-desktop.sqlite3')
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  const migrationPath = is.dev
    ? join(__dirname, '../../src/main/migrations/001_init_schema.sql')
    : join(process.resourcesPath, 'migrations/001_init_schema.sql')

  const schema = readFileSync(migrationPath, 'utf-8')
  db.exec(schema)

  applyIncrementalMigrations(db)

  return db
}

// Ajustements de schéma pour les bases déjà créées avant l'ajout de certaines colonnes
// (CREATE TABLE IF NOT EXISTS n'altère pas une table existante).
function applyIncrementalMigrations(db: Database.Database): void {
  const productColumns = db.prepare('PRAGMA table_info(products)').all() as { name: string }[]
  const hasUnite = productColumns.some((col) => col.name === 'unite')
  if (!hasUnite) {
    db.exec("ALTER TABLE products ADD COLUMN unite TEXT NOT NULL DEFAULT 'pièce'")
  }
}

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('La base de données n\'a pas été initialisée')
  }
  return db
}

export function closeDatabase(): void {
  db?.close()
  db = null
}

export function getUserDataPath(): string {
  return app.getPath('userData')
}
