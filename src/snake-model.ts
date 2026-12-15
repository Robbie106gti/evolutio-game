import { Color } from "three";
import { sides, amber, type WildlifeModel } from "./wildlife-model.ts";
const scale = new Color("#86aa47"),
  throat = new Color("#f2d589"),
  tongue = new Color("#ce5153");

export function snakeModel(m: WildlifeModel) {
  const { g, a, pose, clock, close, oval, link, eye, asleep, breath } = m;
  const skin = m.paint(scale),
    dark = skin.clone().multiplyScalar(0.29);
  const swallow = (clock * 0.38 * g.cadence + a.id) % 1;
  const gape =
    pose.eating && swallow < 0.45 ? Math.sin((Math.PI * swallow) / 0.45) : 0;
  const amp = 0.232 * g.stride;
  const x = asleep ? 0.149 : 0.8 * g.length,
    y = asleep ? 0.423 * breath : 0.247 + gape * 0.055 - 0.29 * pose.headDip,
    z = asleep ? 0.161 : Math.sin(pose.phase) * amp;
  let px = x,
    py = y,
    pz = z;
  const n = close ? 32 : 15;
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      angle = t * 9.8,
      radius = 0.198 + 0.299 * t;
    const bx = asleep
      ? Math.cos(angle + 0.83) * radius
      : x - t * 2.289 * g.length;
    const bz = asleep
      ? Math.sin(angle + 0.83) * radius
      : Math.sin(pose.phase - t * 6.28) * amp;
    const bulge = pose.eating
      ? 0.089 * Math.max(0, 1 - Math.abs(t - (swallow - 0.25) * 0.83) / 0.13)
      : 0;
    const r =
      (0.036 + 0.124 * Math.sin((0.22 + t * 0.78) * Math.PI) + bulge) * breath;
    const by = asleep
      ? 0.123 + 0.227 * (1 - t)
      : r * 0.82 + Math.max(0, 1 - t * 6) * (y - 0.115);
    const yaw = Math.atan2(bz - pz, px - bx);
    const midX = (px + bx) / 2,
      midY = (py + by) / 2,
      midZ = (pz + bz) / 2;
    const len = Math.hypot(px - bx, bz - pz);
    oval(
      midX,
      midY,
      midZ,
      r * 1.31 + len * 0.54,
      r * 0.86,
      r,
      skin,
      0,
      yaw,
      Math.atan2(py - by, len),
    );
    if (i % (close ? 4 : 2) === 1 && g.markings > 0.12)
      oval(
        midX,
        midY + r * 0.795,
        midZ,
        r * 0.63 * g.patternScale,
        r * 0.105,
        r * (0.38 + 0.32 * g.markings),
        dark,
        0,
        yaw,
      );
    px = bx;
    py = by;
    pz = bz;
  }
  oval(x, y, z, 0.276, 0.159, 0.211, skin);
  oval(
    x + 0.057,
    y - 0.088 - gape * 0.079,
    z,
    0.233,
    0.092,
    0.186,
    throat,
    0,
    0,
    -gape * 0.24,
  );
  for (const s of sides) {
    if (close)
      oval(
        x - 0.044,
        y + 0.03,
        z + s * 0.198,
        0.113,
        0.032,
        0.022,
        dark,
        0,
        -s * 0.23,
        0.09,
      );
    eye(x + 0.082, y + 0.053, z + s * 0.172, 0.072, amber);
    if (close)
      oval(x + 0.25, y + 0.028, z + s * 0.076, 0.013, 0.014, 0.016, dark);
  }
  if (!asleep && !pose.eating) {
    const reach = 0.236 * Math.max(0, Math.sin(clock * 4 + a.id)) ** 4;
    link(x + 0.2, y - 0.051, z, x + 0.21 + reach, y - 0.068, z, 0.014, tongue);
    for (const s of sides)
      link(
        x + 0.21 + reach,
        y - 0.068,
        z,
        x + 0.21 + 1.35 * reach,
        y - 0.077,
        z + s * reach * 0.19,
        0.008,
        tongue,
      );
  }
  return { headX: x, headY: y };
}
