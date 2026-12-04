import type { Rarity } from "../types.js";

const coinFormatter = new Intl.NumberFormat("en-US");
export const formatCoins = (value: number): string => `🪙 ${coinFormatter.format(Math.floor(value))}`;
export const formatWeight = (value: number): string => value >= 1000 ? `${(value / 1000).toFixed(2)} t` : `${value.toFixed(2)} kg`;
export const formatOdds = (denominator: number): string => `1 in ${coinFormatter.format(Math.round(denominator))}`;
export const progressBar = (current: number, max: number, size = 12): string => {
  const ratio = Math.max(0, Math.min(1, max > 0 ? current / max : 0));
  const filled = Math.round(ratio * size);
  return `[${"█".repeat(filled)}${"░".repeat(size - filled)}]`;
};

export const rarityColors: Record<Rarity, number> = {
  Common: 0x95a5a6,
  Uncommon: 0x2ecc71,
  Rare: 0x3498db,
  Epic: 0x9b59b6,
  Legendary: 0xf1c40f,
  Mythic: 0xe67e22,
  Secret: 0xe84393
};

export function titleCase(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}
