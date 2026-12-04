import { db } from "./database.js";
import type { PlayerState } from "../types.js";

function parseJson<T>(value: string, fallback: T): T {
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

const insertPlayer = db.prepare("INSERT OR IGNORE INTO players (user_id) VALUES (?)");
const selectPlayer = db.prepare("SELECT * FROM players WHERE user_id = ?");
const updatePlayer = db.prepare(`
  UPDATE players SET
    coins = @coins, xp = @xp, level = @level, location_id = @locationId,
    rod_id = @rodId, bait_id = @baitId, owned_rods_json = @ownedRods,
    owned_baits_json = @ownedBaits, inventory_json = @inventory,
    discovered_json = @discovered, catch_counts_json = @catchCounts,
    total_catches = @totalCatches, total_sold = @totalSold,
    daily_claimed_at = @dailyClaimedAt, daily_streak = @dailyStreak,
    quest_date = @questDate, quest_progress_json = @questProgress,
    quest_claimed_json = @questClaimed
  WHERE user_id = @userId
`);

export function getPlayer(userId: string): PlayerState {
  insertPlayer.run(userId);
  const row = selectPlayer.get(userId) as Record<string, unknown> | undefined;
  if (!row) throw new Error("Could not create player profile.");
  return {
    userId, coins: Number(row.coins), xp: Number(row.xp), level: Number(row.level),
    locationId: String(row.location_id), rodId: String(row.rod_id), baitId: String(row.bait_id),
    ownedRods: parseJson(String(row.owned_rods_json), ["starter_rod"]),
    ownedBaits: parseJson(String(row.owned_baits_json), ["earthworm"]),
    inventory: parseJson(String(row.inventory_json), []),
    discovered: parseJson(String(row.discovered_json), []),
    catchCounts: parseJson(String(row.catch_counts_json), {}),
    totalCatches: Number(row.total_catches), totalSold: Number(row.total_sold),
    dailyClaimedAt: row.daily_claimed_at === null ? null : Number(row.daily_claimed_at),
    dailyStreak: Number(row.daily_streak), questDate: String(row.quest_date),
    questProgress: parseJson(String(row.quest_progress_json), {}),
    questClaimed: parseJson(String(row.quest_claimed_json), [])
  };
}

export function savePlayer(player: PlayerState): void {
  updatePlayer.run({
    ...player,
    ownedRods: JSON.stringify(player.ownedRods),
    ownedBaits: JSON.stringify(player.ownedBaits),
    inventory: JSON.stringify(player.inventory),
    discovered: JSON.stringify(player.discovered),
    catchCounts: JSON.stringify(player.catchCounts),
    questProgress: JSON.stringify(player.questProgress),
    questClaimed: JSON.stringify(player.questClaimed)
  });
}

export function getLeaderboard(sort: "coins" | "level" | "catches", limit = 10): Array<{
  userId: string; coins: number; level: number; totalCatches: number;
}> {
  const column = sort === "level" ? "level" : sort === "catches" ? "total_catches" : "coins";
  const rows = db.prepare(`
    SELECT user_id, coins, level, total_catches FROM players
    ORDER BY ${column} DESC, created_at ASC LIMIT ?
  `).all(limit) as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    userId: String(row.user_id), coins: Number(row.coins),
    level: Number(row.level), totalCatches: Number(row.total_catches)
  }));
}
