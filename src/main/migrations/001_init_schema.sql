-- Schéma initial de la base de données du logiciel de caisse
-- Devise : Ariary malgache (Ar)

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  barcode TEXT UNIQUE,
  nom TEXT NOT NULL,
  description TEXT,
  categorie TEXT,
  prix_ht REAL NOT NULL,
  prix_ttc REAL NOT NULL,
  cout_unitaire REAL DEFAULT 0,
  unite TEXT NOT NULL DEFAULT 'pièce',
  marge_percent REAL GENERATED ALWAYS AS (
    CASE WHEN cout_unitaire > 0
      THEN ((prix_ht - cout_unitaire) / cout_unitaire) * 100
      ELSE 0
    END
  ) STORED,
  qty_on_hand INTEGER DEFAULT 0,
  seuil_alerte_stock INTEGER DEFAULT 5,
  photo_path TEXT,
  actif INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT DEFAULT (datetime('now', 'localtime')),

  CHECK(prix_ttc >= 0),
  CHECK(cout_unitaire >= 0)
);

CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_categorie ON products(categorie);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  numero_ticket INTEGER,
  items_count INTEGER NOT NULL,
  montant_ht REAL NOT NULL,
  montant_tva REAL NOT NULL,
  montant_ttc REAL NOT NULL,
  remise_montant REAL DEFAULT 0,
  remise_percent REAL DEFAULT 0,
  methode_paiement TEXT NOT NULL, -- 'espèces', 'carte', 'mobile'
  montant_recu REAL,
  monnaie REAL,
  statut TEXT DEFAULT 'completed', -- 'completed', 'cancelled'
  notes TEXT,
  vendeur_id TEXT DEFAULT 'vendeur_1',

  CHECK(montant_ttc > 0),
  CHECK(montant_recu IS NULL OR montant_recu >= montant_ttc)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_numero_ticket ON transactions(numero_ticket);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_statut ON transactions(statut);

CREATE TABLE IF NOT EXISTS transaction_items (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  quantite INTEGER NOT NULL,
  prix_unitaire REAL NOT NULL,
  montant_ht REAL GENERATED ALWAYS AS (quantite * prix_unitaire) STORED,

  FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id),
  CHECK(quantite > 0)
);

CREATE INDEX IF NOT EXISTS idx_transaction_items_tx_id ON transaction_items(transaction_id);

CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  type TEXT NOT NULL, -- 'vente', 'entree', 'perte', 'ajustement'
  qty_before INTEGER NOT NULL,
  qty_change INTEGER NOT NULL,
  qty_after INTEGER GENERATED ALWAYS AS (qty_before + qty_change) STORED,
  reference_tx_id TEXT,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now', 'localtime')),

  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (reference_tx_id) REFERENCES transactions(id)
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_date ON stock_movements(created_at);

CREATE TABLE IF NOT EXISTS cash_closures (
  id TEXT PRIMARY KEY,
  date TEXT UNIQUE NOT NULL,
  montant_ouverture REAL DEFAULT 0,
  montant_fermeture REAL NOT NULL,
  montant_compte REAL NOT NULL,
  difference REAL GENERATED ALWAYS AS (montant_compte - montant_fermeture) STORED,
  nombre_transactions INTEGER,
  montant_total_ventes REAL,
  statut TEXT DEFAULT 'pending', -- 'pending', 'validee', 'discrepance'
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now', 'localtime')),
  validated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_cash_closures_date ON cash_closures(date);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  category TEXT,
  description TEXT
);

INSERT OR IGNORE INTO settings (key, value, category, description) VALUES
  ('tva_standard', '20', 'taxes', 'TVA standard %'),
  ('tva_reduite', '5', 'taxes', 'TVA réduite %'),
  ('devise', 'Ar', 'general', 'Devise utilisée'),
  ('nom_boutique', 'Ma Boutique', 'general', 'Nom affiché'),
  ('adresse_boutique', '', 'general', 'Adresse boutique'),
  ('numero_nif', '', 'general', 'NIF pour factures'),
  ('imprimante_nom', '', 'paiement', 'Nom imprimante thermique'),
  ('format_ticket', 'thermal', 'affichage', 'thermal ou A4'),
  ('langue', 'fr', 'general', 'Langue de l''interface'),
  ('recu_virtuel', '1', 'paiement', 'Reçu virtuel (aucune imprimante physique)'),
  ('backup_auto_active', '0', 'sauvegarde', 'Sauvegarde automatique activée'),
  ('backup_dossier', '', 'sauvegarde', 'Dossier de destination des sauvegardes automatiques'),
  ('backup_frequence', 'quotidien', 'sauvegarde', 'quotidien ou hebdomadaire'),
  ('backup_derniere_date', '', 'sauvegarde', 'Date de la dernière sauvegarde automatique'),
  ('setup_termine', '0', 'general', 'Assistant de première configuration terminé'),
  ('licence_cle', '', 'licence', 'Clé de licence activée'),
  ('licence_premier_lancement', '', 'licence', 'Date du tout premier lancement (période d''essai)');
