const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');
const fs = require('fs');

function getDatabasePath() {
  const configuredPath = process.env.DATABASE_PATH;
  const databasePath = configuredPath
    ? path.resolve(configuredPath)
    : path.resolve(__dirname, '..', 'data', 'propulse.db');

  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  return databasePath;
}

async function setupDb() {
  const db = await open({
    filename: getDatabasePath(),
    driver: sqlite3.Database
  });

  // Enable WAL mode for better concurrency
  await db.exec('PRAGMA journal_mode = WAL');
  // Set a busy timeout to handle lock contention
  await db.exec('PRAGMA busy_timeout = 5000');

  await db.exec(`
    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      status TEXT DEFAULT 'inactive', -- 'inactive', 'active', 'suspended'
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('member', 'owner', 'admin')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      expires_at DATETIME NOT NULL,
      revoked_at DATETIME,
      ip_address TEXT,
      user_agent TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS pilots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      start_date DATETIME,
      end_date DATETIME,
      setup_fee REAL DEFAULT 1500.0,
      status TEXT DEFAULT 'pending', -- 'pending', 'active', 'completed', 'converted'
      conversion_status TEXT DEFAULT 'not_started',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS pilot_checklist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pilot_id INTEGER,
      step_name TEXT NOT NULL,
      status TEXT DEFAULT 'pending', -- 'pending', 'completed'
      completed_at DATETIME,
      FOREIGN KEY (pilot_id) REFERENCES pilots(id)
    );

    CREATE TABLE IF NOT EXISTS agents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      config TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      name TEXT NOT NULL,
      address TEXT,
      description TEXT,
      units INTEGER,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS knowledge_base (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      agent_id INTEGER,
      content TEXT,
      FOREIGN KEY (company_id) REFERENCES companies(id),
      FOREIGN KEY (agent_id) REFERENCES agents(id)
    );

    CREATE TABLE IF NOT EXISTS maintenance_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      property_id INTEGER,
      tenant_name TEXT,
      issue TEXT,
      priority TEXT DEFAULT 'normal',
      status TEXT DEFAULT 'open',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id),
      FOREIGN KEY (property_id) REFERENCES properties(id)
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      name TEXT NOT NULL,
      type TEXT,
      status TEXT DEFAULT 'processing',
      summary TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      property_id INTEGER,
      prospect_name TEXT,
      time TEXT,
      status TEXT DEFAULT 'scheduled',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id),
      FOREIGN KEY (property_id) REFERENCES properties(id)
    );

    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      company_name TEXT,
      contact_name TEXT,
      email TEXT,
      status TEXT DEFAULT 'new',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS billing (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      customer_id INTEGER,
      amount REAL,
      status TEXT DEFAULT 'unpaid',
      plan TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      agent_id INTEGER,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      payload TEXT,
      result TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id),
      FOREIGN KEY (agent_id) REFERENCES agents(id)
    );

    CREATE TABLE IF NOT EXISTS crm_leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      external_id TEXT,
      name TEXT,
      email TEXT,
      source TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS crm_appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      external_id TEXT,
      property_name TEXT,
      prospect_name TEXT,
      appointment_time TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS webhooks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      url TEXT NOT NULL,
      event_type TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS integrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      name TEXT NOT NULL,
      status TEXT DEFAULT 'connected',
      last_sync DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS outbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      recipient TEXT NOT NULL,
      subject TEXT,
      body TEXT,
      status TEXT DEFAULT 'pending',
      sent_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    -- AppFolio Integration Tables (Phase 1: Properties & Units)
    CREATE TABLE IF NOT EXISTS appfolio_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      subdomain TEXT NOT NULL,
      api_key TEXT NOT NULL,
      status TEXT DEFAULT 'disconnected',
      last_sync DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS appfolio_properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      appfolio_id TEXT NOT NULL UNIQUE,
      name TEXT,
      reference TEXT,
      property_type TEXT,
      address TEXT,
      city TEXT,
      state TEXT,
      zip TEXT,
      total_units INTEGER DEFAULT 0,
      raw_data TEXT,
      status TEXT DEFAULT 'active',
      last_synced DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE TABLE IF NOT EXISTS appfolio_units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      property_id INTEGER,
      appfolio_id TEXT NOT NULL UNIQUE,
      appfolio_property_id TEXT,
      name TEXT,
      unit_type TEXT,
      square_feet REAL,
      bedrooms INTEGER DEFAULT 0,
      bathrooms REAL DEFAULT 0,
      rent REAL DEFAULT 0,
      status TEXT DEFAULT 'vacant',
      raw_data TEXT,
      last_synced DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id),
      FOREIGN KEY (property_id) REFERENCES appfolio_properties(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS sync_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      integration_name TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      records_processed INTEGER DEFAULT 0,
      error TEXT,
      started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    -- Phase 2: AppFolio Work Orders
    CREATE TABLE IF NOT EXISTS appfolio_work_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      maintenance_request_id INTEGER,
      local_property_id INTEGER,
      appfolio_id TEXT UNIQUE,
      title TEXT,
      description TEXT,
      priority TEXT DEFAULT 'normal',
      category TEXT DEFAULT 'Maintenance',
      status TEXT DEFAULT 'open',
      source TEXT DEFAULT 'Prop Pulse',
      requested_by TEXT,
      requested_date TEXT,
      assigned_to TEXT,
      vendor_id TEXT,
      estimated_cost REAL,
      actual_cost REAL,
      completed_date TEXT,
      notes TEXT,
      resolution TEXT,
      raw_data TEXT,
      synced_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id),
      FOREIGN KEY (maintenance_request_id) REFERENCES maintenance_requests(id) ON DELETE SET NULL
    );

    -- Outbound Email Log
    CREATE TABLE IF NOT EXISTS email_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER DEFAULT 1,
      to_address TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      sent_at DATETIME,
      error TEXT,
      batch_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS email_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER DEFAULT 1,
      host TEXT DEFAULT 'smtp.gmail.com',
      port INTEGER DEFAULT 587,
      secure INTEGER DEFAULT 0,
      user TEXT,
      pass TEXT,
      from_name TEXT DEFAULT 'Prop Pulse',
      from_email TEXT DEFAULT 'noreply@propelai.com',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await db.run('DELETE FROM sessions WHERE expires_at <= CURRENT_TIMESTAMP OR revoked_at IS NOT NULL');

  return db;
}

module.exports = { setupDb, getDatabasePath };
