import type { World } from "./sim.ts";
import type { Animal, Species } from "./model.ts";
import { SPECIES } from "./species.ts";
import { createWaterQuery } from "./ecology.ts";
import { findFishWater } from "./fish-habitat.ts";
import { WORLD_RADIUS } from "./terrain.ts";
import { reproductiveSex } from "./reproduction.ts";

const pairedFounderSpecies = new Set<Species>(["wolf", "fox", "crocodile", "bird"]);

/** Pair only the founders from this batch; existing animals are never moved. */
export function placeFounderGroup(world: World, founders: Animal[]) {
  if (!founders.length || !pairedFounderSpecies.has(founders[0].species)) return;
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
    const sites = species === "mosquito" ? mosquitoFounderSites(world, depthAt) : [];
    const founders = [];
    for (let i = 0; i < count; i++) {
      const founder = world.addAnimal(SPECIES[species].kind, undefined, species);
      founders.push(founder);
      founder.sex = i % 2 === 0 ? "female" : "male";
      if (birdDiet) founder.birdDiet = birdDiet;
      if (sites.length) {
        const site = sites[Math.floor(i / 2) % sites.length];
        Object.assign(founder, { ...site, mealX: site.x, mealZ: site.z });
      }
    }
    placeFounderGroup(world, founders);
    added.push(group);
  }
  return { added, fishNeedWater };
}

function mosquitoFounderSites(world: World, depthAt: (x: number, z: number) => number) {
  const sites: { x: number; z: number }[] = [];
  for (const pond of world.ponds) {
    const shoreline = pond.radius * Math.sqrt(pond.water) * 1.15;
    if (shoreline < 0.08) continue;
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const x = pond.x + (shoreline - 0.08) * Math.cos(angle);
      const z = pond.z + (shoreline - 0.08) * Math.sin(angle);
      const depth = depthAt(x, z);
      if (Math.hypot(x, z) < WORLD_RADIUS && depth >= 0.025 && depth <= 0.1)
        sites.push({ x, z });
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
