import { Color, MathUtils, type InstancedMesh } from "three";
import type { Animal } from "./model.ts";
import type { AnimalPart } from "./aquatic-models.ts";
import type { AnimalDetail } from "./animal-view.ts";
import type { animalPose } from "./state-visuals.ts";
import { maturityAge, lifespan } from "./biology.ts";

export const sides = [-1, 1];
export const ink = new Color("#211d24"),
  pearl = new Color("#fff8de"),
  amber = new Color("#ffc552"),
  fog = new Color("#a19984");

// Work in body coordinates. The caller supplies the transform, instance
// buffers and picking ID shared with the rest of the island.
export function wildlifeModel(
  a: Animal,
  part: AnimalPart,
  meshes: Record<string, InstancedMesh>,
  pose: ReturnType<typeof animalPose>,
  detail: AnimalDetail,
  clock: number,
) {
  const close = detail === "close";
  const round = close ? meshes.smooth : meshes.round,
    fine = close ? meshes.round : meshes.joint;
  const asleep = a.state === "Sleeping",
    g = a.genes;
  const elder = MathUtils.smoothstep(a.age / lifespan(a), 0.72, 1);
  const young = 1 - MathUtils.smoothstep(a.age / maturityAge(a), 0, 1);
  const breath = 1 + Math.sin(clock * 2.6 + a.id) * (asleep ? 0.04 : 0.015);
  const wave = pose.moving ? Math.sin(pose.phase) : 0;
  function paint(base: Color) {
    return base
      .clone()
      .offsetHSL(g.hue * 0.65, 0, 0)
      .lerp(pearl, 0.09 * young)
      .lerp(fog, elder * 0.34 + a.infection * 0.2)
      .multiplyScalar(1 - a.wetness * 0.18);
  }
  function oval(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    color: Color,
    roll = 0,
    yaw = 0,
    pitch = 0,
  ) {
    part(round, x, y, z, rx, ry, rz, color, roll, yaw, pitch);
  }
  // Local Y follows the line between the joints, including sideways steps.
  function link(
    x: number,
    y: number,
    z: number,
    bx: number,
    by: number,
    bz: number,
    r: number,
    tint: Color,
  ) {
    const dx = bx - x,
      dy = by - y,
      dz = bz - z;
    part(
      fine,
      (x + bx) / 2,
      (y + by) / 2,
      (z + bz) / 2,
      r,
      Math.hypot(dx, dy, dz) * 0.58 + r * 0.42,
      r,
      tint,
      Math.atan2(dz, dy),
      0,
      -Math.atan2(dx, Math.hypot(dy, dz)),
    );
  }
  const blink = asleep
    ? 0.115
    : 1 - 0.93 * Math.max(0, Math.cos(clock * 1.72 + a.id)) ** 140;
  function eye(
    x: number,
    y: number,
    z: number,
    r: number,
    iris?: Color,
    slit = 1,
  ) {
    const s = Math.sign(z);
    if (close && iris && !asleep) oval(x, y, z, r, r * blink, r * 0.91, iris);
    const offset = close && iris && !asleep ? r * 0.42 : 0;
    const size = offset ? r * 0.7 : r;
    oval(
      x + offset * 0.87,
      y,
      z + s * offset,
      size,
      size * blink * slit,
      size * 0.9,
      ink,
    );
    if (close && !asleep)
      part(
        fine,
        x + offset * 0.87 + size * 0.54,
        y + size * 0.38 * slit * blink,
        z + s * (offset + size * 0.66),
        size * 0.23,
        size * 0.23 * blink,
        size * 0.23,
        pearl,
      );
  }
  return {
    a,
    g,
    pose,
    clock,
    close,
    asleep,
    elder,
    young,
    breath,
    wave,
    paint,
    oval,
    link,
    eye,
    part,
    meshes,
    round,
  };
}
export type WildlifeModel = ReturnType<typeof wildlifeModel>;
