import {
  canHuntAt,
  grownBodySize,
  lifeStage,
  maturityAge,
} from "../src/biology.ts";
import { availableWorms } from "../src/decomposition.ts";
import { createWaterQuery } from "../src/ecology.ts";
import { eggYield } from "../src/food-energy.ts";
import { FROG_MIN_FORAGE, FROG_WORM_DEPTH } from "../src/frog-nursery.ts";
import { landIndex } from "../src/terrain.ts";

const LAND_DEPTH = 0.1;
const DRY_DEPTH = 0.02;
const GUARDED_EGGS = new Set(["bird", "crocodile", "spider", "crab"]);
const rounded = (value) => Number(value.toFixed(6));
const add = (record, key, amount = 1) =>
  (record[key] = rounded((record[key] ?? 0) + amount));
function journal(frog) {
  const entry = frog.recentMeals?.at(-1);
  return { entry, energy: entry?.energy ?? 0 };
}

function latestMealDelta(previous, frog) {
  const meals = frog.recentMeals ?? [];
  if (previous.entry && previous.entry.energy > previous.energy)
    return {
      source: previous.entry.food,
      energy: previous.entry.energy - previous.energy,
    };
  const firstNew = meals[meals.indexOf(previous.entry) + 1];
  if (firstNew) return { source: firstNew.food, energy: firstNew.energy };
  return null;
}

export function observeFroglets(
  world,
  { followSeconds = 60, frogletLimit = 1000, opportunityEvery = 0.5 } = {},
) {
  let land = world.weather.land;
  let depthAt = createWaterQuery(world.ponds, land);
  const tracked = new Map();
  const emptyOpportunities = () => ({
    checks: 0,
    eligiblePrey: {},
    eligiblePreySizes: {},
    targetedPreyAtStrikeRange: {},
    targetedPreySizes: {},
    tinySpidersEligible: 0,
    spidersRejectedBySize: 0,
    checksWithWorms: 0,
    exposedWorms: 0,
    checksWithEggs: 0,
    attainableEggCounts: {},
    attainableEggEnergy: {},
  });
  const results = {
    configuration: {
      followSeconds,
      frogletLimit,
      opportunityEvery,
      landDepth: LAND_DEPTH,
      dryDepth: DRY_DEPTH,
      wormForageDepth: FROG_WORM_DEPTH,
      wormMinimum: FROG_MIN_FORAGE,
    },
    measurement:
      "Read-only offline observation; no simulation fields are written.",
    hatchesObserved: 0,
    hatchesTracked: 0,
    hatchesBeyondLimit: 0,
    wetToLandObserved: 0,
    wetToDryObserved: 0,
    landCrossingsBeforeMaturity: 0,
    landCrossingsAfterMaturity: 0,
    returnsToWater: 0,
    firstMealsObserved: 0,
    maturedDuringReplay: 0,
    deaths: {},
    deathStages: {},
    firstMealSources: {},
    opportunities: {
      atLandCrossing: emptyOpportunities(),
      followUpOnLand: emptyOpportunities(),
      afterReturnToWater: emptyOpportunities(),
    },
    froglets: [],
    censoring: {},
  };

  function shelteredAnt(prey) {
    if (prey.species !== "ant") return false;
    const hill = world.dens.find(
      (den) => den.id === prey.home && den.pantry && den.progress >= 1,
    );
    if (!hill) return false;
    const distance = Math.hypot(prey.x - hill.x, prey.z - hill.z);
    if (distance <= 1) return true;
    if (distance > 2.5) return false;
    return world.animals.some(
      (other) =>
        other.id !== prey.id &&
        other.species === "ant" &&
        other.home === prey.home &&
        other.energy > 0 &&
        other.age >= maturityAge(other) &&
        Math.hypot(other.x - prey.x, other.z - prey.z) <= 1.5,
    );
  }

  function guardedEgg(egg) {
    if (!GUARDED_EGGS.has(egg.embryo.species)) return false;
    return world.animals.some(
      (animal) =>
        (animal.id === egg.embryo.parent ||
          animal.id === egg.embryo.otherParent) &&
        animal.energy > 0 &&
        Math.hypot(animal.x - egg.embryo.x, animal.z - egg.embryo.z) < 2,
    );
  }

  function attainableEgg(frog, egg) {
    const embryo = egg.embryo;
    if (
      egg.buried ||
      egg.health <= 0 ||
      embryo.species === "frog" ||
      frog.energy <= 0 ||
      frog.energy >= 95 ||
      frog.nursery ||
      frog.mealEnergy > 0 ||
      frog.state === "Sleeping" ||
      Math.abs(frog.altitude - embryo.altitude) >= 0.7 ||
      Math.hypot(frog.x - embryo.x, frog.z - embryo.z) >= 0.85 ||
      guardedEgg(egg)
    )
      return false;
    return true;
  }

  function opportunity(frog) {
    const result = emptyOpportunities();
    result.checks = 1;
    const frogSize = grownBodySize(frog);
    const baseReach = 0.65 + frog.genes.size * 0.35 * frog.genes.length;
    for (const prey of world.animals) {
      if (prey.id === frog.id || prey.energy <= 0) continue;
      const insect = ["bug", "fly", "mosquito", "ant"].includes(prey.species);
      const reach = baseReach + (insect ? 0.65 * frogSize : 0);
      if (
        Math.hypot(prey.x - frog.x, prey.z - frog.z) >= reach ||
        shelteredAnt(prey)
      )
        continue;
      const eligible = canHuntAt(frog, prey, depthAt);
      if (prey.species === "spider") {
        if (eligible) result.tinySpidersEligible++;
        else if (grownBodySize(prey) > frogSize * 0.75)
          result.spidersRejectedBySize++;
      }
      if (!eligible) continue;
      add(result.eligiblePrey, prey.species);
      const size = rounded(grownBodySize(prey));
      const range = (result.eligiblePreySizes[prey.species] ??= {
        minimum: size,
        maximum: size,
      });
      range.minimum = Math.min(range.minimum, size);
      range.maximum = Math.max(range.maximum, size);
      if (frog.sensedTarget === prey.id) {
        add(result.targetedPreyAtStrikeRange, prey.species);
        const targeted = (result.targetedPreySizes[prey.species] ??= {
          minimum: size,
          maximum: size,
        });
        targeted.minimum = Math.min(targeted.minimum, size);
        targeted.maximum = Math.max(targeted.maximum, size);
      }
    }
    if (world.weather.land && depthAt(frog.x, frog.z) < FROG_WORM_DEPTH) {
      const worms = availableWorms(
        world.weather.land[landIndex(frog.x, frog.z)],
      );
      if (worms > FROG_MIN_FORAGE) {
        result.checksWithWorms = 1;
        result.exposedWorms = rounded(worms);
      }
    }
    for (const egg of world.eggs) {
      if (!attainableEgg(frog, egg)) continue;
      result.checksWithEggs = 1;
      add(result.attainableEggCounts, egg.embryo.species);
      add(result.attainableEggEnergy, egg.embryo.species, eggYield(egg, frog));
    }
    return result;
  }

  function mergeOpportunity(target, source) {
    target.checks += source.checks;
    target.tinySpidersEligible += source.tinySpidersEligible;
    target.spidersRejectedBySize += source.spidersRejectedBySize;
    target.checksWithWorms += source.checksWithWorms;
    target.exposedWorms = rounded(target.exposedWorms + source.exposedWorms);
    target.checksWithEggs += source.checksWithEggs;
    for (const key of [
      "eligiblePrey",
      "targetedPreyAtStrikeRange",
      "attainableEggCounts",
      "attainableEggEnergy",
    ])
      for (const [food, amount] of Object.entries(source[key]))
        add(target[key], food, amount);
    for (const key of ["eligiblePreySizes", "targetedPreySizes"])
      for (const [species, range] of Object.entries(source[key])) {
        const combined = (target[key][species] ??= { ...range });
        combined.minimum = Math.min(combined.minimum, range.minimum);
        combined.maximum = Math.max(combined.maximum, range.maximum);
      }
  }

  function newRow(frog) {
    const depth = depthAt(frog.x, frog.z);
    const matured = frog.age >= maturityAge(frog);
    if (matured) results.maturedDuringReplay++;
    return {
      id: frog.id,
      generation: frog.generation,
      hatchedAt: rounded(world.time),
      hatchAge: rounded(frog.age),
      hatchDepth: rounded(depth),
      observedWetAtHatch: depth > LAND_DEPTH,
      firstShallowAt: depth <= FROG_WORM_DEPTH ? rounded(world.time) : null,
      firstLandAt: null,
      ageAtFirstLand: null,
      landBeforeMaturity: null,
      firstDryAt: null,
      firstReturnToWaterAt: null,
      opportunityAtLand: null,
      firstMeal: null,
      maturedAt: matured ? rounded(world.time) : null,
      diedAt: null,
      deathCause: null,
      deathStage: null,
      censoring: null,
      previousDepth: depth,
      previousJournal: null,
      followUntil: null,
      nextOpportunityAt: null,
    };
  }

  function afterStep(previousEggs) {
    // Landscape updates replace the grid, including its surface water.
    if (land !== world.weather.land) {
      land = world.weather.land;
      depthAt = createWaterQuery(world.ponds, land);
    }
    for (const frog of world.animals) {
      if (frog.species !== "frog") continue;
      if (!tracked.has(frog.id) && previousEggs.has(frog.id)) {
        results.hatchesObserved++;
        if (tracked.size < frogletLimit) {
          const row = newRow(frog);
          tracked.set(frog.id, row);
          results.froglets.push(row);
          results.hatchesTracked++;
        } else results.hatchesBeyondLimit++;
      }
      const row = tracked.get(frog.id);
      if (!row || row.diedAt !== null) continue;
      const depth = depthAt(frog.x, frog.z);
      if (
        row.firstShallowAt === null &&
        row.previousDepth > FROG_WORM_DEPTH &&
        depth <= FROG_WORM_DEPTH
      )
        row.firstShallowAt = rounded(world.time);
      if (
        row.firstLandAt === null &&
        row.previousDepth > LAND_DEPTH &&
        depth <= LAND_DEPTH
      ) {
        row.firstLandAt = rounded(world.time);
        row.ageAtFirstLand = rounded(frog.age);
        row.landBeforeMaturity = frog.age < maturityAge(frog);
        row.followUntil = rounded(world.time + followSeconds);
        row.nextOpportunityAt = rounded(world.time + opportunityEvery);
        row.opportunityAtLand = opportunity(frog);
        mergeOpportunity(
          results.opportunities.atLandCrossing,
          row.opportunityAtLand,
        );
        results.wetToLandObserved++;
        if (row.landBeforeMaturity) results.landCrossingsBeforeMaturity++;
        else results.landCrossingsAfterMaturity++;
      }
      if (
        row.firstDryAt === null &&
        row.previousDepth > DRY_DEPTH &&
        depth <= DRY_DEPTH
      ) {
        row.firstDryAt = rounded(world.time);
        results.wetToDryObserved++;
      }
      if (
        row.firstLandAt !== null &&
        row.firstReturnToWaterAt === null &&
        row.previousDepth <= LAND_DEPTH &&
        depth > LAND_DEPTH
      ) {
        row.firstReturnToWaterAt = rounded(world.time);
        results.returnsToWater++;
      }
      if (row.maturedAt === null && frog.age >= maturityAge(frog)) {
        row.maturedAt = rounded(world.time);
        results.maturedDuringReplay++;
      }
      if (
        row.firstLandAt !== null &&
        world.time <= row.followUntil &&
        world.time + 1e-8 >= row.nextOpportunityAt
      ) {
        const sample = opportunity(frog);
        mergeOpportunity(
          depth <= LAND_DEPTH
            ? results.opportunities.followUpOnLand
            : results.opportunities.afterReturnToWater,
          sample,
        );
        row.nextOpportunityAt = rounded(world.time + opportunityEvery);
      }
      if (
        !row.firstMeal &&
        row.firstLandAt !== null &&
        world.time <= row.followUntil
      ) {
        // Start the journal at the crossing. A bite on that tick could have
        // happened on either side of the waterline.
        const gained =
          row.previousJournal && latestMealDelta(row.previousJournal, frog);
        if (gained?.energy > 1e-9) {
          row.firstMeal = {
            source: gained.source,
            energy: rounded(gained.energy),
            at: rounded(world.time),
            secondsAfterLand: rounded(world.time - row.firstLandAt),
            age: rounded(frog.age),
            depth: rounded(depth),
          };
          results.firstMealsObserved++;
          add(results.firstMealSources, gained.source);
          row.previousJournal = null;
        } else row.previousJournal = journal(frog);
      }
      row.previousDepth = depth;
    }
  }

  function onDeath(animal) {
    if (animal.species !== "frog") return;
    const row = tracked.get(animal.id);
    if (!row || row.diedAt !== null) return;
    row.diedAt = rounded(world.time);
    row.deathCause = animal.deathCause ?? "unknown";
    row.deathStage = lifeStage(animal);
    add(results.deaths, row.deathCause);
    add(results.deathStages, row.deathStage);
  }

  function finalize() {
    for (const row of results.froglets) {
      if (!row.firstMeal) {
        if (
          row.diedAt !== null &&
          (row.firstLandAt === null || row.diedAt <= row.followUntil)
        )
          row.censoring =
            row.firstLandAt === null
              ? "died before observed wet-to-land transition"
              : "died before an observed post-land meal";
        else if (row.firstLandAt === null)
          row.censoring = "replay ended before observed wet-to-land transition";
        else if (world.time >= row.followUntil)
          row.censoring = "no meal observed during bounded follow-up";
        else row.censoring = "replay ended during bounded follow-up";
        add(results.censoring, row.censoring);
      }
      delete row.previousDepth;
      delete row.previousJournal;
      delete row.followUntil;
      delete row.nextOpportunityAt;
    }
  }

  return { afterStep, onDeath, finalize, results };
}
