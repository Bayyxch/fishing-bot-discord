# Tidebound — Discord Fishing Simulator

Tidebound is a Discord fishing RPG inspired by the broad progression loop of Roblox fishing games. It is an original implementation with its own game economy, fish odds, item names, locations and progression.

## Features

- Interactive fishing: cast, wait for a bite, then reel before the timer expires.
- 29 researched fish species, seven rarity tiers, per-species weight ranges and selling values.
- Six fishing locations with level unlocks and travel fees.
- Seven rods with Luck, Speed and maximum-weight stats.
- Five baits with Luck and mutation bonuses.
- Five fish mutations that multiply selling value.
- Player inventory, collection index, XP and levels.
- Daily login streaks and three daily quests with claimable rewards.
- Player leaderboards for coins, level and lifetime catches.
- Optional local fish artwork and item images with a text fallback.

## Stack and data model

- Node.js 20.11+, TypeScript and discord.js v14.
- Fish, rods, bait, locations, mutations and quests are maintained as version-controlled JSON in `data/`. The bot reads these local files at startup; it does not fetch catalogue content from a remote database or API.
- SQLite (better-sqlite3) is used only for player saves: coins, XP, inventory, equipped gear, discoveries and quest progress. This is a local runtime save file, not the source of fish definitions.
- Game-specific odds, rewards, shop prices and progression are original balancing values. The `baseOdds` property is a balancing index used by the weighted selector, not a promise of an exact global probability.

## Setup

1. Install Node.js 20.11 or newer.
2. Create a Discord application and add a bot.
3. Invite it with the `bot` and `applications.commands` scopes. It needs permission to send messages, embed links and attach files in the channels where it will be used.
4. Copy `.env.example` to `.env` and fill in your bot token and application/client ID.
5. For fast command registration while developing, set `DISCORD_GUILD_ID` to your test server ID. Leave it empty to register global commands.
6. Install dependencies and register slash commands:

```bash
npm install
npm run deploy:commands
```

7. Start the bot:

```bash
npm run dev
```

For production:

```bash
npm run build
npm start
```

The SQLite save file is created automatically at `data/tidebound.sqlite`. Override it with `DATABASE_PATH` if needed. Keep `.env` and the SQLite save file private; neither should be committed.

## Commands

| Command | Description |
| --- | --- |
| `/fish` | Start an interactive cast and reel sequence. |
| `/profile [user]` | View level, XP, wallet, gear and collection stats. |
| `/inventory [page]` | Browse caught fish and their values. |
| `/sell [rarity]` | Sell all fish or only one rarity. |
| `/shop [category]` | Browse rods and bait, including their stats and IDs. |
| `/buy category item_id` | Buy and automatically equip a rod or bait. |
| `/equip category item_id` | Switch to gear already owned. |
| `/locations` | View fishing areas and level requirements. |
| `/travel location_id` | Move to an unlocked area. |
| `/index` | View discovered and undiscovered species. |
| `/daily` | Claim the daily coin and XP reward. |
| `/quests` | View daily quest progress. |
| `/claim quest_id` | Claim a completed daily quest. |
| `/leaderboard [sort]` | Rank players by coins, level or catches. |
| `/help` | Show the in-game command guide. |

## Fish and asset catalogue

Each entry in `data/fish.json` contains:

- `id`: stable internal ID used by locations and inventory.
- `name` and `scientificName`: common and scientific names.
- `rarity`, `locations`, and `baseOdds`: game classification and weighted-catch tuning.
- `minKg`, `maxKg`, `baseValue`, and `difficulty`: original gameplay parameters.
- `emoji`, `image`, and `description`: display metadata.

When adding a fish, add its definition to `fish.json` and add its ID to every matching location's `fishIds` list in `locations.json`. Run `npm run validate:data` to catch duplicate IDs and broken fish/location references.

Put your own licensed artwork in the folders below. The file paths are already mapped in the JSON catalogue; images are optional and missing files do not stop the bot from running.

- `assets/fish/<fish-id>.png` — recommended 512×512 transparent PNG/WebP.
- `assets/rods/<rod-id>.png` — recommended 512×256.
- `assets/baits/<bait-id>.png` — recommended 256×256.
- `assets/locations/<location-id>.png` — recommended 1200×400.
- `assets/ui/` — original badges and interface decorations.

Do not redistribute artwork taken from Roblox or Fish It. Add only artwork you created or have permission to use.

## Checks

```bash
npm run validate:data
npm test
npm run build
```

## Research references

Species names and taxonomy were researched using public references:
- FishBase: https://www.fishbase.org/ — broad species catalogue and scientific-name reference.

High-level fishing-game mechanics were reviewed for genre inspiration only:
- Fish It overview: https://bloxinformer.com/wikis/fish-it/
- Fish It guide: https://updateotter.com/fish-it/

Tidebound does not copy Fish It's fish tables, exact probabilities, item catalogue, artwork, or proprietary game assets.

## License

MIT for the original project code and game balancing. Species names are factual identifiers. Artwork is not included unless explicitly added by a contributor with redistribution rights.
