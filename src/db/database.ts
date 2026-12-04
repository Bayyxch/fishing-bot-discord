import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { config } from "../config.js";

fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
export const db = new Database(config.databasePath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(`
  CREATE TABLE IF NOT EXISTS players (
    user_id TEXT PRIMARY KEY,
    coins INTEGER NOT NULL DEFAULT 250,
    xp INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    location_id TEXT NOT NULL DEFAULT 'sunny_shallows',
    rod_id TEXT NOT NULL DEFAULT 'starter_rod',
    bait_id TEXT NOT NULL DEFAULT 'earthworm',
    owned_rods_json TEXT NOT NULL DEFAULT '["starter_rod"]',
    owned_baits_json TEXT NOT NULL DEFAULT '["earthworm"]',
    inventory_json TEXT NOT NULL DEFAULT '[]',
    discovered_json TEXT NOT NULL DEFAULT '[]',
    catch_counts_json TEXT NOT NULL DEFAULT '{}',
    total_catches INTEGER NOT NULL DEFAULT 0,
    total_sold INTEGER NOT NULL DEFAULT 0,
    daily_claimed_at INTEGER,
    daily_streak INTEGER NOT NULL DEFAULT 0,
    quest_date TEXT NOT NULL DEFAULT '',
    quest_progress_json TEXT NOT NULL DEFAULT '{}',
    quest_claimed_json TEXT NOT NULL DEFAULT '[]',
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
  );
  CREATE INDEX IF NOT EXISTS idx_players_coins ON players(coins DESC);
  CREATE INDEX IF NOT EXISTS idx_players_level ON players(level DESC);
  CREATE INDEX IF NOT EXISTS idx_players_catches ON players(total_catches DESC);
`);
