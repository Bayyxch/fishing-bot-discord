import fs from "node:fs";
import path from "node:path";
import type {
  BaitDefinition, FishDefinition, LocationDefinition, MutationDefinition,
  QuestDefinition, RodDefinition
} from "../types.js";

function loadJson<T>(file: string): T {
  const fullPath = path.resolve(process.cwd(), "data", file);
  try {
    return JSON.parse(fs.readFileSync(fullPath, "utf8")) as T;
  } catch (error) {
    throw new Error(`Could not load data/${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export const fish = loadJson<FishDefinition[]>("fish.json");
export const rods = loadJson<RodDefinition[]>("rods.json");
export const baits = loadJson<BaitDefinition[]>("baits.json");
export const locations = loadJson<LocationDefinition[]>("locations.json");
export const mutations = loadJson<MutationDefinition[]>("mutations.json");
export const quests = loadJson<QuestDefinition[]>("quests.json");

export const fishById = new Map(fish.map((item) => [item.id, item] as const));
export const rodsById = new Map(rods.map((item) => [item.id, item] as const));
export const baitsById = new Map(baits.map((item) => [item.id, item] as const));
export const locationsById = new Map(locations.map((item) => [item.id, item] as const));
export const mutationsById = new Map(mutations.map((item) => [item.id, item] as const));

function assertUniqueIds<T extends { id: string }>(label: string, entries: T[]): void {
  const ids = new Set<string>();
  for (const entry of entries) {
    if (!entry.id || ids.has(entry.id)) throw new Error(`Invalid or duplicate id in ${label}: ${entry.id}`);
    ids.add(entry.id);
  }
}

export function validateCatalog(): void {
  assertUniqueIds("fish.json", fish);
  assertUniqueIds("rods.json", rods);
  assertUniqueIds("baits.json", baits);
  assertUniqueIds("locations.json", locations);
  assertUniqueIds("mutations.json", mutations);
  assertUniqueIds("quests.json", quests);

  for (const item of fish) {
    if (!Number.isFinite(item.baseOdds) || item.baseOdds <= 0) throw new Error(`Invalid baseOdds for ${item.id}`);
    if (item.minKg <= 0 || item.maxKg < item.minKg) throw new Error(`Invalid weight range for ${item.id}`);
    for (const locationId of item.locations) {
      const location = locationsById.get(locationId);
      if (!location?.fishIds.includes(item.id)) throw new Error(`Fish/location mismatch: ${item.id} -> ${locationId}`);
    }
  }

  for (const location of locations) {
    if (location.fishIds.length === 0) throw new Error(`Location has no fish: ${location.id}`);
    for (const fishId of location.fishIds) {
      if (!fishById.has(fishId)) throw new Error(`Unknown fish ${fishId} in location ${location.id}`);
    }
  }
  if (!rodsById.has("starter_rod")) throw new Error("rods.json must include starter_rod");
  if (!baitsById.has("earthworm")) throw new Error("baits.json must include earthworm");
  if (!locationsById.has("sunny_shallows")) throw new Error("locations.json must include sunny_shallows");
}
