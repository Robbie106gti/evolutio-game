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
  // Tiny silhouettes retain their most recognisable moving parts.
  const beat = moving ? Math.sin(phase) : 0;
  if (a.species === "fish") {
    part(round, 0, 0.39, 0, 0.72 * g.length, 0.32, 0.22, coat);
    for (const s of [-1, 1])
      part(
        round,
        -0.79 * g.length,
        0.39 + s * 0.091,
        beat * 0.092,
        0.26,
        0.103,
        0.061,
        light,
        0,
        beat * 0.35,
        -s * 0.73,
      );
    return true;
  }
  if (a.species === "frog") {
    part(round, -0.11, 0.34, 0, 0.65 * g.length, 0.364, 0.49, coat);
    part(round, 0.385, asleep ? 0.33 : 0.548, 0, 0.48, 0.259, 0.46, coat);
    for (const s of [-1, 1])
      part(
        round,
        -0.38 - Math.max(beat, 0) * 0.21,
        0.21,
        s * 0.437,
        0.41,
        0.179,
        0.185,
        dark,
      );
    return true;
  }
  const fly = a.species === "fly" || a.species === "mosquito",
    scorpion = a.species === "scorpion",
    spider = a.species === "spider";
  if (fly || scorpion || spider || a.species === "ant" || a.species === "bug") {
    const h = asleep ? 0.16 : 0.323;
    part(
      round,
      -0.17,
      h,
      0,
      0.5 * g.length,
      fly ? 0.184 : 0.3,
      fly ? 0.164 : 0.313,
      coat,
    );
    part(round, 0.369, h + 0.064, 0, 0.224, 0.21, 0.224, dark);
    for (const s of [-1, 1]) {
      if (fly)
        part(
          round,
          -0.157,
          h + 0.195,
          s * 0.334,
          0.389,
          0.056,
          0.164,
          light,
          beat * 0.42,
          s * 0.61,
        );
      else
        for (const d of [-1, 1])
          part(
            round,
            d * 0.298 + s * beat * 0.071,
            0.165,
            s * 0.313,
            0.079,
            0.062,
            0.325,
            dark,
            s * 0.44,
            d * s * 0.43,
          );
    }
    if (scorpion) part(round, -0.62, 0.681, 0, 0.141, 0.42, 0.114, dark);
    return true;
  }
  return false;
}
