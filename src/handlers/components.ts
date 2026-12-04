import type { ButtonInteraction } from "discord.js";
import { handleFishingButton } from "./fishing.js";

export async function handleComponent(interaction: ButtonInteraction): Promise<void> {
  if (interaction.customId.startsWith("fish:")) {
    await handleFishingButton(interaction);
  }
}
