import type { Animal, Plant } from "./model.ts";
import { lifeStage, maturityAge } from "./biology.ts";
import { SPECIES } from "./species.ts";

// Newborn is a visual subdivision of Baby. Breeding and care still use
// the simulation's existing age thresholds.
export function visualLifeStage(a: Animal) {
  if (a.age < maturityAge(a)) {
    if (a.species === "frog") return "Froglet";
    if (a.age < maturityAge(a) / 3) {
      switch (a.species) {
        case "fish":
          return "Fry";
        case "spider":
          return "Spiderling";
        case "bird":
          return "Chick";
        case "snake":
        case "crocodile":
        case "turtle":
          return "Hatchling";
        case "scorpion":
          return a.age < maturityAge(a) * 0.1 ? "Newborn" : "Baby";
      }
    }
  }
  return SPECIES[a.species].family === "mammal" && a.age < maturityAge(a) * 0.1
    ? "Newborn"
    : lifeStage(a);
}

// Pure genotype-to-appearance mappings: no random draws or hidden visual genes.
export function animalAppearance(a: Animal) {
  const juvenile = 1 - Math.min(1, a.age / maturityAge(a));
  const mammal = ["mouse", "cat", "fox", "wolf"].includes(a.species);
  return {
    head: 1 + juvenile * 0.22,
    coat: mammal ? 0.92 + a.genes.insulation * 0.22 : 1,
    eye: 0.85 + ((a.genes.eyesight - 0.5) / 1.7) * 0.3,
    ear: mammal ? 1.12 - a.genes.insulation * 0.22 : 1,
  };
}
export function plantAppearance(p: Plant) {
  return {
    crown: 1.12 - p.droughtTolerance * 0.24,
    trunk: 0.86 + p.defense * 0.35 + p.floodTolerance * 0.15,
  };
}
// A foot travels back along the ground during stance and lifts on its return.
export function footPose(phase: number, reach: number, lift: number) {
  return {
    x: -Math.cos(phase) * reach,
    y: Math.max(0, Math.sin(phase)) * lift,
  };
}
