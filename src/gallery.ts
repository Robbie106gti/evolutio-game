import { plantLabels, plantPreview } from "./plant-gallery.ts";
import * as THREE from "three";
import { visualLifeStage } from "./appearance.ts";
import { NurseryModels } from "./nursery-models.ts";
import { maturityAge, lifespan, laysEggs } from "./biology.ts";
import { World } from "./sim.ts";
import { OrganismMeshes } from "./meshes.ts";
import { SPECIES, PLANT_PROFILES } from "./species.ts";
import { terrainHeight } from "./terrain.ts";
import type { Animal, Plant, PlantKind, Species } from "./model.ts";

const plumage = document.querySelector<HTMLSelectElement>("#plumage")!;
const rotate = document.querySelector<HTMLInputElement>("#rotate")!;
const select = document.querySelector<HTMLSelectElement>("#species")!,
  scrub = document.querySelector<HTMLInputElement>("#timeline input")!,
  age = document.querySelector<HTMLSelectElement>("#age")!,
  pose = document.querySelector<HTMLSelectElement>("#pose")!,
  canvas = document.querySelector("canvas")!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color("#e0e8dc");
scene.add(new THREE.HemisphereLight(0xfff6e0, 0x759281, 1.8));
const sun = new THREE.DirectionalLight(0xfff3d8, 2);
sun.position.set(4, 8, 6);
scene.add(sun);
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(64, 32),
  new THREE.ShadowMaterial({ opacity: 0.13 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = terrainHeight(0, 0) - 0.015;
ground.receiveShadow = true;
scene.add(ground);
// Stop fallen branches showing through the transparent shadow catcher.
const floor = new THREE.Mesh(
  ground.geometry,
  new THREE.MeshBasicMaterial({ colorWrite: false }),
);
floor.rotation.copy(ground.rotation);
floor.position.y = ground.position.y - 0.002;
floor.renderOrder = -1;
scene.add(floor);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6 });
sun.shadow.bias = -0.0005;
renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.OrthographicCamera(-4, 4, 2, -2, 0.1, 100);
const nursery = new NurseryModels(scene, true);
const meshes = new OrganismMeshes(scene),
  world = new World(88);
const animals = new Map<Species, Animal>(),
  plants = new Map<string, Plant>();
function group(label: string) {
  const el = document.createElement("optgroup");
  el.label = label;
  select.append(el);
  return el;
}
const fauna = group("Animals"),
  flora = group("Plants");
for (const species of Object.keys(SPECIES) as Species[]) {
  const a = world.addAnimal(SPECIES[species].kind, undefined, species);
  Object.assign(a, { angle: 0.18, age: 120, x: 0, z: 0, altitude: 0 });
  Object.assign(a.genes, { size: 1.1, length: 1.1, markings: 0.85 });
  animals.set(species, a);
  fauna.append(new Option(SPECIES[species].label, species));
}
for (const kind of Object.keys(PLANT_PROFILES) as PlantKind[])
  for (const [i, profile] of PLANT_PROFILES[kind].entries()) {
    const p = {
      ...world.plants[0],
      kind,
      variety: i,
      x: 0,
      z: 0,
      age: 120,
      health: 100,
      energy: profile.capacity,
      defense: 0.38,
      growth: 0.77,
      droughtTolerance: 0.51,
      floodTolerance: 0.28,
      expression: {
        ...world.plants[0].expression,
        droughtTolerance: 0,
        floodTolerance: 0,
      },
    } as Plant;
    const key = kind + i;
    plants.set(key, p);
    flora.append(new Option(profile.label, key));
  }
const snake = animals.get("snake")!,
  sleeper = { ...snake, id: snake.id + 100000, state: "Sleeping" as const };
let time = 0,
  last = 0,
  paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
const button = document.querySelector<HTMLButtonElement>("#pause")!;
function updateButton() {
  button.textContent = paused ? "Play" : "Pause";
}
button.onclick = () => {
  paused = !paused;
  updateButton();
};
updateButton();
let stages: Animal[] = [];
let eggIntervals = 0;
const stageButtons = document.getElementById("stages")!;
function stageLabel(a: Animal, t: number) {
  if (t < eggIntervals) {
    if (eggIntervals === 2 && t >= (a.species === "fly" ? 0.3 : 0.2))
      return a.species === "frog" ? "Tadpole" : "Larva";
    return a.species === "frog" ? "Spawn" : "Egg";
  }
  if (
    (a.species === "fly" || a.species === "mosquito") &&
    a.age < maturityAge(a)
  )
    return "Young adult";
  return visualLifeStage(a);
}
let preview: Animal | undefined;
// Give each growth interval equal slider space, including incubation.
function previewAge() {
  if (plants.has(select.value)) {
    age.selectedIndex = 1 + Math.round(scrub.valueAsNumber / 100);
    caption();
    return;
  }
  if (!stages.length) return;
  const t = scrub.valueAsNumber / 100;
  const i = Math.min(stages.length - 2, Math.floor(t));
  preview = {
    ...stages[0],
    age: THREE.MathUtils.lerp(stages[i].age, stages[i + 1].age, t - i),
  };
  age.value = stageLabel(preview, t);
  caption();
}
let dirty = true;
rotate.oninput = () => {
  dirty = true;
};
new ResizeObserver(() => {
  dirty = true;
}).observe(canvas);
function caption() {
  const hasStages = stages.length > 0 || plants.has(select.value);
  const all = hasStages && age.selectedIndex === 0;
  document.getElementById("timeline")!.hidden = !hasStages;
  scrub.setAttribute("aria-valuetext", age.value);
  stageButtons.hidden = !all;
  const description = document.querySelector("figcaption")!;
  description.hidden = !!all;
  description.textContent =
    select.value === "featured"
      ? "Slithering snake　 ·　 Sleeping snake　 ·　 Crawling bug"
      : select.selectedOptions[0].text + (hasStages ? " · " + age.value : "");
  dirty = true;
}
function options() {
  time = 0;
  const featured = select.value === "featured";
  const plant = plants.get(select.value);
  document.getElementById("pose-label")!.hidden = featured;
  const specimen = animals.get(select.value as Species);
  stages = [];
  const turtle = specimen?.species === "turtle";
  const species = specimen?.species;
  document.getElementById("plumage-label")!.hidden = species !== "bird";
  document.getElementById("rotate-label")!.hidden = featured;
  eggIntervals =
    species && laysEggs(species)
      ? species === "frog" || species === "fly" || species === "mosquito"
        ? 2
        : 1
      : 0;
  if (specimen) {
    const maturity = maturityAge(specimen),
      life = lifespan(specimen);
    stages = [
      0,
      eggIntervals === 2 ? 0 : maturity * 0.24,
      maturity * (species === "frog" ? 0.36 : 0.64),
      life * 0.42,
      life * 0.98,
    ].map((age, i) => ({
      ...specimen,
      id: specimen.id + 10000 * i,
      age,
      angle: 0.53,
    }));
  }
  if (plant || specimen) {
    const labels = plant ? plantLabels(plant) : stages.map(stageLabel);
    const previous =
      labels.length === age.options.length - 1 ? age.selectedIndex : 0;
    age.options.length = 1;
    scrub.max = String((labels.length - 1) * 100);
    stageButtons.replaceChildren();
    stageButtons.style.gridTemplateColumns =
      "repeat(" + labels.length + ", minmax(0,1fr))";
    labels.forEach((label, i) => {
      age.add(new Option(label));
      const stage = document.createElement("button");
      stage.textContent = label;
      stage.onclick = () => {
        age.selectedIndex = i + 1;
        age.dispatchEvent(new Event("change"));
        age.focus();
      };
      stageButtons.append(stage);
    });
    age.selectedIndex = previous;
    document.getElementById("last-stage")!.textContent =
      labels[labels.length - 1];
    document.getElementById("first-stage")!.textContent = age.options[1].text;
  }
  preview = stages[age.selectedIndex - 1];
  scrub.valueAsNumber = Math.max(0, age.selectedIndex - 1) * 100;
  document.getElementById("age-label")!.hidden = featured;
  renderer.shadowMap.enabled = ground.visible = !featured;
  floor.visible = !!plant;
  const tree = plant?.kind === "tree";
  const span = tree ? 26 : plant ? 6 : 9;
  sun.position.set(4, 8, 6).multiplyScalar(tree ? 2.8 : 1);
  Object.assign(sun.shadow.camera, {
    left: -span,
    right: span,
    top: span * 0.7,
    bottom: -span * 0.7,
    far: 80,
  });
  sun.shadow.camera.updateProjectionMatrix();
  pose.replaceChildren();
  for (const s of plant
    ? ["Stage preview", "Life cycle", "Withering"]
    : turtle || species === "crocodile"
      ? ["Walking", "Swimming", "Sleeping", "Eating", "Drinking"]
      : species === "frog"
        ? ["Resting", "Hopping", "Swimming", "Sleeping", "Eating"]
        : species === "fish"
          ? ["Swimming", "Sleeping", "Eating"]
          : species === "bird" || species === "fly" || species === "mosquito"
            ? ["Resting", "Exploring", "Flying", "Sleeping", "Eating"]
            : species && SPECIES[species].family !== "mammal"
              ? ["Exploring", "Sleeping", "Eating"]
              : stages.length
                ? [
                    "Exploring",
                    "Sleeping",
                    "Eating",
                    "Drinking",
                    "Stalking",
                    "Sprinting",
                    "Digging",
                  ]
                : ["Exploring", "Sleeping", "Eating"])
    pose.add(new Option(s, s));
  caption();
}
scrub.oninput = () => {
  if (plants.has(select.value)) pose.selectedIndex = 0;
  previewAge();
};
age.onchange = () => {
  if (plants.has(select.value)) pose.selectedIndex = 0;
  scrub.valueAsNumber = Math.max(0, age.selectedIndex - 1) * 100;
  preview = stages[age.selectedIndex - 1];
  caption();
};
pose.onchange = () => {
  time = 0;
  caption();
};
plumage.onchange = () => {
  dirty = true;
};
select.onchange = options;
const requested = new URLSearchParams(location.search).get("species");
if (requested && (animals.has(requested as Species) || plants.has(requested)))
  select.value = requested;
options();
function frame(now: number) {
  requestAnimationFrame(frame);
  if (!dirty && (paused || now - last < 1000 / 30 - 0.1)) return;
  dirty = false;
  if (!paused) time += Math.min(0.05, (now - last) / 1000);
  last = now;
  const featured = select.value === "featured",
    plant = plants.get(select.value);
  const cycle = pose.value === "Life cycle";
  const wilt = pose.value === "Withering";
  if (plant && (cycle || wilt)) {
    const t = cycle
      ? Math.min(5, (time % 18) / 3.3)
      : 2 + Math.min(1, (time % 8) / 7);
    scrub.valueAsNumber = 100 * t;
    const index = wilt ? (t < 2.5 ? 3 : 4) : Math.round(t) + 1;
    if (age.selectedIndex !== index) {
      age.selectedIndex = index;
      caption();
    }
  }
  const all = (!!plant || stages.length > 0) && age.selectedIndex === 0;
  const swimming = pose.value === "Swimming";
  const flying = pose.value === "Flying";
  const travelling =
    swimming || flying || pose.value === "Walking" || pose.value === "Hopping";
  const scale = stages.length ? SPECIES[stages[0].species].size : 1;
  const list = stages.length
    ? all
      ? stages
      : [preview!]
    : featured
      ? [snake, sleeper, animals.get("bug")!]
      : plant
        ? []
        : [animals.get(select.value as Species)!];
  const active: Animal[] = [];
  nursery.begin();
  for (const [i, a] of list.entries()) {
    if (stages.length) a.angle = (rotate.valueAsNumber * Math.PI) / 180;
    if (a.species === "bird")
      a.birdDiet = plumage.value === "raptor" ? "raptor" : "insectivore";
    a.x = all
      ? [-4.6, -2.3, 0, 2.3, 4.6][i] *
        scale *
        (select.value === "crocodile" ? 1.39 : 1)
      : featured
        ? (i - 1) * 2.45
        : 0;
    a.z = 0;
    const t = all ? i : scrub.valueAsNumber / 100;
    if (stages.length && t < eggIntervals) {
      nursery.draw(
        i,
        a,
        t / eggIntervals,
        a.x,
        terrainHeight(0, 0) + scale * 0.24,
        0,
        scale * 0.88,
        time,
        false,
        true,
      );
      continue;
    }
    active.push(a);
    a.distance =
      featured || travelling || pose.value === "Exploring"
        ? time * 0.8
        : pose.value === "Sprinting"
          ? time * 1.95
          : pose.value === "Stalking"
            ? time * 0.37
            : 0;
    if (stages.length) a.altitude = flying ? 0.82 : 0;
    else a.age = 120 + time;
    a.state = featured
      ? i === 1
        ? "Sleeping"
        : "Exploring"
      : swimming && a.species === "frog"
        ? "Crossing river"
        : travelling
          ? "Exploring"
          : (pose.value as Animal["state"]);
  }
  nursery.finish();
  const rotation = (rotate.valueAsNumber * Math.PI) / 180;
  const flora = plant
    ? plantPreview(plant, all, scrub.valueAsNumber / 100, rotation, wilt)
    : undefined;
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (width === 0 || height === 0) return;
  const ratio = renderer.getPixelRatio();
  if (
    canvas.width !== Math.floor(width * ratio) ||
    canvas.height !== Math.floor(height * ratio)
  )
    renderer.setSize(width, height, false);
  const turtle = select.value === "turtle";
  const croc = select.value === "crocodile";
  const low = [
    "snake",
    "fish",
    "frog",
    "bug",
    "ant",
    "spider",
    "fly",
    "crab",
    "mosquito",
  ].includes(select.value);
  const winged = select.value === "fly" || select.value === "mosquito";
  const frameHeight = croc
    ? 1.15
    : select.value === "snake"
      ? 0.926
      : flying && !winged
        ? 1.85
        : winged
          ? 1.04
          : swimming
            ? 0.81
            : turtle || low
              ? 0.78
              : 0.99;
  const half = flora
    ? Math.max(flora.halfWidth, (width / height) * flora.halfHeight)
    : stages.length
      ? scale *
        Math.max(
          all ? (croc ? 8.4 : 6) : croc ? 2.43 : turtle ? 1.28 : 1.65,
          (width / height) * frameHeight,
        )
      : Math.max(4.35, (width / height) * 1.2);
  camera.left = -half;
  camera.right = half;
  camera.top = (half * height) / width;
  camera.bottom = -camera.top;
  const y =
    terrainHeight(0, 0) +
    (flora
      ? flora.center
      : stages.length
        ? (flying ? 0.82 : 0) +
          (winged ? 0.56 : turtle || low || croc ? 0.38 : 0.59) * scale
        : 0.35);
  if (plant?.kind === "tree") camera.position.set(0, y + 8, 25);
  else camera.position.set(0, y + (turtle ? 3.6 : stages.length ? 2.25 : 4), 7);
  camera.lookAt(0, y, 0);
  camera.updateProjectionMatrix();
  meshes.update(
    active,
    flora?.plants ?? [],
    time,
    plant?.id,
    undefined,
    flora?.remains ?? [],
    [],
    [],
    swimming ? () => 0.5 : undefined,
    "gallery",
    rotation,
  );
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
