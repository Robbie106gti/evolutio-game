import { Color, MathUtils, SRGBColorSpace, type InstancedMesh } from "three";
import { type animalAppearance, footPose } from "./appearance.ts";
import type { AnimalPart } from "./aquatic-models.ts";
import type { AnimalDetail } from "./animal-view.ts";
import { lifespan, maturityAge } from "./biology.ts";
import type { Animal } from "./model.ts";
import { mouseAppearance } from "./mouse-appearance.ts";
import type { animalPose } from "./state-visuals.ts";

const ink = new Color("#2a2021"),
  milk = new Color("#fff0d7"),
  silver = new Color("#cecac1"),
  skin = new Color("#e38f86"),
  jade = new Color("#94c968"),
  amber = new Color("#f0af4b"),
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
    (wolf ? 0.59 : fox ? 0.052 : 0.078) + g.hue * (fox ? 0.28 : 0.5),
    wolf ? 0.155 : fox ? 0.76 : 0.44,
    (wolf ? 0.49 : 0.48) + (g.furShade - 0.46) * 0.5,
    SRGBColorSpace,
  );
}

export function mammalModel(
  a: Animal,
  part: AnimalPart,
  meshes: Record<string, InstancedMesh>,
  pose: ReturnType<typeof animalPose>,
  detail: AnimalDetail,
  coat: Color,
  look: ReturnType<typeof animalAppearance>,
  clock = a.age,
) {
  const g = a.genes,
    fox = a.species === "fox",
    wolf = a.species === "wolf",
    cat = a.species === "cat",
    mouse = a.species === "mouse",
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
  const phase = pose.phase * (mouse ? 1.53 : wolf ? 0.88 : 1),
    moving = pose.moving;
  const breath =
    1 + (outline ? 0 : Math.sin(clock * (asleep ? 1.9 : 3.8) + a.id) * 0.018);
  const body =
    (wolf ? 0.69 : fox ? 0.625 : mouse ? 0.5 : 0.59) *
    (0.36 + 0.64 * g.length) *
    (1 - 0.1 * youth);
  const radius =
    (mouse ? 0.292 : wolf ? 0.354 : cat ? 0.268 : 0.31) * look.coat;
  const h = asleep
    ? radius * 0.95
    : radius +
      (mouse ? 0.073 : wolf ? 0.423 : fox ? 0.335 : 0.312) *
        g.limbs *
        (1 - 0.26 * youth - 0.72 * newborn - 0.26 * elder);
  const head = look.head * (mouse ? 0.25 : cat ? 0.29 : wolf ? 0.32 : 0.302);
  const headX = asleep ? body * 0.54 : body * (wolf ? 1.02 : 0.91);
  // Keep short-legged young and low-headed elders above the soil when
  // the shared drinking or feeding pose pitches the whole animal forward.
  const headY = asleep
    ? head * 1.04
    : Math.max(
        head * 0.88 - headX * pose.pitch,
        h +
          (mouse ? 0.018 : wolf ? 0.156 : 0.217) * (1 - newborn) +
          (moving && !fox ? Math.sin(phase * 2) * growth.stride * 0.018 : 0) -
          0.135 * elder -
          pose.headDip,
      );
  const headZ = asleep ? 0.29 : 0;
  const nose =
    head * (mouse ? 1.4 : cat ? 1.03 : fox ? 1.54 : 1.66) * growth.muzzle;
  const mouthX =
    headX + nose + (mouse && !asleep ? 0.011 * Math.sin(pose.beat * 2) : 0);
  const bodyLength = asleep ? body * 0.84 : body;
  const width = (asleep ? 1.26 : 1) * radius;
  const patchCount = mouseTraits?.patches ?? Math.floor(g.markings * 5);
  if (close)
    meshes.coat.geometry
      .getAttribute("pattern")
      .setXYZ(
        meshes.coat.count,
        patchCount,
        mouseTraits?.patch ?? g.patternScale,
        cat ? 1 : wolf ? 2 : 0,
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
  const earHeight = (mouse ? 0.21 : cat ? 0.366 : fox ? 0.35 : 0.39) * earSize;
  const earX = headX - head * (cat ? 0.09 : 0.27),
    earY = headY + head * 0.69 + earHeight * (mouse ? 0.18 : 0.26);
  const twitch =
    close && !asleep
      ? Math.max(0, Math.sin(clock * 2.1 + a.id)) ** 16 * 0.18
      : 0;
  for (const side of sides) {
    const z = headZ + side * head * (mouse ? 0.79 : 0.66),
      tilt = side * (0.29 + twitch);
    const yaw = mouse ? -side * 0.66 : cat ? -side * 0.38 : 0;
    part(
      mouse ? round : ear,
      earX,
      earY,
      z,
      mouse ? 0.093 * earSize : cat ? 0.119 : 0.138,
      earHeight,
      mouse ? 0.196 * earSize : cat ? 0.162 : 0.146,
      mouse ? coat : sock,
      tilt,
      yaw,
      0.2,
    );
    if (close)
      part(
        mouse || fox ? round : ear,
        earX + (mouse ? 0.052 * earSize : fox ? 0.046 : 0.05),
        earY - 0.012,
        z + side * (mouse ? 0.049 * earSize : 0.019),
        mouse ? 0.057 * earSize : fox ? 0.031 : 0.079,
        earHeight * (mouse ? 0.79 : fox ? 0.31 : 0.75),
        mouse ? 0.15 * earSize : fox ? 0.071 : 0.11,
        wolf ? pale : skin,
        tilt,
        yaw,
        0.2,
      );
  }

  if (!outline) {
    if (!asleep) {
      part(
        round,
        headX * (wolf ? 0.69 : 0.72),
        (headY + h) * 0.5,
        0,
        head * (wolf ? 1.34 : 1.04),
        head * (wolf ? 1.11 : mouse ? 0.9 : 1.17),
        radius * (wolf ? 0.93 : 0.9),
        coat,
        0,
        0,
        wolf ? 0.47 : 0,
      );
      part(
        round,
        headX * (wolf ? 0.88 : 0.84),
        h - 0.07,
        0,
        head * 0.68,
        radius * 0.85,
        radius * (wolf ? 0.93 : 0.76),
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
    if (!close && wolf)
      part(
        round,
        -body * 0.09,
        h + radius * 0.54,
        0,
        bodyLength * 0.8,
        radius * 0.5,
        width * 0.8,
        dark,
      );
    else if (!close)
      for (let j = 0; j < patchCount; j++) {
        const u = (j - (patchCount - 1) * 0.5) * 0.29;
        part(
          round,
          u * bodyLength,
          h + radius * breath * Math.sqrt(1 - u * u) * 0.926,
          0,
          (mouse ? 0.113 : cat ? 0.045 : 0.082) * (mouseTraits?.patch ?? 1),
          0.034,
          width * (mouse ? 0.55 : cat ? 0.68 : 0.41),
          dark,
          0,
          0,
          -u * 0.52,
        );
      }
    const eye = head * (mouse ? 0.23 : cat ? 0.21 : 0.171) * look.eye,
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
        if ((cat || wolf) && !asleep) {
          const open = eye * (1 - 0.99 * blink);
          part(
            round,
            eyeX + eye * 0.59,
            eyeY,
            eyeZ + side * eye * 0.59,
            eye * 0.28,
            open * 0.91,
            eye * 0.85,
            cat ? jade : amber,
            0,
            -side * 0.79,
          );
          part(
            round,
            eyeX + eye * 0.74,
            eyeY,
            eyeZ + side * eye * 0.74,
            eye * 0.17,
            open * 0.86,
            eye * (cat ? 0.31 : 0.55),
            ink,
            0,
            -side * 0.79,
          );
        }
        if ((cat || mouse) && !asleep) {
          for (const tilt of [-0.22, 0, 0.22])
            part(
              meshes.round,
              headX + nose * 0.85,
              headY - head * 0.22,
              side * head * 0.88,
              0.006,
              0.006,
              head * 0.72,
              milk,
              side * tilt,
              -side * 0.16,
            );
        }
        part(
          round,
          eyeX + eye * (wolf || cat ? 0.83 : 0.61),
          eyeY + eye * 0.41,
          eyeZ + side * eye * (wolf || cat ? 0.75 : 0.64),
          eye * 0.27,
          eye * 0.27 * (1 - 0.99 * blink),
          eye * 0.27,
          asleep ? ink : glint,
        );
        if (cat) {
          // Tabby temples and the two soft muzzle pads.
          for (const i of [-1, 1])
            part(
              round,
              headX + head * 0.17,
              headY + head * i * 0.12,
              headZ + side * head * 0.94,
              head * 0.34,
              head * 0.061,
              head * 0.066,
              dark,
              0,
              side * 0.19,
              -0.25,
            );
          part(
            round,
            headX + nose * 0.81,
            headY - head * 0.24,
            headZ + side * head * 0.22,
            head * 0.285,
            head * 0.254,
            head * 0.293,
            muzzle,
          );
        }
        if (wolf || fox)
          part(
            round,
            eyeX - head * 0.09,
            headY + head * (wolf ? 0.38 : 0.3),
            eyeZ - side * head * 0.03,
            head * (wolf ? 0.19 : 0.17),
            head * 0.062,
            head * 0.087,
            muzzle,
            0,
            0,
            -0.2,
          );
        if (wolf) {
          // Sweep each cheek back into a pointed ruff.
          part(
            round,
            headX - head * 0.08,
            headY - head * 0.3,
            headZ + side * head * 0.76,
            head * 0.88,
            head * 0.31,
            head * 0.27,
            pale,
            0,
            side * 0.19,
            0.17,
          );
          part(
            ear,
            headX - head * 0.52,
            headY - head * 0.34,
            headZ + side * head * 0.803,
            head * 0.26,
            head * 1.34,
            head * 0.21,
            pale,
            side * 0.25,
            side * 0.44,
            1.83,
          );
        }
        if (wolf || fox)
          part(
            round,
            headX + head * 0.31,
            headY - head * 0.27,
            headZ + side * head * 0.55,
            head * (wolf ? 0.76 : 0.65),
            head * (wolf ? 0.29 : 0.375),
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
      head * (mouse ? 0.283 : cat ? 0.29 : wolf ? 0.322 : 0.359),
      head * (mouse ? 0.36 : 0.476),
      muzzle,
    );
    part(
      round,
      mouthX,
      headY - head * 0.093,
      headZ,
      head * (cat ? 0.125 : mouse ? 0.155 : 0.208),
      head * (cat ? 0.101 : 0.16),
      head * (cat ? 0.144 : 0.201),
      mouse || cat ? skin : ink,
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
        (fox ? -1 : 1.18) * Math.sin(angle) * width,
        outline ? 0.33 : 0.164,
        r,
        r,
        mouse ? skin : cat && j % 2 === 0 ? dark : fox && j === 0 ? pale : coat,
        0,
        (fox ? 1 : -1) * (Math.PI / 2 - angle),
      );
    }
    return { x: mouthX, y: headY - head * 0.093 };
  }

  const tailLength =
    growth.tail *
    (mouseTraits?.tail ?? 1) *
    (mouse ? 1.23 : cat ? 0.94 : wolf ? 0.98 : 0.887);
  const sway =
    Math.sin(phase * 0.5) * 0.12 +
    (moving ? 0 : Math.sin(clock * 1.83 + a.id) * 0.06);
  const tailRadius = mouse ? 0.039 : cat ? 0.068 : fox ? 0.159 : 0.124;
  if (close && cat) {
    const drop = pose.stalking ? 1.24 : pose.sprinting ? 0.92 : 0.48 * elder;
    part(
      meshes.catTail,
      -body * 0.74,
      h,
      0,
      tailLength,
      tailLength,
      1,
      coat,
      2 * sway,
      sway,
      drop,
    );
  } else if (close && mouse) {
    part(
      meshes.mouseTail,
      -body * 0.75,
      h,
      0,
      tailLength,
      (h - 0.043) / 0.33,
      1,
      skin,
      0,
      sway,
    );
  } else if (close) {
    const lift = wolf ? 0.57 : elder * 0.49;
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
        mesh === meshes.tip ? (fox ? milk : dark) : coat,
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
      const beat =
        phase +
        (front === side ? Math.PI : 0) +
        (cat && front === 1 && !pose.sprinting ? 1.18 : 0);
      const reach = moving ? growth.stride : 0;
      const foot = footPose(
        beat,
        (mouse ? 0.135 : wolf ? 0.293 : 0.239) * g.stride * pose.reach * reach,
        (mouse ? 0.082 : cat ? 0.17 : 0.147) * reach,
      );
      if (pose.digging && front === 1) {
        foot.x = Math.cos(pose.beat + side) * 0.22;
        foot.y = Math.max(0, Math.sin(pose.beat + side)) * 0.18;
      }
      const px = x + foot.x + front * 0.04,
        py = (mouse ? 0.037 : 0.065) + foot.y;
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
        mouse ? (front === 1 ? 0.069 : 0.145) : cat ? 0.103 : 0.126,
        Math.hypot(x - kx, h - ky) * 0.5 + 0.102,
        mouse && front === 1 ? 0.057 : cat ? 0.09 : 0.115,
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
        mouse ? 0.043 : cat ? 0.06 : 0.074,
        Math.hypot(kx - px, ky - py) * 0.5 + 0.064,
        mouse ? 0.042 : cat ? 0.06 : 0.071,
        mouse ? skin : cat ? coat : sock,
        0,
        0,
        Math.atan2(px - kx, ky - py),
      );
      part(
        round,
        px + 0.04,
        py,
        z,
        mouse ? (front === 1 ? 0.08 : 0.117) : wolf ? 0.138 : 0.114,
        mouse ? 0.037 : 0.068,
        mouse ? 0.053 : wolf ? 0.105 : 0.084,
        mouse ? skin : cat || wolf ? pale : sock,
      );
    }
  return { x: mouthX, y: headY - head * 0.093 };
}
