import "dotenv/config";
import path from "node:path";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const config = {
  token: () => required("DISCORD_TOKEN"),
  clientId: () => required("DISCORD_CLIENT_ID"),
  guildId: process.env.DISCORD_GUILD_ID || undefined,
  databasePath: path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/tidebound.sqlite"),
  commandCooldownMs: 7_000,
  inventoryLimit: 100
};
