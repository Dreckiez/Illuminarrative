import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema.js';
import path from 'path';

// Use an absolute path or relative to project root for the SQLite DB file
const sqlite = new Database(path.resolve(process.cwd(), 'sqlite.db'));

// Enable WAL mode for better concurrency
sqlite.pragma('journal_mode = WAL');

export const db = drizzle(sqlite, { schema });
