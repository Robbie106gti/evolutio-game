import { World, maturityAge } from "./sim.ts";
import { frogShoreFood } from "./frog-nursery.ts";
import { landIndex } from "./terrain.ts";

function foragingTrial(preyDistance: number) {
  const world = new World(52);
  world.animals = [];
  world.plants = [];
  const frog = world.addAnimal("hunter", undefined, "frog");
  Object.assign(frog, { x: -30, z: 25, age: maturityAge(frog) + 5, hydration: 100, energy: 32, cooldown: 1000 });
  const land = world.weather.land!;
  for (const tile of land) tile.worms = 0.04;
  const shore = land[landIndex(frog.x, frog.z)];
  frog.genes.preferredMoisture = shore.moisture;
  frog.genes.sense = 14;
  frog.genes.eyesight = 2;
  frog.genes.size = 1.6;
  frog.genes.weights.fill(0);
  if (frogShoreFood(frog, land, () => 0)) throw Error("Buried worms must remain inaccessible");
  shore.worms += 0.03;
  if (!frogShoreFood(frog, land, () => 0)) throw Error("A shallow patch with exposed worms must be discoverable");
  if (frogShoreFood(frog, land, () => 1)) throw Error("A submerged worm patch is too deep to forage");
  const bug = world.addAnimal("grazer", undefined, "bug");
  Object.assign(bug, { x: frog.x + preyDistance, z: frog.z, altitude: 0, age: 15 });
  bug.genes.size = 0.5;
  Object.assign(frog, { sensedTarget: bug.id, nextSenseAt: 100, sensedHungry: true });
  world.step(0.1);
  return { world, frog, bug, shore };
}

const distant = foragingTrial(5);
if (distant.bug.energy <= 0 || (distant.world.foodTotals.frog?.worms ?? 0) <= 0 || distant.shore.worms < 0.04)
  throw Error("An adult can eat exposed worms at its feet while prey is still distant");
const close = foragingTrial(0.2);
if (close.bug.killedBy !== close.frog.id || close.world.foodTotals.frog?.worms)
  throw Error("An adult strikes a bug within tongue reach ahead of foraging worms");
console.log("Adult frogs distinguish immediate prey, usable shore food and buried reserves");

const farShore = new World(52);
for (const tile of farShore.weather.land!) tile.worms = 0.04;
const origin = { x: -30, z: 25 };
farShore.weather.land![landIndex(origin.x + 16, origin.z)].worms = 0.8;
if (frogShoreFood(origin, farShore.weather.land!, () => 0) ||
    !frogShoreFood(origin, farShore.weather.land!, () => 0, true) ||
    frogShoreFood(origin, farShore.weather.land!, () => 1, true))
  throw Error("A hungry frog can search a distant shallow bank while submerged patches stay inaccessible");
