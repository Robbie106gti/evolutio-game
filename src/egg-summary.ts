import { laysEggs } from "./biology.ts";
import { createWaterQuery } from "./ecology.ts";
import { foodRemaining, larvalStage, nurseryFood, hasDormantEggs, insectBroodReady, insectEggTemperature } from "./insect-incubation.ts";
import type { Species } from "./model.ts";
import type { World } from "./sim.ts";
import { pondFoodQuery } from "./pond-food.ts";
import { SPECIES } from "./species.ts";
import { landAt, landIndex } from "./terrain.ts";

type EggSummaryRow = { species: Species; laid: number; developing: number; waiting: number; larvae: number };

export function eggSummary(world: World) {
  const species = new Set([
    ...world.level.availableSpecies.filter(laysEggs),
    ...(Object.keys(world.eggsLaidBySpecies) as Species[]),
    ...world.eggs.map(e => e.embryo.species),
  ]);
  const rows = new Map<Species, EggSummaryRow>(
    (Object.keys(SPECIES) as Species[]).filter(s => species.has(s)).map(s =>
      [s, { species: s, laid: world.eggsLaidBySpecies[s] ?? 0, developing: 0, waiting: 0, larvae: 0 }]),
  );
  const land = world.weather.land;
  const depthAt = createWaterQuery(world.ponds, land);
  const foodAt = pondFoodQuery(world.ponds, depthAt, land);
  const temperatures = new Map<number, number>();
  for (const egg of world.eggs) {
    const { embryo, health, age, duration } = egg;
    if (health <= 0 || age >= duration) continue;
    const row = rows.get(embryo.species)!;
    const stage = larvalStage(egg);
    if (stage) {
      row.larvae++;
      const { x, z } = embryo;
      if (foodRemaining(nurseryFood(stage, x, z, depthAt(x, z), land, world.ponds, foodAt)) <= 0) {
        row.waiting++;
        continue;
      }
    }
    if (hasDormantEggs(embryo.species)) {
      const { x, z, species } = embryo;
      const index = landIndex(x, z);
      let temperature = temperatures.get(index);
      if (temperature === undefined) {
        temperature = insectEggTemperature(world.time, world.weather, index);
        temperatures.set(index, temperature);
      }
      const { moisture, litter } = landAt(land, x, z);
      if (!insectBroodReady(egg, species, temperature, depthAt(x, z), moisture, litter)) {
        row.waiting++;
        continue;
      }
    }
    row.developing++;
  }
  return [...rows.values()];
}
