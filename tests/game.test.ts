import test from "node:test";
import assert from "node:assert/strict";
import { validateCatalog, fish, rods, baits, locations } from "../src/data/catalog.js";
import { grantXp, xpToNextLevel } from "../src/game/progression.js";
import type { PlayerState } from "../src/types.js";

test("catalogue JSON is internally consistent", () => {
  assert.doesNotThrow(() => validateCatalog());
  assert.ok(fish.length >= 20);
  assert.ok(rods.length >= 5);
  assert.ok(baits.length >= 3);
  assert.ok(locations.length >= 5);
});

test("progression carries surplus XP across multiple levels", () => {
  const player: PlayerState = {
    userId: "test", coins: 250, xp: 0, level: 1, locationId: "sunny_shallows",
    rodId: "starter_rod", baitId: "earthworm", ownedRods: ["starter_rod"],
    ownedBaits: ["earthworm"], inventory: [], discovered: [], catchCounts: {},
    totalCatches: 0, totalSold: 0, dailyClaimedAt: null, dailyStreak: 0,
    questDate: "", questProgress: {}, questClaimed: []
  };
  const gained = grantXp(player, 500);
  assert.ok(gained >= 2);
  assert.ok(player.level > 1);
  assert.ok(player.xp < xpToNextLevel(player.level));
});
