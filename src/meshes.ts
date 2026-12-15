import { PlantModels, CLOSE_PLANTS } from "./plant-models.ts";
import { herbGeometry } from "./plant-geometry.ts";
import { wildlifeModel } from "./wildlife-model.ts";
import { fishGeometry, fishModel, frogModel } from "./pond-models.ts";
import { birdModel } from "./bird-model.ts";
import { arthropodModel } from "./arthropod-models.ts";
import { snakeModel } from "./snake-model.ts";
import { overviewModel } from "./overview-models.ts";
import { aquaticModel } from "./aquatic-models.ts";
import { coatPattern, curvedTail, tailGeometry } from "./mammal-geometry.ts";
import { shellPattern } from "./turtle-geometry.ts";
import { CLOSE_ANIMALS } from "./animal-view.ts";
import { mammalCoat, mammalModel } from "./mammal-models.ts";
import type { AnimalView } from "./animal-view.ts";
import type { Carcass } from "./decomposition.ts";
import { animalPose, plantLifeVisuals } from "./state-visuals.ts";
import { animalAppearance, plantAppearance } from "./appearance.ts";
import { careVisuals, babyOffset } from "./care-visuals.ts";
import { treeRestSite } from "./resting.ts";
import * as THREE from "three";
import {
  rockAt,
  PLANT_INSTANCE_CAPACITY,
  terrainHeight,
  type LandCell,
} from "./terrain.ts";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
import {
  type Animal,
  type Plant,
  type PlantKind,
  type PlantRemains,
} from "./model.ts";
import { PLANTS, SPECIES } from "./species.ts";
import { growthScale, lifeStage } from "./biology.ts";

// Weld the UV seams of untextured animal geometry so neighbouring faces
// share both their vertices and their lighting normals.
function rounded(detail: number) {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  const indexed = mergeVertices(geometry);
  indexed.computeVertexNormals();
  return indexed;
}
function shape(
  parts: {
    geo: THREE.BufferGeometry;
    pos: number[];
    scale?: number[];
    rot?: number[];
  }[],
) {
  const geometries = parts.map(
    ({ geo, pos, scale = [1, 1, 1], rot = [0, 0, 0] }) => {
      geo.applyMatrix4(
        new THREE.Matrix4().compose(
          new THREE.Vector3(...pos),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
          new THREE.Vector3(...scale),
        ),
      );
      return geo.index ? geo.toNonIndexed() : geo;
    },
  );
  return mergeGeometries(geometries)!;
}
const ball = () => new THREE.IcosahedronGeometry(1, 1);
const cone = () => new THREE.ConeGeometry(1, 1, 5);
const box = () => new THREE.BoxGeometry(1, 1, 1);
function plantGeometry(models: PlantModels, kind: PlantKind, variety = 0) {
  if (kind === "tree" || (kind === "bush" && variety !== 2))
    return models.shapes[(kind === "tree" ? 0 : 3) + variety].crown;
  if (kind === "grass" && variety !== 2) return herbGeometry(variety === 1);
  if (variety === 2 && kind === "grass")
    return shape([
      {
        geo: new THREE.CylinderGeometry(0.025, 0.04, 0.65, 5),
        pos: [0, 0.325, 0],
      },
      ...[-1, 1].map((side) => ({
        geo: new THREE.OctahedronGeometry(),
        pos: [side * 0.12, 0.23, 0],
        scale: [0.08, 0.21, 0.075],
        rot: [0, 0, -side * 0.72],
      })),
    ]);
  return shape([
    { geo: new THREE.CapsuleGeometry(0.23, 1.18, 3, 10), pos: [0, 0.82, 0] },
  ]);
}
export class OrganismMeshes {
  private readonly detailedRound = rounded(1);
  private readonly overviewRound = rounded(0);

  setOverview(overview: boolean) {
    const geometry = overview ? this.overviewRound : this.detailedRound;
    this.animal.round.geometry = geometry;
    this.eyes.geometry = geometry;
  }

  private parched = new THREE.Color("#b6a16a");
  private flooded = new THREE.Color("#a4ad78");
  private shootColor = new THREE.Color("#a9eb50");
  private windTime = { value: 0 };
  animal: Record<string, THREE.InstancedMesh>;
  plant: Record<PlantKind, THREE.InstancedMesh>;
  plantVariants: Record<PlantKind, THREE.InstancedMesh[]>;
  private readonly bloomColor = new THREE.Color("#ffe3bd");
  private cactusArms: THREE.InstancedMesh;
  private cactusFlower: THREE.InstancedMesh;
  private weatheredCactus = new THREE.Color("#887e73");
  petals: THREE.InstancedMesh;
  accents: THREE.InstancedMesh;
  private previousLand: LandCell[] | undefined;
  flora: PlantModels;
  deadWood: THREE.InstancedMesh;
  leafLitter: THREE.InstancedMesh;
  woodMushrooms: THREE.InstancedMesh;
  carcassMesh: THREE.InstancedMesh;
  eyes: THREE.InstancedMesh;
  nests: THREE.InstancedMesh;
  perches: THREE.InstancedMesh;
  pickables: THREE.InstancedMesh[];
  ids = new Map<THREE.Object3D, number[]>();
  dummy = new THREE.Object3D();
  base = new THREE.Object3D();
  dryPlantColor = new THREE.Color("#a38b54");
  color = new THREE.Color();
  constructor(scene: THREE.Scene) {
    const mesh = (
      geo: THREE.BufferGeometry,
      color: string,
      max: number,
      flatShading = true,
    ) => {
      const m = new THREE.InstancedMesh(
        geo,
        new THREE.MeshStandardMaterial({
          color,
          roughness: 1,
          flatShading,
        }),
        max,
      );
      m.count = 0;
      m.castShadow = true;
      m.frustumCulled = false;
      scene.add(m);
      return m;
    };
    this.animal = {
      round: mesh(this.detailedRound, "#ffffff", 14000, false),
      coat: mesh(rounded(3), "#ffffff", CLOSE_ANIMALS, false),
      catTail: mesh(curvedTail(true), "#ffffff", CLOSE_ANIMALS, false),
      fish: mesh(fishGeometry(), "#ffffff", CLOSE_ANIMALS, false),
      wing: mesh(rounded(2), "#ffffff", CLOSE_ANIMALS * 2, false),
      mouseTail: mesh(curvedTail(false), "#ffffff", CLOSE_ANIMALS, false),
      shell: mesh(
        new THREE.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        "#ffffff",
        CLOSE_ANIMALS,
        false,
      ),
      tail: mesh(tailGeometry(false), "#ffffff", CLOSE_ANIMALS, false),
      tip: mesh(tailGeometry(true), "#ffffff", CLOSE_ANIMALS, false),
      smooth: mesh(rounded(3), "#ffffff", 1536, false),
      ear: mesh(new THREE.ConeGeometry(1, 1, 12), "#ffffff", 64, false),
      angular: mesh(cone(), "#ffffff", 4000),
      joint: mesh(rounded(0), "#ffffff", 18000, false),
      limb: mesh(box(), "#ffffff", 10000),
    };
    // A close-up batch may spend its first frames empty. Give it a colour
    // attribute before WebGL caches the instance layout for the first time.
    for (const batch of Object.values(this.animal))
      batch.setColorAt(0, this.color);
    coatPattern(this.animal.coat);
    (this.animal.catTail.material as THREE.MeshStandardMaterial).vertexColors =
      true;
    (this.animal.fish.material as THREE.MeshStandardMaterial).vertexColors =
      true;
    Object.assign(this.animal.wing.material, {
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    // Individual legs are subpixel at this tier. Keep their shadow cost
    // independent of swarm density. Close-ups still use rounded shadows.
    this.animal.joint.castShadow = false;
    this.animal.wing.castShadow = false;
    shellPattern(this.animal.shell);
    this.flora = new PlantModels(mesh);
    this.plant = {
      grass: mesh(
        plantGeometry(this.flora, "grass"),
        "#ffffff",
        PLANT_INSTANCE_CAPACITY,
      ),
      bush: mesh(
        plantGeometry(this.flora, "bush"),
        "#ffffff",
        PLANT_INSTANCE_CAPACITY,
      ),
      tree: mesh(
        plantGeometry(this.flora, "tree"),
        "#ffffff",
        PLANT_INSTANCE_CAPACITY,
      ),
    };
    this.plantVariants = Object.fromEntries(
      (Object.keys(this.plant) as PlantKind[]).map((kind) => [
        kind,
        [
          this.plant[kind],
          mesh(
            plantGeometry(this.flora, kind, 1),
            "#ffffff",
            PLANT_INSTANCE_CAPACITY,
          ),
          mesh(
            plantGeometry(this.flora, kind, 2),
            "#ffffff",
            PLANT_INSTANCE_CAPACITY,
          ),
        ],
      ]),
    ) as Record<PlantKind, THREE.InstancedMesh[]>;
    for (const canopy of Object.values(this.plantVariants).flat()) {
      const material = canopy.material as THREE.MeshStandardMaterial;
      const herb = this.plantVariants.grass.includes(canopy);
      if (herb) {
        if (canopy.geometry.hasAttribute("pivot"))
          material.side = THREE.DoubleSide;
        else
          canopy.geometry.setAttribute(
            "pivot",
            canopy.geometry.getAttribute("position"),
          );
      }
      if (herb)
        canopy.geometry.setAttribute(
          "wilt",
          new THREE.InstancedBufferAttribute(
            new Float32Array(canopy.instanceMatrix.count),
            1,
          ),
        );
      material.onBeforeCompile = (shader) => {
        shader.uniforms.vegetationTime = this.windTime;
        shader.vertexShader =
          (herb ? "attribute float wilt; attribute vec3 pivot;\n" : "") +
          "uniform float vegetationTime;\n" +
          shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
          #include <begin_vertex>
          #ifdef USE_INSTANCING
          float seed = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23;
          ${
            herb
              ? `float tip = max(0.0, pivot.y);
          float arch = wilt * tip * tip;
          transformed.x += arch * (0.64 + pivot.x * 0.72);
          transformed.z += arch * (0.22 + pivot.z * 0.76);
          transformed.y -= arch * (0.9 + pivot.x * 0.22);`
              : ""
          }
          float bend = max(0.0, position.y - 0.65);
          transformed.x += sin(vegetationTime * 1.4 + seed) * bend * 0.018;
          transformed.z += cos(vegetationTime * 1.1 + seed) * bend * 0.012;
          #endif
        `,
        );
      };
      material.customProgramCacheKey = () =>
        herb ? "herb-wilt" : "vegetation-sway-v1";
    }
    const elbow = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.22, 0.015, 0),
      new THREE.Vector3(0.35, 0.14, 0),
      new THREE.Vector3(0.36, 0.52, 0),
    ]);
    this.cactusArms = mesh(
      shape([
        {
          geo: new THREE.TubeGeometry(elbow, 7, 0.115, 7, false),
          pos: [0, 0, 0],
        },
        { geo: ball(), pos: [0.36, 0.52, 0], scale: [0.115, 0.115, 0.115] },
      ]),
      "#ffffff",
      PLANT_INSTANCE_CAPACITY,
    );
    this.cactusFlower = mesh(
      shape(
        Array.from({ length: 7 }, (_, i) => {
          const angle = (i * Math.PI * 2) / 7;
          return {
            geo: ball(),
            pos: [0.095 * Math.sin(angle), 0, 0.095 * Math.cos(angle)],
            rot: [-0.4, angle, 0],
            scale: [0.07, 0.065, 0.135],
          };
        }),
      ),
      "#f2739b",
      PLANT_INSTANCE_CAPACITY,
    );
    this.petals = mesh(rounded(1), "#ffffff", PLANT_INSTANCE_CAPACITY, false);
    this.accents = mesh(
      shape(
        [-1, 0, 1].map((i) => ({
          geo: ball(),
          pos: [i * 0.25, 0, i * 0.15],
          scale: [0.13, 0.12, 0.13],
        })),
      ),
      "#ffffff",
      PLANT_INSTANCE_CAPACITY,
    );
    this.deadWood = this.flora.shapes[1].wood;
    this.woodMushrooms = this.flora.woodMushrooms;
    this.leafLitter = mesh(
      shape(
        Array.from({ length: 9 }, (_, i) => ({
          geo: new THREE.OctahedronGeometry(),
          pos: [
            Math.cos(i * 2.4) * (0.27 + i * 0.09),
            0,
            Math.sin(i * 2.4) * (0.27 + i * 0.09),
          ],
          scale: [0.18, 0.34, 0.097],
          rot: [0, i, 0],
        })),
      ),
      "#977444",
      512,
    );
    this.carcassMesh = mesh(ball(), "#856b57", 560);
    this.eyes = mesh(this.detailedRound, "#273a32", 1120, false);
    this.nests = mesh(
      new THREE.TorusGeometry(0.38, 0.1, 5, 12),
      "#8a6544",
      560,
    );
    this.perches = mesh(box(), "#756047", 560);
    this.pickables = [
      ...Object.values(this.animal),
      ...Object.values(this.plantVariants).flat(),
      this.accents,
      this.petals,
      this.cactusArms,
      this.cactusFlower,
      ...this.flora.batches,
      this.nests,
      this.perches,
      this.leafLitter,
      this.carcassMesh,
    ];
  }
  private plantTime = -Infinity;
  private previousPlants: Plant[] = [];
  private previousRemains: PlantRemains[] = [];
  private previousOverview = true;
  private previousSelection = 0;
  update(
    animals: Animal[],
    plants: Plant[],
    now?: number,
    selected = 0,
    land?: LandCell[],
    remains: PlantRemains[] = [],
    embryos: Animal[] = [],
    carcasses: Carcass[] = [],
    depthAt?: (x: number, z: number) => number,
    view?: AnimalView | "gallery",
    galleryAngle = 0,
  ) {
    this.windTime.value = now ?? 0;
    const gallery = view === "gallery";
    const overview = !view || (!gallery && view.overview);
    const refreshPlants =
      gallery ||
      overview !== this.previousOverview ||
      this.previousSelection !== selected ||
      remains.length !== this.previousRemains.length ||
      remains.some((p, i) => this.previousRemains[i] !== p) ||
      land !== this.previousLand ||
      now === undefined ||
      now - this.plantTime >= 0.5 ||
      now < this.plantTime ||
      plants.length !== this.previousPlants.length ||
      plants.some((p, i) => p !== this.previousPlants[i]);
    const updatedMeshes = [
      ...Object.values(this.animal),
      this.eyes,
      this.nests,
      this.perches,
      ...(refreshPlants
        ? [
            ...Object.values(this.plantVariants).flat(),
            this.accents,
            this.petals,
            this.cactusArms,
            this.cactusFlower,
            ...this.flora.batches,
            this.leafLitter,
            this.carcassMesh,
          ]
        : []),
    ];
    if (refreshPlants) {
      this.previousLand = land;
      this.previousOverview = overview;
      this.previousRemains = remains.slice();
      this.previousSelection = selected;
      this.plantTime = now ?? -Infinity;
      this.previousPlants = plants.slice();
    }
    for (const mesh of updatedMeshes) {
      mesh.count = 0;
      this.ids.set(mesh, []);
    }
    const ensureCapacity = (mesh: THREE.InstancedMesh) => {
      if (mesh.count >= mesh.instanceMatrix.count) {
        const capacity = mesh.instanceMatrix.count * 2;
        const wilt = mesh.geometry.getAttribute("wilt");
        if (wilt) {
          const values = new Float32Array(capacity);
          values.set(wilt.array);
          mesh.geometry.setAttribute(
            "wilt",
            new THREE.InstancedBufferAttribute(values, 1),
          );
        }
        const matrix = new Float32Array(capacity * 16);
        matrix.set(mesh.instanceMatrix.array);
        const color = mesh.instanceColor
          ? new Float32Array(capacity * 3)
          : null;
        if (color) color.set(mesh.instanceColor!.array);
        mesh.dispose(); // Release renderer buffers before growing the allocation.
        mesh.instanceMatrix = new THREE.InstancedBufferAttribute(matrix, 16);
        if (color)
          mesh.instanceColor = new THREE.InstancedBufferAttribute(color, 3);
      }
    };
    const put = (
      mesh: THREE.InstancedMesh,
      id: number,
      transform = this.dummy,
      parent?: THREE.Matrix4,
    ) => {
      ensureCapacity(mesh);
      transform.updateMatrix();
      if (parent) transform.matrix.premultiply(parent);
      mesh.setMatrixAt(mesh.count, transform.matrix);
      this.ids.get(mesh)!.push(id);
      mesh.count++;
    };
    const treesById = new Map(
      plants.filter((p) => p.kind === "tree").map((p) => [p.id, p]),
    );
    const drawnNests = new Set<number>();
    for (const a of [
      ...embryos,
      ...animals.filter((a) => a.nursery),
      ...animals.filter((a) => !a.nursery),
    ]) {
      const g = a.genes,
        profile = SPECIES[a.species];

      const size = g.size * growthScale(a) * profile.size * 0.85;
      const owner = a.nursery?.kind === "nest" ? a.nursery.owner : a.id;
      if (drawnNests.has(owner)) continue;
      const roost = treesById.get(
        a.nursery?.kind === "nest" ? a.nursery.site : a.roost,
      );
      if (a.species === "bird" && roost && roost.health > 0) {
        const site = treeRestSite(roost, owner, land);
        const y = terrainHeight(site.x, site.z, land) + site.altitude;
        this.dummy.position.set(site.x, y - 0.04, site.z);
        this.dummy.rotation.set(Math.PI / 2, 0, a.id);
        this.dummy.scale.setScalar(Math.max(0.6, size * 1.1));
        put(this.nests, owner);
        drawnNests.add(owner);
        this.dummy.position.set(
          (site.x + roost.x) / 2,
          y - 0.13,
          (site.z + roost.z) / 2,
        );
        this.dummy.rotation.set(
          0,
          -Math.atan2(site.z - roost.z, site.x - roost.x),
          0,
        );
        this.dummy.scale.set(
          Math.hypot(site.x - roost.x, site.z - roost.z),
          0.12,
          0.12,
        );
        put(this.perches, owner);
      }
      if (
        a.species === "bird" &&
        !roost &&
        (a.state === "Sleeping" || a.nursery?.kind === "nest")
      ) {
        this.dummy.position.set(a.x, terrainHeight(a.x, a.z, land) + 0.04, a.z);
        this.dummy.rotation.set(Math.PI / 2, 0, a.id);
        this.dummy.scale.setScalar(Math.max(0.6, size * 1.1));
        put(this.nests, owner);
        drawnNests.add(owner);
      }
    }
    const careStates = careVisuals(animals);
    for (const a of animals) {
      if (view && view !== "gallery" && !view.visible(a)) continue;
      const care = careStates.get(a.id)!;
      const pulse = (1 + Math.sin(a.age * 9 + a.id)) / 2;
      const offset = babyOffset(a);
      const feedingAngle = care.recipient
        ? Math.atan2(babyOffset(care.recipient).z, babyOffset(care.recipient).x)
        : a.angle;
      const feedingOffset = care.feeding ? 0.42 : 0;
      const g = a.genes,
        profile = SPECIES[a.species];
      const mammal = profile.family === "mammal";

      const size = g.size * growthScale(a) * profile.size * 0.85;
      const clock = view === "gallery" ? (now ?? a.age) : a.age;
      const pose = animalPose(a, clock);
      const { moving, phase } = pose;
      const hop =
        pose.hop +
        (a.species === "bird" && moving && a.altitude < 0.6
          ? Math.abs(Math.sin(phase)) * 0.16 * g.stride
          : 0);
      const base = this.base;
      base.position.set(
        a.x + offset.x - Math.cos(feedingAngle) * feedingOffset,
        (view === "gallery"
          ? terrainHeight(0, 0)
          : terrainHeight(a.x, a.z, land)) +
          hop +
          (care.begging ? pulse * 0.09 : care.chewing ? pulse * 0.025 : 0) +
          a.altitude +
          (a.species === "snake" && a.state === "Basking"
            ? (rockAt(a.x, a.z)?.height ?? 0) * 1.2
            : 0),
        a.z + offset.z - Math.sin(feedingAngle) * feedingOffset,
      );
      base.rotation.set(
        a.state === "Drying on sunny rock" || a.state === "Drying in shelter"
          ? Math.sin(a.age * 18) * 0.045 * a.wetness
          : 0,
        -feedingAngle +
          (a.species === "crab" && view !== "gallery" ? Math.PI / 2 : 0),
        care.feeding
          ? -0.12 - pulse * 0.18
          : care.begging
            ? 0.12 + pulse * 0.12
            : pose.pitch,
      );
      base.scale.set(size, size * pose.crouch, size);
      base.updateMatrix();
      const coat = mammal
        ? mammalCoat(a)
        : new THREE.Color().setHSL(
            ((a.species === "bird" && a.birdDiet === "raptor"
              ? 0.08
              : profile.hue) +
              g.hue +
              1) %
              1,
            0.48,
            0.48 - a.wetness * 0.08,
          );
      if (!mammal && a.infection > 0.2)
        coat.lerp(new THREE.Color("#8c9480"), a.infection * 0.35);
      if (!mammal && lifeStage(a) === "Elder")
        coat.lerp(new THREE.Color("#bec1b7"), 0.6);
      if (!mammal && lifeStage(a) === "Baby")
        coat.lerp(new THREE.Color("#fff4dc"), 0.25);
      const dark = coat.clone().multiplyScalar(0.55),
        light = coat.clone().lerp(new THREE.Color("#fff4dc"), 0.45);
      const part = (
        mesh: THREE.InstancedMesh,
        x: number,
        y: number,
        z: number,
        sx: number,
        sy: number,
        sz: number,
        tint: THREE.Color,
        rx = 0,
        ry = 0,
        rz = 0,
      ) => {
        this.dummy.position.set(x, y, z);
        this.dummy.rotation.set(rx, ry, rz);
        this.dummy.scale.set(sx, sy, sz);
        this.dummy.updateMatrix();
        this.dummy.matrix.premultiply(base.matrix);
        ensureCapacity(mesh);
        mesh.setMatrixAt(mesh.count, this.dummy.matrix);
        this.ids.get(mesh)!.push(a.id);
        mesh.setColorAt(mesh.count, tint);
        mesh.count++;
      };
      const round = this.animal.round,
        limb = this.animal.limb,
        angular = this.animal.angular;
      // At island scale these animals span only a few pixels. Keep the
      // characteristic motion and picking ID without building individual
      // toes, scutes, tongues or eyes across an entire swarm.
      const detail =
        view === "gallery" ? "close" : (view?.detail(a) ?? "standard");
      if (detail === "outline" && a.id !== selected && !a.antLoad) {
        if (overviewModel(a, part, round, phase, moving, coat, light, dark))
          continue;
      }
      let headX = 0.55 * g.length,
        headY = 0.65;
      if (mammal) {
        const mouth = mammalModel(
          a,
          part,
          this.animal,
          pose,
          detail,
          coat,
          animalAppearance(a),
          clock,
        );
        if (a.state === "Sleeping") continue;
        // Anchor the shared eating, drinking and parental care cues to the muzzle.
        headX = mouth.x - 0.3;
        headY = mouth.y;
      } else if (a.species === "turtle" || a.species === "crocodile") {
        ({ headX, headY } = aquaticModel(
          a,
          part,
          this.animal,
          this.eyes,
          coat,
          light,
          dark,
          (depthAt?.(a.x, a.z) ?? 0) > 0.2,
          detail === "close",
          clock,
        ));
        if (a.state === "Sleeping") continue;
      } else {
        const model = wildlifeModel(a, part, this.animal, pose, detail, clock);
        const mouth =
          a.species === "fish"
            ? fishModel(model)
            : a.species === "frog"
              ? frogModel(model, (depthAt?.(a.x, a.z) ?? 0) > 0.2)
              : a.species === "snake"
                ? snakeModel(model)
                : a.species === "bird"
                  ? birdModel(model)
                  : arthropodModel(model);
        if (a.state === "Sleeping") continue;
        headX = mouth.headX;
        headY = mouth.headY;
      }
      if (pose.digging) {
        // A fixed small batch of soil flecks; no particles allocated or simulated.
        for (let j = 0; j < 3; j++) {
          const t = (a.age * 2 + j / 3) % 1;
          part(
            round,
            0.35 - t * 0.7,
            0.05 + Math.sin(t * Math.PI) * 0.16,
            (j - 1) * 0.15,
            0.035,
            0.03,
            0.035,
            new THREE.Color("#8c7351"),
          );
        }
      }
      if (
        (pose.eating && a.species !== "snake" && a.species !== "fish") ||
        pose.drinking
      ) {
        part(
          round,
          headX + 0.23,
          headY - 0.08,
          0,
          0.12,
          0.025 + (1 + Math.sin(pose.beat)) * 0.018,
          0.1,
          dark,
        );
        if (pose.drinking && a.species !== "fish")
          part(
            round,
            headX + 0.25,
            0.03,
            0,
            0.16,
            0.008,
            0.12,
            new THREE.Color("#a9d8d3"),
          );
      }
      // A visible mouthful shrinks with the parent's available food reserve.
      if (a.antLoad)
        part(
          angular,
          headX + 0.31,
          headY,
          0,
          0.33,
          0.14,
          0.2,
          new THREE.Color(a.antLoad.food === "carrion" ? "#995e49" : "#a58446"),
        );
      if (care.carrying > 0 || care.feeding) {
        const amount = Math.max(0.35, Math.min(1, care.carrying / 12));
        const mouth = headX + (a.species === "bird" ? 0.52 : 0.35);
        const foodColor = new THREE.Color(
          a.species === "mouse"
            ? "#85a14e"
            : a.species === "bird" && a.birdDiet === "insectivore"
              ? "#d69b76"
              : "#bd7256",
        );
        const pieces =
          a.species === "bird" && a.birdDiet === "insectivore" ? 3 : 1;
        for (let j = 0; j < pieces; j++)
          part(
            round,
            mouth,
            headY - 0.07 - j * 0.1,
            Math.sin(j * 1.8) * 0.06,
            (pieces === 3 ? 0.065 : 0.14) * amount,
            0.11 * amount,
            (pieces === 3 ? 0.065 : 0.12) * amount,
            foodColor,
          );
        // Small morsel moving from the parent's mouth toward the waiting young.
        if (care.feeding)
          part(
            round,
            mouth + pulse * 0.42,
            headY - pulse * 0.25,
            0,
            0.07,
            0.07,
            0.07,
            foodColor,
          );
      }
      if (care.begging || care.chewing) {
        // Open mouth and raised head are distinct from ordinary walking or sleep.
        part(
          round,
          headX + 0.25,
          headY - 0.02,
          0,
          0.16,
          care.chewing ? 0.035 + pulse * 0.03 : 0.07 + pulse * 0.07,
          0.14,
          new THREE.Color("#5c302d"),
        );
        if (care.begging && !mammal)
          for (const side of [-1, 1])
            part(
              limb,
              0.15,
              headY + 0.04,
              side * 0.35,
              0.2,
              0.06,
              0.24,
              light,
              side * (0.4 + pulse * 0.5),
            );
      }
    }
    const closePlants = new Set<number>();
    if (refreshPlants && view && view !== "gallery" && !view.overview) {
      const nearby: { id: number; score: number }[] = [];
      for (const p of [...plants, ...remains]) {
        const score = view.plantScore(p);
        if (score > 0) nearby.push({ id: p.id, score });
      }
      nearby.sort((a, b) => b.score - a.score);
      for (let i = 0; i < Math.min(CLOSE_PLANTS, nearby.length); i++)
        closePlants.add(nearby[i].id);
    }
    for (const p of refreshPlants ? plants : []) {
      const mesh = this.plantVariants[p.kind][p.variety ?? 0];

      const life = plantLifeVisuals(p);
      const size = life.size;
      const yawBase = gallery ? galleryAngle : p.id;
      const soil = gallery
        ? terrainHeight(0, 0)
        : terrainHeight(p.x, p.z, land);
      const close = gallery || closePlants.has(p.id) || p.id === selected;
      if (close || p.kind !== "grass") this.flora.begin(p, soil, yawBase, put);
      const maturity = p.age / PLANTS[p.kind].maturity;
      const cactus = p.kind === "bush" && p.variety === 2;
      if (
        !cactus &&
        maturity < 0.067 &&
        (p.kind !== "grass" || (close && p.variety === 2))
      ) {
        this.flora.sprout(
          (p.kind === "tree" ? 2.23 : p.kind === "bush" ? 0.51 : 0.132) *
            (0.84 + maturity * 6),
        );
        continue;
      }
      if (!cactus && p.kind !== "grass") {
        this.flora.woody(p, life, mesh, close);
        if (
          !close &&
          p.kind === "bush" &&
          p.variety === 1 &&
          maturity >= 1 &&
          life.aging < 0.42 &&
          life.foliage > 0.6
        ) {
          this.dummy.position.set(p.x, soil + 0.72 * size, p.z);
          this.dummy.rotation.set(0, yawBase, 0);
          this.dummy.scale.setScalar(size * 0.66);
          put(this.accents, p.id);
          this.accents.setColorAt(
            this.accents.count - 1,
            this.color.set("#b85369"),
          );
        }
        continue;
      }
      this.dummy.position.set(p.x, soil, p.z);
      this.dummy.rotation.set(0, yawBase, 0);
      const form = plantAppearance(p);
      const span = size * (cactus ? 0.65 : 0.4) * form.crown * life.foliage;
      this.dummy.scale.set(
        span,
        size * (cactus ? 0.7 : 0.4) * (0.85 + p.defense * 0.4) * life.droop,
        span,
      );
      if (cactus) {
        this.dummy.scale.x *= 1 - life.damage * 0.26;
        this.dummy.scale.z *= 1 - life.damage * 0.26;
        this.dummy.scale.y *=
          (1 - life.damage * 0.18) *
          (0.46 + 0.54 * THREE.MathUtils.smoothstep(maturity, 0, 0.39));
      }
      put(mesh, p.id);
      this.color.set(p.variety === 1 ? "#558534" : "#81a742");
      this.color.offsetHSL(p.defense * 0.03, 0, p.growth * 0.035);
      if (p.kind === "grass") {
        const wilt = mesh.geometry.getAttribute("wilt");
        wilt.setX(mesh.count - 1, life.wilt);
        wilt.needsUpdate = true;
        this.color.lerp(this.shootColor, life.newGrowth);
      }
      this.color.lerp(
        this.dryPlantColor,
        Math.max(life.aging * 0.85, life.damage),
      );
      this.color.lerp(this.parched, life.drought * 0.65);
      this.color.lerp(this.flooded, life.flooding * 0.65);
      if (cactus) {
        const age = Math.max(life.lifespanFraction, life.damage);

        const ground = this.dummy.position.y;
        const { x: width, y: height, z: depth } = this.dummy.scale;
        if (close) this.flora.cactus(width, height);
        this.color
          .set("#4c9866")
          .lerp(this.shootColor, (1 - Math.min(1, maturity)) * 0.34)
          .lerp(this.dryPlantColor, Math.max(life.damage, life.aging * 0.75))
          .lerp(
            this.weatheredCactus,
            THREE.MathUtils.smoothstep(age, 0.85, 0.98),
          );
        for (const side of [-1, 1]) {
          const start = side === 1 ? 0.69 : 0.78;
          const fall = THREE.MathUtils.smoothstep(age, start, start + 0.13);
          const fade = THREE.MathUtils.smoothstep(
            age,
            start + 0.14,
            start + 0.2,
          );
          const scale =
            THREE.MathUtils.smoothstep(maturity, 0.22, 0.94) * (1 - fade);
          if (scale <= 0) continue;
          const yaw = yawBase + (side === 1 ? 0 : Math.PI);
          const reach = width * (0.14 + fall * 0.45);
          this.dummy.position.set(
            p.x + reach * Math.cos(yaw),
            ground +
              height *
                THREE.MathUtils.lerp(
                  side === 1 ? 0.76 : 0.49,
                  0.12,
                  fall * fall,
                ),
            p.z - reach * Math.sin(yaw),
          );
          this.dummy.rotation.set(
            (fall * Math.PI) / 2,
            yaw,
            -fall * 0.75,
            "YXZ",
          );
          // Roll the detached elbow onto its side so it rests flat on the soil.
          this.dummy.scale.set(width * scale, height * scale, depth * scale);
          put(this.cactusArms, p.id);
          this.cactusArms.setColorAt(this.cactusArms.count - 1, this.color);
        }
        const bloom =
          THREE.MathUtils.smoothstep(maturity, 0.92, 1.14) *
          (1 - THREE.MathUtils.smoothstep(age, 0.64, 0.74)) *
          THREE.MathUtils.smoothstep(p.health, 12, 70);
        if (bloom > 0) {
          this.dummy.position.set(p.x, ground + 1.64 * height, p.z);
          this.dummy.rotation.set(0, yawBase, 0);
          this.dummy.scale.set(width * bloom, height * bloom, depth * bloom);
          put(this.cactusFlower, p.id);
          if (close)
            this.flora.flower(width * bloom * 0.096, height * 1.64 + 0.03);
        }
        this.dummy.rotation.order = "XYZ";
      }
      mesh.setColorAt(mesh.count - 1, this.color);
      if (p.kind === "grass" && p.variety === 2) {
        const y = soil;
        this.dummy.position.y = y + 0.65 * this.dummy.scale.y;
        // Bend the flower head around the same rooted stem as its foliage.
        const arch = life.wilt * 0.65 ** 2;
        const dx = 0.64 * arch * this.dummy.scale.x,
          dz = 0.22 * arch * this.dummy.scale.z;
        this.dummy.position.x +=
          dx * Math.cos(yawBase) + dz * Math.sin(yawBase);
        this.dummy.position.z +=
          dz * Math.cos(yawBase) - dx * Math.sin(yawBase);
        this.dummy.position.y -= 0.9 * arch * this.dummy.scale.y;
        this.dummy.rotation.z = -life.wilt * 0.85;
        const open = THREE.MathUtils.smoothstep(1 - life.newGrowth, 0.35, 0.96);
        const { x, y: headY, z } = this.dummy.position;
        const { x: width, y: height } = this.dummy.scale;
        if (close && open > 0.1 && life.wilt < 0.92)
          this.flora.flower(width * 0.104 * open, headY - y + 0.012, dx, dz);
        for (let petal = 0; petal < 5; petal++) {
          const angle = yawBase + (petal * Math.PI * 2) / 5;
          const fall = THREE.MathUtils.smoothstep(
            Math.max(life.aging, life.damage),
            0.45 + petal * 0.075,
            0.7 + petal * 0.07,
          );
          if (fall >= 1) continue;
          const radius = width * (0.025 + open * 0.14 + fall * 0.55);
          this.dummy.position.set(
            x + radius * Math.cos(angle),
            THREE.MathUtils.lerp(
              headY + height * 0.055 * (1 - open),
              y + 0.01,
              fall * fall,
            ),
            z + radius * Math.sin(angle),
          );
          this.dummy.rotation.set(
            0,
            -angle,
            (1 - open) * 1.15 - fall * 0.6,
            "YXZ",
          );
          const length = width * (0.055 + open * 0.135) * (1 - fall ** 5);
          this.dummy.scale.set(length, length * 0.28, length * 0.58);
          put(this.petals, p.id);
          this.petals.setColorAt(
            this.petals.count - 1,
            this.color.set("#bed184").lerp(this.bloomColor, open),
          );
        }
        this.dummy.rotation.set(0, 0, 0, "XYZ");
      }
    }
    if (refreshPlants)
      for (const p of remains) {
        if (p.decay >= 1) continue;
        const y = gallery ? terrainHeight(0, 0) : terrainHeight(p.x, p.z, land);
        const angle = gallery ? galleryAngle : p.id;
        const close = gallery || closePlants.has(p.id) || p.id === selected;
        const scale =
          p.size * (p.kind === "tree" ? 2.2 : p.kind === "grass" ? 0.4 : 0.7);
        this.flora.begin(p, y, angle, put);
        this.flora.remains(p, scale, close, land, gallery);
        if (p.kind === "bush" && p.variety === 2) {
          // Keep the rooted column as it dries and folds onto the sand.
          // Old cacti may already have shed both arms before death.
          const slump = THREE.MathUtils.smoothstep(p.decay, 0.12, 0.7);
          const crumble = 1 - THREE.MathUtils.smoothstep(p.decay, 0.55, 1);
          const cactus = this.plantVariants.bush[2];
          this.dummy.position.set(p.x, y + scale * slump * crumble * 0.08, p.z);
          this.dummy.rotation.set(0, angle, slump * 1.48, "YXZ");
          const width = scale * crumble * (0.78 - slump * 0.35);
          this.dummy.scale.set(
            width,
            scale * crumble * (0.84 - slump * 0.22),
            width,
          );
          put(cactus, p.id);
          cactus.setColorAt(
            cactus.count - 1,
            this.color
              .copy(this.dryPlantColor)
              .lerp(this.weatheredCactus, 0.35 + 0.65 * slump),
          );
          this.dummy.rotation.order = "XYZ";
          continue;
        }
        if (p.kind === "grass" && p.decay < 0.89) {
          const m = this.plantVariants.grass[p.variety];
          const shrivel =
            scale * (1 - THREE.MathUtils.smoothstep(p.decay, 0.32, 0.89));
          this.dummy.position.set(p.x, y, p.z);
          this.dummy.rotation.set(0, angle, 0);
          this.dummy.scale.set(
            shrivel,
            shrivel * (0.77 - p.decay * 0.71),
            shrivel,
          );
          put(m, p.id);
          const wilt = m.geometry.getAttribute("wilt");
          wilt.setX(m.count - 1, 1);
          wilt.needsUpdate = true;
          m.setColorAt(
            m.count - 1,
            this.color
              .copy(this.dryPlantColor)
              .lerp(this.weatheredCactus, p.decay),
          );
        }
        if (close) continue;
        this.dummy.position.set(p.x, y + 0.018, p.z);
        this.dummy.rotation.set(0, angle, 0);
        this.dummy.scale.set(scale, 0.04 * (1 - p.decay), scale);
        put(this.leafLitter, p.id);
      }
    if (refreshPlants)
      for (const c of carcasses) {
        const size = Math.cbrt(c.size) * (1 - c.decay);
        this.dummy.position.set(
          c.x,
          terrainHeight(c.x, c.z, land) + size * 0.12,
          c.z,
        );
        this.dummy.rotation.set(0, c.id, 0);
        this.dummy.scale.set(size * 0.4, size * 0.16, size * 0.22);
        put(this.carcassMesh, c.id);
      }
    if (this.animal.coat.count) this.animal.coat.geometry.getAttribute("pattern").needsUpdate = true;
    for (const mesh of updatedMeshes) {
      mesh.visible = mesh.count > 0;
      if (!mesh.count) continue;
      // Only transfer the populated prefix of each expandable batch.
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) {
        mesh.instanceColor.clearUpdateRanges();
        mesh.instanceColor.addUpdateRange(0, mesh.count * 3);
        mesh.instanceColor.needsUpdate = true;
      }
    }
  }
}
