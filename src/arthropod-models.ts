import { Color } from "three";
import {
  ink,
  pearl,
  amber,
  sides,
  type WildlifeModel,
} from "./wildlife-model.ts";
import { footPose } from "./appearance.ts";

const colors = {
  ant: new Color("#a54929"),
  bug: new Color("#58aa55"),
  fly: new Color("#318694"),
  mosquito: new Color("#675057"),
  spider: new Color("#534054"),
  crab: new Color("#e15a36"),
  scorpion: new Color("#bb692c"),
};
const ruby = new Color("#ba3641"),
  glass = new Color("#c4f4f3"),
  mint = new Color("#9be3c9");

function legs(
  m: WildlifeModel,
  count: number,
  h: number,
  length: number,
  width: number,
  r: number,
  tint: Color,
) {
  const { g, pose, asleep, link, close, a } = m;
  const sideways = a.species === "crab";
  const hanging = a.altitude > 0.2 && !asleep;
  for (const side of sides)
    for (let j = 0; j < count; j++) {
      // Alternate left and right tripods. Crabs move along local Z.
      const u = (j / (count - 1)) * 2 - 1;
      const stride = pose.moving && !hanging ? g.stride : 0;
      const step = footPose(
        pose.phase + (j + (side > 0 ? 1 : 0)) * Math.PI,
        0.15 * stride,
        0.11 * stride,
      );
      const x = u * length,
        z = side * width;
      const reach = g.limbs * (asleep ? 0.45 : hanging ? 0.67 : 1);
      const tx =
        x * (asleep ? 1.12 : 2.19) +
        (sideways ? 0 : step.x) -
        (hanging ? 0.18 : 0);
      const ty = 0.045 + step.y - (hanging ? 0.21 : 0);
      const tz =
        z + side * (0.42 - 0.09 * u * u) * reach + (sideways ? step.x : 0);
      const kx = x * 1.65 + (sideways ? 0 : step.x * 0.45),
        ky = h * (asleep ? 0.73 : hanging ? 0.86 : 1.16) + step.y * 0.41;
      const kz = z * 0.32 + tz * 0.68;
      link(x, h * 0.83, z * 0.65, kx, ky, kz, r, tint);
      link(kx, ky, kz, tx, ty, tz, r * 0.72, tint);
      if (close) {
        m.oval(kx, ky, kz, r * 1.09, r * 1.09, r * 1.09, tint);
        m.oval(tx, ty, tz, r * 1.33, r * 0.81, r * 0.8, tint);
      }
    }
}

function claws(m: WildlifeModel, h: number, color: Color, dark: Color) {
  const crab = m.a.species === "crab";
  for (const s of sides) {
    const y = h + (crab ? 0.07 : 0.003) + m.wave * s * 0.037;
    const z = s * (m.asleep ? 0.31 : crab ? 0.59 : 0.45);
    const x = m.asleep ? 0.36 : 0.64;
    m.link(0.16, h, s * 0.18, x, y, z, 0.09, dark);
    m.oval(x, y, z, 0.191, 0.156, 0.142, color);
    const gap = m.asleep ? 0.04 : 0.119 + Math.sin(m.pose.beat * 0.55) * 0.024;
    for (const d of sides)
      m.oval(
        x + 0.198,
        y + d * gap,
        z,
        0.185,
        0.058,
        0.075,
        d === 1 ? color : dark,
        0,
        s * 0.16,
        -d * 0.4,
      );
  }
}

export function arthropodModel(m: WildlifeModel) {
  const {
    a,
    g,
    pose,
    oval,
    link,
    eye,
    paint,
    asleep,
    close,
    breath,
    clock,
    young,
  } = m;
  const species = a.species as keyof typeof colors;
  const skin = paint(colors[species]),
    dark = skin.clone().multiplyScalar(0.41),
    light = skin.clone().lerp(amber, 0.29);
  const crab = species === "crab",
    spider = species === "spider",
    scorpion = species === "scorpion";
  const mosquito = species === "mosquito",
    fly = species === "fly",
    ant = species === "ant",
    bug = species === "bug";
  const h = (asleep ? 0.19 : mosquito ? 0.45 : 0.334) * (1 - 0.16 * m.elder);
  const hx = (mosquito ? 0.33 : ant ? 0.397 : 0.442) * g.length;
  const hy = h + 0.066 - pose.headDip * 0.78;
  const length = g.length * (1 - young * 0.21);
  if (crab || scorpion || spider) {
    legs(
      m,
      4,
      h,
      crab ? 0.195 : 0.27,
      crab ? 0.415 : 0.28,
      crab ? 0.068 : 0.054,
      crab ? skin : dark,
    );
    if (crab) {
      oval(0, h - 0.081, 0, 0.377, 0.174, 0.482, light);
      oval(0, h, 0, 0.424 * length, 0.225 * breath, 0.544, skin);
      for (const s of sides) {
        link(
          0.18,
          h + 0.07,
          s * 0.171,
          0.26,
          h + 0.262,
          s * 0.228,
          0.045,
          dark,
        );
        eye(0.26, h + 0.269, s * 0.228, 0.095);
        if (close)
          for (let j = 0; j < 3; j++)
            oval(
              -0.18 + j * 0.126,
              h + 0.183,
              s * 0.259,
              0.047,
              0.033,
              0.041,
              light,
            );
      }
      claws(m, h, skin, dark);
    } else if (scorpion) {
      oval(-0.071, h, 0, 0.51 * length, 0.176 * breath, 0.249, skin);
      // A chain of overlapping armoured plates curls into the bulb.
      if (close)
        for (let j = 0; j < 4; j++) {
          oval(
            (-0.34 + j * 0.141) * length,
            h + 0.091,
            0,
            0.101,
            0.101,
            0.221,
            j % 2 ? skin : light,
          );
        }
      const swing = 0.11 * Math.sin(clock * 1.94 + a.id);
      for (let j = 0; j < 8; j++) {
        const t = j / 7,
          angle = t * 3.53;
        const x = -0.37 - 0.43 * Math.sin(angle),
          y = h + (asleep ? 0.17 : 0.39) * (1 - Math.cos(angle));
        const r = 0.14 - t * 0.049;
        oval(x, y, swing * t, r * 1.18, r * 1.26, r, j % 2 ? skin : light);
        if (j === 7) {
          oval(x + 0.076, y, swing, 0.138, 0.116, 0.103, dark);
          m.part(
            m.meshes.ear,
            x + 0.184,
            y - 0.095,
            swing,
            0.053,
            0.193,
            0.053,
            ink,
            0,
            0,
            -2.65,
          );
        }
      }
      for (const s of sides) eye(0.308, h + 0.079, s * 0.122, 0.064);
      claws(m, h, skin, dark);
    } else {
      oval(-0.267, h + 0.075, 0, 0.43 * length, 0.344 * breath, 0.337, skin);
      oval(0.242, hy, 0, 0.295, 0.261, 0.303, dark);
      for (const s of sides) {
        eye(0.464, hy + 0.053, s * 0.116, 0.111 + young * 0.022);
        eye(0.397, hy + 0.091, s * 0.232, 0.054);
        oval(0.479, hy - 0.121, s * 0.099, 0.091, 0.099, 0.073, skin);
        if (close)
          for (let j = 0; j < Math.floor(g.markings * 5); j++) {
            const u = (j - 1.5) * 0.32;
            oval(
              -0.267 + u * 0.43 * length,
              h + 0.36 * Math.sqrt(1 - u * u),
              s * 0.163,
              0.069,
              0.071,
              0.051,
              light,
              0,
              s * 0.44,
            );
          }
      }
    }
    return { headX: 0.28, headY: hy };
  }
  legs(
    m,
    3,
    h,
    ant ? 0.129 : bug ? 0.235 : 0.149,
    bug ? 0.27 : 0.19,
    mosquito ? 0.02 : 0.036,
    dark,
  );
  const head = (mosquito ? 0.143 : fly ? 0.23 : 0.208) * (1 + 0.15 * young);
  oval(hx, hy, 0, head, head * 0.97, head * 1.08, bug ? dark : skin);
  oval(
    0.075,
    h,
    0,
    bug ? 0.36 : 0.248,
    bug ? 0.239 : 0.198,
    bug ? 0.284 : 0.187,
    dark,
  );
  if (ant) {
    oval(-0.204, h - 0.023, 0, 0.14, 0.096, 0.097, skin);
    oval(
      -0.537,
      h + 0.029,
      0,
      0.348 * length,
      0.243 * breath,
      0.238,
      dark,
      0,
      0,
      -0.12,
    );
  } else if (bug) {
    oval(-0.178, h, 0, 0.493 * length, 0.32 * breath, 0.396, dark);
  } else {
    const r = mosquito ? 0.099 : 0.193;
    oval(
      -0.335,
      h + 0.054,
      0,
      0.411 * length,
      r * breath,
      r,
      mosquito ? skin : dark,
      0,
      0,
      -0.19,
    );
    if (mosquito) link(hx + 0.086, hy, 0, hx + 0.53, hy - 0.23, 0, 0.017, ink);
    if (close)
      for (let j = 0; j < 4; j++) {
        const t = 0.12 + j * 0.138;
        const span = r * Math.sqrt(1 - ((t - 0.335) / 0.411) ** 2) + 0.012;
        oval(
          -t * length,
          h + 0.054 + (t - 0.335) * 0.19,
          0,
          0.025,
          span,
          span,
          mosquito ? sandBand : skin,
          0,
          0,
          -0.19,
        );
      }
  }
  for (const s of sides) {
    if (fly) {
      oval(
        hx + head * 0.35,
        hy + 0.027,
        s * head * 0.78,
        0.17,
        0.185,
        0.121,
        ruby,
        0,
        -s * 0.38,
      );
      if (close)
        oval(hx + 0.189, hy + 0.115, s * 0.238, 0.039, 0.035, 0.028, pearl);
    } else
      eye(
        hx + head * 0.699,
        hy + head * 0.19,
        s * head * 0.68,
        mosquito ? 0.083 : 0.067,
      );
    if (bug) {
      oval(
        -0.185,
        h + 0.06,
        s * 0.174,
        0.502 * length,
        0.316 * breath,
        0.239,
        skin,
        0,
        0,
        0.09,
      );
      if (close)
        for (let j = 0; j < Math.floor(g.markings * 5); j++) {
          const u = (j - 1.5) * 0.39;
          oval(
            -0.185 + u * 0.502 * length,
            h + 0.058 + 0.273 * Math.sqrt(1 - u * u) + u * 0.043,
            s * 0.29,
            0.058,
            0.031,
            0.052,
            mint,
            -s * 0.59,
            0,
            -u * 0.69,
          );
        }
    }
    if (bug || ant) {
      const twitch = asleep ? 0 : Math.sin(clock * 4 + s) * 0.051;
      link(
        hx + 0.061,
        hy + 0.11,
        s * 0.069,
        hx + 0.179,
        hy + 0.302,
        s * 0.172,
        0.021,
        dark,
      );
      link(
        hx + 0.179,
        hy + 0.302,
        s * 0.172,
        hx + 0.348,
        hy + 0.346 + twitch,
        s * 0.287,
        0.019,
        dark,
      );
      oval(
        hx + 0.348,
        hy + 0.346 + twitch,
        s * 0.287,
        0.041,
        0.038,
        0.039,
        skin,
      );
      if (ant)
        oval(
          hx + 0.2,
          hy - 0.085,
          s * 0.068,
          0.098,
          0.028,
          0.039,
          dark,
          0,
          s * 0.48,
        );
    } else {
      const hanging = a.altitude > 0.2;
      const flap = asleep
        ? 0.11
        : hanging
          ? 0.49 + Math.sin(clock * 26 * g.cadence) * 0.33
          : 0.284 + Math.sin(clock * 5.5) * 0.061;
      const sweep = asleep ? 0.24 : hanging ? 1.03 : fly ? 0.72 : 0.48;
      const span = 0.442 * g.limbs * (1 - 0.32 * young);
      const dy = span * Math.sin(flap),
        dz = span * Math.sin(sweep) * Math.cos(flap);
      const dx = span * Math.cos(sweep) * Math.cos(flap);
      // The local X axis follows the line from the thorax to the wing tip.
      m.part(
        close ? m.meshes.wing : m.round,
        0.037 - dx,
        h + 0.135 + dy,
        s * (0.066 + dz),
        span * 1.12,
        0.026,
        fly ? 0.183 : 0.113,
        glass,
        0,
        s * Math.atan2(dz, dx),
        -flap,
      );
      if (close)
        link(
          0.037,
          h + 0.135,
          s * 0.066,
          0.037 - 1.94 * dx,
          h + 0.135 + 1.94 * dy,
          s * (0.066 + 1.94 * dz),
          0.009,
          mint,
        );
    }
  }
  return { headX: hx + head - 0.3, headY: hy };
}
const sandBand = new Color("#f6c682");
