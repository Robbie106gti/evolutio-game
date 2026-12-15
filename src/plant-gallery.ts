import { MathUtils } from "three";
import type { Plant, PlantRemains } from "./model.ts";
import { PLANT_PROFILES } from "./species.ts";
import { plantLifeVisuals } from "./state-visuals.ts";

export function plantLabels(p: Plant) {
  const woody = p.kind === "tree" || (p.kind === "bush" && p.variety !== 2);
  return [
    "Sprout",
    p.kind === "tree" ? "Sapling" : "Growing",
    "Mature",
    "Decline",
    woody ? "Dead wood" : "Withered",
    "Decay",
  ];
}

// Give each change of shape a full interval on the scrubber, including
// the short seedling stage and the time after the live plant is removed.
export function plantPreview(
  p: Plant,
  all: boolean,
  t: number,
  angle: number,
  wilt = false,
) {
  const plants: Plant[] = [],
    remains: PlantRemains[] = [];
  const tree = p.kind === "tree",
    cactus = p.kind === "bush" && p.variety === 2;
  const spacing = tree
    ? 8.19
    : p.kind === "bush"
      ? 1.79
      : p.variety === 1
        ? 0.99
        : 0.69;
  const profile = PLANT_PROFILES[p.kind][p.variety];
  const maturity = profile.maturity;
  const lifetime = profile.lifespan / (0.6 + p.growth * 0.3);
  let height = 0;
  for (let i = 0; i < (all ? 6 : 1); i++) {
    const stage = all ? i : t;
    const ages = [
      0.014 * maturity,
      (p.kind === "grass" ? 0.49 : 0.235) * maturity,
      1.75 * maturity,
      (cactus ? 0.794 : 0.855) * lifetime,
      lifetime,
    ];
    const index = Math.min(3, Math.floor(stage));
    const age = wilt
      ? ages[2]
      : MathUtils.lerp(
          ages[index],
          ages[index + 1],
          Math.min(1, stage - index),
        );
    const x = all ? (i - 2.5) * spacing : 0;
    const specimen = {
      ...p,
      age,
      x,
      id: p.id + i,
      health:
        100 - 98 * (wilt ? stage - 2 : MathUtils.smoothstep(stage, 3.02, 4)),
    };
    const { size } = plantLifeVisuals(specimen);
    if (stage < 4) plants.push(specimen);
    else {
      const decay = 0.075 + 0.575 * (stage - 4);
      const offset =
        size *
        (tree ? 2.53 : cactus ? 0.32 : 0.28) *
        MathUtils.smoothstep(decay, 0.21, 0.62);
      remains.push({
        kind: p.kind,
        variety: p.variety,
        x: x + offset * Math.cos(angle),
        z: -offset * Math.sin(angle),
        size,
        id: specimen.id,
        decay,
      });
    }
    const full = tree ? 6.72 : cactus ? 1.24 : p.kind === "bush" ? 0.97 : 0.395;
    height = Math.max(
      height,
      full * size * (1 - 0.55 * MathUtils.smoothstep(stage, 4.2, 5)),
    );
  }
  return {
    plants,
    remains,
    center: height * 0.44,
    halfWidth: all
      ? spacing * 3
      : Math.max(
          spacing * 0.21,
          spacing * (tree ? 0.54 : 0.56) * Math.min(1, t * 0.48 + 0.39),
        ),
    halfHeight:
      height * 0.76 +
      (tree && !all
        ? 0.4 * Math.abs(Math.sin(angle)) * MathUtils.smoothstep(t, 4.4, 5)
        : 0),
  };
}
