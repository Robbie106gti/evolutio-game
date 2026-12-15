import { World } from "./sim.ts";
import { FIRST_GROVE, readLevelProgress } from "./levels.ts";
import {
  introduceAnimals,
  introduceMissingSpecies,
  missingFounderGroups,
  establishedOmnivores,
} from "./animal-introduction.ts";
import { reproductiveSex } from "./reproduction.ts";
import { canReproduce } from "./biology.ts";
import { createWaterQuery } from "./ecology.ts";
import { encodeSave, decodeSave } from "./save.ts";
function check(ok: unknown, message: string) {
  if (!ok) throw new Error(message);
}
const w = new World(undefined, FIRST_GROVE);
check(w.animals.every(a => a.age === 0), "Lessons keep their original age progression");
introduceAnimals(w, "bug", 12);
introduceAnimals(w, "bug", 5);
check(
  w.animals.filter((a) => a.species === "bug").length === 17,
  "Can add more bugs, not just replace missing species",
);
let rejected = false;
try {
  introduceAnimals(w, "cat", 1);
} catch {
  rejected = true;
}
check(rejected, "Level restrictions enforced");

const restoredWildlife = new World(42);
restoredWildlife.animals = [];
const report = introduceMissingSpecies(restoredWildlife);
const count = (species: string) =>
  restoredWildlife.animals.filter(a => a.species === species).length;
check(count("ant") === 24 && count("mosquito") === 36 &&
  count("cat") === 6 && count("fox") === 6, "Missing species get the intended founder counts");
check(report.added.reduce((total, group) => total + group.count, 0) === restoredWildlife.animals.length &&
  missingFounderGroups(restoredWildlife).length === 0, "Only missing species and bird roles are introduced");
const depthAt = createWaterQuery(restoredWildlife.ponds, restoredWildlife.weather.land);
const mosquitoes = restoredWildlife.animals.filter(a => a.species === "mosquito");
for (let i = 0; i < mosquitoes.length; i += 2) {
  const [female, male] = mosquitoes.slice(i, i + 2);
  const depth = depthAt(female.x, female.z);
  check(female.sex === "female" && male.sex === "male" &&
    female.x === male.x && female.z === male.z && depth >= 0.025 && depth <= 0.1,
    "Mosquito founders are paired at shallow water");
}
restoredWildlife.animals = restoredWildlife.animals.filter(a => a.species !== "bird" || a.birdDiet === "raptor");
const additions = introduceMissingSpecies(restoredWildlife).added;
check(additions.length === 1 && additions[0].birdDiet === "insectivore" && additions[0].count === 4,
  "The missing bird diet is added without restocking established species");
const dryIsland = new World(42);
dryIsland.animals = [];
dryIsland.ponds = [];
for (const cell of dryIsland.weather.land!) cell.surfaceWater = 0;
const dryReport = introduceMissingSpecies(dryIsland);
check(dryReport.fishNeedWater && dryIsland.animals.some(a => a.species === "mosquito"),
  "A dry island skips fish and still introduces other species");
const mice = w.animals.filter((a) => a.species === "mouse").slice(0, 3);
for (const a of mice) {
  a.genes.dietAffinity = 0.4;
  a.mouseLineage!.niche = "omnivore";
}
check(
  establishedOmnivores(w) === 0,
  "Diet labels alone do not complete challenge",
);
for (const a of mice) a.hasEatenBug = true;
check(establishedOmnivores(w) === 3, "Inherited omnivores that ate bugs count");
const migrated = readLevelProgress({
  id: "first-grove",
  revision: 1,
  completedObjectives: ["meet-plant"],
});
check(
  migrated.revision === 2 && migrated.completedObjectives[0] === "meet-plant",
  "Previous lesson progress preserved",
);
const saved = encodeSave({ world: w, rate: 1, paused: true, selected: 0 });
check(
  establishedOmnivores(decodeSave(saved).world) === 3,
  "Evidence survives save",
);
const legacy = JSON.parse(saved);
legacy.version = 30;
for (const a of legacy.world.animals) delete a.hasEatenBug;
check(
  establishedOmnivores(decodeSave(JSON.stringify(legacy)).world) === 0,
  "Old saves do not invent feeding evidence",
);
console.log(
  "Animal introduction, repeated additions, challenge evidence and migration passed",
);

for (const seed of [42, 123, 7823, 9371, 271828]) {
  const island = new World(seed, undefined, true);
  for (const start of [island, new World(seed, undefined, true, true)]) {
    check(start.animals.length === 232 && start.births === 0 && start.deaths === 0,
      "Redistributing founders preserves starting headcount and birth counts");
    const mice = start.animals.filter(a => a.species === "mouse");
    check(mice.some(canReproduce) && mice.some(a => !canReproduce(a)) &&
      start.animals.filter(a => a.species === "snake").every(a => !canReproduce(a)),
      "Mice have mixed ages and a chance to breed before the first snake clutches");
    const ants = start.animals.filter(a => a.species === "ant");
    const hills = start.dens.filter(h => h.pantry);
    check(hills.length === 2 && hills.every(h => {
      const colony = ants.filter(a => a.home === h.id);
      return colony.length === 12 && colony.some(a => !canReproduce(a)) &&
        ["female", "male"].every(sex => colony.some(a => reproductiveSex(a) === sex && canReproduce(a)));
    }), "Separate ant hills start with workers of different ages and a mature pair");
    const depth = createWaterQuery(start.ponds, start.weather.land);
    const shore = start.animals.filter(a => a.species === "crab" || a.species === "mosquito");
    for (const a of shore) {
      check(depth(a.x, a.z) <= 0.1 && Array.from({ length: 16 }, (_, i) => i * Math.PI / 8)
        .some(angle => depth(a.x + 0.5 * Math.cos(angle), a.z + 0.5 * Math.sin(angle)) > 0.1),
        "Shore pairs start beside real water, including on raised maps");
      check(shore.every(b => a === b || a.x !== b.x || a.z !== b.z), "Separate shore positions");
    }
    for (const species of ["spider", "scorpion", "crab", "cat", "fly", "mosquito"]) {
      const group = start.animals.filter(a => a.species === species);
      check(group.length > 0 && group.every(a => group.some(b =>
        reproductiveSex(a) !== reproductiveSex(b) && Math.hypot(a.x - b.x, a.z - b.z) <= 2)),
        `Nearby ${species} partners on seed ${seed}`);
    }
  }
  for (const species of ["wolf", "fox", "crocodile", "bird"] as const) {
    const founders = island.animals.filter(a => a.species === species);
    const paired = founders.filter(a => founders.some(b => b !== a &&
      reproductiveSex(a) !== reproductiveSex(b) &&
      (species !== "bird" || a.birdDiet === b.birdDiet) && Math.hypot(a.x-b.x, a.z-b.z) <= 2));
    check(paired.length >= founders.length - (species === "bird" ? 2 : 1),
      `Nearby opposite-sex ${species} founders on seed ${seed}`);
  }
}
const pending = new World(42);
const mother = pending.addAnimal("hunter", undefined, "bird");
mother.birdDiet = "raptor";
pending.animals = [mother];
pending.layClutch(mother, 1);
pending.animals = [];
check(!missingFounderGroups(pending).some(g => g.birdDiet === "raptor"), "A viable egg keeps the lineage present");
pending.eggs[0].health = 0;
check(missingFounderGroups(pending).some(g => g.birdDiet === "raptor"), "A lost brood cannot maintain a lineage");
