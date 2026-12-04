import { Client, Events, GatewayIntentBits } from "discord.js";
import { config } from "./config.js";
import { validateCatalog } from "./data/catalog.js";
import { handleCommand } from "./handlers/commands.js";
import { handleComponent } from "./handlers/components.js";
import "./db/database.js";

validateCatalog();

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (readyClient) => {
  console.log("Tidebound is online as " + readyClient.user.tag);
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      await handleCommand(interaction);
      return;
    }
    if (interaction.isButton()) await handleComponent(interaction);
  } catch (error) {
    console.error("Interaction error:", error);
    if (!interaction.isRepliable()) return;
    const message = "An unexpected error occurred. Please try again.";
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp({ content: message, ephemeral: true }).catch(() => undefined);
    } else {
      await interaction.reply({ content: message, ephemeral: true }).catch(() => undefined);
    }
  }
});

client.login(config.token()).catch((error) => {
  console.error("Could not log in to Discord:", error);
  process.exitCode = 1;
});
