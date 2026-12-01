import { canHuntAt, grownBodySize, maturityAge } from "../src/biology.ts";
import { availableWorms } from "../src/decomposition.ts";
import { createWaterQuery } from "../src/ecology.ts";
import { FROG_WORM_DEPTH, frogShoreFood } from "../src/frog-nursery.ts";
import { isInsect } from "../src/species.ts";
import { landIndex } from "../src/terrain.ts";
import { observeAntRoutes } from "./ant-route-diagnostics.mjs";
import { observeFroglets } from "./froglet-diagnostics.mjs";

// Only the offline replay installs these observers. Watch each store write so
// a delivery followed immediately by a worker's meal still counts in full.
export function observeForaging(world, options = {}) {
  const antRoutes = observeAntRoutes(world);
  const froglets = observeFroglets(world, options.froglets);
  const watched = new WeakSet();
  const deliveries = {};
  const lastCheck = new Map();
  const frogs = {
    starvedAdults: 0,
    sampled: 0,
    wormsHere: 0,
    wormPatch: 0,
    insectInReach: 0,
    anyOpportunity: 0,
    lastMealGaps: [],
    lastMealEnergies: [],
    states: {},
  };
  let nextCheck = world.time;
  function beforeStep() {
    antRoutes.beforeStep();
    for (const hill of world.dens) {
      if (!hill.pantry || watched.has(hill.pantry)) continue;
      const pantry = new Proxy(hill.pantry, {
        set(store, food, value) {
          const added = value - (store[food] ?? 0);
          if (added > 0) {
            const row = (deliveries[food] ??= {
              trips: 0,
              energy: 0,
              belowOne: 0,
            });
            row.trips++;
            row.energy += added;
            if (added < 1) row.belowOne++;
          }
          store[food] = value;
          return true;
        },
      });
      hill.pantry = pantry;
      watched.add(pantry);
    }
    if (world.time + 1e-8 < nextCheck || !world.weather.land) return;
    nextCheck = world.time + 2;
    const land = world.weather.land;
    const depth = createWaterQuery(world.ponds, land);
    const insects = world.animals.filter(
      (a) => isInsect(a.species) && a.energy > 0,
    );
    for (const frog of world.animals) {
      if (
        frog.species !== "frog" ||
        frog.age < maturityAge(frog) ||
        frog.energy > 35
      )
        continue;
      const { x, z, genes } = frog;
      const reach =
        0.65 + genes.size * 0.35 * genes.length + 0.65 * grownBodySize(frog);
      const local =
        depth(x, z) < FROG_WORM_DEPTH &&
        availableWorms(land[landIndex(x, z)]) > 0.02;
      lastCheck.set(frog.id, {
        time: world.time,
        state: frog.state,
        wormsHere: local,
        wormPatch: local || !!frogShoreFood(frog, land, depth),
        insectInReach: insects.some(
          (a) =>
            Math.hypot(x - a.x, z - a.z) < reach && canHuntAt(frog, a, depth),
        ),
      });
    }
  }
  function afterStep(previousEggs) {
    froglets.afterStep(previousEggs);
  }
  function onDeath(animal) {
    antRoutes.onDeath(animal);
    froglets.onDeath(animal);
    if (animal.species !== "frog") return;
    const check = lastCheck.get(animal.id);
    lastCheck.delete(animal.id);
    if (animal.deathCause !== "starvation" || animal.age < maturityAge(animal))
      return;
    frogs.starvedAdults++;
    const meal = animal.recentMeals?.at(-1);
    if (meal) {
      frogs.lastMealGaps.push(animal.age - meal.age);
      frogs.lastMealEnergies.push(meal.energy);
    }
    if (!check || world.time - check.time > 2.01) return;
    frogs.sampled++;
    for (const key of ["wormsHere", "wormPatch", "insectInReach"])
      if (check[key]) frogs[key]++;
    if (check.wormPatch || check.insectInReach) frogs.anyOpportunity++;
    frogs.states[check.state] = (frogs.states[check.state] ?? 0) + 1;
  }
  function finalize() {
    froglets.finalize();
  }
  return {
    beforeStep,
    afterStep,
    onDeath,
    finalize,
    results: {
      antDeliveries: deliveries,
      antRoutes: antRoutes.results,
      frogs,
      froglets: froglets.results,
    },
  };
}
