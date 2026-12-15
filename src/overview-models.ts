import type { InstancedMesh, Color } from "three";
import type { Animal } from "./model.ts";
import type { AnimalPart } from "./aquatic-models.ts";

export function overviewModel(
  a: Animal,
  part: AnimalPart,
  round: InstancedMesh,
  phase: number,
  moving: boolean,
  coat: Color,
  light: Color,
  dark: Color,
) {
  const g = a.genes;
  const asleep = a.state === "Sleeping";
  if (a.species === "snake") {
    if (asleep) {
      part(round, 0, 0.22, 0, 0.58, 0.19, 0.56, coat);
      part(round, 0.17, 0.38, 0.12, 0.23, 0.13, 0.19, light);
    } else {
      const dx = 0.448 * g.length;
      let z = Math.sin(phase) * 0.22 * g.stride;
      part(round, 0.8 * g.length, 0.22, z, 0.25, 0.13, 0.18, coat);
      for (let i = 1; i <= 5; i++) {
        const next = Math.sin(phase - i * 1.204) * 0.22 * g.stride;
        const r = i === 5 ? 0.09 : 0.16;
        part(
          round,
          0.8 * g.length - (i - 0.5) * dx,
          0.15,
          (z + next) / 2,
          Math.hypot(dx, next - z) * 0.71,
          r * 0.8,
          r,
          coat,
          0,
          Math.atan2(next - z, dx),
        );
        z = next;
      }
    }
    return true;
  }
  if (a.species === "turtle" || a.species === "crab") {
    const turtle = a.species === "turtle";
    if (turtle) {
      part(round, -0.04, 0.36, 0, 0.59 * g.length, 0.36, 0.5, dark);
      part(
        round,
        (asleep ? 0.35 : 0.62) * g.length,
        0.34,
        0,
        0.2,
        0.15,
        0.17,
        light,
      );
    } else {
      part(round, -0.08, 0.27, 0, 0.5, 0.23, 0.6, coat);
    }
    for (const side of [-1, 1]) {
      const wave = moving ? side * Math.sin(phase) * 0.12 : 0;
      part(
        round,
        turtle ? 0.29 : 0.5,
        turtle ? 0.12 : 0.27,
        side * 0.43 + wave,
        0.25,
        0.12,
        0.17,
        turtle ? coat : light,
      );
      part(round, -0.34, 0.12, side * 0.48 - wave, 0.24, 0.09, 0.19, coat);
    }
    return true;
  }
  return false;
}
