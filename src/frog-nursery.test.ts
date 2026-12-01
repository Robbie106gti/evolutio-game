import { World, maturityAge } from "./sim.ts";
import { frogShoreFood } from "./frog-nursery.ts";
import { landIndex } from "./terrain.ts";

function foragingTrial(preyDistance: number, froglet = false, inPond = false) {
  const world = new World(inPond ? 91 : 52);
  world.animals = [];
  world.plants = [];
  if (inPond) {
    world.time = 90.1;
    world.weather.cloud = 0;
    world.ponds[0].algae = 0.2;
  }
  const frog = world.addAnimal("hunter", undefined, "frog");
  Object.assign(frog, { x: inPond ? -10.25 : -30, z: inPond ? -5 : 25,
    age: froglet ? 0 : maturityAge(frog) + 5, hydration: 100, energy: 32, cooldown: 1000 });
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
  if (inPond) shore.worms = 0.04;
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
const young = foragingTrial(0.2, true);
if ((young.world.foodTotals.frog?.bug ?? 0) <= 0 || young.world.foodTotals.frog?.worms)
  throw Error("A hungry froglet takes a bug within tongue reach before digging for worms");
const youngDistant = foragingTrial(5, true);
if ((youngDistant.world.foodTotals.frog?.worms ?? 0) <= 0 || youngDistant.bug.killedBy)
  throw Error("A froglet with distant prey can still forage exposed worms");
const pondStrike = foragingTrial(0.2, true, true).world.foodTotals.frog;
const pondFallback = foragingTrial(5, true, true).world.foodTotals.frog;
if ((pondStrike?.bug ?? 0) <= 0 || pondStrike?.algae || (pondFallback?.algae ?? 0) <= 0)
  throw Error("In a shallow pond a froglet strikes nearby prey and grazes algae when prey is distant");

const farShore = new World(52);
for (const tile of farShore.weather.land!) tile.worms = 0.04;
const origin = { x: -30, z: 25 };
farShore.weather.land![landIndex(origin.x + 16, origin.z)].worms = 0.8;
if (frogShoreFood(origin, farShore.weather.land!, () => 0) ||
    !frogShoreFood(origin, farShore.weather.land!, () => 0, true) ||
    frogShoreFood(origin, farShore.weather.land!, () => 1, true))
  throw Error("A hungry frog can search a distant shallow bank while submerged patches stay inaccessible");
