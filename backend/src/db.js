const { Pool } = require('pg');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const isPostgres = !!process.env.DATABASE_URL;
let pgPool = null;
let sqliteDb = null;

if (isPostgres) {
  console.log('📡 DB Connection: PostgreSQL detected');
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false }
  });
} else {
  console.log('💾 DB Connection: SQLite detected (local file)');
  const dbPath = path.resolve(__dirname, '../database.sqlite');
  sqliteDb = new sqlite3.Database(dbPath);
}

/**
 * Universal Database Query Runner
 * Translates PostgreSQL $1, $2 syntax into SQLite ? syntax automatically.
 */
function query(text, params = []) {
  const translatedText = isPostgres ? text : text.replace(/\$\d+/g, '?');
  
  return new Promise((resolve, reject) => {
    if (isPostgres) {
      pgPool.query(translatedText, params, (err, res) => {
        if (err) {
          console.error('❌ Postgres query error:', err);
          return reject(err);
        }
        resolve({ rows: res.rows, rowCount: res.rowCount });
      });
    } else {
      const isSelect = translatedText.trim().toUpperCase().startsWith('SELECT');
      if (isSelect) {
        sqliteDb.all(translatedText, params, (err, rows) => {
          if (err) {
            console.error('❌ SQLite select error:', err);
            return reject(err);
          }
          resolve({ rows, rowCount: rows.length });
        });
      } else {
        sqliteDb.run(translatedText, params, function (err) {
          if (err) {
            console.error('❌ SQLite run error:', err);
            return reject(err);
          }
          resolve({ rows: [], rowCount: this.changes, lastID: this.lastID });
        });
      }
    }
  });
}

/**
 * Initialize Tables schema dynamically
 */
async function initializeDatabase() {
  const userTableSql = isPostgres 
    ? `CREATE TABLE IF NOT EXISTS users (
         id SERIAL PRIMARY KEY,
         name VARCHAR(255) NOT NULL,
         email VARCHAR(255) NOT NULL UNIQUE,
         password_hash VARCHAR(255) NOT NULL,
         role VARCHAR(50) NOT NULL DEFAULT 'agent',
         created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
       );`
    : `CREATE TABLE IF NOT EXISTS users (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         name TEXT NOT NULL,
         email TEXT NOT NULL UNIQUE,
         password_hash TEXT NOT NULL,
         role TEXT NOT NULL DEFAULT 'agent',
         created_at DATETIME DEFAULT CURRENT_TIMESTAMP
       );`;

  const complaintsTableSql = isPostgres
    ? `CREATE TABLE IF NOT EXISTS complaints (
         id SERIAL PRIMARY KEY,
         original_text TEXT NOT NULL,
         summary TEXT NOT NULL,
         issue_type VARCHAR(100) NOT NULL,
         sub_category VARCHAR(100),
         root_cause TEXT,
         priority VARCHAR(50) NOT NULL,
         sentiment VARCHAR(50) NOT NULL,
         responsible_team VARCHAR(100) NOT NULL,
         next_action TEXT,
         source VARCHAR(50) NOT NULL DEFAULT 'text',
         status VARCHAR(50) NOT NULL DEFAULT 'Open',
         assigned_to_user_id INT REFERENCES users(id) ON DELETE SET NULL,
         created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
         updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
       );`
    : `CREATE TABLE IF NOT EXISTS complaints (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         original_text TEXT NOT NULL,
         summary TEXT NOT NULL,
         issue_type TEXT NOT NULL,
         sub_category TEXT,
         root_cause TEXT,
         priority TEXT NOT NULL,
         sentiment TEXT NOT NULL,
         responsible_team TEXT NOT NULL,
         next_action TEXT,
         source TEXT NOT NULL DEFAULT 'text',
         status TEXT NOT NULL DEFAULT 'Open',
         assigned_to_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
         created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
         updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
       );`;

  const commentsTableSql = isPostgres
    ? `CREATE TABLE IF NOT EXISTS comments (
         id SERIAL PRIMARY KEY,
         complaint_id INT REFERENCES complaints(id) ON DELETE CASCADE,
         user_id INT REFERENCES users(id) ON DELETE SET NULL,
         comment_text TEXT NOT NULL,
         created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
       );`
    : `CREATE TABLE IF NOT EXISTS comments (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         complaint_id INTEGER REFERENCES complaints(id) ON DELETE CASCADE,
         user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
         comment_text TEXT NOT NULL,
         created_at DATETIME DEFAULT CURRENT_TIMESTAMP
       );`;

  try {
    await query(userTableSql);
    await query(complaintsTableSql);
    await query(commentsTableSql);

    // Apply indexes to optimize lookups
    await query(`CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_complaints_priority ON complaints(priority);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_complaints_team ON complaints(responsible_team);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON complaints(created_at);`);
    
    console.log('✅ DB Schema verified and tables loaded.');
  } catch (error) {
    console.error('❌ Failed to run DB schema migrations:', error);
    process.exit(1);
  }
}

module.exports = {
  query,
  isPostgres,
  initializeDatabase
};
