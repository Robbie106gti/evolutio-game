import { habitat } from "../src/ecology.ts";
import { SpatialGrid } from "../src/terrain.ts";

// Sample the worker's actual position. Time spent at the entrance would
// otherwise make a delivery look sheltered even on a completely bare route.
export function observeAntRoutes(world) {
  const results = {
    sampleIntervalSeconds: 0.5,
    outsideEntranceSamples: 0,
    coverSum: 0,
    samplesUnderCover: 0,
    carryingDeaths: {},
    foodLostToPredators: 0,
  };
  let nextSample = world.time;
  function beforeStep() {
    if (world.time + 1e-8 < nextSample) return;
    nextSample += results.sampleIntervalSeconds;
    const carriers = world.animals.filter(
      (a) => a.species === "ant" && a.antLoad,
    );
    if (!carriers.length) return;
    const hills = new Map(
      world.dens.filter((d) => d.pantry).map((d) => [d.id, d]),
    );
    const plants = new SpatialGrid(world.plants);
    for (const ant of carriers) {
      const hill = hills.get(ant.home);
      if (!hill || Math.hypot(ant.x - hill.x, ant.z - hill.z) <= 1) continue;
      const { cover } = habitat(
        ant,
        plants.near(ant.x, ant.z, 3),
        world.weather.land,
      );
      results.outsideEntranceSamples++;
      results.coverSum += cover;
      if (cover >= 0.35) results.samplesUnderCover++;
    }
  }
  function onDeath(animal) {
    if (animal.species !== "ant" || !animal.antLoad) return;
    const cause = animal.deathCause ?? "unknown";
    results.carryingDeaths[cause] = (results.carryingDeaths[cause] ?? 0) + 1;
    if (cause === "predation")
      results.foodLostToPredators += animal.antLoad.energy;
  }
  return { beforeStep, onDeath, results };
}
