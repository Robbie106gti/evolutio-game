import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { performance } from "node:perf_hooks";
import { World, SPECIES, PLANTS, canReproduce, lifeStage } from "../src/sim.ts";
import { decodeSave, encodeSave } from "../src/save.ts";

const DAY_SECONDS = 180;
const STAGES = ["Baby", "Juvenile", "Adult", "Elder"];
const INSECTS = ["bug", "mosquito", "fly", "ant"];
const MODELED_MOUSE_PREDATORS = [
  "cat",
  "fox",
  "wolf",
  "snake",
  "bird",
  "spider",
  "scorpion",
];
const PLANT_GRAZERS = ["mouse", "turtle", "bug", "ant"];

function usage(message) {
  if (message) console.error(`Error: ${message}\n`);
  console.error(`Usage:
  npm run study:mouse-food -- --seeds 42,123,7823 --seconds 1800

Options:
  --seeds LIST       Comma-separated fresh sandbox seeds (default: 42,123,7823)
  --seconds N        Maximum simulated seconds per matched pair (default: 1800)
  --dt N             Simulation step size (default: 0.1)
  --sample-every N   Sample interval in simulated seconds (default: 60)
  --output PATH      JSON output path (default: OS temp directory)
  --no-early-stop    Do not stop a pair after a mouse boom and collapse
  --help             Show this help
`);
  process.exit(message ? 2 : 0);
}

function parseArgs(argv) {
  const values = Object.create(null);
  const flags = new Set();
  const valueOptions = new Set([
    "--seeds",
    "--seconds",
    "--dt",
    "--sample-every",
    "--output",
  ]);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help") usage();
    if (arg === "--no-early-stop") {
      flags.add(arg);
      continue;
    }
    if (!valueOptions.has(arg)) usage(`Unknown option ${arg}`);
    if (Object.hasOwn(values, arg)) usage(`Duplicate option ${arg}`);
    const value = argv[++i];
    if (value === undefined || value.startsWith("--"))
      usage(`${arg} needs a value`);
    values[arg] = value;
  }
  const number = (name, fallback) => {
    const value = values[name] === undefined ? fallback : Number(values[name]);
    if (!Number.isFinite(value) || value <= 0)
      usage(`${name} must be a positive finite number`);
    return value;
  };
  const seedItems = (values["--seeds"] ?? "42,123,7823").split(",");
  if (seedItems.some((seed) => !seed.trim()))
    usage("--seeds cannot contain empty items");
  const seeds = seedItems.map(Number);
  if (
    !seeds.length ||
    seeds.some((seed) => !Number.isInteger(seed) || seed < 0)
  )
    usage("--seeds must contain non-negative integers");
  return {
    seeds: [...new Set(seeds)],
    seconds: number("--seconds", DAY_SECONDS * 10),
    dt: number("--dt", 0.1),
    sampleEvery: number("--sample-every", 60),
    output: values["--output"] && resolve(values["--output"]),
    earlyStop: !flags.has("--no-early-stop"),
  };
}

const rounded = (value) => Number(value.toFixed(6));
const sum = (items, value) =>
  rounded(items.reduce((total, item) => total + value(item), 0));
const mean = (items, value) =>
  items.length ? rounded(sum(items, value) / items.length) : null;
const countBy = (items, keys, key) =>
  Object.fromEntries(
    keys.map((name) => [
      name,
      items.filter((item) => key(item) === name).length,
    ]),
  );
const numeric = (value = {}) =>
  Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, amount]) => [key, rounded(amount)]),
  );
const difference = (before = {}, after = {}) =>
  Object.fromEntries(
    [...new Set([...Object.keys(before), ...Object.keys(after)])]
      .sort()
      .map((key) => [key, rounded((after[key] ?? 0) - (before[key] ?? 0))]),
  );

function populationSnapshot(world) {
  const species = Object.keys(SPECIES);
  return countBy(world.animals, species, (animal) => animal.species);
}

function mouseSnapshot(world) {
  const mice = world.animals.filter((animal) => animal.species === "mouse");
  return {
    population: mice.length,
    stages: countBy(mice, STAGES, lifeStage),
    reproductivelyEligible: mice.filter(canReproduce).length,
    age: {
      mean: mean(mice, (mouse) => mouse.age),
      minimum: mice.length
        ? rounded(
            mice.reduce((age, mouse) => Math.min(age, mouse.age), Infinity),
          )
        : null,
      maximum: mice.length
        ? rounded(
            mice.reduce((age, mouse) => Math.max(age, mouse.age), -Infinity),
          )
        : null,
    },
    energyMean: mean(mice, (mouse) => mouse.energy),
    hydrationMean: mean(mice, (mouse) => mouse.hydration),
    infected: mice.filter((mouse) => mouse.infection > 0).length,
    dietTotals: numeric(world.foodTotals.mouse),
  };
}

function plantSnapshot(world) {
  const kinds = Object.keys(PLANTS);
  return {
    count: world.plants.length,
    byKind: countBy(world.plants, kinds, (plant) => plant.kind),
    biomass: sum(world.plants, (plant) => plant.energy),
    capacity: sum(world.plants, (plant) => PLANTS[plant.kind].capacity),
    seedCrop: sum(world.plants, (plant) => plant.seedFood ?? 0),
    liquidCrop: sum(world.plants, (plant) => plant.liquidFood ?? 0),
    reserves: sum(world.plants, (plant) => plant.reserves ?? 0),
    depletion: sum(world.plants, (plant) => plant.depletion ?? 0),
    healthMean: mean(world.plants, (plant) => plant.health),
    infected: world.plants.filter((plant) => plant.infection > 0).length,
    seedBank: world.seedBank.length,
    deaths: { ...world.plantDeaths },
  };
}

function snapshot(world) {
  const populations = populationSnapshot(world);
  return {
    time: rounded(world.time),
    animals: world.animals.length,
    mouse: mouseSnapshot(world),
    plants: plantSnapshot(world),
    populations,
    guilds: {
      insects: Object.fromEntries(
        INSECTS.map((name) => [name, populations[name]]),
      ),
      modeledMousePredators: Object.fromEntries(
        MODELED_MOUSE_PREDATORS.map((name) => [name, populations[name]]),
      ),
      plantGrazers: Object.fromEntries(
        PLANT_GRAZERS.map((name) => [name, populations[name]]),
      ),
    },
    predatorMouseIntake: Object.fromEntries(
      MODELED_MOUSE_PREDATORS.map((name) => [
        name,
        rounded(world.foodTotals[name]?.mouse ?? 0),
      ]),
    ),
  };
}

function createTracker(world) {
  return {
    previousAnimals: new Map(
      world.animals.map((animal) => [animal.id, animal]),
    ),
    animalDeaths: {},
    mouseDeathsByCause: {},
    mouseDeathsByStage: {},
    plantDeathsByKind: Object.fromEntries(
      Object.keys(PLANTS).map((kind) => [kind, 0]),
    ),
    previousPlants: new Map(world.plants.map((plant) => [plant.id, plant])),
  };
}

function trackStep(world, tracker) {
  const animals = new Map(world.animals.map((animal) => [animal.id, animal]));
  for (const animal of tracker.previousAnimals.values()) {
    if (animals.has(animal.id)) continue;
    const species = (tracker.animalDeaths[animal.species] ??= {});
    const cause = animal.deathCause ?? "unknown";
    species[cause] = (species[cause] ?? 0) + 1;
    if (animal.species === "mouse") {
      tracker.mouseDeathsByCause[cause] =
        (tracker.mouseDeathsByCause[cause] ?? 0) + 1;
      const stage = lifeStage(animal);
      tracker.mouseDeathsByStage[stage] =
        (tracker.mouseDeathsByStage[stage] ?? 0) + 1;
    }
  }
  tracker.previousAnimals = animals;
  const plants = new Map(world.plants.map((plant) => [plant.id, plant]));
  for (const plant of tracker.previousPlants.values())
    if (!plants.has(plant.id)) tracker.plantDeathsByKind[plant.kind]++;
  tracker.previousPlants = plants;
}

function assertMeasurementIsPure(world, label) {
  const serializedWorld = () =>
    JSON.stringify(
      JSON.parse(encodeSave({ world, rate: 1, paused: true, selected: 0 }))
        .world,
    );
  const before = serializedWorld();
  snapshot(world);
  const after = serializedWorld();
  if (before !== after)
    throw new Error(`${label}: measurement mutated simulation state`);
}

function treatmentEffect(normal, noFounderMice) {
  const first = normal.final,
    second = noFounderMice.final;
  return {
    normalMinusNoFounderMice: {
      animals: first.animals - second.animals,
      plants: first.plants.count - second.plants.count,
      plantBiomass: rounded(first.plants.biomass - second.plants.biomass),
      seedCrop: rounded(first.plants.seedCrop - second.plants.seedCrop),
      liquidCrop: rounded(first.plants.liquidCrop - second.plants.liquidCrop),
      plantDepletion: rounded(first.plants.depletion - second.plants.depletion),
      populations: difference(second.populations, first.populations),
      insectPopulations: difference(
        second.guilds.insects,
        first.guilds.insects,
      ),
      modeledMousePredators: difference(
        second.guilds.modeledMousePredators,
        first.guilds.modeledMousePredators,
      ),
    },
    interpretation:
      "Removing founders changes both mouse consumption and the wider food web: predators lose mouse prey, competitors and insects change, and the seeded random streams diverge after treatment. This is a whole-ecosystem treatment effect, not a direct-consumption-only estimate.",
  };
}

function runPair(seed, options) {
  const initial = new World(seed, undefined, true);
  const raw = encodeSave({
    world: initial,
    rate: 1,
    paused: true,
    selected: 0,
  });
  const normal = decodeSave(raw).world;
  const noFounderMice = decodeSave(raw).world;
  noFounderMice.animals = noFounderMice.animals.filter(
    (animal) => animal.species !== "mouse",
  );
  const worlds = { normal, noFounderMice };
  const trackers = Object.fromEntries(
    Object.entries(worlds).map(([name, world]) => [name, createTracker(world)]),
  );
  for (const [name, world] of Object.entries(worlds))
    assertMeasurementIsPure(world, `${seed}/${name}/initial`);
  const initialSnapshots = Object.fromEntries(
    Object.entries(worlds).map(([name, world]) => [name, snapshot(world)]),
  );
  const history = [
    {
      elapsed: 0,
      normal: initialSnapshots.normal,
      noFounderMice: initialSnapshots.noFounderMice,
    },
  ];
  const ticks = Math.ceil(options.seconds / options.dt);
  const sampleTicks = Math.max(1, Math.round(options.sampleEvery / options.dt));
  let peakMice = normal.animals.filter(
    (animal) => animal.species === "mouse",
  ).length;
  let peakAt = 0;
  let stopReason = "maximum duration";
  let elapsed = 0;
  const started = performance.now();
  for (let tick = 0; tick < ticks; tick++) {
    const dt = Math.min(options.dt, options.seconds - tick * options.dt);
    // Alternate order to avoid consistently favoring one condition in shared-load timings.
    const order =
      tick % 2 ? ["noFounderMice", "normal"] : ["normal", "noFounderMice"];
    for (const name of order) {
      worlds[name].step(dt);
      trackStep(worlds[name], trackers[name]);
    }
    elapsed += dt;
    const mice = worlds.normal.animals.filter(
      (animal) => animal.species === "mouse",
    ).length;
    if (mice > peakMice) {
      peakMice = mice;
      peakAt = elapsed;
    }
    const collapsed =
      peakMice >= 100 && elapsed >= DAY_SECONDS * 2 && mice <= peakMice * 0.5;
    if (
      (tick + 1) % sampleTicks === 0 ||
      (options.earlyStop && collapsed) ||
      tick + 1 === ticks
    )
      history.push({
        elapsed: rounded(elapsed),
        normal: snapshot(normal),
        noFounderMice: snapshot(noFounderMice),
      });
    if (options.earlyStop && collapsed) {
      stopReason = "mouse boom followed by at least 50% collapse";
      break;
    }
  }
  for (const [name, world] of Object.entries(worlds))
    assertMeasurementIsPure(world, `${seed}/${name}/final`);
  const conditions = Object.fromEntries(
    Object.entries(worlds).map(([name, world]) => {
      const final = snapshot(world);
      const tracker = trackers[name];
      return [
        name,
        {
          initial: initialSnapshots[name],
          final,
          mouseDietConsumed: difference(
            initialSnapshots[name].mouse.dietTotals,
            final.mouse.dietTotals,
          ),
          animalDeaths: tracker.animalDeaths,
          mouseDeathsByCause: tracker.mouseDeathsByCause,
          mouseDeathsByStage: tracker.mouseDeathsByStage,
          plantDeathsByKind: tracker.plantDeathsByKind,
          plantDeathsByCause: difference(
            initialSnapshots[name].plants.deaths,
            final.plants.deaths,
          ),
        },
      ];
    }),
  );
  return {
    seed,
    simulatedSeconds: rounded(elapsed),
    days: rounded(elapsed / DAY_SECONDS),
    stopReason,
    peakMice,
    peakAt: rounded(peakAt),
    runtimeSeconds: rounded((performance.now() - started) / 1000),
    measurementPurityVerified: true,
    conditions,
    treatmentEffect: treatmentEffect(
      conditions.normal,
      conditions.noFounderMice,
    ),
    history,
  };
}

const options = parseArgs(process.argv.slice(2));
const studyStarted = performance.now();
const trials = [];
for (const seed of options.seeds) {
  console.error(`Starting matched mouse-food study for seed ${seed}`);
  const trial = runPair(seed, options);
  trials.push(trial);
  const effect = trial.treatmentEffect.normalMinusNoFounderMice;
  console.error(
    `Seed ${seed}: ${trial.simulatedSeconds}s (${trial.days} days) in ${trial.runtimeSeconds}s wall; mice peak ${trial.peakMice} at ${trial.peakAt}s, final ${trial.conditions.normal.final.mouse.population}; seed crop effect ${effect.seedCrop}`,
  );
}
const result = {
  schemaVersion: 1,
  configuration: {
    seeds: options.seeds,
    maximumSeconds: options.seconds,
    dt: options.dt,
    sampleEvery: options.sampleEvery,
    earlyStop: options.earlyStop,
    daySeconds: DAY_SECONDS,
    naturalReproduction: true,
    treatment:
      "Remove every founder mouse immediately after cloning the common initial world; do not create deaths or carcasses.",
  },
  limitations: [
    "The control is an ecosystem intervention: it removes prey from predators as well as mouse demand for seeds and other foods.",
    "Both conditions start from identical serialized state, but removing animals changes later random-number consumption, so trajectories are matched by seed rather than common random numbers.",
    "Plant death causes are world-level counters; deaths by plant kind are tracked separately and cannot be causally joined per plant.",
  ],
  runtimeSeconds: rounded((performance.now() - studyStarted) / 1000),
  trials,
};
let output = options.output;
if (!output) {
  const directory = join(
    tmpdir(),
    `evolutio-mouse-food-${Date.now()}-${process.pid}`,
  );
  mkdirSync(directory, { recursive: true });
  output = join(directory, "study.json");
} else mkdirSync(resolve(output, ".."), { recursive: true });
writeFileSync(output, JSON.stringify(result, null, 2) + "\n");
console.log(output);
