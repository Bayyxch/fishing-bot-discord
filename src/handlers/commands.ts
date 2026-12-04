import { type ChatInputCommandInteraction } from "discord.js";
import { baits, baitsById, fish, fishById, locations, locationsById, quests, rods, rodsById } from "../data/catalog.js";
import { getLeaderboard, getPlayer, savePlayer } from "../db/player-repository.js";
import { sellFish } from "../game/economy.js";
import { addQuestProgress, currentQuestDate, ensureDailyQuests, grantXp, xpToNextLevel } from "../game/progression.js";
import type { Rarity, ShopCategory } from "../types.js";
import { formatCoins, formatWeight, progressBar } from "../utils/format.js";
import { baseEmbed } from "../utils/embeds.js";
import { startFishing } from "./fishing.js";

function localDay(timestamp: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(timestamp));
}
function playerFor(userId: string) {
  const player = getPlayer(userId);
  ensureDailyQuests(player);
  return player;
}

async function showProfile(interaction: ChatInputCommandInteraction): Promise<void> {
  const target = interaction.options.getUser("user") ?? interaction.user;
  const player = playerFor(target.id);
  const rod = rodsById.get(player.rodId);
  const bait = baitsById.get(player.baitId);
  const location = locationsById.get(player.locationId);
  const need = xpToNextLevel(player.level);
  const embed = baseEmbed(target.username + "'s Angler Profile")
    .setThumbnail(target.displayAvatarURL())
    .addFields(
      { name: "Level", value: "**" + player.level + "**\n" + progressBar(player.xp, need) + "\n" + player.xp + "/" + need + " XP", inline: true },
      { name: "Wallet", value: formatCoins(player.coins), inline: true },
      { name: "Fish bag", value: player.inventory.length + "/100", inline: true },
      { name: "Equipped rod", value: rod?.name ?? "Unknown", inline: true },
      { name: "Equipped bait", value: bait?.name ?? "Unknown", inline: true },
      { name: "Fishing at", value: location?.name ?? "Unknown", inline: true },
      { name: "Total catches", value: String(player.totalCatches), inline: true },
      { name: "Fish discovered", value: player.discovered.length + "/" + fish.length, inline: true },
      { name: "Fish sold", value: String(player.totalSold), inline: true },
      { name: "Daily streak", value: player.dailyStreak + " day(s)", inline: true }
    );
  await interaction.reply({ embeds: [embed] });
}

async function showInventory(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  if (player.inventory.length === 0) {
    await interaction.reply({ embeds: [baseEmbed("Your fish bag is empty", "Use /fish to cast your first line.")] });
    return;
  }
  const page = interaction.options.getInteger("page") ?? 1;
  const pageSize = 10;
  const start = (page - 1) * pageSize;
  const entries = player.inventory.slice(start, start + pageSize);
  if (entries.length === 0) {
    await interaction.reply({ content: "That inventory page is empty.", ephemeral: true });
    return;
  }
  const lines = entries.map((entry, index) => {
    const definition = fishById.get(entry.fishId);
    const mutation = entry.mutationId ? " ✨ " + entry.mutationId : "";
    return "**" + (start + index + 1) + ".** " + (definition?.emoji ?? "🐟") + " **" + (definition?.name ?? entry.fishId) + "**" + mutation +
      " — " + formatWeight(entry.kg) + " · " + formatCoins(entry.value);
  });
  const pages = Math.max(1, Math.ceil(player.inventory.length / pageSize));
  const embed = baseEmbed("🎒 Fish Bag", lines.join("\n"))
    .setFooter({ text: "Page " + page + "/" + pages + " • " + player.inventory.length + "/100 slots • Use /sell to cash out" });
  await interaction.reply({ embeds: [embed] });
}

async function sellInventory(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  const selected = interaction.options.getString("rarity");
  const rarity = selected && selected !== "all" ? selected as Rarity : undefined;
  const result = sellFish(player, rarity);
  if (result.count === 0) {
    await interaction.reply({ content: rarity ? "You don't have any " + rarity + " fish to sell." : "Your fish bag is empty.", ephemeral: true });
    return;
  }
  addQuestProgress(player, "sell", result.count);
  savePlayer(player);
  const embed = baseEmbed("💰 Sale complete", "Sold **" + result.count + "** fish for **" + formatCoins(result.coins) + "**.")
    .addFields(
      { name: "Fish sold", value: String(result.count), inline: true },
      { name: "Coins earned", value: formatCoins(result.coins), inline: true },
      { name: "Bag remaining", value: player.inventory.length + "/100", inline: true }
    );
  await interaction.reply({ embeds: [embed] });
}

async function showShop(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  const category = interaction.options.getString("category") as ShopCategory | null;
  const sections: string[] = [];
  if (!category || category === "rod") {
    sections.push("**🎣 Rods**");
    for (const rod of rods) {
      const owned = player.ownedRods.includes(rod.id) ? " · owned" : "";
      sections.push("[" + rod.id + "] — **" + rod.name + "** · " + formatCoins(rod.price) + owned +
        "\nLuck +" + rod.luck + "% · Speed +" + rod.speed + "% · Max " + formatWeight(rod.maxWeight));
    }
  }
  if (!category || category === "bait") {
    sections.push("**🪱 Bait**");
    for (const bait of baits) {
      const owned = player.ownedBaits.includes(bait.id) ? " · owned" : "";
      sections.push("[" + bait.id + "] — **" + bait.name + "** · " + formatCoins(bait.price) + owned +
        "\nLuck +" + bait.luckBonus + "% · Mutation +" + bait.mutationBonus + "%");
    }
  }
  const embed = baseEmbed("🛒 Tidebound Gear Shop", sections.join("\n\n"))
    .setFooter({ text: "Use /buy category:rod item_id:<id> to purchase and equip gear." });
  await interaction.reply({ embeds: [embed] });
}

async function buyGear(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  const category = interaction.options.getString("category", true) as ShopCategory;
  const itemId = interaction.options.getString("item_id", true).trim().toLowerCase();

  if (category === "rod") {
    const item = rodsById.get(itemId);
    if (!item) {
      await interaction.reply({ content: "Unknown rod ID. Check /shop for valid IDs.", ephemeral: true });
      return;
    }
    if (player.ownedRods.includes(item.id)) {
      await interaction.reply({ content: "You already own that rod. Use /equip to switch to it.", ephemeral: true });
      return;
    }
    if (player.coins < item.price) {
      await interaction.reply({ content: "Not enough coins. You need " + formatCoins(item.price - player.coins) + " more.", ephemeral: true });
      return;
    }
    player.coins -= item.price;
    player.ownedRods.push(item.id);
    player.rodId = item.id;
    savePlayer(player);
    await interaction.reply({ embeds: [baseEmbed("🎣 Rod purchased!", "You bought and equipped **" + item.name + "**.\nLuck: +" + item.luck + "% · Speed: +" + item.speed + "% · Max weight: " + formatWeight(item.maxWeight) + "\nWallet: " + formatCoins(player.coins))] });
    return;
  }

  const item = baitsById.get(itemId);
  if (!item) {
    await interaction.reply({ content: "Unknown bait ID. Check /shop for valid IDs.", ephemeral: true });
    return;
  }
  if (player.ownedBaits.includes(item.id)) {
    await interaction.reply({ content: "You already own that bait. Use /equip to switch to it.", ephemeral: true });
    return;
  }
  if (player.coins < item.price) {
    await interaction.reply({ content: "Not enough coins. You need " + formatCoins(item.price - player.coins) + " more.", ephemeral: true });
    return;
  }
  player.coins -= item.price;
  player.ownedBaits.push(item.id);
  player.baitId = item.id;
  savePlayer(player);
  await interaction.reply({ embeds: [baseEmbed("🪱 Bait purchased!", "You bought and equipped **" + item.name + "**.\nLuck: +" + item.luckBonus + "% · Mutation bonus: +" + item.mutationBonus + "%\nWallet: " + formatCoins(player.coins))] });
}

async function equipGear(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  const category = interaction.options.getString("category", true) as ShopCategory;
  const itemId = interaction.options.getString("item_id", true).trim().toLowerCase();
  if (category === "rod") {
    const item = rodsById.get(itemId);
    if (!item || !player.ownedRods.includes(itemId)) {
      await interaction.reply({ content: "You don't own that rod. Browse /shop and use /buy first.", ephemeral: true });
      return;
    }
    player.rodId = item.id;
    savePlayer(player);
    await interaction.reply({ content: "Equipped **" + item.name + "**.", ephemeral: true });
    return;
  }
  const item = baitsById.get(itemId);
  if (!item || !player.ownedBaits.includes(itemId)) {
    await interaction.reply({ content: "You don't own that bait. Browse /shop and use /buy first.", ephemeral: true });
    return;
  }
  player.baitId = item.id;
  savePlayer(player);
  await interaction.reply({ content: "Equipped **" + item.name + "**.", ephemeral: true });
}

async function showLocations(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  const lines = locations.map((location) => {
    const status = player.locationId === location.id ? "📍 Current" :
      player.level >= location.unlockLevel ? "✅ Unlocked" : "🔒 Level " + location.unlockLevel;
    return "**" + location.name + "** (" + location.id + ") — " + status +
      "\n" + location.description + "\nTravel ticket: " + formatCoins(location.ticketPrice);
  });
  await interaction.reply({ embeds: [baseEmbed("🗺️ Fishing Locations", lines.join("\n\n")).setFooter({ text: "Use /travel location_id:<id> to move to an unlocked location." })] });
}

async function travel(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  const locationId = interaction.options.getString("location_id", true).trim().toLowerCase();
  const location = locationsById.get(locationId);
  if (!location) {
    await interaction.reply({ content: "Unknown location. Use /locations to see available places.", ephemeral: true });
    return;
  }
  if (player.level < location.unlockLevel) {
    await interaction.reply({ content: "That location unlocks at level " + location.unlockLevel + ". You are level " + player.level + ".", ephemeral: true });
    return;
  }
  if (player.locationId === location.id) {
    await interaction.reply({ content: "You are already fishing at **" + location.name + "**.", ephemeral: true });
    return;
  }
  if (player.coins < location.ticketPrice) {
    await interaction.reply({ content: "You need " + formatCoins(location.ticketPrice - player.coins) + " more for the travel ticket.", ephemeral: true });
    return;
  }
  player.coins -= location.ticketPrice;
  player.locationId = location.id;
  savePlayer(player);
  await interaction.reply({ embeds: [baseEmbed("⛵ You arrived at " + location.name, location.description + "\n\nTravel cost: " + formatCoins(location.ticketPrice) + "\nWallet: " + formatCoins(player.coins))] });
}

async function showIndex(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  const found = new Set(player.discovered);
  const missing = fish.filter((item) => !found.has(item.id));
  const discovered = fish.filter((item) => found.has(item.id));
  const lines = discovered.slice(0, 18).map((item) => item.emoji + " **" + item.name + "** · " + item.rarity);
  if (discovered.length > 18) lines.push("...and " + (discovered.length - 18) + " more discovered species.");
  const missingLines = missing.slice(0, 8).map((item) => "▫️ " + item.name + " · " + item.rarity);
  const embed = baseEmbed("📖 Fish Collection", progressBar(found.size, fish.length) + " **" + found.size + "/" + fish.length + "** species discovered.")
    .addFields(
      { name: "Discovered", value: lines.length ? lines.join("\n") : "No fish discovered yet. Cast a line with /fish.", inline: false },
      { name: "Still unknown", value: missingLines.length ? missingLines.join("\n") : "You completed the catalogue!", inline: false }
    );
  await interaction.reply({ embeds: [embed] });
}

async function claimDaily(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  const today = currentQuestDate();
  if (player.dailyClaimedAt && localDay(player.dailyClaimedAt) === today) {
    await interaction.reply({ content: "You already claimed today's reward. Come back tomorrow!", ephemeral: true });
    return;
  }
  const yesterday = localDay(Date.now() - 86_400_000);
  player.dailyStreak = player.dailyClaimedAt && localDay(player.dailyClaimedAt) === yesterday
    ? Math.min(7, player.dailyStreak + 1) : 1;
  player.dailyClaimedAt = Date.now();
  const coins = 180 + player.dailyStreak * 35;
  const xp = 20 + player.dailyStreak * 5;
  player.coins += coins;
  const levelUps = grantXp(player, xp);
  savePlayer(player);
  const embed = baseEmbed("🎁 Daily reward claimed!", "Your " + player.dailyStreak + "-day streak is alive. Come back tomorrow to keep it going.")
    .addFields(
      { name: "Coins", value: "+" + formatCoins(coins), inline: true },
      { name: "XP", value: "+" + xp, inline: true },
      { name: "Current streak", value: player.dailyStreak + "/7 days", inline: true }
    );
  if (levelUps > 0) embed.addFields({ name: "Level up!", value: "You reached level " + player.level + "." });
  await interaction.reply({ embeds: [embed] });
}

async function showQuests(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  const lines = quests.map((quest) => {
    const progress = player.questProgress[quest.id] ?? 0;
    const done = progress >= quest.target;
    const claimed = player.questClaimed.includes(quest.id);
    return (claimed ? "✅" : done ? "🎁" : "▫️") + " **" + quest.title + "** (" + quest.id + ")\n" +
      progress + "/" + quest.target + " — " + quest.description + "\nReward: " + formatCoins(quest.rewardCoins) + " + " + quest.rewardXp + " XP" +
      (claimed ? " · claimed" : done ? " · ready to claim" : "");
  });
  await interaction.reply({ embeds: [baseEmbed("📜 Daily Fishing Quests", lines.join("\n\n")).setFooter({ text: "Progress resets daily (Asia/Jakarta). Use /claim quest_id:<id> when complete." })] });
}

async function claimQuest(interaction: ChatInputCommandInteraction): Promise<void> {
  const player = playerFor(interaction.user.id);
  const questId = interaction.options.getString("quest_id", true).trim();
  const quest = quests.find((item) => item.id === questId);
  if (!quest) {
    await interaction.reply({ content: "Unknown quest ID. Use /quests to see today's tasks.", ephemeral: true });
    return;
  }
  if (player.questClaimed.includes(quest.id)) {
    await interaction.reply({ content: "You already claimed that quest reward.", ephemeral: true });
    return;
  }
  if ((player.questProgress[quest.id] ?? 0) < quest.target) {
    await interaction.reply({ content: "That quest isn't complete yet. Check /quests for your progress.", ephemeral: true });
    return;
  }
  player.questClaimed.push(quest.id);
  player.coins += quest.rewardCoins;
  const levelUps = grantXp(player, quest.rewardXp);
  savePlayer(player);
  const embed = baseEmbed("🏅 Quest complete: " + quest.title, "Reward collected: **" + formatCoins(quest.rewardCoins) + "** and **" + quest.rewardXp + " XP**.");
  if (levelUps > 0) embed.addFields({ name: "Level up!", value: "You reached level " + player.level + "." });
  await interaction.reply({ embeds: [embed] });
}

async function showLeaderboard(interaction: ChatInputCommandInteraction): Promise<void> {
  const sort = (interaction.options.getString("sort") ?? "coins") as "coins" | "level" | "catches";
  const rows = getLeaderboard(sort, 10);
  if (rows.length === 0) {
    await interaction.reply({ content: "No anglers on the board yet. Be the first to cast!", ephemeral: true });
    return;
  }
  const title = sort === "level" ? "Highest Level" : sort === "catches" ? "Most Fish Caught" : "Richest Anglers";
  const lines = rows.map((row, index) => {
    const score = sort === "level" ? "Level " + row.level : sort === "catches" ? row.totalCatches + " catches" : formatCoins(row.coins);
    return "**#" + (index + 1) + "** <@" + row.userId + "> — " + score;
  });
  await interaction.reply({ embeds: [baseEmbed("🏆 " + title, lines.join("\n"))] });
}

async function showHelp(interaction: ChatInputCommandInteraction): Promise<void> {
  const embed = baseEmbed("🎣 Welcome to Tidebound", "Build your angler career, discover species, upgrade your gear and explore new waters.")
    .addFields(
      { name: "Fishing", value: "/fish — cast and reel\n/inventory — inspect your bag\n/sell — sell catches", inline: true },
      { name: "Progression", value: "/profile — player stats\n/index — fish collection\n/daily — daily reward\n/quests — daily tasks\n/claim — claim a quest", inline: true },
      { name: "Gear & travel", value: "/shop — browse gear\n/buy — purchase gear\n/equip — switch owned gear\n/locations — explore map\n/travel — move locations", inline: true },
      { name: "Community", value: "/leaderboard — top anglers", inline: true }
    )
    .setFooter({ text: "Tip: sell fish to earn coins, then reinvest in rods and bait." });
  await interaction.reply({ embeds: [embed] });
}

export async function handleCommand(interaction: ChatInputCommandInteraction): Promise<void> {
  switch (interaction.commandName) {
    case "fish": await startFishing(interaction); break;
    case "profile": await showProfile(interaction); break;
    case "inventory": await showInventory(interaction); break;
    case "sell": await sellInventory(interaction); break;
    case "shop": await showShop(interaction); break;
    case "buy": await buyGear(interaction); break;
    case "equip": await equipGear(interaction); break;
    case "locations": await showLocations(interaction); break;
    case "travel": await travel(interaction); break;
    case "index": await showIndex(interaction); break;
    case "daily": await claimDaily(interaction); break;
    case "quests": await showQuests(interaction); break;
    case "claim": await claimQuest(interaction); break;
    case "leaderboard": await showLeaderboard(interaction); break;
    case "help": await showHelp(interaction); break;
    default: await interaction.reply({ content: "Unknown command. Use /help to see the command list.", ephemeral: true });
  }
}
