import type { Pond } from "./ecology.ts";
import { availableWorms, wormBite, WORM_NUTRITION } from "./decomposition.ts";
import { distributeEggSites } from "./egg-sites.ts";
import type { Egg } from "./model.ts";
import { LAND_STEP, landIndex, WORLD_RADIUS, type LandCell } from "./terrain.ts";

export const FROG_WORM_DEPTH = 0.45;
// Ignore traces of exposed worms. The separate buried reserve stays in the soil.
export const FROG_MIN_FORAGE = 0.02;
export function frogForageScore(worms: number, distance: number) {
  // Estimate up to eight seconds of digging at the frog's double harvest rate.
  // Budget travel and exposure for the trip out and back to the bank.
  return wormBite(worms, 8 * 2) * WORM_NUTRITION - distance * 1.8;
}

const shoreSearch = [1.25, 2.5, 4, 6, 8, 12, 16].flatMap(distance =>
  Array.from({ length: 8 }, (_, i) => {
    const angle = i * Math.PI / 4;
    return { dx: distance * Math.cos(angle), dz: distance * Math.sin(angle), distance };
  }),
);

export function frogInsectSite(
  frog: { x: number; z: number },
  land: LandCell[],
  time: number,
  depthAt: (x: number, z: number) => number,
) {
  const radius = 8;
  const cells = Math.ceil(radius / LAND_STEP);
  let best: { x: number; z: number } | undefined;
  let bestScore = -Infinity;
  for (let dz = -cells; dz <= cells; dz++) for (let dx = -cells; dx <= cells; dx++) {
    const cell = land[landIndex(frog.x + dx * LAND_STEP, frog.z + dz * LAND_STEP)];
    if (cell.bugFeedTime === undefined || cell.bugFeedX === undefined || cell.bugFeedZ === undefined) continue;
    const age = time - cell.bugFeedTime;
    const distance = Math.hypot(cell.bugFeedX - frog.x, cell.bugFeedZ - frog.z);
    if (age < 0 || age > 15 || distance > radius || depthAt(cell.bugFeedX, cell.bugFeedZ) >= 0.25) continue;
    const score = -age - distance;
    if (score > bestScore) {
      bestScore = score;
      best = { x: cell.bugFeedX, z: cell.bugFeedZ };
    }
  }
  return best;
}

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
    const score = frogForageScore(worms, distance);
    if (score <= bestScore || depthAt(x, z) >= FROG_WORM_DEPTH) continue;
    best = { x, z };
    bestScore = score;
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
      for (const inset of [0.45, 0.25, 0.1, 0.65]) {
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
