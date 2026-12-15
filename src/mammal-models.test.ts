import * as THREE from "three";
import { visualLifeStage } from "./appearance.ts";
import { World } from "./sim.ts";
import { OrganismMeshes } from "./meshes.ts";
import { maturityAge, lifespan } from "./biology.ts";
import { mammalGrowth } from "./mammal-models.ts";
import { AnimalView, CLOSE_ANIMALS } from "./animal-view.ts";
import { SPECIES } from "./species.ts";
import type { Animal } from "./model.ts";

function check(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const world = new World(88);
const meshes = new OrganismMeshes(new THREE.Scene());
check(
  meshes.animal.coat.instanceColor !== null,
  "Close-up colour buffer exists before the first overview frame",
);
const view = new AnimalView(),
  focus = new THREE.Vector3(0, 1, 0);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
camera.position.set(0, 6, 7);
camera.lookAt(focus);
const draw = (animals: Animal[]) =>
  meshes.update(animals, [], 1, 0, undefined, [], [], [], undefined, view);
const visible = (id: number) =>
  meshes.pickables.some((mesh) => meshes.ids.get(mesh)?.includes(id));

for (const species of ["fox", "wolf", "cat", "mouse"] as const) {
  const a = world.addAnimal(SPECIES[species].kind, undefined, species);
  Object.assign(a, { x: 0, z: 0, altitude: 0, age: 0 });
  check(
    visualLifeStage(a) === "Newborn",
    "Gallery and journal recognise newborns",
  );
  const newborn = mammalGrowth(a);
  a.age = maturityAge(a) * 0.26;
  check(visualLifeStage(a) === "Baby", "Older babies still need care");
  a.age = maturityAge(a) * 0.55;
  const juvenile = mammalGrowth(a);
  a.age = maturityAge(a);
  const adult = mammalGrowth(a);
  a.age = lifespan(a) * 0.98;
  const elder = mammalGrowth(a);
  check(
    newborn.tail < juvenile.tail && juvenile.tail < adult.tail,
    "Tail grows gradually",
  );
  check(
    juvenile.stride < adult.stride && elder.stride < adult.stride,
    "Stride reflects age",
  );
  check(
    juvenile.newborn === 0 && elder.elder > 0.9 && adult.elder === 0,
    "Inherited life history",
  );
  for (const age of [
    0,
    maturityAge(a) * 0.27,
    maturityAge(a) * 0.69,
    maturityAge(a),
    lifespan(a) * 0.99,
  ]) {
    a.age = age;
    for (const state of [
      "Exploring",
      "Sleeping",
      "Drinking",
      "Digging",
      "Eating",
      "Sprinting",
      "Stalking",
    ] as const) {
      a.state = state;
      const before = JSON.stringify(a);
      view.update(camera, focus, 160, [a], a.id);
      draw([a]);
      check(
        meshes.animal.coat.count === 1 && visible(a.id),
        "Close-up is pickable",
      );
      const tail =
        species === "cat"
          ? meshes.animal.catTail
          : species === "mouse"
            ? meshes.animal.mouseTail
            : meshes.animal.tail;
      check(
        tail.count === (state === "Sleeping" ? 0 : 1),
        "Tail follows sleeping pose",
      );
      for (const mesh of Object.values(meshes.animal)) {
        check(
          mesh.instanceMatrix.array
            .subarray(0, 16 * mesh.count)
            .every(Number.isFinite),
          "Finite close-up transforms",
        );
      }
      check(JSON.stringify(a) === before, "No mutation from rendering");
    }
  }
}

const mouse = world.addAnimal("grazer", undefined, "mouse");
const crowd = Array.from({ length: 500 }, (_, i) => ({
  ...mouse,
  id: i + 1,
  x: i * 0.003,
  z: 0,
  altitude: 0,
  age: 100,
}));
const far = { ...mouse, id: 999, x: 70, z: 10 };
view.update(camera, focus, 120, crowd, 500);
draw([...crowd, far]);
check(
  meshes.animal.coat.count === CLOSE_ANIMALS &&
    meshes.ids.get(meshes.animal.coat)?.includes(500),
  "Budget includes selected mouse",
);
check(
  !visible(999) && crowd.every((a) => visible(a.id)),
  "Only distant offscreen animal culled",
);
check(
  view.needsUpdate(camera, new THREE.Vector3(20, 1, 0), 120),
  "Pan invalidates cached view",
);
check(!view.needsUpdate(camera, focus, 120), "Still camera reuses view");
const parts = () =>
  Object.values(meshes.animal).reduce((count, mesh) => count + mesh.count, 0);
const zoomed = parts();
view.update(camera, focus, 6, crowd, 500);
draw(crowd);
check(
  parts() < zoomed * 0.5 &&
    meshes.animal.coat.count === 0 &&
    !meshes.animal.coat.visible,
  "Overview omits expensive parts",
);
check(
  view.needsUpdate(camera, focus, 10),
  "Zoom changes geometry while paused",
);
for (const species of ["snake", "crab", "turtle"] as const) {
  const a = world.addAnimal(SPECIES[species].kind, undefined, species);
  a.state = "Exploring";
  draw([a]);
  const outlineCount = parts();
  check(visible(a.id), "Overview models still support picking");
  meshes.update([a], [], 1, a.id, undefined, [], [], [], undefined, view);
  check(parts() > outlineCount, "Selected animals keep their animated parts");
}
view.update(camera, focus, 120, crowd, 500);
draw(crowd);
const colour = new THREE.Color();
meshes.animal.coat.getColorAt(0, colour);
check(
  meshes.animal.coat.visible && colour.getHex() !== 0,
  "Zooming back in restores coloured close-ups",
);
const turtle = world.addAnimal("grazer", undefined, "turtle");
Object.assign(turtle, { x: 0, z: 0, altitude: 0, age: 0, id: 501 });
check(
  visualLifeStage(turtle) === "Hatchling",
  "The youngest turtles are hatchlings",
);
for (const age of [
  0,
  maturityAge(turtle) * 0.26,
  maturityAge(turtle) * 0.64,
  maturityAge(turtle),
  lifespan(turtle) * 0.98,
]) {
  turtle.age = age;
  for (const state of [
    "Exploring",
    "Sleeping",
    "Drinking",
    "Eating",
  ] as const) {
    turtle.state = state;
    const before = JSON.stringify(turtle);
    for (const depth of [0, 0.5]) {
      meshes.update(
        [turtle],
        [],
        2,
        0,
        undefined,
        [],
        [],
        [],
        () => depth,
        "gallery",
      );
      check(
        meshes.animal.shell.count === 1 && visible(turtle.id),
        "Turtle shell is pickable",
      );
      for (const mesh of Object.values(meshes.animal))
        check(
          mesh.instanceMatrix.array
            .subarray(0, 16 * mesh.count)
            .every(Number.isFinite),
          "Finite turtle transforms",
        );
    }
    check(
      JSON.stringify(turtle) === before,
      "Turtle preview does not change the simulation",
    );
  }
}
const mixed = [...crowd, turtle];
view.update(camera, focus, 120, mixed, turtle.id);
draw(mixed);
check(
  meshes.animal.shell.count === 1 &&
    meshes.animal.coat.count === CLOSE_ANIMALS - 1,
  "Selected turtle shares the mammal budget",
);
console.log(
  "Mammal and turtle growth, pose, picking and crowded detail budget passed",
);
