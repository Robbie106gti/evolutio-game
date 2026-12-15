import type { World } from "./sim.ts";
import type { Animal, Species } from "./model.ts";
import { SPECIES } from "./species.ts";
import { createWaterQuery } from "./ecology.ts";
import { findFishWater } from "./fish-habitat.ts";
import { riverWidthAt, riverX, WORLD_RADIUS } from "./terrain.ts";
import { reproductiveSex } from "./reproduction.ts";
import { maturityAge } from "./biology.ts";

const pairedFounderSpecies = new Set<Species>(["wolf", "fox", "crocodile", "bird"]);
const sandboxPairs = new Set<Species>(["cat", "fly", "spider", "scorpion"]);

/** Give a new sandbox several age groups without consuming the terrain RNG. */
export function settleSandboxFounders(world: World, founders: Animal[]) {
  if (!founders.length) return;
  const species = founders[0].species;
  const shore = species === "mosquito" || species === "crab"
    ? shallowFounderSites(world, createWaterQuery(world.ponds, world.weather.land), true) : [];
  // Let prey establish before the first reptile clutches. These are fractions
  // of each animal's own maturity age, so their inherited timing still matters.
  const ages = species === "crocodile" || species === "snake" || species === "turtle"
    ? [0.18, 0.43, 0.68] : [1.1, 0.52, 1.45, 0.82];
  for (const [i, a] of founders.entries()) {
    const pair = Math.floor(i / 2);
    a.age = maturityAge(a) * (ages[pair % ages.length] + (i % 2) * 0.05);
    if (species === "ant" || shore.length) a.sex = i % 2 ? "male" : "female";
    if (shore.length) {
      const pairs = Math.ceil(founders.length / 2);
      // Alternate shoreline patches so crabs don't spawn on top of mosquitoes.
      const patch = pair + (species === "crab" ? 0.5 : 0);
      const site = shore[Math.floor(patch * shore.length / pairs)];
      const { x, z } = i % 2 ? site.partner : site;
      Object.assign(a, { x, z, mealX: x, mealZ: z });
    }
  }
  placeFounderGroup(world, founders, sandboxPairs.has(species));
}

/** Pair only the founders from this batch; existing animals are never moved. */
export function placeFounderGroup(world: World, founders: Animal[], pairAtStart = false) {
  if (!founders.length || (!pairAtStart && !pairedFounderSpecies.has(founders[0].species))) return;
  const depthAt = createWaterQuery(world.ponds, world.weather.land);
  const groups = new Map<string, Animal[]>();
  for (const founder of founders) {
    const role = founder.species === "bird" ? founder.birdDiet : founder.species;
    const group = groups.get(role) ?? [];
    group.push(founder);
    groups.set(role, group);
  }
  for (const group of groups.values()) {
    for (let i = 1; i < group.length; i += 2) {
      const first = group[i - 1], partner = group[i];
      const sex = reproductiveSex(first);
      partner.sex = sex === "female" ? "male" : "female";
      const crocodile = first.species === "crocodile";
      // Try each founder's original habitat. Both endpoints and the short
      // path between them must be navigable. Shoreline suits crocodiles too.
      const suitable = (x: number, z: number) => {
        if (Math.hypot(x, z) >= WORLD_RADIUS - 1) return false;
        const depth = depthAt(x, z);
        return crocodile ? depth > 0.1 || world.ponds.some(p =>
          Math.abs(Math.hypot(x - p.x, z - p.z) - p.radius * Math.sqrt(p.water) * 1.15) < 1.2)
          : depth < 0.1;
      };
      for (const anchor of [first, partner]) {
        if (!suitable(anchor.x, anchor.z)) continue;
        let placed = false;
        for (let turn = 0; turn < 8; turn++) {
          const angle = ((first.id + turn) % 8) * Math.PI / 4;
          const dx = Math.cos(angle) * 1.5, dz = Math.sin(angle) * 1.5;
          const x = anchor.x + dx, z = anchor.z + dz;
          if (!suitable(x, z) || !suitable(anchor.x + dx / 2, anchor.z + dz / 2)) continue;
          const other = anchor === first ? partner : first;
          Object.assign(other, { x, z, mealX: x, mealZ: z });
          placed = true;
          break;
        }
        if (placed) break;
      }
    }
  }
}

type FounderGroup = {
  species: Species;
  count: number;
  birdDiet?: "raptor" | "insectivore";
};

const founderCounts: Partial<Record<Species, number>> = {
  ant: 24,
  bug: 12,
  cat: 6,
  fox: 6,
  mosquito: 36,
};

export function missingFounderGroups(world: World) {
  const living = new Set<Species>();
  const birdDiets = new Set<FounderGroup["birdDiet"]>();
  for (const animal of world.animals) {
    if (animal.energy <= 0) continue;
    living.add(animal.species);
    if (animal.species === "bird") birdDiets.add(animal.birdDiet);
  }
  for (const egg of world.eggs) {
    const embryo = egg.embryo;
    if (egg.health <= 0 || egg.age >= egg.duration) continue;
    living.add(embryo.species);
    if (embryo.species === "bird") birdDiets.add(embryo.birdDiet);
  }
  const groups: FounderGroup[] = [];
  for (const species of world.level.availableSpecies) {
    if (species === "bird") {
      for (const birdDiet of ["raptor", "insectivore"] as const)
        if (!birdDiets.has(birdDiet))
          groups.push({ species, birdDiet, count: birdDiets.size ? 4 : 3 });
    } else if (!living.has(species)) {
      const count = world.level.mode === "challenge" && species !== "bug"
        ? 4 : founderCounts[species] ?? 4;
      groups.push({ species, count });
    }
  }
  return groups;
}

export function introduceMissingSpecies(world: World) {
  const added: FounderGroup[] = [];
  const depthAt = createWaterQuery(world.ponds, world.weather.land);
  let fishNeedWater = false;
  for (const group of missingFounderGroups(world)) {
    const { species, birdDiet, count } = group;
    if (species === "fish" && !findFishWater(world.ponds, world.weather.land, depthAt)) {
      fishNeedWater = true;
      continue;
    }
    const sites = species === "mosquito" ? shallowFounderSites(world, depthAt) : [];
    const founders = [];
    for (let i = 0; i < count; i++) {
      const founder = world.addAnimal(SPECIES[species].kind, undefined, species);
      founders.push(founder);
      founder.sex = i % 2 === 0 ? "female" : "male";
      if (birdDiet) founder.birdDiet = birdDiet;
      if (sites.length) {
        const { x, z } = sites[Math.floor(i / 2) % sites.length];
        Object.assign(founder, { x, z, mealX: x, mealZ: z });
      }
    }
    placeFounderGroup(world, founders);
    added.push(group);
  }
  return { added, fishNeedWater };
}

function shallowFounderSites(world: World, depthAt: (x: number, z: number) => number, allowBank = false) {
  type Point = { x: number; z: number };
  const sites: (Point & { partner: Point })[] = [];
  // On a raised map the ground can cut off part of a pond or the whole lake.
  // Find dry land immediately next to real water at steep banks.
  function bank(cx: number, cz: number, dx: number, dz: number, radius: number) {
    for (let r = radius; r > 0; r -= 0.25) {
      const bx = cx + r * dx, bz = cz + r * dz;
      if (depthAt(bx, bz) <= 0.1) continue;
      const x = bx + 0.25 * dx, z = bz + 0.25 * dz;
      if (Math.hypot(x, z) < WORLD_RADIUS && depthAt(x, z) <= 0.1)
        return { x, z };
      break;
    }
  }
  for (const pond of world.ponds) {
    const shoreline = pond.radius * Math.sqrt(pond.water) * 1.15;
    if (shoreline < 0.08) continue;
    const atBank = (angle: number) => {
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const x = pond.x + (shoreline - 0.08) * dx;
      const z = pond.z + (shoreline - 0.08) * dz;
      const depth = depthAt(x, z);
      if (Math.hypot(x, z) < WORLD_RADIUS && depth >= 0.025 && depth <= 0.1)
        return { x, z };
      if (allowBank) return bank(pond.x, pond.z, dx, dz, shoreline);
    };
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const site = atBank(angle);
      if (!site) continue;
      const partner = allowBank ? atBank(angle + 0.7 / shoreline) : site;
      if (partner && Math.hypot(site.x - partner.x, site.z - partner.z) <= 2)
        sites.push({ ...site, partner });
    }
  }
  if (allowBank && sites.length < 8) {
    for (let z = -WORLD_RADIUS + 6; z < WORLD_RADIUS - 6; z += 4) {
      for (const side of [-1, 1]) {
        const at = (row: number) => bank(riverX(row), row, side, 0, riverWidthAt(row, world.ponds));
        const site = at(z), partner = at(z + 0.7);
        if (site && partner && Math.hypot(site.x - partner.x, 0.7) <= 2)
          sites.push({ ...site, partner });
      }
    }
  }
  return sites;
}

export function introduceAnimals(
  world: World,
  species: Species,
  count: number,
) {
  if (!world.level.availableSpecies.includes(species))
    throw new Error("This animal is not available in this level.");
  if (![1, 5, 12].includes(count))
    throw new Error("Choose 1, 5 or 12 founders.");
  const founders = [];
  for (let i = 0; i < count; i++) founders.push(world.addAnimal(SPECIES[species].kind, undefined, species));
  placeFounderGroup(world, founders);
  return count;
}
export function establishedOmnivores(world: Pick<World, "animals">) {
  return world.animals.filter(
    (a) =>
      a.species === "mouse" &&
      a.hasEatenBug &&
      a.genes.dietAffinity >= 0.3 &&
      a.genes.dietAffinity < 0.65 &&
      a.mouseLineage?.niche === "omnivore",
  ).length;
}
