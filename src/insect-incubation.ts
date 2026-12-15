import type { Egg, Species } from "./model.ts";
import { landAt, landIndex, LAND_MIN, LAND_SIDE, LAND_STEP, WORLD_RADIUS, type LandCell } from "./terrain.ts";
import { regionalClimate, surfaceDepth, type Pond, type Weather } from "./ecology.ts";
import { distributeEggSites } from "./egg-sites.ts";

type DormantEggSpecies = "bug" | "fly" | "mosquito";

type Larva = "fly" | "mosquito" | "frog";
type FoodPatch = Pick<LandCell, "litter"> | Pond;
type AlgaeQuery = (x: number, z: number, kind: "algae") => Pond | undefined;

export function larvalStage(
  egg: Pick<Egg, "embryo" | "age" | "duration">,
): Larva | undefined {
  const species = egg.embryo.species;
  if (species !== "frog" && species !== "fly" && species !== "mosquito") return;
  const fraction = egg.age / egg.duration;
  // Embryos begin on yolk; pupae and metamorphosing froglets finish on reserves.
  if (
    fraction >= (species === "fly" ? 0.15 : 0.1) &&
    fraction < (species === "fly" ? 0.72 : 0.85)
  )
    return species;
}

export function nurseryFood(stage: Larva, x: number, z: number, depth: number,
  land: LandCell[] | undefined, ponds: Pond[], foodAt: AlgaeQuery): FoodPatch | undefined {
  const cell = land?.[landIndex(x, z)];
  if (stage === "fly") return cell;
  if (stage === "frog") {
    if (depth <= 0.1) return;
    // In the littoral zone tadpoles can also graze settled organic matter.
    // Other ponds and dry banks never contribute to the local food budget.
    return foodAt(x, z, "algae") ?? (depth <= 0.85 ? cell : undefined);
  }
  if (!shallowWater(depth)) return;
  const standing = surfaceDepth(land, x, z) >= 0.025 ||
    ponds.some(p => Math.hypot(x - p.x, z - p.z) < p.radius * Math.sqrt(p.water) * 1.15);
  // At the shallow lake margin or in isolated rain pools, local detritus also
  // supports larvae. The algae pool itself is accessible only via connected water.
  if (standing) return foodAt(x, z, "algae") ?? cell;
}

export function foodRemaining(patch: FoodPatch | undefined) {
  return patch ? ("litter" in patch ? patch.litter : patch.algae ?? 0) : 0;
}

export function feedLarva(stage: Larva, egg: Egg, dt: number, patch: FoodPatch | undefined, fallback?: FoodPatch) {
  const demand = dt * (stage === "fly" ? 0.0012 : stage === "mosquito" ? 0.001 : 0.00035);
  const amount = Math.min(demand, Math.max(0, foodRemaining(patch)));
  if (patch && amount) {
    if ("litter" in patch) patch.litter -= amount;
    else patch.algae = (patch.algae ?? 0) - amount;
  }
  const supplement = fallback && fallback !== patch && "litter" in fallback
    ? Math.min(demand - amount, Math.max(0, fallback.litter)) : 0;
  if (supplement && fallback && "litter" in fallback) fallback.litter -= supplement;
  const ration = demand > 0 ? (amount + supplement) / demand : 0;
  egg.health -= dt * (1 - ration) * 1.25;
  return ration;
}

export function hasDormantEggs(species: Species): species is DormantEggSpecies {
  return species === "bug" || species === "fly" || species === "mosquito";
}

export function insectEggPatch(index: number, species: DormantEggSpecies) {
  return index * 3 + (species === "bug" ? 0 : species === "fly" ? 1 : 2);
}

const shallowWater = (depth: number) => depth >= 0.025 && depth <= 0.65;
const moistSoil = (depth: number, moisture: number) => depth <= 0.1 && moisture >= 0.22;
const incubationMinimum = (species: DormantEggSpecies) =>
  species === "mosquito" ? 14 : species === "fly" ? 8 : 12;

export function insectEggTemperature(time: number, weather: Weather, index: number) {
  const x = LAND_MIN + (index % LAND_SIDE) * LAND_STEP;
  const z = LAND_MIN + Math.floor(index / LAND_SIDE) * LAND_STEP;
  return regionalClimate(time, weather, x, z).temperature;
}

export function insectEggCanDevelop(
  species: DormantEggSpecies, temperature: number, depth: number, moisture: number, litter: number,
) {
  if (temperature < incubationMinimum(species) || temperature > 39) return false;
  if (species === "mosquito") return shallowWater(depth);
  if (species === "fly") return depth <= 0.1 && moisture >= 0.3 && litter >= 0.035;
  return depth <= 0.1 && moisture >= 0.28;
}

export function insectBroodReady(egg: Egg, species: DormantEggSpecies, temperature: number,
  depth: number, moisture: number, litter: number) {
  // A fly pupa still needs a suitable microclimate but no longer feeds on litter.
  const pupating = species === "fly" && egg.age >= egg.duration * 0.72;
  return insectEggCanDevelop(species, temperature, depth, moisture, pupating ? 1 : litter);
}

export function insectNurseries(
  species: DormantEggSpecies,
  x: number,
  z: number,
  depthAt: (x: number, z: number) => number,
  land: LandCell[] | undefined,
  eggs: Egg[],
) {
  const sites: { x: number; z: number }[] = [];
  const distances = species === "fly" ? [0, 1, 2, 4, 6] : [0, 1, 2, 4, 6, 8, 12, 16];
  for (const distance of distances) {
    const directions = distance === 0 ? 1 : 16;
    for (let i = 0; i < directions; i++) {
      const angle = i * 2 * Math.PI / directions;
      const px = x + distance * Math.cos(angle), pz = z + distance * Math.sin(angle);
      if (Math.hypot(px, pz) >= WORLD_RADIUS) continue;
      const depth = depthAt(px, pz);
      if (species === "mosquito") {
        if (!shallowWater(depth)) continue;
      } else if (species === "fly") {
        const { moisture, litter } = landAt(land, px, pz);
        if (depth > 0.1 || moisture < 0.3 || litter < 0.035) continue;
      } else if (!moistSoil(depth, landAt(land, px, pz).moisture)) continue;
      sites.push({ x: px, z: pz });
    }
  }
  if (sites.length) return distributeEggSites(species, sites, eggs);
}

export function stepInsectEgg(
  egg: Egg,
  dt: number,
  temperature: number,
  depth: number,
  ready: boolean,
  patchEggs: number,
  ration: number,
) {
  const species = egg.embryo.species;
  if (!hasDormantEggs(species)) return;
  const mosquito = species === "mosquito";
  if (ready) {
    // Identical weather can wake a whole patch. Vary development across eggs
    // without using the world's random stream or storing extra save state.
    const stagger = (Math.imul(egg.embryo.id, 0x9e3779b1) >>> 0) / 0x100000000;
    // Flies can develop through mild nights in moist litter, avoiding a
    // synchronized pause and hatch wave across the whole island.
    const warmth = Math.min(
      1,
      (species === "fly" ? 0.72 : 0.4) + 0.12 * (temperature - incubationMinimum(species)),
    );
    // Crowded hatching sites spread recruitment over time. Hatchlings begin
    // feeding close to their egg, so each patch sets its own pace.
    const crowding = 1 + Math.max(0, patchEggs - 8) * 0.09;
    egg.age += (dt * (0.7 + 0.55 * stagger) * warmth * ration) / crowding;
  } else {
    // Dry or cool eggs can wait for several island days, but a bank cannot
    // accumulate forever. Flooded land eggs and deep-water eggs decay faster.
    egg.health -= dt * (depth > (mosquito ? 0.65 : 0.1) ? 0.22 : 0.035);
  }
}
