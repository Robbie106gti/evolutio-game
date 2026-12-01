import type { Egg, Species } from "./model.ts";
import { landIndex, WORLD_RADIUS } from "./terrain.ts";

type Point = { x: number; z: number };

const directions = Array.from({ length: 8 }, (_, i) => ({
  x: Math.cos(i * Math.PI / 4), z: Math.sin(i * Math.PI / 4),
}));

/** Find one dry nest for the clutch, within a short crawl of both mother and water. */
export function turtleNestSite(parent: Point, depthAt: (x: number, z: number) => number, eggs: Egg[]) {
  const loads = new Map<number, number>();
  for (const { embryo, health } of eggs) {
    if (embryo.species !== "turtle" || health <= 0 ||
        Math.abs(embryo.x - parent.x) > 16 || Math.abs(embryo.z - parent.z) > 16) continue;
    const patch = landIndex(embryo.x, embryo.z);
    loads.set(patch, (loads.get(patch) ?? 0) + 1);
  }
  let best: Point | undefined;
  let bestScore = Infinity;
  for (const distance of [0, 2, 4, 6, 8]) {
    for (const direction of directions) {
      const x = parent.x + direction.x * distance, z = parent.z + direction.z * distance;
      if (Math.hypot(x, z) >= WORLD_RADIUS || depthAt(x, z) > 0.05) continue;
      const load = loads.get(landIndex(x, z)) ?? 0;
      // Busy banks fill up temporarily. Another stretch of shore can still be used.
      const score = load * 3 + distance;
      if (load >= 12 || score >= bestScore) continue;
      if (!directions.some(d => depthAt(x + d.x * 2, z + d.z * 2) >= 0.12)) continue;
      best = { x, z };
      bestScore = score;
      if (!score) return best;
    }
  }
  return best;
}

export function distributeEggSites(species: Species, sites: Point[], eggs: Egg[]) {
  const patches = new Map<number, { sites: Point[]; load: number; next: number }>();
  for (const site of sites) {
    const index = landIndex(site.x, site.z);
    let patch = patches.get(index);
    if (!patch) {
      patch = { sites: [], load: 0, next: 0 };
      patches.set(index, patch);
    }
    patch.sites.push(site);
  }
  let eggLoad = 0;
  for (const egg of eggs) {
    if (egg.health <= 0 || egg.embryo.species !== species) continue;
    const patch = patches.get(landIndex(egg.embryo.x, egg.embryo.z));
    if (patch) {
      patch.load++;
      eggLoad++;
    }
  }
  const nearby = [...patches.values()];
  return {
    nearest: sites[0],
    eggLoad,
    nextSite() {
      // Use the least crowded patch, with nearer sites winning ties.
      const patch = nearby.reduce((least, candidate) => candidate.load < least.load ? candidate : least);
      const site = patch.sites[patch.next++ % patch.sites.length];
      patch.load++;
      return site;
    },
  };
}
