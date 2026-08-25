import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const DB_PATH = path.join(DB_DIR, "jobs.db");

// Initialize Database singleton
let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    initSchema(db);
  }
  return db;
}

function initSchema(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL UNIQUE,
      company_name TEXT NOT NULL,
      ats_type TEXT NOT NULL, -- 'greenhouse' | 'lever' | 'ashby' | 'workable' | 'custom'
      status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'syncing' | 'error'
      last_error TEXT,
      last_synced_at DATETIME,
      job_count INTEGER DEFAULT 0,
      added_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      url TEXT NOT NULL UNIQUE,
      company_name TEXT NOT NULL,
      location TEXT DEFAULT 'Not Specified',
      is_remote INTEGER DEFAULT 0,
      department TEXT DEFAULT 'General',
      salary TEXT,
      description TEXT,
      posted_date TEXT,
      first_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
      content_hash TEXT NOT NULL,
      user_status TEXT DEFAULT 'default', -- 'default' | 'saved' | 'applied' | 'hidden'
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (source_id) REFERENCES sources(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_source_id ON jobs(source_id);
    CREATE INDEX IF NOT EXISTS idx_jobs_first_seen ON jobs(first_seen);
    CREATE INDEX IF NOT EXISTS idx_jobs_content_hash ON jobs(content_hash);
    CREATE INDEX IF NOT EXISTS idx_jobs_user_status ON jobs(user_status);
  `);
}

export default getDb;
