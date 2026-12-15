function assert(ok: unknown, message = "Plant lifecycle assertion failed") {
  if (!ok) throw new Error(message);
}
assert.equal = (a: unknown, b: unknown, message?: string) =>
  assert(a === b, message ?? String(a) + " !== " + String(b));
assert.deepEqual = (a: unknown, b: unknown) =>
  assert.equal(JSON.stringify(a), JSON.stringify(b));
import { Scene, Matrix4, PerspectiveCamera, Vector3 } from "three";
import { AnimalView } from "./animal-view.ts";
import { World } from "./sim.ts";
import { OrganismMeshes } from "./meshes.ts";
import { PLANT_PROFILES } from "./species.ts";
import { plantLabels, plantPreview } from "./plant-gallery.ts";
import type { PlantKind } from "./model.ts";
import { CLOSE_PLANTS } from "./plant-models.ts";

const world = new World(88);
const meshes = new OrganismMeshes(new Scene());
const sample = { ...world.plants[0], id: 12, x: 0, z: 0, energy: 95 };
const matrix = new Matrix4();
for (const kind of Object.keys(PLANT_PROFILES) as PlantKind[]) {
  for (const { variety } of PLANT_PROFILES[kind]) {
    const p = { ...sample, kind, variety };
    assert.equal(plantLabels(p).length, 6);
    const { plants, remains } = plantPreview(p, true, 0, 0.52);
    assert.equal(plants.length, 4);
    assert.equal(remains.length, 2);
    assert(
      plants[0].age < plants[1].age &&
        plants[1].age < plants[2].age &&
        plants[2].age < plants[3].age,
    );
    meshes.update(
      [],
      plants,
      0,
      0,
      undefined,
      remains,
      [],
      [],
      undefined,
      "gallery",
      0.52,
    );
    const ids = new Set<number>();
    for (const m of meshes.pickables) {
      const batch = meshes.ids.get(m)!;
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, matrix);
        assert(matrix.elements.every(Number.isFinite));
        ids.add(batch[i]);
      }
    }
    assert.equal(ids.size, 6, kind + variety + " has six pickable stages");
    if (kind === "tree") {
      const full = meshes.flora.shapes[variety].full;
      assert.deepEqual(meshes.ids.get(full), [13, 14, 15, 16, 17]);
      const clusters = meshes.ids.get(
        variety === 0 ? meshes.flora.bough : meshes.flora.cluster,
      )!;
      const count = (id: number) => clusters.filter((i) => i === id).length;
      assert(count(14) > count(15) && count(15) > 0 && !count(16));
      assert(meshes.woodMushrooms.count > 0);
      assert(meshes.ids.get(meshes.woodMushrooms)!.every((id) => id === 17));
      assert.equal(meshes.woodMushrooms.count, meshes.flora.cap.count);
    }
    meshes.update(
      [],
      [],
      0,
      0,
      undefined,
      remains.map((r) => ({ ...r, decay: 1 })),
    );
    assert(meshes.pickables.every((m) => !m.count));
  }
}

const target = new Vector3();
const camera = new PerspectiveCamera(45, 1, 0.1, 300);
camera.position.set(0, 6, 9);
camera.lookAt(target);
const view = new AnimalView();
view.update(camera, target, 64, [], 0);
const grove = Array.from({ length: 68 }, (_, id) => ({
  ...sample,
  id: id + 1,
  kind: "tree" as const,
  variety: 1,
  age: 150,
  health: 100,
  x: (id % 10) - 5,
  z: Math.floor(id / 10) - 3,
}));
meshes.update([], grove, 1, 0, undefined, [], [], [], undefined, view);
const { wood, full } = meshes.flora.shapes[1];
assert.equal(full.count, CLOSE_PLANTS);
assert.equal(wood.count + full.count, grove.length);
view.update(camera, target, 4, [], 0);
meshes.update([], grove, 1, 0, undefined, [], [], [], undefined, view);
assert.equal(full.count, 0);
assert.equal(wood.count, grove.length);
meshes.update([], grove, 1, 45, undefined, [], [], [], undefined, view);
assert.deepEqual(meshes.ids.get(full), [45]);
console.log(
  "Nine plant life cycles, picking, leaf loss, log fungi and bounded close detail passed",
);
