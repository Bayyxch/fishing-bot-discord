export type Rarity = "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" | "Secret";
export type ShopCategory = "rod" | "bait";

export interface FishDefinition {
  id: string; name: string; scientificName: string; rarity: Rarity; locations: string[];
  baseOdds: number; minKg: number; maxKg: number; baseValue: number; difficulty: number;
  emoji: string; image: string; description: string;
}
export interface RodDefinition {
  id: string; name: string; price: number; luck: number; speed: number;
  maxWeight: number; description: string; asset: string;
}
export interface BaitDefinition {
  id: string; name: string; price: number; luckBonus: number; mutationBonus: number;
  description: string; asset: string;
}
export interface LocationDefinition {
  id: string; name: string; unlockLevel: number; ticketPrice: number;
  description: string; fishIds: string[]; weatherBonus: number;
}
export interface MutationDefinition {
  id: string; name: string; multiplier: number; weight: number; emoji: string; description: string;
}
export interface QuestDefinition {
  id: string; title: string; type: "catch" | "sell" | "rare_catch"; target: number;
  rewardCoins: number; rewardXp: number; description: string;
}
export interface CatchRecord {
  id: string; fishId: string; kg: number; value: number;
  mutationId: string | null; caughtAt: number; locationId: string;
}
export interface PlayerState {
  userId: string; coins: number; xp: number; level: number; locationId: string;
  rodId: string; baitId: string; ownedRods: string[]; ownedBaits: string[];
  inventory: CatchRecord[]; discovered: string[]; catchCounts: Record<string, number>;
  totalCatches: number; totalSold: number; dailyClaimedAt: number | null; dailyStreak: number;
  questDate: string; questProgress: Record<string, number>; questClaimed: string[];
}
export interface FishingResult {
  fish: FishDefinition; catchRecord: CatchRecord; mutation: MutationDefinition | null;
  weather: string; success: boolean; successChance: number; xpGained: number; levelUps: number;
}
