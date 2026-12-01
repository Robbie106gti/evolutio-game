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
  const queenResidence = {
    sampleIntervalSeconds: 0.5,
    layingRadius: 0.85,
    assignedHillSamples: 0,
    livingAssignedQueenSamples: 0,
    insideLayingRadiusSamples: 0,
    missingAssignedQueenSamples: 0,
    uniqueAssignedQueens: 0,
    fractionInsideWhileLiving: null,
    fractionInsideAssignedSamples: null,
  };
  const assignedQueens = new Set();
  let nextQueenSample = world.time;
  const wormEpisodes = new Map();
  let stepAdults = [];
  let stepStartedAt = world.time;
  const adultFrogWormAcquisition = {
    definition:
      "An episode begins on observed adult state 'Seeking worms' and succeeds only after a positive worms entry delta in that frog's rolling meal journal.",
    episodesStarted: 0,
    episodesWithActualBite: 0,
    episodesCensoredAtEnd: 0,
    biteSteps: 0,
    frogsWithActualBite: 0,
    wormEnergy: 0,
    adultFrogSeconds: 0,
    seekingOrForagingSeconds: 0,
    secondsToFirstBite: [],
    firstBiteEnergies: [],
    bitesWithoutObservedSeek: 0,
    episodeSuccessFraction: null,
    wormEnergyPerAdultFrogSecond: null,
    wormEnergyPerSeekingOrForagingSecond: null,
  };
  const frogsWithBite = new Set();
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
  const startWormEpisode = (frog, at) => {
    if (wormEpisodes.has(frog.id)) return;
    wormEpisodes.set(frog.id, { startedAt: at, bit: false });
    adultFrogWormAcquisition.episodesStarted++;
  };
  function beforeStep(animals) {
    antRoutes.beforeStep();
    if (world.time + 1e-8 >= nextQueenSample) {
      nextQueenSample = world.time + queenResidence.sampleIntervalSeconds;
      for (const hill of world.dens) {
        if (!hill.pantry || hill.queen === undefined) continue;
        queenResidence.assignedHillSamples++;
        assignedQueens.add(hill.queen);
        const queen = animals.get(hill.queen);
        if (!queen || queen.energy <= 0) {
          queenResidence.missingAssignedQueenSamples++;
          continue;
        }
        queenResidence.livingAssignedQueenSamples++;
        if (Math.hypot(queen.x - hill.x, queen.z - hill.z) <= 0.85)
          queenResidence.insideLayingRadiusSamples++;
      }
    }
    stepStartedAt = world.time;
    stepAdults = world.animals
      .filter(
        (frog) =>
          frog.species === "frog" &&
          frog.energy > 0 &&
          frog.age >= maturityAge(frog),
      )
      .map((frog) => ({
        frog,
        state: frog.state,
        wormEntries: new Map(
          (frog.recentMeals ?? [])
            .filter((meal) => meal.food === "worms")
            .map((meal) => [meal, meal.energy]),
        ),
      }));
    for (const { frog, state } of stepAdults)
      if (state === "Seeking worms") startWormEpisode(frog, world.time);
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
  function afterStep(previousEggs, living) {
    const dt = Math.max(0, world.time - stepStartedAt);
    for (const sample of stepAdults) {
      adultFrogWormAcquisition.adultFrogSeconds += dt;
      if (sample.state === "Seeking worms" || sample.state === "Foraging worms")
        adultFrogWormAcquisition.seekingOrForagingSeconds += dt;
      let gained = 0;
      for (const meal of sample.frog.recentMeals ?? []) {
        if (meal.food !== "worms") continue;
        gained += Math.max(
          0,
          meal.energy - (sample.wormEntries.get(meal) ?? 0),
        );
      }
      if (gained > 1e-9) {
        adultFrogWormAcquisition.biteSteps++;
        adultFrogWormAcquisition.wormEnergy += gained;
        frogsWithBite.add(sample.frog.id);
        const episode = wormEpisodes.get(sample.frog.id);
        if (episode && !episode.bit) {
          episode.bit = true;
          adultFrogWormAcquisition.episodesWithActualBite++;
          adultFrogWormAcquisition.secondsToFirstBite.push(
            world.time - episode.startedAt,
          );
          adultFrogWormAcquisition.firstBiteEnergies.push(gained);
        } else if (!episode)
          adultFrogWormAcquisition.bitesWithoutObservedSeek++;
      }
    }
    for (const [id] of wormEpisodes) {
      const frog = living.get(id);
      if (
        !frog ||
        (frog.state !== "Seeking worms" && frog.state !== "Foraging worms")
      )
        wormEpisodes.delete(id);
    }
    for (const frog of living.values())
      if (
        frog.species === "frog" &&
        frog.age >= maturityAge(frog) &&
        frog.state === "Seeking worms"
      )
        startWormEpisode(frog, world.time);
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
    queenResidence.uniqueAssignedQueens = assignedQueens.size;
    queenResidence.fractionInsideWhileLiving =
      queenResidence.livingAssignedQueenSamples > 0
        ? queenResidence.insideLayingRadiusSamples /
          queenResidence.livingAssignedQueenSamples
        : null;
    queenResidence.fractionInsideAssignedSamples =
      queenResidence.assignedHillSamples > 0
        ? queenResidence.insideLayingRadiusSamples /
          queenResidence.assignedHillSamples
        : null;
    adultFrogWormAcquisition.episodesCensoredAtEnd = wormEpisodes.size;
    adultFrogWormAcquisition.frogsWithActualBite = frogsWithBite.size;
    adultFrogWormAcquisition.episodeSuccessFraction =
      adultFrogWormAcquisition.episodesStarted > 0
        ? adultFrogWormAcquisition.episodesWithActualBite /
          adultFrogWormAcquisition.episodesStarted
        : null;
    adultFrogWormAcquisition.wormEnergyPerAdultFrogSecond =
      adultFrogWormAcquisition.adultFrogSeconds > 0
        ? adultFrogWormAcquisition.wormEnergy /
          adultFrogWormAcquisition.adultFrogSeconds
        : null;
    adultFrogWormAcquisition.wormEnergyPerSeekingOrForagingSecond =
      adultFrogWormAcquisition.seekingOrForagingSeconds > 0
        ? adultFrogWormAcquisition.wormEnergy /
          adultFrogWormAcquisition.seekingOrForagingSeconds
        : null;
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
      queenResidence,
      adultFrogWormAcquisition,
    },
  };
}
