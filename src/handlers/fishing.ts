import fs from "node:fs";
import path from "node:path";
import {
  ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle,
  type ButtonInteraction, type ChatInputCommandInteraction, type Message
} from "discord.js";
import { config } from "../config.js";
import { locationsById, rodsById, baitsById } from "../data/catalog.js";
import { getPlayer, savePlayer } from "../db/player-repository.js";
import { applyCatch, isRareOrBetter, simulateCatch } from "../game/fishing.js";
import { addQuestProgress } from "../game/progression.js";
import { formatCoins, formatOdds, formatWeight } from "../utils/format.js";
import { baseEmbed, rarityEmbed } from "../utils/embeds.js";

type SessionPhase = "ready" | "waiting" | "bite";
interface FishingSession { message: Message; phase: SessionPhase; timer: NodeJS.Timeout; }
const sessions = new Map<string, FishingSession>();
const cooldowns = new Map<string, number>();

function castRow(userId: string): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("fish:cast:" + userId).setLabel("Cast line").setStyle(ButtonStyle.Primary).setEmoji("🎣")
  );
}
function reelRow(userId: string): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("fish:reel:" + userId).setLabel("Reel in!").setStyle(ButtonStyle.Success).setEmoji("🐟")
  );
}
function resetSession(userId: string): void {
  const session = sessions.get(userId);
  if (session) clearTimeout(session.timer);
  sessions.delete(userId);
}

export async function startFishing(interaction: ChatInputCommandInteraction): Promise<void> {
  const userId = interaction.user.id;
  const now = Date.now();
  const readyAt = cooldowns.get(userId) ?? 0;
  if (readyAt > now) {
    await interaction.reply({ content: "Your line needs a little rest. Try again in " + Math.ceil((readyAt - now) / 1000) + "s.", ephemeral: true });
    return;
  }
  if (sessions.has(userId)) {
    await interaction.reply({ content: "You already have a line in the water. Finish that cast first.", ephemeral: true });
    return;
  }

  const player = getPlayer(userId);
  if (player.inventory.length >= config.inventoryLimit) {
    await interaction.reply({ content: "Your fish bag is full. Use /sell before casting again.", ephemeral: true });
    return;
  }

  const rod = rodsById.get(player.rodId)!;
  const bait = baitsById.get(player.baitId)!;
  const location = locationsById.get(player.locationId)!;
  const embed = baseEmbed("🎣 Ready to cast?", "**" + location.name + "**\nUsing **" + rod.name + "** with **" + bait.name + "**. Cast your line and watch for a bite.")
    .addFields(
      { name: "Rod luck", value: "+" + rod.luck + "%", inline: true },
      { name: "Bait luck", value: "+" + bait.luckBonus + "%", inline: true },
      { name: "Bag", value: player.inventory.length + "/" + config.inventoryLimit, inline: true }
    )
    .setFooter({ text: "Only the angler who started this cast can use its buttons." });

  const message = await interaction.reply({ embeds: [embed], components: [castRow(userId)], fetchReply: true });
  const timer = setTimeout(async () => {
    const active = sessions.get(userId);
    if (!active || active.message.id !== message.id) return;
    resetSession(userId);
    cooldowns.set(userId, Date.now() + config.commandCooldownMs);
    await message.edit({ embeds: [baseEmbed("Cast expired", "The tide moved on while your line stayed on the shore. Use /fish to try again.")], components: [] }).catch(() => undefined);
  }, 60_000);
  sessions.set(userId, { message, phase: "ready", timer });
}

async function finishBite(userId: string, session: FishingSession): Promise<void> {
  const active = sessions.get(userId);
  if (active !== session || session.phase !== "waiting") return;
  session.phase = "bite";
  await session.message.edit({
    embeds: [baseEmbed("‼️ Something is biting!", "A fish is pulling on your line! Hit **Reel in!** before it gets away.")],
    components: [reelRow(userId)]
  }).catch(() => { resetSession(userId); });
  if (!sessions.has(userId)) return;

  session.timer = setTimeout(async () => {
    if (sessions.get(userId) !== session) return;
    resetSession(userId);
    cooldowns.set(userId, Date.now() + config.commandCooldownMs);
    await session.message.edit({
      embeds: [baseEmbed("The fish got away", "The line went quiet. Stay sharp on your next cast.")],
      components: []
    }).catch(() => undefined);
  }, 12_000);
}

async function resolveReel(userId: string, session: FishingSession): Promise<void> {
  resetSession(userId);
  cooldowns.set(userId, Date.now() + config.commandCooldownMs);
  const player = getPlayer(userId);
  try {
    const result = simulateCatch(player);
    if (!result.success) {
      await session.message.edit({
        embeds: [baseEmbed("The fish escaped!", "Your timing was a little off. Estimated reel success chance: **" + Math.round(result.successChance * 100) + "%**. Try a faster rod or an easier fishing spot.")],
        components: []
      });
      return;
    }

    result.levelUps = applyCatch(player, result);
    addQuestProgress(player, "catch", 1);
    if (isRareOrBetter(result.fish.rarity)) addQuestProgress(player, "rare_catch", 1);
    savePlayer(player);

    const mutation = result.mutation;
    const mutationText = mutation ? "\n" + mutation.emoji + " **" + mutation.name + " mutation** — value ×" + mutation.multiplier : "";
    const embed = rarityEmbed(
      (mutation?.emoji ?? result.fish.emoji) + " " + result.fish.name + "!",
      result.fish.rarity,
      "You landed a **" + result.fish.rarity + "** catch in " + locationsById.get(player.locationId)!.name + "." + mutationText
    ).addFields(
      { name: "Weight", value: formatWeight(result.catchRecord.kg), inline: true },
      { name: "Estimated value", value: formatCoins(result.catchRecord.value), inline: true },
      { name: "Weather", value: result.weather, inline: true },
      { name: "Base odds index", value: formatOdds(result.fish.baseOdds), inline: true },
      { name: "XP gained", value: "+" + result.xpGained, inline: true },
      { name: "Reel timing", value: Math.round(result.successChance * 100) + "% success chance", inline: true }
    ).setFooter({ text: "Fish bag: " + player.inventory.length + "/" + config.inventoryLimit + " • Sell catches with /sell" });

    if (result.levelUps > 0) embed.addFields({ name: "Level up!", value: "You reached angler level **" + player.level + "**." });

    const assetPath = path.resolve(process.cwd(), result.fish.image);
    if (fs.existsSync(assetPath)) {
      const filename = path.basename(assetPath);
      const attachment = new AttachmentBuilder(assetPath, { name: filename });
      embed.setThumbnail("attachment://" + filename);
      await session.message.edit({ embeds: [embed], files: [attachment], components: [] });
    } else {
      await session.message.edit({ embeds: [embed], components: [] });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown fishing error.";
    await session.message.edit({ embeds: [baseEmbed("Could not complete the catch", message)], components: [] }).catch(() => undefined);
  }
}

export async function handleFishingButton(interaction: ButtonInteraction): Promise<boolean> {
  const [scope, action, ownerId] = interaction.customId.split(":");
  if (scope !== "fish" || !action || !ownerId) return false;
  if (ownerId !== interaction.user.id) {
    await interaction.reply({ content: "This fishing session belongs to another angler.", ephemeral: true });
    return true;
  }

  const session = sessions.get(ownerId);
  if (!session) {
    await interaction.reply({ content: "This cast has expired. Start a new one with /fish.", ephemeral: true });
    return true;
  }

  if (action === "cast") {
    if (session.phase !== "ready") {
      await interaction.reply({ content: "Your line is already in the water.", ephemeral: true });
      return true;
    }
    await interaction.deferUpdate();
    clearTimeout(session.timer);
    session.phase = "waiting";
    await session.message.edit({
      embeds: [baseEmbed("Line in the water...", "The current is moving. Stay ready — a bite can happen at any moment.")],
      components: []
    });
    session.timer = setTimeout(() => { void finishBite(ownerId, session); }, 2500 + Math.floor(Math.random() * 3500));
    return true;
  }

  if (action === "reel") {
    if (session.phase !== "bite") {
      await interaction.reply({ content: "No fish has bitten yet. Keep an eye on the water!", ephemeral: true });
      return true;
    }
    await interaction.deferUpdate();
    await resolveReel(ownerId, session);
    return true;
  }
  return false;
}
