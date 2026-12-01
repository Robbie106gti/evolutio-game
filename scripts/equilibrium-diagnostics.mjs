import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { performance } from "node:perf_hooks";
import { World, SPECIES, canReproduce, lifeStage } from "../src/sim.ts";
import { DAY_LENGTH } from "../src/ecology.ts";
import { decodeSave } from "../src/save.ts";
import { unpackSave } from "../src/save-codec.ts";
import { observeForaging } from "./foraging-diagnostics.mjs";

const PREFIX = "evolutio.z1:";
const STAGES = ["Baby", "Juvenile", "Adult", "Elder"];

function usage(message) {
  if (message) console.error(`Error: ${message}\n`);
  console.error(`Usage:
  npm run diagnose:equilibrium -- --seed 7823 --species mouse,ant --seconds 600
  npm run diagnose:equilibrium -- --save path/to/island.blob --species fox,wolf --seconds 60

Options:
  --seed N             Start a fresh sandbox with natural mating (default: 7823)
  --save PATH          Load a packed, embedded-packed, or JSON island save
  --species LIST       Comma-separated species names (default: every known species)
  --seconds N          Simulated seconds to run (default: 60)
  --days N             Simulated days to run in place of seconds
  --dt N               Simulation step in seconds (default: 0.1)
  --sample-every N     History interval in simulated seconds (default: seconds / 10)
  --progress           Print population at each history sample during the run
  --foraging           Track ant deliveries and queens, froglet meals and adult frogs' worm intake
  --froglet-follow N   Observe each emerged froglet for N seconds (default: 60)
  --froglet-limit N    Maximum detailed froglet records (default: 1000)
  --output PATH        JSON output path (default: a new directory under the OS temp dir)
  --allow-non-natural  Diagnose a save even when natural mating is disabled
  --help               Show this help
`);
  process.exit(message ? 2 : 0);
}

function parseArgs(argv) {
  const values = Object.create(null);
  const flags = new Set();
  const valueOptions = new Set([
    "--seed",
    "--save",
    "--species",
    "--seconds",
    "--days",
    "--dt",
    "--sample-every",
    "--froglet-follow",
    "--froglet-limit",
    "--output",
  ]);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help") usage();
    if (
      arg === "--allow-non-natural" ||
      arg === "--progress" ||
      arg === "--foraging"
    ) {
      flags.add(arg);
      continue;
    }
    if (!arg.startsWith("--")) usage(`Unexpected argument ${arg}`);
    if (!valueOptions.has(arg)) usage(`Unknown option ${arg}`);
    if (Object.hasOwn(values, arg)) usage(`Duplicate option ${arg}`);
    const value = argv[++i];
    if (value === undefined || value.startsWith("--"))
      usage(`${arg} needs a value`);
    values[arg] = value;
  }
  if (values["--seed"] && values["--save"])
    usage("Choose either --seed or --save, not both");
  const number = (name, fallback, minimum, inclusive = false) => {
    const result = values[name] === undefined ? fallback : Number(values[name]);
    if (
      !Number.isFinite(result) ||
      (inclusive ? result < minimum : result <= minimum)
    )
      usage(
        `${name} must be a finite number ${inclusive ? ">=" : ">"} ${minimum}`,
      );
    return result;
  };
  if (values["--days"] && values["--seconds"])
    usage("Choose either --days or --seconds");
  const seconds = values["--days"]
    ? number("--days", 0, 0, true) * DAY_LENGTH
    : number("--seconds", 60, 0, true);
  const species = (values["--species"] ?? Object.keys(SPECIES).join(","))
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const unknown = species.filter((item) => !Object.hasOwn(SPECIES, item));
  if (!species.length) usage("--species must name at least one species");
  if (unknown.length) usage(`Unknown species: ${unknown.join(", ")}`);
  return {
    seed: number("--seed", 7823, 0, true),
    save: values["--save"],
    species: [...new Set(species)],
    seconds,
    dt: number("--dt", 0.1, 0),
    sampleEvery: number("--sample-every", Math.max(1, seconds / 10 || 1), 0),
    output: values["--output"],
    progress: flags.has("--progress"),
    foraging: flags.has("--foraging"),
    frogletFollow: number("--froglet-follow", 60, 0),
    frogletLimit: number("--froglet-limit", 1000, 0),
    allowNonNatural: flags.has("--allow-non-natural"),
  };
}

function packedText(buffer) {
  const text = buffer.toString("utf8").trim();
  if (text.startsWith("{") || text.startsWith(PREFIX)) return text;
  const start = buffer.indexOf(Buffer.from(PREFIX));
  if (start < 0)
    throw new Error("Save is neither JSON nor an evolutio.z1 packed save");
  const tail = buffer.subarray(start).toString("ascii");
  const match = tail.match(/^evolutio\.z1:[A-Za-z0-9+/=]+/);
  if (!match)
    throw new Error("Found a packed-save marker but no packed payload");
  return match[0];
}

function loadWorld(options) {
  if (!options.save)
    return {
      world: new World(options.seed, undefined, true),
      source: { type: "seed", seed: options.seed },
    };
  const path = resolve(options.save);
  const world = decodeSave(unpackSave(packedText(readFileSync(path)))).world;
  return { world, source: { type: "save", path, file: basename(path) } };
}

const rounded = (value) => Number(value.toFixed(6));
const numericObject = (value = {}) =>
  Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, amount]) => [key, rounded(amount)]),
  );
const counts = (items) => Object.fromEntries(items.map((item) => [item, 0]));

function speciesSnapshot(world, names) {
  return Object.fromEntries(
    names.map((name) => {
      const animals = world.animals.filter((animal) => animal.species === name);
      const stages = counts(STAGES);
      for (const animal of animals) stages[lifeStage(animal)]++;
      const breeders = animals.filter(canReproduce);
      const generation = (group, fn) =>
        group.length
          ? group.reduce(
              (value, animal) => fn(value, animal.generation),
              group[0].generation,
            )
          : null;
      return [
        name,
        {
          population: animals.length,
          viableBrood: world.eggs.filter(
            (egg) =>
              egg.health > 0 &&
              egg.age < egg.duration &&
              egg.embryo.species === name,
          ).length,
          stages,
          reproductivelyEligible: breeders.length,
          generation: {
            minimum: generation(animals, Math.min),
            maximum: generation(animals, Math.max),
            eligibleMinimum: generation(breeders, Math.min),
            eligibleMaximum: generation(breeders, Math.max),
          },
          food: numericObject(world.foodTotals[name]),
        },
      ];
    }),
  );
}

function habitatSnapshot(world) {
  const land = world.weather.land ?? [];
  const total = (items, key) =>
    rounded(items.reduce((sum, item) => sum + (item[key] ?? 0), 0));
  const availableTotal = (items, key) =>
    items.some((item) => item?.[key] !== undefined) ? total(items, key) : null;
  const pantryDens = world.dens.filter((den) => den.pantry);
  const animalIds = new Set(world.animals.map((animal) => animal.id));
  return {
    ponds: {
      count: world.ponds.length,
      water: total(world.ponds, "water"),
      food: total(world.ponds, "food"),
      algae: availableTotal(world.ponds, "algae"),
    },
    land: land.length
      ? {
          cells: land.length,
          litter: total(land, "litter"),
          fungus: total(land, "fungus"),
          worms: total(land, "worms"),
          nutrients: total(land, "nutrients"),
          surfaceWater: total(land, "surfaceWater"),
        }
      : null,
    remains: {
      plantRemains: world.plantRemains.length,
      carcasses: world.carcasses.length,
      seedBank: world.seedBank.length,
    },
    antColonies: {
      available: pantryDens.length > 0,
      pantryDens: pantryDens.length,
      assignedQueens: pantryDens.filter((den) => den.queen !== undefined)
        .length,
      livingAssignedQueens: pantryDens.filter(
        (den) => den.queen !== undefined && animalIds.has(den.queen),
      ).length,
      pantry: {
        crop: availableTotal(
          pantryDens.map((den) => den.pantry),
          "crop",
        ),
        carrion: total(
          pantryDens.map((den) => den.pantry),
          "carrion",
        ),
        deadPlants: total(
          pantryDens.map((den) => den.pantry),
          "dead plants",
        ),
      },
    },
  };
}

function snapshot(world, names) {
  return {
    simulatedTime: rounded(world.time),
    animals: world.animals.length,
    plants: world.plants.length,
    eggs: world.eggs.length,
    highestGeneration: world.highestGeneration,
    species: speciesSnapshot(world, names),
    habitat: habitatSnapshot(world),
  };
}

function difference(before = {}, after = {}, missingIsZero = false) {
  return Object.fromEntries(
    [...new Set([...Object.keys(before), ...Object.keys(after)])]
      .sort()
      .map((key) => {
        const first = missingIsZero ? (before[key] ?? 0) : before[key];
        const last = missingIsZero ? (after[key] ?? 0) : after[key];
        return [
          key,
          typeof first === "number" && typeof last === "number"
            ? rounded(last - first)
            : null,
        ];
      }),
  );
}

function reportDelta(baseline, final, names, lifecycle) {
  return {
    simulatedSeconds: rounded(final.simulatedTime - baseline.simulatedTime),
    animals: final.animals - baseline.animals,
    plants: final.plants - baseline.plants,
    eggs: final.eggs - baseline.eggs,
    species: Object.fromEntries(
      names.map((name) => [
        name,
        {
          population:
            final.species[name].population - baseline.species[name].population,
          stages: difference(
            baseline.species[name].stages,
            final.species[name].stages,
            true,
          ),
          foodConsumed: difference(
            baseline.species[name].food,
            final.species[name].food,
            true,
          ),
          lifecycle: lifecycle[name],
        },
      ]),
    ),
    habitat: {
      ponds: difference(baseline.habitat.ponds, final.habitat.ponds),
      land:
        baseline.habitat.land && final.habitat.land
          ? difference(baseline.habitat.land, final.habitat.land)
          : null,
      antPantry: difference(
        baseline.habitat.antColonies.pantry,
        final.habitat.antColonies.pantry,
      ),
    },
  };
}

const options = parseArgs(process.argv.slice(2));
if (options.save && options.output && existsSync(options.output)) {
  const input = statSync(options.save, { bigint: true });
  const output = statSync(options.output, { bigint: true });
  if (input.dev === output.dev && input.ino === output.ino)
    usage("Choose a report path separate from the input save");
}
const { world, source } = loadWorld(options);
if (!world.naturalReproduction && !options.allowNonNatural)
  usage(
    "This world has natural mating disabled; use a natural save or pass --allow-non-natural to inspect it explicitly",
  );

const baseline = snapshot(world, options.species);
const initialIds = new Set(world.animals.map((animal) => animal.id));
const bornDuringTrialIds = new Set();
const earlyBirths = new Set();
const enteredBreedingAgeIds = new Set();
const trialLaidEggIds = new Set();
const baselineEggsLaid = { ...world.eggsLaidBySpecies };
const lifecycleWork = Object.fromEntries(
  options.species.map((name) => [
    name,
    {
      enteredBreedingAge: {
        count: 0,
        generations: {},
        minimumGeneration: null,
        maximumGeneration: null,
      },
      observedSurvivingEmbryos: 0,
      hatches: 0,
      liveBirths: 0,
      eggLosses: 0,
      deathsByCause: {},
      earlyCohort: { born: 0, reachedBreedingAge: 0 },
      predators: {},
      lastFoodBeforeStarvation: {},
      deathsByStage: {},
      breedingParents: {
        primary: new Set(),
        other: new Set(),
        trialBornPrimary: new Set(),
        trialBornOther: new Set(),
      },
      successfulParents: {
        primary: new Set(),
        other: new Set(),
        trialBornPrimary: new Set(),
        trialBornOther: new Set(),
      },
    },
  ]),
);
const noteParents = (animal, target) => {
  if (animal.parent) {
    target.primary.add(animal.parent);
    if (bornDuringTrialIds.has(animal.parent))
      target.trialBornPrimary.add(animal.parent);
  }
  if (animal.otherParent) {
    target.other.add(animal.otherParent);
    if (bornDuringTrialIds.has(animal.otherParent))
      target.trialBornOther.add(animal.otherParent);
  }
};
const history = [{ elapsed: 0, snapshot: baseline }];
const ticks = Math.ceil(options.seconds / options.dt);
const sampleTicks = Math.max(1, Math.round(options.sampleEvery / options.dt));
const animalsById = () => new Map(world.animals.map((a) => [a.id, a]));
const eggsById = () => new Map(world.eggs.map((e) => [e.embryo.id, e]));
let previousAnimals = animalsById();
let previousEggs = eggsById();
const foraging = options.foraging
  ? observeForaging(world, {
      froglets: {
        followSeconds: options.frogletFollow,
        frogletLimit: Math.floor(options.frogletLimit),
      },
    })
  : undefined;
const started = performance.now();
for (let tick = 0; tick < ticks; tick++) {
  foraging?.beforeStep(previousAnimals);
  world.step(Math.min(options.dt, options.seconds - tick * options.dt));
  const nextAnimals = animalsById();
  foraging?.afterStep(previousEggs, nextAnimals);
  const nextEggs = eggsById();
  for (const animal of world.animals) {
    if (previousAnimals.has(animal.id)) continue;
    bornDuringTrialIds.add(animal.id);
    const item = lifecycleWork[animal.species];
    if (!item) continue;
    if ((tick + 1) * options.dt <= options.seconds / 2) {
      earlyBirths.add(animal.id);
      item.earlyCohort.born++;
    }
    if (previousEggs.has(animal.id)) {
      item.hatches++;
      if (trialLaidEggIds.has(animal.id))
        noteParents(animal, item.successfulParents);
    } else {
      item.liveBirths++;
      noteParents(animal, item.breedingParents);
      noteParents(animal, item.successfulParents);
    }
  }
  for (const egg of world.eggs) {
    if (previousEggs.has(egg.embryo.id)) continue;
    const item = lifecycleWork[egg.embryo.species];
    if (!item) continue;
    item.observedSurvivingEmbryos++;
    trialLaidEggIds.add(egg.embryo.id);
    noteParents(egg.embryo, item.breedingParents);
  }
  for (const animal of previousAnimals.values()) {
    if (nextAnimals.has(animal.id)) continue;
    foraging?.onDeath(animal);
    const item = lifecycleWork[animal.species];
    if (!item) continue;
    const cause = animal.deathCause ?? "unknown";
    item.deathsByCause[cause] = (item.deathsByCause[cause] ?? 0) + 1;
    if (cause === "predation") {
      const predator =
        (
          previousAnimals.get(animal.killedBy) ??
          nextAnimals.get(animal.killedBy)
        )?.species ?? "unidentified";
      item.predators[predator] = (item.predators[predator] ?? 0) + 1;
    }
    if (cause === "starvation") {
      const food = animal.recentMeals?.at(-1)?.food ?? "no recorded meal";
      item.lastFoodBeforeStarvation[food] =
        (item.lastFoodBeforeStarvation[food] ?? 0) + 1;
    }
    const stage = lifeStage(animal);
    item.deathsByStage[stage] = (item.deathsByStage[stage] ?? 0) + 1;
  }
  for (const egg of previousEggs.values()) {
    if (nextEggs.has(egg.embryo.id) || nextAnimals.has(egg.embryo.id)) continue;
    const item = lifecycleWork[egg.embryo.species];
    if (item) item.eggLosses++;
  }
  for (const animal of world.animals) {
    if (
      !initialIds.has(animal.id) &&
      !enteredBreedingAgeIds.has(animal.id) &&
      canReproduce(animal) &&
      lifecycleWork[animal.species]
    ) {
      enteredBreedingAgeIds.add(animal.id);
      if (earlyBirths.has(animal.id))
        lifecycleWork[animal.species].earlyCohort.reachedBreedingAge++;
      const item = lifecycleWork[animal.species].enteredBreedingAge;
      item.count++;
      item.generations[animal.generation] =
        (item.generations[animal.generation] ?? 0) + 1;
      item.minimumGeneration =
        item.minimumGeneration === null
          ? animal.generation
          : Math.min(item.minimumGeneration, animal.generation);
      item.maximumGeneration =
        item.maximumGeneration === null
          ? animal.generation
          : Math.max(item.maximumGeneration, animal.generation);
    }
  }
  previousAnimals = nextAnimals;
  previousEggs = nextEggs;
  if ((tick + 1) % sampleTicks === 0 && tick + 1 < ticks) {
    const elapsed = rounded((tick + 1) * options.dt);
    history.push({ elapsed, snapshot: snapshot(world, options.species) });
    if (options.progress)
      console.log(
        `${elapsed}s · ${world.animals.length} animals · ${world.eggs.length} unhatched`,
      );
  }
}
foraging?.finalize();
const setSummary = (sets) => ({
  primary: sets.primary.size,
  other: sets.other.size,
  distinct: new Set([...sets.primary, ...sets.other]).size,
  trialBornPrimary: sets.trialBornPrimary.size,
  trialBornOther: sets.trialBornOther.size,
  distinctTrialBorn: new Set([...sets.trialBornPrimary, ...sets.trialBornOther])
    .size,
});
const lifecycle = Object.fromEntries(
  options.species.map((name) => {
    const item = lifecycleWork[name];
    return [
      name,
      {
        enteredBreedingAge: item.enteredBreedingAge,
        earlyCohort: item.earlyCohort,
        eggsLaid:
          (world.eggsLaidBySpecies[name] ?? 0) - (baselineEggsLaid[name] ?? 0),
        observedSurvivingEmbryos: item.observedSurvivingEmbryos,
        hatches: item.hatches,
        liveBirths: item.liveBirths,
        observedEmbryoLosses: item.eggLosses,
        deathsByCause: item.deathsByCause,
        predators: item.predators,
        lastFoodBeforeStarvation: item.lastFoodBeforeStarvation,
        deathsByStage: item.deathsByStage,
        breedingParents: setSummary(item.breedingParents),
        successfulParents: setSummary(item.successfulParents),
      },
    ];
  }),
);
const runtimeSeconds = (performance.now() - started) / 1000;
const final = snapshot(world, options.species);
if (options.seconds > 0)
  history.push({ elapsed: options.seconds, snapshot: final });
const result = {
  schemaVersion: 3,
  source,
  configuration: {
    naturalReproduction: world.naturalReproduction,
    species: options.species,
    seconds: options.seconds,
    simulatedDays: rounded(options.seconds / DAY_LENGTH),
    dt: options.dt,
    sampleEvery: options.sampleEvery,
  },
  uncertainty: {
    earlyCohort:
      "Includes free-living young born or hatched during the first half of the trial. Counts those observed reaching breeding age by the end, regardless of subsequent death.",
    stages:
      "Stage counts are exact model-derived point-in-time classifications. They should not be read as stable cohorts from one trial alone.",
    recruitment: `enteredBreedingAge counts a trial-born animal first observed as reproductively eligible. Its transition time is uncertain by at most one step (${options.dt} simulated seconds); animals born and lost between checks cannot enter. breedingParents requires an observed egg or live birth; successfulParents requires an observed live birth or hatch from an egg laid during the trial.`,
  },
  timing: {
    runtimeSeconds: rounded(runtimeSeconds),
    steps: ticks,
    stepsPerWallSecond: runtimeSeconds ? rounded(ticks / runtimeSeconds) : null,
    simulatedSecondsPerWallSecond: runtimeSeconds
      ? rounded(options.seconds / runtimeSeconds)
      : null,
  },
  baseline,
  final,
  delta: reportDelta(baseline, final, options.species, lifecycle),
  foraging: foraging?.results,
  history,
};

let output = options.output && resolve(options.output);
if (!output) {
  const directory = join(
    tmpdir(),
    `evolutio-equilibrium-${Date.now()}-${process.pid}`,
  );
  mkdirSync(directory, { recursive: true });
  output = join(directory, "diagnostics.json");
} else mkdirSync(resolve(output, ".."), { recursive: true });
writeFileSync(output, JSON.stringify(result, null, 2) + "\n");

console.log(
  `Equilibrium diagnostics: ${source.type === "seed" ? `seed ${source.seed}` : source.file}`,
);
console.log(
  `Natural mating: ${world.naturalReproduction}; simulated ${options.seconds}s in ${result.timing.runtimeSeconds}s wall time (${result.timing.stepsPerWallSecond} steps/s)`,
);
for (const name of options.species) {
  const before = baseline.species[name],
    after = final.species[name],
    life = lifecycle[name],
    entered = life.enteredBreedingAge;
  const stages = STAGES.map(
    (stage) =>
      `${stage.toLowerCase()} ${before.stages[stage]}→${after.stages[stage]}`,
  ).join(", ");
  console.log(
    `${name}: population ${before.population}→${after.population}; viable brood ${after.viableBrood}; ${stages}; entered breeding age ${entered.count}${entered.count ? ` (generation ${entered.minimumGeneration}${entered.maximumGeneration === entered.minimumGeneration ? "" : `–${entered.maximumGeneration}`})` : ""}; births ${life.liveBirths}, hatches ${life.hatches}, deaths ${Object.values(life.deathsByCause).reduce((sum, count) => sum + count, 0)}; trial-born breeding parents ${life.breedingParents.distinctTrialBorn}`,
  );
  console.log(
    `  food delta ${JSON.stringify(result.delta.species[name].foodConsumed)}`,
  );
}
console.log(
  `Habitat: algae ${baseline.habitat.ponds.algae ?? "n/a"}→${final.habitat.ponds.algae ?? "n/a"}; litter ${baseline.habitat.land?.litter ?? "n/a"}→${final.habitat.land?.litter ?? "n/a"}`,
);
console.log(
  `Ant colonies: queens ${baseline.habitat.antColonies.livingAssignedQueens}→${final.habitat.antColonies.livingAssignedQueens}; pantry ${JSON.stringify(baseline.habitat.antColonies.pantry)}→${JSON.stringify(final.habitat.antColonies.pantry)}`,
);
console.log(`Raw JSON: ${output}`);
