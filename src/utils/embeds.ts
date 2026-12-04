import { EmbedBuilder } from "discord.js";
import type { Rarity } from "../types.js";
import { rarityColors } from "./format.js";

export function baseEmbed(title: string, description?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(0x1f8a9e)
    .setTitle(title)
    .setTimestamp();
  if (description) embed.setDescription(description);
  return embed;
}

export function rarityEmbed(title: string, rarity: Rarity, description?: string): EmbedBuilder {
  const embed = baseEmbed(title, description).setColor(rarityColors[rarity]);
  return embed;
}

export function errorEmbed(message: string): EmbedBuilder {
  return new EmbedBuilder().setColor(0xe74c3c).setTitle("Something went wrong").setDescription(message);
}
