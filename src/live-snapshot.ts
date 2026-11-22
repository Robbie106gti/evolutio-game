import type { World } from "./sim.ts";
import type { LevelDefinition } from "./levels.ts";

export type LiveRequest =
  | { type: "start"; state: World; level: Readonly<LevelDefinition> }
  | { type: "step"; ticks: number };

type Row = Record<string, unknown>;
type Table = { ids: number[]; changes: [number, Row, string[]][] };
export interface LiveUpdate {
  fields: Row;
  tables: Record<string, Table>;
  ticks: number;
  simulationMs: number;
}
const tables = ["animals", "plants", "eggs", "deceased", "family"] as const;
const rowId = (row: Row) => Number(row.id ?? (row.embryo as Row).id);
function rows(state: World, key: typeof tables[number]): Row[] {
  return (key === "family" ? state.evolution.family : state[key]) as unknown as Row[];
}
function signature(value: unknown) {
  return value !== null && typeof value === "object" ? JSON.stringify(value) : value;
}

// Only the worker compares snapshots. Stable genomes, embryos and family records
// stay on the UI thread across batches. IDs preserve ordering through births and deaths.
export class LivePublisher {
  private previous = new Map<string, Map<number, Row>>();
  private fields: Row = {};
  capture(world: World, ticks: number, simulationMs: number): LiveUpdate {
    const update: LiveUpdate = { fields: {}, tables: {}, ticks, simulationMs };
    const { family: _family, ...archive } = world.evolution;
    for (const [key, value] of Object.entries({ ...world, evolution: archive })) {
      if ((tables as readonly string[]).includes(key)) continue;
      if (key === "brainActivity") {
        update.fields[key] = value;
        continue;
      }
      const sig = signature(value);
      if (this.fields[key] !== sig) update.fields[key] = value;
      this.fields[key] = sig;
    }
    for (const key of tables) {
      const previous = this.previous.get(key) ?? new Map<number, Row>();
      const next = new Map<number, Row>();
      const table: Table = { ids: [], changes: [] };
      for (const row of rows(world, key)) {
        const id = rowId(row);
        const old = previous.get(id);
        const signatures = old ?? {};
        const changes: Row = {};
        const removed = Object.keys(signatures).filter(k => !(k in row));
        for (const k of removed) delete signatures[k];
        let changed = !old || removed.length > 0;
        for (const k in row) {
          const sig = signature(row[k]);
          if (!(k in signatures) || sig !== signatures[k]) {
            changes[k] = row[k];
            signatures[k] = sig;
            changed = true;
          }
        }
        if (changed) table.changes.push([id, changes, removed]);
        table.ids.push(id);
        next.set(id, signatures);
      }
      this.previous.set(key, next);
      update.tables[key] = table;
    }
    return update;
  }
}

export function applyLiveUpdate(world: World, message: LiveUpdate) {
  const family = world.evolution.family;
  Object.assign(world, message.fields);
  world.evolution = { ...world.evolution, family };
  for (const key of tables) {
    const table = message.tables[key];
    const current = rows(world, key);
    const byId = new Map(current.map(row => [rowId(row), row]));
    for (const [id, fields, removed] of table.changes) {
      const row = byId.get(id) ?? {};
      Object.assign(row, fields);
      for (const field of removed) delete row[field];
      byId.set(id, row);
    }
    const ordered = table.ids.map(id => byId.get(id)!);
    if (key === "family") Object.assign(world.evolution, { family: ordered });
    else Object.assign(world, { [key]: ordered });
  }
}
