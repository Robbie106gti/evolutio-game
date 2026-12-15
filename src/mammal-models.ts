import { Color, MathUtils, SRGBColorSpace, type InstancedMesh } from "three";
import { type animalAppearance, footPose } from "./appearance.ts";
import type { AnimalPart } from "./aquatic-models.ts";
import type { MammalDetail } from "./animal-view.ts";
import { lifespan, maturityAge } from "./biology.ts";
import type { Animal } from "./model.ts";
import { mouseAppearance } from "./mouse-appearance.ts";
import type { animalPose } from "./state-visuals.ts";

const ink = new Color("#2a2021"),
  milk = new Color("#fff0d7"),
  silver = new Color("#cecac1"),
  skin = new Color("#d89788"),
  illness = new Color("#88937c"),
  glint = new Color("#ffffff");
const sides = [-1, 1];
const { smoothstep, lerp } = MathUtils;

// Age is continuous and relative to this animal's inherited life history.
// The newborn period is the first part of the simulation's Baby stage.
export function mammalGrowth(a: Animal) {
  const growth = a.age / maturityAge(a);
  const youth = 1 - smoothstep(growth, 0, 1);
  const newborn = 1 - smoothstep(growth, 0.04, 0.28);
  const elder = smoothstep(a.age / lifespan(a), 0.75, 1);
  return {
    youth,
    newborn,
    elder,
    muzzle: 1 - youth * 0.14,
    stride: 1 - 0.28 * youth - 0.48 * newborn - 0.26 * elder,
    tail: 1 - 0.27 * youth - 0.15 * newborn,
    ears: 1 - 0.4 * newborn + 0.1 * youth,
  };
}

export function mammalCoat(a: Animal) {
  const g = a.genes;
  if (a.species === "mouse") return mouseAppearance(g).coat;
  const wolf = a.species === "wolf",
    fox = a.species === "fox";
  return new Color().setHSL(
    (wolf ? 0.095 : fox ? 0.052 : 0.078) + g.hue * (fox ? 0.28 : 0.5),
    wolf ? 0.105 : fox ? 0.76 : 0.44,
    (wolf ? 0.49 : 0.48) + (g.furShade - 0.46) * 0.5,
    SRGBColorSpace,
  );
}

export function mammalModel(
  a: Animal,
  part: AnimalPart,
  meshes: Record<string, InstancedMesh>,
  pose: ReturnType<typeof animalPose>,
  detail: MammalDetail,
  coat: Color,
  look: ReturnType<typeof animalAppearance>,
  clock = a.age,
) {
  const g = a.genes,
    fox = a.species === "fox",
    wolf = a.species === "wolf",
    cat = a.species === "cat",
    mouse = a.species === "mouse",
    canine = fox || wolf,
    asleep = a.state === "Sleeping";
  const close = detail === "close",
    outline = detail === "outline";
  const round = close ? meshes.smooth : meshes.round,
    ear = close ? meshes.ear : meshes.angular;
  const growth = mammalGrowth(a),
    { youth, newborn, elder } = growth;
  const mouseTraits = mouse ? mouseAppearance(g) : null;
  coat
    .lerp(mouse ? skin : ink, (mouse ? 0.78 : 0.32) * newborn)
    .lerp(silver, elder * (mouse ? 0.17 : 0.27))
    .lerp(illness, Math.max(0, a.infection - 0.2) * 0.4)
    .multiplyScalar(1 - a.wetness * 0.18);
  const pale = coat
    .clone()
    .lerp(milk, (fox ? 0.81 : mouse ? 0.32 : 0.55) + elder * 0.12);
  const dark = coat.clone().multiplyScalar(mouse ? 0.29 : 0.46);
  const sock = fox ? ink : dark;
  const phase = pose.phase,
    moving = pose.moving;
  const breath =
    1 + (outline ? 0 : Math.sin(clock * (asleep ? 1.9 : 3.8) + a.id) * 0.018);
  const body =
    (canine ? 0.625 : 0.55) * (0.36 + 0.64 * g.length) * (1 - 0.1 * youth);
  const radius = (mouse ? 0.315 : wolf ? 0.361 : 0.31) * look.coat;
  const h = asleep
    ? radius * 0.95
    : radius +
      (mouse ? 0.125 : canine ? 0.335 : 0.265) *
        g.limbs *
        (1 - 0.26 * youth - 0.72 * newborn - 0.26 * elder);
  const head = look.head * (mouse ? 0.285 : cat ? 0.306 : 0.302);
  const headX = asleep ? body * 0.54 : body * 0.91;
  // Keep short-legged young and low-headed elders above the soil when
  // the shared drinking or feeding pose pitches the whole animal forward.
  const headY = asleep
    ? head * 1.04
    : Math.max(
        head * 0.88 - headX * pose.pitch,
        h +
          (mouse ? 0.064 : 0.217) * (1 - newborn) -
          0.135 * elder -
          pose.headDip,
      );
  const headZ = asleep ? 0.29 : 0;
  const nose =
    head * (mouse ? 1.21 : cat ? 1.08 : fox ? 1.54 : 1.48) * growth.muzzle;
  const mouthX = headX + nose;
  const bodyLength = asleep ? body * 0.84 : body;
  const width = (asleep ? 1.26 : 1) * radius;
  const patchCount = mouseTraits?.patches ?? Math.floor(g.markings * 5);
  if (close)
    meshes.coat.geometry
      .getAttribute("pattern")
      .setXY(
        meshes.coat.count,
        patchCount,
        mouseTraits?.patch ?? g.patternScale,
      );
  part(
    close ? meshes.coat : round,
    0,
    h,
    0,
    bodyLength,
    radius * breath,
    width,
    coat,
  );
  part(round, headX, headY, headZ, head, head * 0.94, head, coat);
  const earSize = growth.ears * (mouseTraits?.ear ?? look.ear);
  const earHeight =
    (mouse ? 0.206 : cat ? 0.265 : fox ? 0.35 : 0.265) * earSize;
  const earX = headX - head * 0.27,
    earY = headY + head * 0.69 + earHeight * (mouse ? 0.18 : 0.26);
  const twitch =
    close && !asleep
      ? Math.max(0, Math.sin(clock * 2.1 + a.id)) ** 16 * 0.18
      : 0;
  for (const side of sides) {
    const z = headZ + side * head * 0.66,
      tilt = side * (0.29 + twitch);
    part(
      mouse ? round : ear,
      earX,
      earY,
      z,
      mouse ? 0.15 * earSize : 0.138,
      earHeight,
      mouse ? 0.105 * earSize : 0.146,
      mouse ? pale : sock,
      tilt,
      0,
      0.2,
    );
    if (close)
      part(
        round,
        earX + (mouse ? 0.076 * earSize : 0.046),
        earY - 0.012,
        z + side * 0.019,
        mouse ? 0.086 * earSize : 0.031,
        earHeight * (mouse ? 0.73 : 0.31),
        mouse ? 0.069 * earSize : 0.071,
        skin,
        tilt,
        0,
        0.2,
      );
  }

  if (!outline) {
    if (!asleep) {
      part(
        round,
        headX * 0.72,
        (headY + h) * 0.5,
        0,
        head * 1.04,
        head * (wolf ? 1.4 : 1.17),
        radius * (wolf ? 1.05 : 0.9),
        coat,
      );
      part(
        round,
        headX * 0.84,
        h - 0.07,
        0,
        head * 0.68,
        radius * 0.85,
        radius * 0.76,
        pale,
        0,
        0,
        -0.31,
      );
    }
    if (close)
      part(
        round,
        0.05,
        h - radius * 0.49,
        0,
        bodyLength * 0.72,
        radius * 0.58,
        width * 0.75,
        pale,
      );
    if (!close)
      for (let j = 0; j < patchCount; j++) {
        const u = (j - (patchCount - 1) * 0.5) * 0.29;
        part(
          round,
          u * bodyLength,
          h + radius * breath * Math.sqrt(1 - u * u) * 0.926,
          0,
          (mouse ? 0.113 : 0.082) * (mouseTraits?.patch ?? 1),
          0.034,
          width * (mouse ? 0.55 : 0.41),
          dark,
          0,
          0,
          -u * 0.52,
        );
      }
    const eye = head * 0.171 * look.eye,
      blink = asleep
        ? 1
        : Math.max(newborn, Math.max(0, Math.cos(1.81 * clock + a.id)) ** 120);
    const muzzle = elder > 0 ? pale.clone().lerp(silver, elder * 0.7) : pale;
    for (const side of sides) {
      const eyeX = headX + head * 0.695,
        eyeY = headY + head * 0.15,
        eyeZ = headZ + side * head * 0.681;
      part(round, eyeX, eyeY, eyeZ, eye, eye * (1.15 - blink), eye, ink);
      if (close) {
        if ((cat || mouse) && !asleep) {
          for (const tilt of [-0.13, 0.13])
            part(
              round,
              headX + head * 0.76,
              headY - head * 0.23,
              side * head * 0.93,
              0.005,
              0.005,
              head * 0.56,
              milk,
              side * tilt,
              -side * 0.22,
            );
        }
        part(
          round,
          eyeX + eye * 0.61,
          eyeY + eye * 0.41,
          eyeZ + side * eye * 0.64,
          eye * 0.27,
          eye * 0.27 * (1 - 0.99 * blink),
          eye * 0.27,
          glint,
        );
        part(
          round,
          eyeX - head * 0.09,
          eyeY + head * 0.3,
          eyeZ - side * head * 0.03,
          head * 0.17,
          head * 0.062,
          head * 0.087,
          muzzle,
          0,
          0,
          -0.2,
        );
        part(
          round,
          headX + head * 0.31,
          headY - head * 0.27,
          headZ + side * head * 0.55,
          head * 0.65,
          head * 0.375,
          head * 0.42,
          muzzle,
        );
      }
    }
    part(
      round,
      headX + nose * 0.62,
      headY - head * 0.19,
      headZ,
      nose * 0.446,
      head * 0.359,
      head * 0.476,
      muzzle,
    );
    part(
      round,
      mouthX,
      headY - head * 0.093,
      headZ,
      head * 0.208,
      head * 0.16,
      head * 0.201,
      mouse ? skin : ink,
    );
  }

  if (asleep) {
    for (const s of sides)
      part(round, 0.21, 0.078, s * 0.18, 0.145, 0.08, 0.1, pale);
    for (let j = 0; j < (outline ? 3 : 8); j++) {
      const angle = 2.96 - j * (outline ? 0.85 : 0.36) * growth.tail;
      const r = mouse ? 0.039 : cat ? 0.07 : 0.119;
      part(
        round,
        -Math.cos(angle) * bodyLength,
        r + 0.025,
        -Math.sin(angle) * width,
        outline ? 0.33 : 0.164,
        r,
        r,
        fox && j === 0 ? pale : coat,
        0,
        Math.PI / 2 - angle,
      );
    }
    return { x: mouthX, y: headY - head * 0.093 };
  }

  const tailLength =
    growth.tail *
    (mouseTraits?.tail ?? 1) *
    (mouse ? 1.03 : cat ? 0.94 : 0.887);
  const sway =
    Math.sin(phase * 0.5) * 0.12 +
    (moving ? 0 : Math.sin(clock * 1.83 + a.id) * 0.06);
  const tailRadius = mouse ? 0.039 : cat ? 0.068 : fox ? 0.159 : 0.124;
  if (close) {
    const lift = cat ? -0.89 : mouse ? 0.39 : wolf ? 0.47 : elder * 0.49;
    const pitch = Math.min(
      lift,
      Math.asin(Math.min(1, (h - 0.05) / tailLength)),
    );
    const thickness = tailRadius / 0.165;
    for (const mesh of [meshes.tail, meshes.tip]) {
      part(
        mesh,
        -body * 0.74,
        h + 0.056,
        0,
        tailLength,
        thickness,
        thickness,
        fox && mesh === meshes.tip ? milk : mouse ? skin : coat,
        0,
        sway,
        pitch,
      );
    }
  } else {
    const segments = outline ? 2 : 4;
    let tx = -body * 0.73,
      ty = h + 0.072,
      tz = 0;
    for (let j = 1; j <= segments; j++) {
      const u = j / segments,
        x = -body * 0.73 - tailLength * (cat ? Math.sin(u * 1.92) * 0.6 : u),
        y =
          lerp(
            h + 0.072,
            cat
              ? h + 0.53
              : mouse
                ? 0.075
                : fox
                  ? h + 0.15 - elder * 0.46
                  : 0.218,
            u,
          ) -
          Math.sin(u * Math.PI) *
            (mouse ? 0.105 : cat ? 0.015 : 0.154) *
            (1 - newborn * 0.75),
        z = sway * u;
      const dx = x - tx,
        dy = y - ty,
        dz = z - tz,
        span = Math.hypot(dx, dz);
      const r =
        tailRadius *
        (mouse ? 1 - u * 0.51 : cat ? 1 : 0.68 + 0.39 * Math.sin(u * Math.PI));
      part(
        round,
        (x + tx) / 2,
        (y + ty) / 2,
        (z + tz) / 2,
        Math.hypot(span, dy) * 0.75 + r * 0.52,
        r,
        r,
        fox && u > 0.78 ? milk : mouse ? skin : coat,
        0,
        Math.atan2(dz, -dx),
        -Math.atan2(dy, span),
      );
      tx = x;
      ty = y;
      tz = z;
    }
  }
  for (const side of sides)
    for (const front of sides) {
      const x = front * body * 0.545,
        z = side * radius * 0.65;
      const beat = phase + (front === side ? Math.PI : 0);
      const reach = moving ? growth.stride : 0;
      const foot = footPose(
        beat,
        0.239 * g.stride * pose.reach * reach,
        0.147 * reach,
      );
      if (pose.digging && front === 1) {
        foot.x = Math.cos(pose.beat + side) * 0.22;
        foot.y = Math.max(0, Math.sin(pose.beat + side)) * 0.18;
      }
      const px = x + foot.x + front * 0.04,
        py = 0.065 + foot.y;
      if (outline) {
        part(
          round,
          (x + px) / 2,
          h * 0.5 + foot.y / 2,
          z,
          0.081,
          h * 0.5,
          0.077,
          sock,
          0,
          0,
          Math.atan2(px - x, h),
        );
        continue;
      }
      const kx = (x + px) * 0.5 - front * 0.082,
        ky = lerp(py, h, 0.43);
      part(
        round,
        (x + kx) / 2,
        (h + ky) / 2,
        z,
        0.126,
        Math.hypot(x - kx, h - ky) * 0.5 + 0.102,
        0.115,
        coat,
        0,
        0,
        Math.atan2(kx - x, h - ky),
      );
      part(
        round,
        (kx + px) / 2,
        (ky + py) / 2,
        z,
        0.074,
        Math.hypot(kx - px, ky - py) * 0.5 + 0.064,
        0.071,
        sock,
        0,
        0,
        Math.atan2(px - kx, ky - py),
      );
      part(round, px + 0.04, py, z, 0.114, 0.068, 0.084, sock);
    }
  return { x: mouthX, y: headY - head * 0.093 };
}
