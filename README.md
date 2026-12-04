# Tidebound — Discord Fishing Simulator

A Discord fishing RPG inspired by the broad progression loop of Roblox fishing games. The project uses original game balance, original item names, and a locally maintained fish catalogue.

## Project status

Initial repository scaffold. See the implementation plan below; commands and gameplay modules are being added in the next commit.

## Design principles

- Fish, rods, bait, locations, mutations, and quest definitions live in version-controlled JSON files under `data/`.
- Player progress is stored locally with SQLite (`better-sqlite3`). The database stores player state only; it is not used as a source for catalogue content.
- Fish species names and taxonomy are researched from public references such as FishBase. Odds, values, progression, and all game-specific balancing are original design choices.
- Fish It is a gameplay inspiration only. No proprietary game data, copied artwork, or exact economy values are bundled.
- Images are optional. Put matching PNG/WebP files in `assets/`; the bot falls back to text embeds when an image is missing.

## Planned gameplay

Interactive casting and reeling, location-specific fish pools, rarity-weighted catches, fish weights, sellable inventory, rod and bait upgrades, equipment, mutations, daily quests, fish collection index, progression, and leaderboards.

## Research references

- FishBase — species catalogue and taxonomy reference: https://www.fishbase.org/
- Fish It gameplay overview — used only to identify high-level genre mechanics: https://bloxinformer.com/wikis/fish-it/
- Fish It mechanics overview — casting/reeling, progression and collection index: https://updateotter.com/fish-it/

## License

MIT (project code and original catalogue balancing). Species names are factual identifiers. Add only artwork you created or are licensed to redistribute.
