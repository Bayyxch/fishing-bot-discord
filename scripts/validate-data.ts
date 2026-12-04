import { validateCatalog, fish, rods, baits, locations, mutations, quests } from "../src/data/catalog.js";

validateCatalog();
console.log("Catalogue validation passed:");
console.log("- " + fish.length + " fish species");
console.log("- " + rods.length + " rods");
console.log("- " + baits.length + " baits");
console.log("- " + locations.length + " fishing locations");
console.log("- " + mutations.length + " mutations");
console.log("- " + quests.length + " daily quests");
