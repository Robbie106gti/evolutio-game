import type { World } from "./sim.ts";
import type { Species } from "./model.ts";
import { SPECIES, DEATH_LABELS } from "./species.ts";

const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function investigation(w: World, id: number, filter?: Species) {
  const species = filter ?? w.animals.find(a => a.id === id)?.species ?? "mouse";
  const alive = w.animals.filter(a => a.species === species);
  const dead = w.deceased.filter(a => a.species === species).reverse();
  const eggs = w.eggs.filter(e => e.embryo.species === species).length;
  const animals = [...alive, ...dead];
  const a = animals.find(a => a.id === id) ?? alive[0] ?? dead[0];
  const lastMeal = a?.recentMeals?.at(-1);
  const causes = new Map<string, number>();
  for (const animal of dead) {
    const cause = DEATH_LABELS[animal.deathCause ?? "unknown"];
    causes.set(cause, (causes.get(cause) ?? 0) + 1);
  }
  const speciesOptions = (Object.keys(SPECIES) as Species[]).map(s =>
    `<option value="${s}" ${s === species ? "selected" : ""}>${SPECIES[s].label}</option>`).join("");
  const animalOptions = animals.map(b =>
    `<option value="${b.id}" ${b.id === a?.id ? "selected" : ""}>#${b.id} · G${b.generation} · ${b.diedAt != null || b.energy <= 0 ? "deceased" : "living"}</option>`).join("");
  const since = (age: number) => `${Math.max(0, Math.round((a?.age ?? 0) - age))}s earlier`;
  return `<div class="evo-columns"><section><label>Species <select id="survival-species">${speciesOptions}</select></label>
    <h3>${SPECIES[species].label} survival</h3><p>${alive.length} living · ${eggs} unhatched eggs · ${dead.length} retained deaths</p>
    <h4>Recorded causes of death</h4>${[...causes].sort((a,b)=>b[1]-a[1]).map(([cause,count])=>`<p><button data-survival-death="${dead.find(b => DEATH_LABELS[b.deathCause ?? "unknown"] === cause)!.id}">${cause} · ${count} →</button></p>`).join("") || "<p>No retained deaths.</p>"}
    </section><section>${a ? `<label>Individual <select id="survival-animal">${animalOptions}</select></label>
    <h3>${SPECIES[species].label} #${a.id}</h3><p>Age ${Math.round(a.age)}s · ${a.deathCause ? DEATH_LABELS[a.deathCause] : escape(a.state)}${a.killedBy ? ` · predator #${a.killedBy}` : ""}</p>
    <button data-evo-family="${a.id}">Family tree &amp; inherited changes →</button>
    ${a.deathCause === "starvation" && lastMeal ? `<p>Energy ran out ${Math.round(a.age - lastMeal.age)}s after the last recorded meal of ${escape(lastMeal.food)} (+${lastMeal.energy.toFixed(1)}).</p>` : ""}
    <h4>Last meals</h4>${a.recentMeals?.length ? [...a.recentMeals].reverse().map(m=>`<p>${escape(m.food)} · +${m.energy.toFixed(1)} energy · ${since(m.age)}</p>`).join("") : "<p>No individual meals recorded.</p>"}
    <h4>Recent behaviour</h4>${a.recentActions?.length ? [...a.recentActions].reverse().map(e=>`<p>${escape(e.state)} · ${Math.round(e.energy)} energy · ${since(e.age)}${e.threat ? ` · sensed threat #${Number(e.threat)}` : ""}${e.target ? ` · sensed target #${Number(e.target)}` : ""}</p>`).join("") : "<p>No behaviour samples recorded.</p>"}
    <small>Times are relative to this animal’s current age or age at death. Up to four meals and four behaviour changes are retained. Behaviour samples come from detailed simulation.</small>` : "<p>No individual records retained for this species.</p>"}</section></div>`;
}
