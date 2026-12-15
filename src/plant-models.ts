import * as T from "three";
import { branching, spiral } from "./plant-geometry.ts";
import type { Plant, PlantRemains } from "./model.ts";
import { plantLifeVisuals } from "./state-visuals.ts";
import { plantAppearance } from "./appearance.ts";
import { PLANTS } from "./species.ts";
import { landAt, type LandCell } from "./terrain.ts";

type Mesh = T.InstancedMesh;
type Factory = (
  g: T.BufferGeometry,
  c: string,
  n: number,
  flat?: boolean,
) => Mesh;
type Put = (
  mesh: Mesh,
  id: number,
  transform?: T.Object3D,
  parent?: T.Matrix4,
) => void;
const { smoothstep } = T.MathUtils;
const dry = new T.Color("#91613c"),
  gold = new T.Color("#e2a432"),
  fresh = new T.Color("#a6d84a");
const green = ["#306747", "#508137", "#74a139", "#99b941"];
const autumn = ["#964822", "#c56b21", "#e79820", "#ffbf43"];
const needles = ["#184e41", "#236651", "#398259", "#659b57"];
const bark = new T.Color("#875539");
const rot = new T.Color("#574234");
const origin = new T.Vector3();
const colors = (palette: string[]) => palette.map((c) => new T.Color(c));
const summer = colors(green),
  fall = colors(autumn),
  pine = colors(needles);
export const CLOSE_PLANTS = 24;
export class PlantModels {
  readonly batches: Mesh[] = [];
  readonly shapes;
  readonly leaf;
  readonly cluster;
  readonly bough;
  readonly twig;
  readonly woodMushrooms;
  readonly cap;
  private root = new T.Object3D();
  private piece = new T.Object3D();
  private tint = new T.Color();
  private id = 0;
  private put!: Put;
  constructor(make: Factory) {
    const batch = (g: T.BufferGeometry, n: number) => {
      const m = make(g, "#ffffff", n, false);
      this.batches.push(m);
      return m;
    };
    this.shapes = [0, 1, 2, 3, 4].map((i) => {
      const s = branching(i < 3 ? "tree" : "bush", i % 3);
      return {
        tips: s.tips,
        crown: s.crown,
        wood: batch(s.skeleton, 256),
        full: batch(s.branches, CLOSE_PLANTS),
      };
    });
    this.bough = batch(new T.ConeGeometry(1, 1, 9), 512);
    this.cluster = batch(new T.IcosahedronGeometry(1, 1), 1024);
    this.leaf = batch(new T.IcosahedronGeometry(1, 0), 2048);
    this.leaf.castShadow = false;
    this.twig = batch(new T.CylinderGeometry(0.65, 1, 1, 6), 128);
    this.woodMushrooms = batch(new T.CylinderGeometry(0.7, 1, 1, 7), 128);
    this.cap = batch(
      new T.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.57),
      128,
    );
  }

  begin(p: Plant | PlantRemains, y: number, angle: number, put: Put) {
    this.put = put;
    this.id = p.id;
    this.root.position.set(p.x, y, p.z);
    this.root.rotation.set(0, angle, 0, "YXZ");
    this.root.scale.setScalar(1);
    this.root.updateMatrix();
  }

  private part(
    m: Mesh,
    c: T.ColorRepresentation,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    tilt = 0,
  ) {
    this.piece.position.set(x, y, z);
    this.piece.scale.set(w, h, d);
    this.piece.rotation.set(0, yaw, tilt, "YXZ");
    this.put(m, this.id, this.piece, this.root.matrix);
    m.setColorAt(m.count - 1, this.tint.set(c));
  }
  private scatter(
    size: number,
    amount: number,
    decay: number,
    tips?: T.Vector3[],
  ) {
    for (let j = 0; j < Math.min(22, Math.ceil(22 * amount)); j++) {
      const a = j * spiral,
        r = size * (0.26 + (0.83 * ((j * 13) % 23)) / 23);
      const tip = tips?.[j % tips.length];
      const drop = tip ? smoothstep(amount * 22 - j, 0, 4) : 1;
      const flutter = Math.sin(drop * 3 * Math.PI);
      const w = size * (0.057 + 0.011 * (j % 4)) * (1 - decay * 0.65);
      this.part(
        this.leaf,
        this.tint.copy(fall[j % 4]).lerp(rot, decay),
        size * ((tip?.x ?? 0) * (1 - drop) + flutter * 0.095) +
          Math.cos(a) * r * drop,
        0.008 + size * (0.009 + (tip?.y ?? 0) * (1 - drop)),
        size * (tip?.z ?? 0) * (1 - drop) + Math.sin(a) * r * drop,
        w,
        w * 0.17,
        w * 0.57,
        j,
        0.13 + flutter * 0.75,
      );
    }
  }
  sprout(scale: number) {
    this.root.scale.setScalar(scale);
    this.root.updateMatrix();
    this.part(this.cluster, bark, 0, 0.074, 0, 0.17, 0.098, 0.12, 0, -0.19);
    this.part(
      this.twig,
      "#6a9835",
      0.018,
      0.168,
      0,
      0.024,
      0.204,
      0.024,
      0,
      -0.18,
    );
    this.part(
      this.twig,
      "#639631",
      0.005,
      0.353,
      0,
      0.019,
      0.215,
      0.019,
      0,
      0.31,
    );
    for (const s of [-1, 1])
      this.part(
        this.cluster,
        s > 0 ? "#acd737" : "#81b833",
        s * 0.133 - 0.018,
        0.457 + s * 0.041,
        0,
        0.184,
        0.042,
        0.103,
        0,
        s * 0.49,
      );
  }
  woody(
    p: Plant,
    life: ReturnType<typeof plantLifeVisuals>,
    canopy: Mesh,
    close: boolean,
  ) {
    const tree = p.kind === "tree",
      evergreen = tree && p.variety === 0,
      acacia = tree && p.variety === 2;
    const shape = this.shapes[(tree ? 0 : 3) + p.variety];
    const form = plantAppearance(p);
    const w = life.size * (tree ? 2.19 : 0.69);
    const loss = Math.max(life.aging, life.damage);
    const goldness = smoothstep(loss, 0.09, 0.64);
    const shoot = 1 - smoothstep(p.age / PLANTS[p.kind].maturity, 0.18, 0.95);
    const color = this.tint;
    if (close && loss > 0.23)
      this.scatter(
        w,
        smoothstep(loss, 0.23, 0.78) * 1.18,
        loss * 0.4,
        shape.tips,
      );
    this.root.scale.set(
      w * form.trunk,
      w * (0.85 + p.defense * 0.4) * life.droop,
      w * form.trunk,
    );
    this.root.updateMatrix();
    const wood = close ? shape.full : shape.wood;
    this.put(wood, p.id, this.root);
    wood.setColorAt(wood.count - 1, color.copy(bark).lerp(rot, loss * 0.59));
    const density = life.foliage * (1 - smoothstep(loss, 0.62, 1));
    if (density < 0.03) return;
    if (!close) {
      const sy = this.root.scale.y;
      this.root.scale.x = this.root.scale.z = w * form.crown * density;
      this.root.position.y += sy * (tree ? 1.88 : 0.66) * (1 - density) * 0.63;
      this.root.scale.y *= 0.37 + 0.63 * density;
      this.put(canopy, p.id, this.root);
      canopy.setColorAt(
        canopy.count - 1,
        color
          .copy(evergreen ? pine[1] : summer[1])
          .lerp(fresh, shoot * 0.53)
          .lerp(gold, goldness * (evergreen ? 0.54 : 1))
          .lerp(
            dry,
            Math.max(life.drought * 0.6, life.flooding * 0.5, life.damage),
          ),
      );
      return;
    }
    // Drop whole outer boughs at different times, leaving inner tufts
    // anchored to the same forks even when a herbivore strips the crown.

    const n = shape.tips.length;
    for (let j = 0; j < n; j++) {
      const v = shape.tips[j];
      const shed =
        1 -
        smoothstep(
          loss,
          0.21 + ((j * 7) % 10) * 0.063,
          0.36 + ((j * 7) % 10) * 0.063,
        );
      if (!shed) continue;
      const radius = evergreen ? 0.5 - j * 0.013 : tree ? 0.626 : 0.37;
      if (evergreen) {
        const r = radius * density ** 0.6 * shed;
        color
          .copy(pine[Math.floor(j / 4)])
          .lerp(fresh, shoot * 0.38)
          .lerp(dry, Math.max(loss, life.damage));
        this.part(
          this.bough,
          color,
          v.x * 0.68,
          v.y + 0.12,
          v.z * 0.68,
          r,
          2.29 * r,
          r,
        );
        for (let k = -1; k <= 1; k++) {
          const a = j * spiral + 0.28 * k;
          this.part(
            this.bough,
            color,
            Math.cos(a) * Math.hypot(v.x, v.z),
            v.y - 0.047,
            Math.sin(a) * Math.hypot(v.x, v.z),
            r * 0.53,
            r * 1.37,
            r * 0.48,
            -a,
            -0.59,
          );
        }
        continue;
      }
      const count = tree ? 10 : 7;
      for (let k = 0; k < count; k++) {
        const a = k * spiral + j,
          r = Math.sqrt(k / count) * radius * 0.79;
        const x = v.x + Math.cos(a) * r,
          z = v.z + Math.sin(a) * r;
        const y = v.y + (0.37 - (k / count) * 0.47) * radius;
        const width =
          radius *
          (0.544 + 0.091 * Math.sin(3 * j + k * 17)) *
          density ** 0.62 *
          shed *
          form.crown;
        const h = width * (acacia ? 0.49 : 0.78);
        const index = Math.min(
          3,
          Math.floor((j / n) * 3) + ((k * 13 + j) % 3 === 0 ? 1 : 0),
        );
        color
          .copy(summer[index])
          .lerp(fresh, shoot * 0.56)
          .lerp(fall[index], goldness)
          .lerp(
            dry,
            Math.max(life.damage, life.drought * 0.58, life.flooding * 0.48),
          );
        this.part(
          this.cluster,
          color,
          x,
          y,
          z,
          width * 1.22,
          h,
          width,
          -a,
          0.22 * Math.sin(a),
        );
        if (k > 1) {
          color.lerp(fresh, 0.42 * (1 - goldness));
          this.part(
            this.leaf,
            color,
            x + Math.cos(a) * width,
            y + h * 0.44,
            z + Math.sin(a) * width,
            width * 0.49,
            width * 0.115,
            width * 0.24,
            -a,
            0.62,
          );
        }
        if (!tree && p.variety === 1 && k % 2 && shoot < 0.3 && loss < 0.5) {
          const b = width * 0.299 * (1 - shoot);
          this.part(
            this.cluster,
            k % 3 ? "#b92d53" : "#862344",
            x + Math.cos(a) * width * 1.1,
            y,
            z + Math.sin(a) * width,
            b,
            b,
            b,
          );
        }
      }
    }
  }

  cactus(width: number, height: number) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      for (let j = 0; j < 5; j++) {
        const h = 0.29 + 0.23 * j + 0.102 * (i % 2);
        this.part(
          this.leaf,
          "#e3cf84",
          width * 0.226 * Math.cos(a),
          height * h,
          width * 0.226 * Math.sin(a),
          width * 0.042,
          width * 0.017,
          width * 0.015,
          -a,
          0.46,
        );
      }
    }
  }
  flower(radius: number, y: number, x = 0, z = 0) {
    this.part(this.cluster, "#f1a931", x, y, z, radius, radius * 0.66, radius);
  }

  remains(
    p: PlantRemains,
    scale: number,
    close: boolean,
    land?: LandCell[],
    gallery = false,
  ) {
    const d = p.decay,
      tree = p.kind === "tree";
    const shrink = 1 - smoothstep(d, 0.54, 1);
    if (shrink <= 0) return;
    if (close && !(p.kind === "bush" && p.variety === 2))
      this.scatter(scale * (tree ? 1 : 0.65), 1 - d * 0.72, d);
    if (p.kind === "grass" || (!tree && p.variety === 2)) return;
    const shape = this.shapes[(tree ? 0 : 3) + p.variety];
    const tilt = smoothstep(d, 0.21, 0.62);
    this.root.rotation.z = tilt * 1.45;
    this.root.position.y += scale * shrink * tilt * 0.16;
    this.root.scale.setScalar(scale * shrink);
    const m = close ? shape.full : shape.wood;
    this.put(m, p.id, this.root);
    m.setColorAt(m.count - 1, this.tint.copy(bark).lerp(rot, 0.47 + d * 0.5));
    if (!tree || d <= 0.08) return;
    const cell = gallery
      ? { fungus: smoothstep(d, 0.14, 0.58), moisture: 0.63 }
      : landAt(land, p.x, p.z);
    if (cell.fungus <= 0.04 || cell.moisture <= 0.25) return;
    const count = Math.min(6, 1 + Math.floor(cell.fungus * 6));
    // Attach to the rotating trunk, keep fruiting bodies growing upwards.
    for (let j = 0; j < count; j++) {
      origin
        .set(0.173 - 0.016 * j, 0.21 + 0.17 * j, 0.069 * Math.sin(j * 4))
        .applyMatrix4(this.root.matrix);
      const width = scale * shrink * (0.103 + 0.016 * (j % 3));
      const height = width * (1.33 + 0.45 * Math.cos(j * 4));
      this.piece.rotation.set(0, 0, 0);
      this.piece.position.copy(origin);
      this.piece.position.y += height * 0.5;
      this.piece.scale.set(width * 0.34, height, width * 0.34);
      this.put(this.woodMushrooms, p.id, this.piece);
      this.woodMushrooms.setColorAt(
        this.woodMushrooms.count - 1,
        this.tint.set("#ffe7ba"),
      );
      this.piece.position.y += height * 0.5;
      this.piece.scale.set(width, width * 0.74, width);
      this.put(this.cap, p.id, this.piece);
      this.cap.setColorAt(
        this.cap.count - 1,
        this.tint.set(j % 2 ? "#b44c23" : "#d6732d"),
      );
    }
  }
}
