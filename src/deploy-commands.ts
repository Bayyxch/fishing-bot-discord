import { REST, Routes } from "discord.js";
import { commandPayloads } from "./commands.js";
import { config } from "./config.js";

const rest = new REST({ version: "10" }).setToken(config.token());
const route = config.guildId
  ? Routes.applicationGuildCommands(config.clientId(), config.guildId)
  : Routes.applicationCommands(config.clientId());

try {
  console.log("Deploying " + commandPayloads.length + " slash commands...");
  await rest.put(route, { body: commandPayloads });
  console.log(config.guildId ? "Guild commands registered." : "Global commands registered. Global updates may take time to appear.");
} catch (error) {
  console.error("Failed to deploy commands:", error);
  process.exitCode = 1;
}
