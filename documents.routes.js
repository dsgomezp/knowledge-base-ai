import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const storageDir = path.resolve(process.env.STORAGE_DIR || './storage');
const dbPath = path.resolve(process.env.SQLITE_PATH || './storage/kb.sqlite');

// Asegurar que exista el directorio de almacenamiento
if (!fs.existsSync(storageDir)) {
  fs.mkdirSync(storageDir, { recursive: true });
}
if (!fs.existsSync(path.join(storageDir, 'uploads'))) {
  fs.mkdirSync(path.join(storageDir, 'uploads'), { recursive: true });
}
if (!fs.existsSync(path.join(storageDir, 'extracted'))) {
  fs.mkdirSync(path.join(storageDir, 'extracted'), { recursive: true });
}

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Aplicar el esquema al arrancar (idempotente gracias a IF NOT EXISTS)
const schema = fs.readFileSync(path.join(__dirname, '..', 'models', 'schema.sql'), 'utf-8');
db.exec(schema);

export default db;
export { storageDir };
