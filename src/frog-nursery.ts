import type { Pond } from "./ecology.ts";
import { availableWorms, wormBite, WORM_NUTRITION } from "./decomposition.ts";
import { distributeEggSites } from "./egg-sites.ts";
import { ageAgility } from "./biology.ts";
import { illnessSpeed } from "./animal-disease.ts";
import { basalEnergyCost } from "./food-energy.ts";
import { SPECIES } from "./species.ts";
import type { Animal, Egg } from "./model.ts";
import { landIndex, WORLD_RADIUS, type LandCell } from "./terrain.ts";

export const FROG_WORM_DEPTH = 0.45;
// Ignore traces of exposed worms. The separate buried reserve stays in the soil.
export const FROG_MIN_FORAGE = 0.02;
export const FROG_WORM_EFFORT = 2;
const maximumWormEnergyPerSecond = wormBite(1, FROG_WORM_EFFORT) * WORM_NUTRITION;

const shoreSearch = [1.25, 2.5, 4, 6, 8, 12, 16].flatMap(distance =>
  Array.from({ length: 8 }, (_, i) => {
    const angle = i * Math.PI / 4;
    return { dx: distance * Math.cos(angle), dz: distance * Math.sin(angle), distance };
  }),
);

export function frogShoreFood(
  frog: { x: number; z: number },
  land: LandCell[],
  depthAt: (x: number, z: number) => number,
  searchFarther = false,
) {
  let best: { x: number; z: number } | undefined;
  let bestScore = 0;
  for (const { dx, dz, distance } of shoreSearch) {
    if (distance > 8 && !searchFarther) break;
    const x = frog.x + dx, z = frog.z + dz;
    if (x * x + z * z >= WORLD_RADIUS * WORLD_RADIUS) continue;
    const worms = availableWorms(land[landIndex(x, z)]);
    if (worms <= FROG_MIN_FORAGE) continue;
    const score = worms / (1 + distance);
    if (score <= bestScore || depthAt(x, z) >= FROG_WORM_DEPTH) continue;
    best = { x, z };
    bestScore = score;
  }
  return best;
}

// Compare staying here with moving. Four seconds of digging is enough to
// discount a bare patch without assuming the frog can drain an entire tile.
export function adultFrogWormPatch(
  frog: Animal, land: LandCell[], depthAt: (x: number, z: number) => number,
  diggers: ReadonlyMap<number, number>, searchFarther: boolean,
) {
  const g = frog.genes;
  const pace = g.speed * SPECIES.frog.speed * ageAgility(frog) * illnessSpeed(frog) *
    Math.sqrt(g.stride * g.cadence * g.limbs) * (0.65 + 0.35 * frog.stamina / 100) *
    Math.min(1, g.activity * 0.65 + 0.25);
  const upkeep = 0.5 * basalEnergyCost(frog);
  const movingCost = upkeep + 0.045 * pace * pace * g.size;
  const here = landIndex(frog.x, frog.z);
  let best: { x: number; z: number } | undefined;
  let bestRate = 0;
  function consider(x: number, z: number, distance: number) {
    const cell = landIndex(x, z);
    if (distance > 0 && cell === here && best === frog) return;
    let stock = availableWorms(land[cell]);
    if (stock <= FROG_MIN_FORAGE) return;
    const travel = distance / Math.max(0.01, pace);
    const fare = travel * movingCost;
    if (fare >= frog.energy) return;
    // Current diggers share this finite stock. Exclude the frog's own bite.
    const mouths = 1 + Math.max(0, (diggers.get(cell) ?? 0) -
      Number(cell === here && frog.state === "Foraging worms"));
    let harvest = 0;
    for (let second = 0; second < 4 && stock > FROG_MIN_FORAGE; second++) {
      const bite = Math.min(stock / mouths, wormBite(stock, FROG_WORM_EFFORT));
      harvest += bite;
      stock -= bite * mouths;
    }
    const rate = (harvest * WORM_NUTRITION - fare) / (travel + 4);
    if (rate <= bestRate || (distance > 0 && rate <= upkeep) || depthAt(x, z) >= FROG_WORM_DEPTH) return;
    bestRate = rate;
    best = distance === 0 ? frog : { x, z };
  }
  consider(frog.x, frog.z, 0);
  if (bestRate >= maximumWormEnergyPerSecond) return best;
  for (const { dx, dz, distance } of shoreSearch) {
    if (distance > 8 && !searchFarther) break;
    const x = frog.x + dx, z = frog.z + dz;
    if (x * x + z * z >= WORLD_RADIUS * WORLD_RADIUS) continue;
    consider(x, z, distance);
  }
  return best;
}

export function shoreNursery(
  species: "frog" | "crab",
  parent: { x: number; z: number },
  ponds: Pond[],
  depthAt: (x: number, z: number) => number,
  eggs: Egg[],
) {
  const distance = (point: { x: number; z: number }) =>
    (point.x - parent.x) ** 2 + (point.z - parent.z) ** 2;
  for (const pond of [...ponds].sort((a, b) => distance(a) - distance(b))) {
    const radius = pond.radius * Math.sqrt(pond.water) * 1.15;
    const sites: { x: number; z: number }[] = [];
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI / 12;
      for (const inset of species === "frog" ? [0.9, 0.65, 0.45, 0.25, 0.1] : [0.45, 0.25, 0.1, 0.65]) {
        if (radius <= inset) continue;
        const x = pond.x + (radius - inset) * Math.cos(angle);
        const z = pond.z + (radius - inset) * Math.sin(angle);
        if (Math.hypot(x, z) >= WORLD_RADIUS) continue;
        const depth = depthAt(x, z);
        if (depth < (species === "crab" ? 0.12 : 0.2) ||
            depth > (species === "crab" ? 0.65 : 0.75)) continue;
        sites.push({ x, z });
        break;
      }
    }
    if (sites.length) {
      sites.sort((a, b) => distance(a) - distance(b));
      return { pond, ...distributeEggSites(species, sites, eggs) };
    }
  }
}

export function frogWaterRefuge(
  frog: { x: number; z: number },
  snake: { x: number; z: number },
  depthAt: (x: number, z: number) => number,
) {
  for (const { dx, dz, distance } of shoreSearch) {
    if (distance > 4) break;
    const x = frog.x + dx, z = frog.z + dz;
    const clearance = (snake.x - x) ** 2 + (snake.z - z) ** 2;
    if (x * x + z * z < WORLD_RADIUS ** 2 && clearance >= distance ** 2 &&
        (x - frog.x) * (frog.x - snake.x) + (z - frog.z) * (frog.z - snake.z) >= 0 &&
        depthAt(x, z) > 0.3) return { x, z };
  }
}
