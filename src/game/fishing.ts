import { randomUUID } from "node:crypto";
import { baitsById, fishById, locationsById, mutations, rodsById } from "../data/catalog.js";
import type { CatchRecord, FishDefinition, FishingResult, MutationDefinition, PlayerState, Rarity } from "../types.js";
import { grantXp } from "./progression.js";

const rarityScale: Record<Rarity, number> = {
  Common: 0.35, Uncommon: 0.7, Rare: 1.15, Epic: 1.7,
  Legendary: 2.5, Mythic: 3.6, Secret: 5
};
const rarityOrder: Rarity[] = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Secret"];

function weightedPick<T>(items: T[], weightOf: (item: T) => number): T {
  const total = items.reduce((sum, item) => sum + Math.max(0, weightOf(item)), 0);
  if (total <= 0) throw new Error("No eligible entries in weighted selection.");
  let cursor = Math.random() * total;
  for (const item of items) {
    cursor -= Math.max(0, weightOf(item));
    if (cursor <= 0) return item;
  }
  return items[items.length - 1]!;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function rollWeather(): { name: string; luck: number } {
  const roll = Math.random();
  if (roll < 0.08) return { name: "Storm", luck: 16 };
  if (roll < 0.25) return { name: "Rain", luck: 10 };
  if (roll < 0.48) return { name: "Cloudy", luck: 5 };
  return { name: "Clear", luck: 0 };
}

function chooseMutation(chance: number): MutationDefinition | null {
  if (Math.random() >= chance) return null;
  return weightedPick(mutations, (item) => item.weight);
}

export function simulateCatch(player: PlayerState): FishingResult {
  const location = locationsById.get(player.locationId);
  const rod = rodsById.get(player.rodId);
  const bait = baitsById.get(player.baitId);
  if (!location || !rod || !bait) throw new Error("Your equipped gear or location is invalid.");

  const pool = location.fishIds.map((id) => fishById.get(id)).filter((item): item is FishDefinition => Boolean(item));
  const weather = rollWeather();
  const totalLuck = rod.luck + bait.luckBonus + weather.luck + location.weatherBonus;

  const fish = weightedPick(pool, (item) => {
    const luckBoost = 1 + (totalLuck / 100) * rarityScale[item.rarity];
    return (1 / item.baseOdds) * luckBoost;
  });

  const kg = Number(randomBetween(fish.minKg, fish.maxKg).toFixed(2));
  const weightPressure = Math.max(0, kg / rod.maxWeight - 0.65) * 0.25;
  const successChance = Math.max(0.2, Math.min(0.98, 0.94 + rod.speed / 350 - fish.difficulty - weightPressure));
  const success = Math.random() <= successChance;

  const mutation = chooseMutation(Math.min(0.12, 0.012 + bait.mutationBonus / 100 + totalLuck / 5000));
  const sizeFactor = 0.75 + ((kg - fish.minKg) / Math.max(0.01, fish.maxKg - fish.minKg)) * 0.5;
  const value = Math.max(1, Math.round(fish.baseValue * sizeFactor * (mutation?.multiplier ?? 1)));
  const xpGained = 8 + rarityOrder.indexOf(fish.rarity) * 7 + Math.floor(value / 500);

  const catchRecord: CatchRecord = {
    id: randomUUID(),
    fishId: fish.id,
    kg,
    value,
    mutationId: mutation?.id ?? null,
    caughtAt: Date.now(),
    locationId: location.id
  };

  return { fish, catchRecord, mutation, weather: weather.name, success, successChance, xpGained, levelUps: 0 };
}

export function applyCatch(player: PlayerState, result: FishingResult): number {
  if (!result.success) return 0;
  if (player.inventory.length >= 100) throw new Error("Your inventory is full. Sell some fish before fishing again.");

  player.inventory.push(result.catchRecord);
  player.totalCatches += 1;
  player.discovered = [...new Set([...player.discovered, result.fish.id])];
  player.catchCounts[result.fish.id] = (player.catchCounts[result.fish.id] ?? 0) + 1;
  result.levelUps = grantXp(player, result.xpGained);
  return result.levelUps;
}

export function isRareOrBetter(rarity: Rarity): boolean {
  return rarityOrder.indexOf(rarity) >= rarityOrder.indexOf("Rare");
}
