import { SlashCommandBuilder } from "discord.js";

const rarityChoices = [
  { name: "All fish", value: "all" },
  { name: "Common", value: "Common" },
  { name: "Uncommon", value: "Uncommon" },
  { name: "Rare", value: "Rare" },
  { name: "Epic", value: "Epic" },
  { name: "Legendary", value: "Legendary" },
  { name: "Mythic", value: "Mythic" },
  { name: "Secret", value: "Secret" }
] as const;
const gearChoices = [
  { name: "Rod", value: "rod" },
  { name: "Bait", value: "bait" }
] as const;

export const commandBuilders = [
  new SlashCommandBuilder().setName("fish").setDescription("Cast your line and reel in a fish."),
  new SlashCommandBuilder().setName("profile").setDescription("View your angler profile or another player's profile.")
    .addUserOption((option) => option.setName("user").setDescription("Player to inspect").setRequired(false)),
  new SlashCommandBuilder().setName("inventory").setDescription("Browse the fish in your bag.")
    .addIntegerOption((option) => option.setName("page").setDescription("Inventory page").setMinValue(1).setMaxValue(10)),
  new SlashCommandBuilder().setName("sell").setDescription("Sell fish from your inventory.")
    .addStringOption((option) => option.setName("rarity").setDescription("Only sell one rarity").addChoices(...rarityChoices)),
  new SlashCommandBuilder().setName("shop").setDescription("Browse rods and bait available for purchase.")
    .addStringOption((option) => option.setName("category").setDescription("Shop category").addChoices(...gearChoices)),
  new SlashCommandBuilder().setName("buy").setDescription("Purchase and equip a rod or bait.")
    .addStringOption((option) => option.setName("category").setDescription("What to buy").setRequired(true).addChoices(...gearChoices))
    .addStringOption((option) => option.setName("item_id").setDescription("Item ID shown in /shop").setRequired(true)),
  new SlashCommandBuilder().setName("equip").setDescription("Equip gear you already own.")
    .addStringOption((option) => option.setName("category").setDescription("Gear type").setRequired(true).addChoices(...gearChoices))
    .addStringOption((option) => option.setName("item_id").setDescription("Item ID shown in /shop").setRequired(true)),
  new SlashCommandBuilder().setName("locations").setDescription("See fishing locations and their unlock requirements."),
  new SlashCommandBuilder().setName("travel").setDescription("Travel to an unlocked fishing location.")
    .addStringOption((option) => option.setName("location_id").setDescription("Location ID shown in /locations").setRequired(true)),
  new SlashCommandBuilder().setName("index").setDescription("Check your fish collection and undiscovered species."),
  new SlashCommandBuilder().setName("daily").setDescription("Claim your daily angler reward and build a streak."),
  new SlashCommandBuilder().setName("quests").setDescription("View today's fishing quests and progress."),
  new SlashCommandBuilder().setName("claim").setDescription("Claim a completed daily quest.")
    .addStringOption((option) => option.setName("quest_id").setDescription("Quest ID shown in /quests").setRequired(true)),
  new SlashCommandBuilder().setName("leaderboard").setDescription("View the top anglers.")
    .addStringOption((option) => option.setName("sort").setDescription("Leaderboard category").addChoices(
      { name: "Coins", value: "coins" }, { name: "Level", value: "level" }, { name: "Total catches", value: "catches" }
    )),
  new SlashCommandBuilder().setName("help").setDescription("Show the Tidebound command guide.")
];
export const commandPayloads = commandBuilders.map((command) => command.toJSON());
