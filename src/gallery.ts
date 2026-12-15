import * as THREE from "three";
import { visualLifeStage } from "./appearance.ts";
import { maturityAge, lifespan } from "./biology.ts";
import { World } from "./sim.ts";
import { OrganismMeshes } from "./meshes.ts";
import { SPECIES, PLANT_PROFILES } from "./species.ts";
import { terrainHeight } from "./terrain.ts";
import type { Animal, Plant, PlantKind, Species } from "./model.ts";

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
  new THREE.PlaneGeometry(24, 12),
  new THREE.ShadowMaterial({ opacity: 0.13 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = terrainHeight(0, 0) - 0.015;
ground.receiveShadow = true;
scene.add(ground);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6 });
sun.shadow.bias = -0.0005;
renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.OrthographicCamera(-4, 4, 2, -2, 0.1, 100);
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
      energy: 70,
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
let preview: Animal | undefined;
// Give each growth interval equal slider space. The early stages of a
// mammal's life would be nearly impossible to select on a linear scale.
function previewAge() {
  if (!stages.length) return;
  const t = scrub.valueAsNumber / 100;
  const i = Math.min(stages.length - 2, Math.floor(t));
  preview = {
    ...stages[0],
    age: THREE.MathUtils.lerp(stages[i].age, stages[i + 1].age, t - i),
  };
  age.value = visualLifeStage(preview);
  caption();
}
let dirty = true;
new ResizeObserver(() => {
  dirty = true;
}).observe(canvas);
function caption() {
  const all = stages.length && age.selectedIndex === 0;
  document.getElementById("timeline")!.hidden = !stages.length;
  scrub.setAttribute("aria-valuetext", age.value);
  document.querySelector("figcaption")!.textContent =
    select.value === "featured"
      ? "Slithering snake　 ·　 Sleeping snake　 ·　 Crawling bug"
      : select.selectedOptions[0].text +
        (all
          ? "　 ·　 " +
            age.options[1].text +
            " → Baby → Juvenile → Adult → Elder"
          : stages.length
            ? " · " + age.value
            : "");
  dirty = true;
}
function options() {
  time = 0;
  const featured = select.value === "featured";
  document.getElementById("pose-label")!.hidden = featured;
  const specimen = animals.get(select.value as Species);
  stages = [];
  const turtle = specimen?.species === "turtle";
  if (specimen && (turtle || SPECIES[specimen.species].family === "mammal")) {
    const maturity = maturityAge(specimen),
      life = lifespan(specimen);
    stages = [
      0,
      maturity * 0.26,
      maturity * 0.64,
      life * 0.42,
      life * 0.98,
    ].map((age, i) => ({
      ...specimen,
      id: specimen.id + 10000 * i,
      age,
      angle: 0.53,
    }));
    age.options[1].text = visualLifeStage(stages[0]);
    document.getElementById("first-stage")!.textContent = age.options[1].text;
  }
  preview = stages[age.selectedIndex - 1];
  scrub.valueAsNumber = Math.max(0, age.selectedIndex - 1) * 100;
  document.getElementById("age-label")!.hidden = !stages.length;
  renderer.shadowMap.enabled = ground.visible = !!stages.length;
  pose.replaceChildren();
  for (const s of plants.has(select.value)
    ? ["Mature", "Growing", "Old age", "Withering"]
    : turtle
      ? ["Walking", "Swimming", "Sleeping", "Eating", "Drinking"]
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
scrub.oninput = previewAge;
age.onchange = () => {
  scrub.valueAsNumber = Math.max(0, age.selectedIndex - 1) * 100;
  preview = stages[age.selectedIndex - 1];
  caption();
};
pose.onchange = () => {
  time = 0;
  caption();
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
  const all = stages.length > 0 && age.selectedIndex === 0;
  const swimming = pose.value === "Swimming";
  const travelling = swimming || pose.value === "Walking";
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
  for (const [i, a] of list.entries()) {
    a.x = all
      ? [-4.1, -2.47, -0.5, 1.94, 4.62][i] * scale
      : featured
        ? (i - 1) * 2.45
        : 0;
    a.z = 0;
    a.distance =
      featured || travelling || pose.value === "Exploring"
        ? time * 0.8
        : pose.value === "Sprinting"
          ? time * 1.95
          : pose.value === "Stalking"
            ? time * 0.37
            : 0;
    if (stages.length)
      a.altitude = terrainHeight(0, 0) - terrainHeight(a.x, a.z);
    else a.age = 120 + time;
    a.state = featured
      ? i === 1
        ? "Sleeping"
        : "Exploring"
      : travelling
        ? "Exploring"
        : (pose.value as Animal["state"]);
  }
  if (plant) {
    const profile = PLANT_PROFILES[plant.kind][plant.variety];
    const progress = Math.min(1, (time % 14) / 12);
    plant.age =
      pose.value === "Growing"
        ? profile.maturity * (0.05 + 0.92 * ((time % 7) / 7))
        : pose.value === "Old age"
          ? ((0.63 + 0.365 * progress) * profile.lifespan) /
            (0.6 + plant.growth * 0.3)
          : profile.maturity * 2;
    plant.health = pose.value === "Withering" ? 100 - 97 * progress : 100;
  }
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
  const half = stages.length
    ? scale *
      Math.max(
        all ? 6 : turtle ? 1.28 : 1.65,
        (width / height) * (turtle ? 0.77 : 0.99),
      )
    : Math.max(
        featured ? 4.35 : plant?.kind === "tree" ? 3 : 2.2,
        (width / height) * (plant?.kind === "tree" ? 2.8 : 1.2),
      );
  camera.left = -half;
  camera.right = half;
  camera.top = (half * height) / width;
  camera.bottom = -camera.top;
  const y =
    terrainHeight(0, 0) +
    (stages.length
      ? (turtle ? 0.38 : 0.59) * scale
      : plant?.kind === "tree"
        ? 1.7
        : 0.35);
  camera.position.set(0, y + (turtle ? 3.6 : stages.length ? 2.25 : 4), 7);
  camera.lookAt(0, y, 0);
  camera.updateProjectionMatrix();
  meshes.update(
    list,
    plant ? [plant] : [],
    time,
    plant?.id,
    undefined,
    [],
    [],
    [],
    swimming ? () => 0.5 : undefined,
    "gallery",
  );
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
