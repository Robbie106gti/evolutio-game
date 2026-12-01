import { eggYield } from "./food-energy.ts";
import { turtleNestSite } from "./egg-sites.ts";
import { createWaterQuery } from "./ecology.ts";
import { decodeSave, encodeSave } from "./save.ts";
import { World } from "./sim.ts";

function check(value: unknown, message: string) {
  if (!value) throw new Error(message);
}

const world = new World(42, undefined, true);
const turtle = world.addAnimal("grazer", undefined, "turtle");
Object.assign(turtle, { x: -18, z: 6, energy: 100 });
world.animals = [turtle];
world.eggs = [];
const laid = world.layClutch(turtle, Infinity, undefined, 16);
check(laid > 0, "A reachable dry bank supports laying");
const depth = createWaterQuery(world.ponds, world.weather.land);
const nest = world.eggs[0];
check(world.eggs.every(e => e.buried && e.embryo.x === nest.embryo.x && e.embryo.z === nest.embryo.z), "The clutch shares one buried nest");
check(Math.hypot(nest.embryo.x - turtle.x, nest.embryo.z - turtle.z) <= 8.00001, "The mother can reach the nest");
check(depth(nest.embryo.x, nest.embryo.z) <= 0.05, "The nest is above water");
const crab = world.addAnimal("hunter", undefined, "crab");
check(world.eggs.reduce((sum, egg) => sum + eggYield(egg, crab), 0) <= 16, "Egg meals cannot exceed the clutch investment");
check(!turtleNestSite(turtle, () => 0.7, []), "An entirely flooded bank cannot host a nest");
check(!turtleNestSite(turtle, () => 0, []), "Hatchlings need water nearby");

// Early cohort sampling must not concentrate the whole clutch's yolk in survivors.
const frog = world.addAnimal("hunter", undefined, "frog");
world.eggs = [];
world.random = () => 0.5;
const frogLaid = world.layClutch(frog, Infinity, undefined, 8);
check(world.eggs.length > 0 && world.eggs.length < frogLaid, "Some frog eggs survive early losses");
check(world.eggs[0].yolkEnergy === 8 / frogLaid, "Early losses keep their food share");
check(eggYield(world.eggs[0], crab) <= 8 / frogLaid, "Tiny predators still draw from the same funded yolk");

world.eggs = [nest];
const raw = JSON.parse(encodeSave({ world, selected: 0, rate: 1, paused: true }));
check(decodeSave(JSON.stringify(raw)).world.eggs[0].yolkEnergy === 16 / laid, "Saving preserves the actual provision");
delete raw.world.eggs[0].yolkEnergy;
raw.world.eggs[0].buried = false;
raw.world.eggs[0].concealment = 0;
const restored = decodeSave(JSON.stringify(raw)).world.eggs[0];
check(restored.buried && restored.yolkEnergy! > 0, "Earlier saves recover covered, provisioned turtle eggs");
// Run the same raid at the same covered nest. Only the digging predator gets a meal.
for (const species of ["crab", "snake", "fox"] as const) {
  const island = decodeSave(JSON.stringify(raw)).world;
  const egg = island.eggs[0];
  const raider = island.addAnimal("hunter", undefined, species);
  Object.assign(raider, { x: egg.embryo.x, z: egg.embryo.z, altitude: 0, energy: 50, age: 80 });
  island.animals = [raider];
  island.time = 0.95;
  island.random = () => 0.001;
  island.step(0.1);
  check(island.eggs.length === (species === "fox" ? 0 : 1), `Buried nest access for ${species}`);
  check(((island.foodTotals[species]?.eggs ?? 0) > 0) === (species === "fox"),
    `Only a successful nest raid transfers yolk to ${species}`);
}
console.log("Clutch food budgets, dry bank nests and existing-save recovery passed.");
