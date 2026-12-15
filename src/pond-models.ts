import {
  Color,
  Float32BufferAttribute,
  MathUtils,
  SphereGeometry,
} from "three";
import { maturityAge } from "./biology.ts";
import { sides, amber, type WildlifeModel } from "./wildlife-model.ts";

const lagoon = new Color("#46b5bb"),
  coral = new Color("#ff9456"),
  sand = new Color("#ffdf9b"),
  deep = new Color("#1b5267");
const leaf = new Color("#78b23c"),
  throat = new Color("#efdf89"),
  moss = new Color("#777c37"),
  pine = new Color("#395e34"),
  toe = new Color("#bfca52");

// One shared body, with the deepest cross-section forward of centre.
// Vertex colours follow the surface through the tail taper.
export function fishGeometry() {
  const geo = new SphereGeometry(1, 36, 24);
  const p = geo.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const taper = 1 - 0.65 * MathUtils.smoothstep(-x, 0, 1);
    p.setXYZ(i, x, y * taper, z * taper);
    const tint = new Color("#f7fff2").lerp(
      new Color("#77b5cb"),
      MathUtils.smoothstep(y, 0.05, 1),
    );
    colors.push(tint.r, tint.g, tint.b);
  }
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function fishModel(m: WildlifeModel) {
  const {
    g,
    pose,
    oval,
    eye,
    part,
    meshes,
    close,
    paint,
    asleep,
    young,
    elder,
    clock,
    breath,
  } = m;
  const scale = g.length,
    h = 0.43 - pose.headDip * 0.55;
  const skin = paint(lagoon),
    dorsal = skin.clone().lerp(deep, 0.53),
    fin = coral.clone().lerp(sand, young * 0.58 + elder * 0.46);
  const stroke =
    (asleep ? 0.05 : pose.moving ? 0.41 : 0.14) *
    Math.sin(pose.phase + clock * 1.9) *
    (1 - elder * 0.34);
  const span = (1 - young * 0.29) * g.limbs;
  const x = 0.49 * scale;
  part(
    close ? meshes.fish : meshes.round,
    0,
    h,
    0,
    0.8 * scale,
    0.354 * breath,
    0.247,
    skin,
  );
  oval(0.18 * scale, h - 0.145, 0, 0.54 * scale, 0.217, 0.217, sand);
  // Each half of the fork rotates around the narrow tail root.
  const root = -0.686 * scale;
  for (const side of sides) {
    const length = 0.265 * span;
    oval(
      root - length * Math.cos(stroke) * 0.8,
      h + side * length * 0.47,
      Math.sin(stroke) * length * 0.8,
      length * 1.24,
      length * 0.44,
      0.048,
      fin,
      0,
      stroke,
      -side * 0.68,
    );
    const z = side * 0.21;
    oval(
      0.07 * scale,
      h - 0.08,
      z,
      0.22 * span,
      0.095,
      0.049,
      fin,
      side * 0.43,
      side * (0.39 + stroke * 0.45),
      0.4,
    );
    eye(x, h + 0.051, side * 0.183, 0.093 + young * 0.025, sand);
    if (close) {
      oval(
        0.322 * scale,
        h + 0.009,
        side * 0.222,
        0.022,
        0.151,
        0.014,
        dorsal,
        0,
        side * 0.14,
        -0.12,
      );
      for (let j = 0; j < Math.floor(g.markings * 6); j++) {
        const u = 0.17 - j * 0.143;
        const t = 1 - 0.65 * MathUtils.smoothstep(-u, 0, 1);
        const depth = Math.sqrt(1 - u * u - 0.45 ** 2) * t;
        oval(
          0.8 * u * scale,
          h + 0.161 * t,
          side * 0.245 * depth,
          0.036 * g.patternScale,
          0.111 * t,
          0.021,
          dorsal,
          -side * 0.31,
          side * (-0.2 + j * 0.11),
          -0.26,
        );
      }
    }
  }
  oval(
    -0.079 * scale,
    h + 0.311,
    0,
    0.238 * scale,
    0.14 * span,
    0.043,
    fin,
    0,
    0,
    -0.29,
  );
  oval(
    0.769 * scale,
    h - 0.028,
    0,
    0.045,
    0.022 + (pose.eating ? 0.048 : 0.014) * (1 + Math.sin(pose.beat)),
    0.085,
    deep,
  );
  return { headX: 0.8 * scale - 0.3, headY: h - 0.026 };
}

export function frogModel(m: WildlifeModel, swimming: boolean) {
  const { g, pose, oval, eye, link, close, paint, asleep, elder, breath, a } =
    m;
  const skin = paint(leaf).lerp(moss, elder * 0.82);
  const h = 0.437 - elder * 0.077 - (asleep ? 0.098 : 0);
  const head = h + 0.179 - pose.headDip * 0.72;
  const kick = asleep
    ? 0
    : swimming && pose.moving
      ? (1 + Math.sin(pose.phase)) * 0.5
      : pose.frogHop;
  const body = 0.69 * g.length;
  oval(-0.122, h, 0, body, 0.365 * breath, 0.484, skin, 0, 0, 0.12);
  oval(0.17, h - 0.135, 0, 0.539, 0.247 * breath, 0.411, throat, 0, 0, 0.17);
  oval(0.42, head - 0.145, 0, 0.476, 0.192 * breath, 0.467, throat);
  oval(0.403, head, 0, 0.512, 0.219, 0.491, skin);
  const tail = 1 - MathUtils.smoothstep(a.age, 0, maturityAge(a) * 0.85);
  if (tail > 0)
    link(
      -0.5,
      h,
      0,
      -0.54 - body * 1.64 * tail,
      h * 0.62,
      0.15 * m.wave,
      0.103 * tail,
      pine,
    );
  for (const s of sides) {
    oval(0.444, head + 0.141, s * 0.318, 0.218, 0.219, 0.207, skin);
    eye(0.523, head + 0.186, s * 0.397, 0.148, amber, 0.56);
    const heel = -0.82 - kick * 0.31 * g.limbs;
    oval(
      -0.39 - kick * 0.21,
      0.32,
      s * 0.416,
      0.41 * g.limbs,
      0.22,
      0.202,
      skin,
      0,
      0.19 * s,
      -0.26 + kick * 0.42,
    );
    link(
      -0.12 - kick * 0.28,
      0.23,
      s * 0.56,
      heel,
      0.095,
      s * 0.44,
      0.105,
      pine,
    );
    link(0.205, h, s * 0.339, 0.076, 0.269, s * 0.538, 0.127, skin);
    link(0.076, 0.269, s * 0.538, 0.31, 0.081, s * 0.574, 0.079, skin);
    if (close) {
      for (let j = -1; j <= 1; j++) {
        oval(
          0.42,
          0.06,
          (0.58 + 0.057 * j) * s,
          0.158,
          0.034,
          0.039,
          skin,
          0,
          -s * j * 0.38,
        );
        oval(
          0.55 - 0.025 * Math.abs(j),
          0.05,
          (0.58 + 0.11 * j) * s,
          0.056,
          0.036,
          0.048,
          toe,
        );
      }
      for (let j = 0; j < Math.floor(g.markings * 5); j++) {
        const u = 0.067 - j * 0.2;
        oval(
          -0.122 + u * body,
          h + 0.323 * Math.sqrt(1 - u * u) + 0.12 * u * body,
          s * 0.204,
          0.066,
          0.026,
          0.049,
          pine,
          0,
          0,
          0.12 - u * 0.52,
        );
      }
    } else oval(0.41, 0.056, 0.58 * s, 0.15, 0.05, 0.13, toe);
  }
  return { headX: 0.609, headY: head - 0.104 };
}
