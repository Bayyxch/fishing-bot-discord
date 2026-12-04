import { quests } from "../data/catalog.js";
import type { PlayerState } from "../types.js";

export function xpToNextLevel(level: number): number {
  return 75 + level * 35;
}

export function grantXp(player: PlayerState, amount: number): number {
  player.xp += Math.max(0, Math.floor(amount));
  let levels = 0;
  while (player.xp >= xpToNextLevel(player.level)) {
    player.xp -= xpToNextLevel(player.level);
    player.level += 1;
    levels += 1;
  }
  return levels;
}

export function currentQuestDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

export function ensureDailyQuests(player: PlayerState): void {
  const today = currentQuestDate();
  if (player.questDate === today) return;
  player.questDate = today;
  player.questProgress = {};
  player.questClaimed = [];
}

export function addQuestProgress(player: PlayerState, type: "catch" | "sell" | "rare_catch", amount = 1): void {
  ensureDailyQuests(player);
  for (const quest of quests.filter((item) => item.type === type)) {
    player.questProgress[quest.id] = Math.min(quest.target, (player.questProgress[quest.id] ?? 0) + amount);
  }
}
