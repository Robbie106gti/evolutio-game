import * as THREE from "three";
import { World } from "./sim.ts";
import { OrganismMeshes } from "./meshes.ts";
import { NurseryModels } from "./nursery-models.ts";
import { AnimalView, CLOSE_ANIMALS } from "./animal-view.ts";
import { maturityAge, lifespan } from "./biology.ts";
import { SPECIES } from "./species.ts";
import { visualLifeStage } from "./appearance.ts";
function check(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}
const scene = new THREE.Scene(),
  world = new World(88),
  meshes = new OrganismMeshes(scene),
  nursery = new NurseryModels(scene);
const models = [
  "fish",
  "frog",
  "crocodile",
  "bird",
  "snake",
  "spider",
  "scorpion",
  "crab",
  "bug",
  "fly",
  "mosquito",
  "ant",
] as const;
const animals = models.map((species) =>
  world.addAnimal(SPECIES[species].kind, undefined, species),
);
const finite = (mesh: THREE.InstancedMesh) =>
  mesh.instanceMatrix.array.subarray(0, 16 * mesh.count).every(Number.isFinite);
for (const a of animals) {
  Object.assign(a, { x: 0, z: 0, age: 0, altitude: 0 });
  if (a.species === "frog")
    check(
      visualLifeStage(a) === "Froglet",
      "Hatched frog has left the tadpole stage",
    );
  for (const age of [
    0,
    maturityAge(a) * 0.5,
    maturityAge(a),
    lifespan(a) * 0.98,
  ]) {
    a.age = age;
    for (const state of [
      "Exploring",
      "Sleeping",
      "Eating",
      "Resting",
    ] as const) {
      a.state = state;
      for (const airborne of [true, false]) {
        a.altitude = airborne ? 1 : 0;
        const original = JSON.stringify(a);
        meshes.update(
          [a],
          [],
          1,
          0,
          undefined,
          [],
          [],
          [],
          () => (airborne ? 0 : 0.4),
          "gallery",
        );
        check(
          meshes.animal.smooth.count > 0 &&
            meshes.ids.get(meshes.animal.smooth)?.includes(a.id),
          a.species + " has a pickable close-up",
        );
        check(
          Object.values(meshes.animal).every(finite),
          a.species + " has valid geometry",
        );
        check(
          JSON.stringify(a) === original,
          "Preview must not mutate the animal",
        );
      }
    }
  }
}
const focus = new THREE.Vector3(0, 1, 0);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
camera.position.set(0, 6, 7);
camera.lookAt(focus);
const view = new AnimalView();
const crowd = Array.from({ length: 240 }, (_, i) => ({
  ...animals[i % animals.length],
  id: i + 1,
}));
view.update(camera, focus, 200, crowd, 240);
check(
  crowd.filter((a) => view.detail(a) === "close").length === CLOSE_ANIMALS &&
    view.detail(crowd[239]) === "close",
  "All species share one budget including the selected ant",
);
meshes.update(crowd, [], 1, 240, undefined, [], [], [], undefined, view);
check(meshes.animal.fish.count <= CLOSE_ANIMALS, "Detailed fish are bounded");
view.update(camera, focus, 5, crowd, 0);
meshes.update(crowd, [], 1, 0, undefined, [], [], [], undefined, view);
check(
  !meshes.animal.fish.count &&
    !meshes.animal.smooth.count &&
    !meshes.animal.wing.count,
  "No close-up batches at island scale",
);
nursery.begin();
const frog = animals[1];
nursery.draw(0, frog, 0, 0, 0, 0, 1, 0);
check(nursery.mesh.count === 2, "Spawn has a shell and centre");
for (let i = 1; i <= 300; i++) nursery.draw(i, frog, 0.55, 0, 0, 0, 1, 0);
nursery.finish();
check(
  nursery.mesh.count > 768 && finite(nursery.mesh),
  "Tadpoles grow beyond the initial buffer",
);
check(
  nursery.indices.length === nursery.mesh.count &&
    nursery.indices.at(-1) === 300,
  "Extra parts preserve egg identity",
);
nursery.begin();
nursery.draw(0, animals[3], 0, 0, 0, 0, 1, 0);
nursery.finish();
check(
  nursery.indices.length === 1 && nursery.mesh.count === 1,
  "Returning to a small nest clears old parts",
);
console.log(
  "Wildlife poses, shared rendering budget and nursery instance mapping passed",
);
