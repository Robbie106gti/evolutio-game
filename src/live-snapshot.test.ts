import { World } from "./sim.ts";
import { applyLiveUpdate, LivePublisher } from "./live-snapshot.ts";
import { decodeSave, encodeSave } from "./save.ts";

const view = new World(42);
const simulation = Object.assign(new World(42), structuredClone(view));
const publisher = new LivePublisher();
publisher.capture(simulation, 0, 0);
for (let batch = 0; batch < 3; batch++) {
  simulation.step(0.1);
  if (batch === 0) simulation.animals[0].nextBloodMealAge = 321;
  if (batch === 1) {
    delete simulation.animals[0].nextBloodMealAge;
    simulation.animals.reverse();
    simulation.addAnimal("grazer", undefined, "mouse");
  }
  applyLiveUpdate(view, structuredClone(publisher.capture(simulation, 1, 0)));
  // Property insertion order can differ when a field disappears and returns.
  const canonical = (value: unknown): string => JSON.stringify(value, (_, v) =>
    v instanceof Map ? [...v] : v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
  if (canonical(view) !== canonical(simulation)) throw new Error("Live snapshot diverged");
}
decodeSave(encodeSave({ world: view, rate: 1, paused: false, selected: 0 }));
console.log("Worker snapshots preserve state, order, optional fields and save compatibility");
