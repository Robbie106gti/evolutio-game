import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PlantKind } from "./model.ts";

const up = new T.Vector3(0, 1, 0);
const point = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const spiral = 2.399963;
const radial = (a: number, r: number, h: number) =>
  point(Math.cos(a) * r, h, Math.sin(a) * r);

// Bake the local forks once. Branch ends also anchor the living foliage.
export function branching(kind: PlantKind, variety: number) {
  const shrub = kind === "bush",
    pine = !shrub && variety === 0,
    flat = !shrub && variety === 2;
  const tips: T.Vector3[] = [];
  const core: T.BufferGeometry[] = [],
    fine: T.BufferGeometry[] = [];
  // A continuous ring at each joint keeps angled limbs joined when seen
  // from below, especially after the tree falls on its side.
  function limb(path: T.Vector3[], widths: number[], sides = 6) {
    const points: number[] = [],
      indices: number[] = [];
    const axis = path[1].clone().sub(path[0]).normalize();
    const basis = Math.abs(axis.y) > 0.85 ? point(1, 0, 0) : up;
    const normal = axis.clone().cross(basis).normalize();
    for (let i = 0; i < path.length; i++) {
      axis
        .copy(path[Math.min(i + 1, path.length - 1)])
        .sub(path[Math.max(i - 1, 0)])
        .normalize();
      const tangent = axis.clone().cross(normal).normalize();
      normal.copy(tangent).cross(axis).normalize();
      for (let j = 0; j < sides; j++) {
        const a = (2 * Math.PI * j) / sides;
        const v = path[i]
          .clone()
          .addScaledVector(normal, widths[i] * Math.cos(a))
          .addScaledVector(tangent, widths[i] * Math.sin(a));
        points.push(v.x, v.y, v.z);
        if (i) {
          const k = i * sides + j,
            l = i * sides + ((j + 1) % sides);
          indices.push(k - sides, l - sides, k, k, l - sides, l);
        }
      }
    }
    // Seal the exposed root end when a tree topples.
    if (path[0].lengthSq() === 0)
      for (let j = 1; j < sides - 1; j++) indices.push(0, j + 1, j);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    fine.push(g);
  }
  function taper(a: T.Vector3, b: T.Vector3, r: number, s: number) {
    const dir = b.clone().sub(a);
    const g = new T.CylinderGeometry(s, r, dir.length(), 4, 1, true);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    );
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    core.push(g);
  }
  const base = point(0, 0, 0);
  const spine = shrub
    ? [base, point(0, 0.27, 0)]
    : pine
      ? [base, point(0, 1.4, 0), point(0, 2.94, 0)]
      : [
          base,
          point(0.071, 0.53, 0),
          point(-0.04, 1.12, 0.05),
          point(0.09, 1.64, 0),
          point(-0.04, flat ? 1.98 : 2.31, 0),
        ];
  const widths = shrub
    ? [0.094, 0.047]
    : pine
      ? [0.17, 0.099, 0.009]
      : [0.214, 0.145, 0.103, 0.066, 0.01];
  for (let i = 1; i < spine.length; i++)
    taper(spine[i - 1], spine[i], widths[i - 1], widths[i]);
  limb(spine, widths, 10);
  if (!shrub)
    for (let i = 0; i < 7; i++) {
      const a = (i * 2 * Math.PI) / 7;
      const bend = radial(a, 0.18, 0.09);
      limb(
        [
          point(0.028, 0.32, 0),
          bend,
          radial(a, 0.38 + 0.08 * Math.cos(i * 3), 0.008),
        ],
        [0.108, 0.086, 0.008],
      );
    }
  const n = shrub ? 7 : pine ? 16 : 10;
  for (let i = 0; i < n; i++) {
    const a = i * spiral;
    const r = shrub
      ? 0.53 - 0.08 * i
      : pine
        ? 0.82 - 0.044 * i
        : flat
          ? 1.27 - 0.12 * i
          : 0.99 - 0.092 * i;
    const y = shrub
      ? 0.43 + 0.075 * i
      : pine
        ? 0.89 + 0.126 * i
        : flat
          ? 1.86 + 0.044 * i
          : 1.42 + 0.127 * i;
    const tip = radial(a, r, y);
    tips.push(tip);
    const origin = shrub
      ? point(0, 0.12, 0)
      : pine
        ? point(0, y - 0.17, 0)
        : spine[i < 5 ? 1 : 2]
            .clone()
            .lerp(spine[i < 5 ? 2 : 3], (i % 5) * 0.185);
    const elbow = origin.clone().lerp(tip, pine ? 0.32 : 0.56);
    elbow.y -= shrub ? 0.046 : pine ? 0.12 : 0.118;
    const width = shrub ? 0.041 : pine ? 0.038 : 0.083;
    limb([origin, elbow, tip], [width, width * 0.68, 0.007]);
    taper(origin, elbow, width, width * 0.68);
    taper(elbow, tip, width * 0.69, width * 0.16);
    for (const side of [-1, 1]) {
      const fork = radial(
        a + side * 1.29,
        shrub ? 0.137 : pine ? 0.12 : 0.32,
        0,
      );
      const end = tip.clone().add(fork);
      end.y += side * 0.055;
      const joint = elbow.clone().lerp(end, 0.6);
      joint.y -= 0.06;
      limb([elbow, joint, end], [width * 0.51, width * 0.3, 0.004], 5);
    }
  }
  const crown = mergeGeometries(
    tips.map((v, i) => {
      const g = pine
        ? new T.ConeGeometry(1, 1, 6).toNonIndexed()
        : new T.IcosahedronGeometry(1, 0);
      const radius = pine ? 0.54 - i * 0.017 : shrub ? 0.36 : 0.635;
      g.scale(
        radius,
        pine ? radius * 1.96 : flat ? 0.285 : radius * 0.82,
        radius,
      );
      return g.translate(
        v.x * (pine ? 0.72 : 1),
        v.y + (pine ? 0.135 : 0),
        v.z * (pine ? 0.72 : 1),
      );
    }),
  );
  return {
    tips,
    crown,
    skeleton: mergeGeometries(core),
    branches: mergeGeometries(fine),
  };
}

// Two-sided folded blades and paired leaflets. A fern needs only one
// indexed surface, including its stems, regardless of how many fronds open.
export function herbGeometry(fern: boolean) {
  const positions: number[] = [],
    indices: number[] = [],
    anchors: number[] = [];
  function quad(
    a: T.Vector3,
    b: T.Vector3,
    c: T.Vector3,
    d: T.Vector3,
    anchor?: T.Vector3,
  ) {
    const i = positions.length / 3;
    for (const v of [a, b, c, d]) {
      positions.push(v.x, v.y, v.z);
      const pivot = anchor ?? v;
      anchors.push(pivot.x, pivot.y, pivot.z);
    }
    indices.push(i, i + 1, i + 2, i + 2, i + 3, i);
  }
  for (let i = 0; i < (fern ? 8 : 13); i++) {
    const a = i * spiral;
    const reach = fern ? 0.43 + 0.104 * (i % 4) : 0.08 + 0.095 * (i % 5);
    const height = fern ? 0.72 - 0.08 * (i % 4) : 0.89 - 0.086 * (i % 5);
    const at = (t: number) =>
      radial(
        a,
        fern ? reach * t : reach * (0.25 + 0.8 * t * t),
        height * (fern ? Math.sin(t * 2.19) : t * (1.18 - 0.18 * t)),
      );
    const side = (w: number) => radial(a + Math.PI / 2, w, 0);
    const rows = fern ? 7 : 3;
    for (let k = 1; k <= rows; k++) {
      const a0 = at((k - 1) / rows),
        a1 = at(k / rows);
      const w = fern ? 0.014 : 0.061;
      const a2 = side(w * (1 - (k - 1) / rows)),
        a3 = side(w * (1 - k / rows));
      quad(
        a0.clone().sub(a2),
        a0.clone().add(a2),
        a1.clone().add(a3),
        a1.clone().sub(a3),
      );
      if (fern && k > 1)
        for (const sign of [-1, 1]) {
          const len = 0.079 + 0.162 * Math.sin(((k - 1) * Math.PI) / 6);
          const delta = radial(a + sign * 1.03, len, 0.055);
          const mid = a1.clone().addScaledVector(delta, 0.53);
          const edge = radial(a + sign * 2.59, len * 0.235, -0.021);
          const tip = a1.clone().add(delta);
          const ridge = mid.clone().add(point(0, 0.032, 0));
          const left = mid.clone().add(edge),
            right = mid.clone().sub(edge);
          quad(a1, left, tip, ridge, a1);
          quad(a1, ridge, tip, right, a1);
        }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("pivot", new T.Float32BufferAttribute(anchors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
