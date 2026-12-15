import { Color } from "three";
import {
  sides,
  ink,
  amber,
  pearl,
  type WildlifeModel,
} from "./wildlife-model.ts";

const blue = new Color("#368dc3"),
  russet = new Color("#995a38"),
  breast = new Color("#ffad55"),
  down = new Color("#b29369");

export function birdModel(m: WildlifeModel) {
  const {
    a,
    pose,
    g,
    clock,
    asleep,
    oval,
    link,
    part,
    round,
    eye,
    young,
    close,
  } = m;
  const raptor = a.birdDiet === "raptor",
    flying = a.altitude > 0.6 && !asleep;
  const coat = m.paint(raptor ? russet : blue).lerp(down, young * 0.83),
    dark = coat.clone().lerp(ink, 0.64);
  const light = (raptor ? pearl : breast).clone().lerp(pearl, young * 0.61);
  const height = asleep
    ? 0.33
    : flying
      ? 0.52
      : 0.399 + 0.245 * g.limbs * (1 - 0.58 * young - 0.29 * m.elder);
  const headX = asleep ? -0.162 : 0.422 * g.length,
    headY = height + (asleep ? 0.232 : flying ? 0.146 : 0.324) - pose.headDip;
  const size = 1 + young * 0.17;
  oval(
    0,
    height,
    0,
    0.548 * g.length,
    0.376 * m.breath,
    0.36,
    coat,
    0,
    0,
    asleep ? 0 : 0.31,
  );
  oval(0.172, height - 0.067, 0, 0.408, 0.319, 0.335, light, 0, 0, 0.45);
  oval(
    headX,
    headY,
    0,
    0.308 * size,
    0.316 * size,
    0.304 * size,
    raptor ? light : coat,
  );
  if (!asleep) {
    const x = headX + 0.314 * size;
    part(
      m.meshes.ear,
      x + 0.058,
      headY - 0.045,
      0,
      0.097,
      0.302,
      0.13,
      amber,
      0,
      0,
      -1.68,
    );
    if (raptor)
      oval(
        x + 0.119,
        headY - 0.067,
        0,
        0.078,
        0.057,
        0.068,
        amber,
        0,
        0,
        -0.63,
      );
  }
  for (let i = -1; i <= 1; i++)
    oval(
      -0.61 * g.length,
      height - 0.066,
      i * 0.084,
      0.323 * (1 - young * 0.56),
      0.053,
      0.09,
      i === 0 ? coat : dark,
      0,
      i * 0.259,
      -0.12,
    );
  for (const side of sides) {
    const s = side * size;
    if (!asleep && !raptor)
      oval(
        headX + 0.023 * size,
        headY + 0.066 * size,
        0.259 * s,
        0.187,
        0.085,
        0.046,
        dark,
        0,
        side * 0.16,
        -0.09,
      );
    eye(
      headX + (asleep ? -0.081 : 0.129) * size,
      headY + 0.057 * size,
      0.263 * s,
      0.08 * size,
      raptor ? amber : pearl,
    );
    if (!asleep && !flying) {
      const step = m.wave * side,
        lift = pose.moving
          ? Math.max(0, Math.cos(pose.phase) * side) * 0.108
          : 0;
      link(
        -0.025,
        height - 0.15,
        side * 0.142,
        step * 0.151,
        0.064 + lift,
        side * 0.146,
        0.036,
        amber,
      );
      for (const d of sides)
        oval(
          step * 0.151 + 0.055,
          0.045 + lift,
          side * 0.146 + d * 0.028,
          0.127,
          0.032,
          0.033,
          amber,
          0,
          -d * 0.34,
        );
    }
    if (flying) {
      const beat = clock * 9 * g.cadence + a.id;
      const span = g.limbs * (raptor ? 1.25 : 1) * (1 - young * 0.47);
      // The wrist trails the shoulder, folding on recovery.
      const shoulder = Math.sin(beat) * 0.75;
      const wrist = shoulder + Math.sin(beat - 0.65) * 0.3;
      const rootZ = side * 0.21;
      const rootY = height + 0.12;
      const elbowZ = rootZ + side * Math.cos(shoulder) * 0.48 * span;
      const elbowY = rootY + Math.sin(shoulder) * 0.48 * span;
      const tipZ = elbowZ + side * Math.cos(wrist) * 0.45 * span;
      const tipY = elbowY + Math.sin(wrist) * 0.45 * span;

      part(
        round,
        -0.08,
        (rootY + elbowY) / 2,
        (rootZ + elbowZ) / 2,
        0.38,
        0.065,
        0.385 * span,
        coat,
        -side * shoulder,
      );
      part(
        round,
        -0.22,
        (elbowY + tipY) / 2,
        (elbowZ + tipZ) / 2,
        0.29,
        0.045,
        0.387 * span,
        dark,
        -side * wrist,
      );
      if (close) {
        // Overlapping secondaries fill the trailing edge of the elbow.
        for (let j = 0; j < 5; j++) {
          const t = j / 4;
          oval(
            -0.31 - t * 0.109,
            elbowY + Math.sin(wrist) * (t - 0.2) * span * 0.51,
            elbowZ + side * Math.cos(wrist) * (t - 0.2) * span * 0.51,
            0.184,
            0.042,
            span * 0.16,
            j % 2 ? dark : coat,
            -side * wrist,
            side * 0.34,
          );
        }
      }
      const feathers = close ? 7 : 4;
      for (let feather = 0; feather < feathers; feather++) {
        const spread = feather / (feathers - 1);
        // Keep the bases together at the wrist and spread the tips.
        const fan = (spread - 0.5) * 1.25;
        const featherLength = (0.32 - Math.abs(spread - 0.5) * 0.08) * span;
        const outward = Math.cos(fan) * featherLength * 0.8;
        part(
          round,
          -0.22 + (spread - 0.5) * 0.09 + Math.sin(fan) * featherLength * 0.8,
          tipY + Math.sin(wrist) * outward,
          tipZ + side * Math.cos(wrist) * outward,
          0.079,
          0.032,
          featherLength,
          feather % 2 ? dark : coat,
          -side * wrist,
          side * fan,
        );
      }
    } else {
      oval(
        -0.134,
        height + 0.035,
        side * 0.313,
        0.408,
        0.224,
        0.115,
        dark,
        0,
        side * 0.11,
        0.235,
      );
      for (let j = 0; j < (close ? 4 : 2); j++) {
        oval(
          -0.309 - j * 0.053,
          height + 0.112 - j * 0.068,
          side * (0.409 - j * 0.011),
          0.274,
          0.055,
          0.05,
          j % 2 ? dark : coat,
          0,
          -side * 0.087,
          0.23,
        );
      }
      oval(
        -0.063,
        height + 0.061,
        side * 0.39,
        0.206,
        0.147,
        0.074,
        coat,
        0,
        0,
        0.16,
      );
    }
  }
  return { headX: headX + 0.188, headY: headY - 0.056 };
}
