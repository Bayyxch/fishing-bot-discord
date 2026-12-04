import { fishById } from "../data/catalog.js";
import type { PlayerState, Rarity } from "../types.js";
import { grantXp } from "./progression.js";

export interface SellResult { count: number; coins: number; xp: number; }

export function sellFish(player: PlayerState, rarity?: Rarity): SellResult {
  const sold = player.inventory.filter((entry) => {
    if (!rarity) return true;
    return fishById.get(entry.fishId)?.rarity === rarity;
  });
  if (sold.length === 0) return { count: 0, coins: 0, xp: 0 };

  const soldIds = new Set(sold.map((entry) => entry.id));
  const coins = sold.reduce((sum, entry) => sum + entry.value, 0);
  const xp = sold.length * 2;
  player.inventory = player.inventory.filter((entry) => !soldIds.has(entry.id));
  player.coins += coins;
  player.totalSold += sold.length;
  grantXp(player, xp);
  return { count: sold.length, coins, xp };
}
