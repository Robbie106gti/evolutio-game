import { World } from "./sim.ts";
import { coveredReturnWaypoint } from "./ant-trails.ts";
import { landAt } from "./terrain.ts";
import { encodeSave, decodeSave } from "./save.ts";
import { homeSites, homeInspector } from "./home-inspector.ts";

for (const source of ["dead plants", "carrion"] as const) {
  const w = new World(52);
  w.animals = []; w.dens = []; w.plants = []; w.eggs = [];
  w.naturalReproduction = true;
  const ants = [0, 1].map(i => {
    const a = w.addAnimal("grazer", undefined, "ant");
    Object.assign(a, { x: -30 + i * 0.25, z: 25, energy: 72, cooldown: 100 });
    return a;
  });
  Object.assign(w.dens.find(d => d.pantry)!, { x: -30, z: 25 });
  for (let i = 0; i < 60; i++) w.step(0.1);
  const hill = w.dens.find(d => d.pantry);
  if (!hill || hill.progress < 1 || ants.some(a => a.home !== hill.id)) throw Error("Workers failed to build a shared hill");
  const remains = { id: w.nextId++, x: hill.x + 2, z: hill.z, size: 1, decay: 0 };
  if (source === "carrion") w.carcasses.push(remains);
  else w.plantRemains.push({ ...remains, kind: "tree", variety: 0 });
  let carried = false;
  for (let i = 0; i < 450 && !hill.pantry![source]; i++) {
    w.step(0.1);
    if (ants.some(a => a.antLoad?.food === source)) carried = true;
  }
  if (!carried || !hill.pantry![source]) throw Error("No worker delivered " + source);
  const save = decodeSave(encodeSave({world:w,rate:1,paused:true,selected:0})).world;
  const site = homeSites(save).find(s => s.site === hill.id)!;
  if (!homeInspector(save, site).includes("Ant hill") ||
      save.dens.find(d => d.id === hill.id)?.pantry?.[source] !== hill.pantry![source]) throw Error("Hill or pantry lost on reload");
  const stored = hill.pantry![source];
  w.carcasses = []; w.plantRemains = [];
  Object.assign(ants[0], { x: hill.x, z: hill.z, energy: 40 });
  delete ants[0].antLoad;
  w.step(0.1);
  if (hill.pantry![source] >= stored || !(w.foodTotals.ant?.[source]! > 0)) throw Error("Shared meal was not consumed");
}
console.log("Ant workers build, carry both foods, share the pantry and retain the hill on reload");

const colony = new World(52);
colony.animals = []; colony.dens = [];
const workers = Array.from({length: 24}, (_, i) => {
  const ant = colony.addAnimal("grazer", undefined, "ant");
  Object.assign(ant, { age: 20, energy: 80, sex: i % 2 ? "male" : "female", x: -30, z: 25 });
  return ant;
});
const original = colony.dens.find(d => d.pantry)!;
Object.assign(original, { progress: 1, x: -30, z: 25 });
colony.time = 29.95;
colony.step(0.1);
const daughter = colony.dens.find(d => d.pantry && d !== original);
if (!daughter || workers.filter(a => a.home === daughter.id).length !== 6 ||
    workers.filter(a => a.home === original.id).length !== 18 || daughter.progress !== 0)
  throw Error("A mature colony should send six existing ants to build a separate hill");
for (let i = 0; i < 450 && daughter.progress < 1; i++) colony.step(0.1);
if (daughter.progress < 1) throw Error("Dispersing workers failed to reach and finish the daughter hill");

const brood = new World(52);
brood.animals = []; brood.eggs = []; brood.dens = []; brood.plants = [];
brood.naturalReproduction = true;
const pair = ["female", "male"].map(sex => {
  const ant = brood.addAnimal("grazer", undefined, "ant");
  Object.assign(ant, { x: -30, z: 25, sex, age: 24, cooldown: 0, energy: 75 });
  return ant;
});
const nest = brood.dens.find(d => d.pantry)!;
Object.assign(nest, { x: -30, z: 25, progress: 1 });
brood.time = 0.95;
brood.step(0.1);
if (nest.queen !== pair[0].id || brood.eggsLaid) throw Error("An empty pantry must not fund a queen clutch");
pair[1].antLoad = { food: "carrion", energy: 20 };
for (let i = 0; i < 20 && !brood.eggsLaid; i++) brood.step(0.1);
if (!brood.eggsLaid || nest.pantry!.carrion >= 20 ||
    !brood.eggs.some(e => e.embryo.parent === nest.queen && e.buried && e.embryo.home === nest.id))
  throw Error("A delivered meal must pay for a queen brood inside its hill");
const reload = decodeSave(encodeSave({world:brood,paused:true,selected:0,rate:1})).world;
if (reload.dens.find(d=>d.id===nest.id)?.queen !== nest.queen) throw Error("Queen lost on reload");
const queen = pair[0];
Object.assign(queen, { cooldown: 0, energy: 75 });
Object.assign(nest.pantry!, { carrion: 1.5, "dead plants": 0, crop: 0 });
const laid = brood.eggsLaid;
brood.time = Math.floor(brood.time) + 0.95;
brood.step(0.1);
if (brood.eggsLaid !== laid + 3 || nest.pantry!.carrion !== 0)
  throw Error("A small colony can spend its limited pantry on a small brood");

for (let i = 0; i < 6; i++) {
  const worker = brood.addAnimal("grazer", undefined, "ant");
  Object.assign(worker, { age: 24, energy: 75, cooldown: 100 });
}
Object.assign(queen, { cooldown: 0, energy: 75 });
Object.assign(nest.pantry!, { carrion: 50, "dead plants": 0, crop: 0 });
const previousBroods = brood.eggsLaid;
brood.time = Math.floor(brood.time) + 0.95;
brood.step(0.1);
if (brood.eggsLaid - previousBroods !== 39 || Math.abs(nest.pantry!.carrion - (30.5 - brood.eggs.filter(e => e.buried && e.embryo.home === nest.id).length * 0.002)) > 1e-8)
  throw Error("An established colony can fund a larger brood and pays for each egg");

const { gatherAntCrop, antTripValue } = await import("./food-energy.ts");
const foodWorld = new World(14);
const forager = foodWorld.addAnimal("grazer", undefined, "ant");
for (const [kind, variety, source] of [
  ["grass", 2, "nectar"], ["bush", 1, "fruit juice"], ["tree", 0, "sap"],
] as const) {
  const p = foodWorld.addPlant(undefined, -20, 20, kind, variety)!;
  Object.assign(p, { age: 200, health: 90, liquidFood: 1, seedFood: 2 });
  const liquid = gatherAntCrop(p, forager, {});
  const seeds = gatherAntCrop(p, forager, {});
  if (liquid.source !== source || liquid.energy !== 5 || p.liquidFood !== 0 ||
      seeds.source !== kind + " seeds" || seeds.energy <= 0 || p.seedFood !== 0)
    throw Error("Ant cargo must come from finite plant stores");
}

const introductions = new World(52);
introductions.animals = [];
introductions.dens = [];
const initialAnt = introductions.addAnimal("grazer", undefined, "ant");
const unsafeHill = introductions.dens.find(d => d.id === initialAnt.home)!;
const scorpion = introductions.addAnimal("hunter", undefined, "scorpion");
Object.assign(scorpion, { x: unsafeHill.x, z: unsafeHill.z });
const newcomers = Array.from({length: 50}, () => introductions.addAnimal("grazer", undefined, "ant"));
const used = new Set(newcomers.map(a => a.home));
if (used.size < 3 || used.has(unsafeHill.id) || used.has(0) ||
    introductions.dens.some(d => used.has(d.id) && Math.hypot(d.x-scorpion.x, d.z-scorpion.z) < 6))
  throw Error("New ants should form several groups away from a scorpion at an existing hill");

Object.assign(queen, { energy: 28, cooldown: 0 });
Object.assign(nest.pantry!, { carrion: 2, "dead plants": 0, crop: 0 });
const beforeHungryBrood = brood.eggsLaid;
brood.time = Math.floor(brood.time) + 0.95;
brood.step(0.1);
if (brood.eggsLaid !== beforeHungryBrood || nest.pantry!.carrion <= 0)
  throw Error("A hungry queen keeps the last delivery available to feed the colony");


const sparse = foodWorld.addPlant(undefined, -25, 22, "tree", 0)!;
Object.assign(sparse, { age: 200, health: 90, liquidFood: 0.06, seedFood: 0 });
const stocked = { ...sparse, seedFood: 4 };
if (antTripValue(stocked, forager, 5) <= antTripValue(sparse, forager, 1))
  throw Error("Scouts should prefer a nearby seed crop over a trace of sap");
if (antTripValue(stocked, forager, 12) >= antTripValue(stocked, forager, 3))
  throw Error("An equally stocked plant with a longer return trip should score lower");
const packed = gatherAntCrop(stocked, forager, {});
if (packed.source !== "tree seeds" || packed.energy !== 5.6 || stocked.seedFood !== 0 || stocked.liquidFood !== 0.06)
  throw Error("A worker packs finite seeds and leaves the trace of sap on the plant");
const dangerWorld = new World(52);
dangerWorld.animals = []; dangerWorld.dens = []; dangerWorld.plants = [];
const dangerAnt = dangerWorld.addAnimal("grazer", undefined, "ant");
const dangerHill = dangerWorld.dens.find(d => d.pantry)!;
Object.assign(dangerHill, { x: -30, z: 25, progress: 1 });
Object.assign(dangerAnt, { home: dangerHill.id, x: -30, z: 25, age: 30, energy: 80 });
const dangerFood = dangerWorld.addPlant(undefined, -32, 25, "grass")!;
const dangerPredator = dangerWorld.addAnimal("hunter", undefined, "snake");
Object.assign(dangerPredator, { x: -31, z: 25, age: 30, energy: 80 });
dangerHill.antDanger = { x: -31, z: 25, until: dangerWorld.time + 10, predator: dangerPredator.id };
dangerAnt.antLoad = { food: "crop", energy: 2, source: dangerFood.id, points: [{ x: -31, z: 25 }] };
dangerWorld.step(0.1);
if (dangerHill.antTrail) throw Error("Ants must not re-advertise a witnessed danger route");
const savedAlarm = decodeSave(encodeSave({ world: dangerWorld, paused: true, rate: 1, selected: 0 }))
  .world.dens.find(d => d.id === dangerHill.id)?.antDanger;
if (savedAlarm?.predator !== dangerPredator.id || savedAlarm.until !== dangerHill.antDanger.until)
  throw Error("A still-active alarm must retain the predator and expiration on reload");
dangerHill.antDanger.until = dangerWorld.time - 1;
dangerAnt.antLoad = { food: "crop", energy: 2, source: dangerFood.id, points: [{ x: -31, z: 25 }] };
dangerWorld.step(0.1);
if (!dangerHill.antTrail) throw Error("Expired ant danger must allow a route to recover");
const dangerSave = decodeSave(encodeSave({ world: dangerWorld, paused: true, rate: 1, selected: 0 })).world;
if (dangerSave.dens.find(d => d.id === dangerHill.id)?.antDanger)
  throw Error("Expired ant danger should not persist after a save round-trip");
const origin = { x: 0, z: 0 }, destination = { x: 10, z: 0 };
const coverAlongBank = (p: { x: number; z: number }) => p.z > 0.4 ? 0.8 : 0;
const detour = coveredReturnWaypoint(origin, destination, coverAlongBank, () => 0);
if (detour.z <= 0 || Math.hypot(detour.x - destination.x, detour.z) >= 10)
  throw Error("A carrier takes the sheltered bank while making progress toward home");
if (coveredReturnWaypoint(origin, destination, coverAlongBank, (_x, z) => z > 0.1 ? 0.3 : 0) !== destination ||
    coveredReturnWaypoint(origin, destination, () => 0, () => 0) !== destination)
  throw Error("A barren route or submerged cover must leave the carrier on the direct dry path");
const safer = coveredReturnWaypoint(origin, destination, coverAlongBank, () => 0, detour);
if (Math.hypot(safer.x-detour.x, safer.z-detour.z) < 2)
  throw Error("A carrier avoids the recent attack site when a safer route exists");

const routeWorld = new World(52);
routeWorld.animals = []; routeWorld.dens = []; routeWorld.eggs = []; routeWorld.plants = [];
const carrier = routeWorld.addAnimal("grazer", undefined, "ant");
const routeHill = routeWorld.dens.find(h => h.pantry)!;
Object.assign(routeHill, { x: -24, z: 25, progress: 1 });
// A lone mature female would be appointed queen and take the direct route.
Object.assign(carrier, { x: -30, z: 25, home: routeHill.id, age: 30, angle: 0, sex: "male",
  energy: 84, hydration: 100, cooldown: 100, antLoad: { food: "crop", energy: 4, points: [] } });
routeWorld.addPlant(undefined, -28, 26.5, "tree", 0);
carrier.antLoad!.source = routeWorld.plants[0].id;
carrier.genes.weights.fill(0);
carrier.genes.preferredMoisture = landAt(routeWorld.weather.land, carrier.x, carrier.z).moisture;
let passedTree = false;
for (let tick = 0; tick < 150 && carrier.antLoad; tick++) {
  routeWorld.step(0.1);
  if (carrier.antLoad && routeHill.antTrail)
    throw Error("An ant must reach the hill before advertising its food trail");
  if (carrier.z > 25.5) passedTree = true;
}
if (!passedTree || carrier.antLoad || routeHill.pantry?.crop !== 4 || !routeHill.antTrail)
  throw Error("A laden worker should pass under the tree and deposit the entire load at its hill");

for (const worker of brood.animals.filter(ant => ant.species === "ant")) {
  Object.assign(worker, { energy: 28, x: nest.x, z: nest.z, age: 24 });
}
Object.assign(queen, { cooldown: 0, energy: 28 });
Object.assign(nest.pantry!, { carrion: 8, "dead plants": 0, crop: 0 });
const beforeRationedBrood = brood.eggsLaid;
brood.time = Math.floor(brood.time) + 0.95;
brood.step(0.1);
if (brood.eggsLaid !== beforeRationedBrood + 4 || nest.pantry!.carrion <= 0)
  throw Error("A hungry colony with eight stored energy can fund four eggs and retain adult food");

const returningQueenWorld = new World(52);
returningQueenWorld.animals = []; returningQueenWorld.dens = []; returningQueenWorld.eggs = [];
returningQueenWorld.naturalReproduction = true;
const returningQueen = returningQueenWorld.addAnimal("grazer", undefined, "ant");
const returningWorker = returningQueenWorld.addAnimal("grazer", undefined, "ant");
const returningHill = returningQueenWorld.dens.find(d => d.pantry)!;
Object.assign(returningHill, { progress: 1, x: -30, z: 25, queen: returningQueen.id });
Object.assign(returningQueen, { home: returningHill.id, x: -29.05, z: 25, angle: Math.PI, hydration: 100, age: 30, energy: 75, sex: "female", cooldown: 0 });
Object.assign(returningWorker, { home: returningHill.id, x: -30, z: 25, age: 30, energy: 75, sex: "male", cooldown: 0 });
Object.assign(returningHill.pantry!, { carrion: 40, "dead plants": 0, crop: 0 });
const nearbyFrog = returningQueenWorld.addAnimal("hunter", undefined, "frog");
Object.assign(nearbyFrog, { x: -25, z: 25, energy: 95, restTimer: 100 });
returningHill.antDanger = { x: -28, z: 25, until: 100, predator: nearbyFrog.id };
Object.assign(returningQueen, { sensedThreat: nearbyFrog.id, nextSenseAt: 1000,
  antLoad: { food: "crop", energy: 3 } });
for (let i = 0; i < 100 && !returningQueenWorld.eggsLaid; i++) returningQueenWorld.step(0.1);
if (!returningQueenWorld.eggsLaidBySpecies.ant || returningQueen.antLoad || Math.hypot(returningQueen.x - returningHill.x, returningQueen.z - returningHill.z) > 0.85)
  throw Error("An offset mature queen should return inside the laying radius and lay");

Object.assign(returningQueen, { x: -25.5, z: 25, angle: Math.PI, sensedThreat: nearbyFrog.id });
Object.assign(nearbyFrog, { x: -29, z: 29 });
returningHill.antDanger = { x: -27, z: 26, until: 100, predator: nearbyFrog.id };
returningQueenWorld.step(0.1);
if (returningQueen.state !== "Returning home" || returningQueen.x >= -25.5)
  throw Error("A distant alarm off a dry return path should send the queen home");

Object.assign(returningWorker, { x: -30, z: 25, sex: "female", energy: 40, hydration: 100 });
delete returningHill.queen;
returningQueenWorld.time = Math.floor(returningQueenWorld.time) + 0.95;
returningQueenWorld.step(0.1);
if (returningHill.queen !== returningWorker.id)
  throw Error("The colony should appoint the eligible female already inside its hill");

Object.assign(returningQueen, { antLoad: { food: "crop", energy: 3 } });
returningQueenWorld.step(0.1);
if (String(returningQueen.state) !== "Carrying food to hill")
  throw Error("A worker should keep its cargo moving home when the predator is clear of its return path");
