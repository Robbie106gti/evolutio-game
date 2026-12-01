# Ant deliveries and worm recovery

Across three fresh sandboxes and one established island, this comparison reuses the starting states from the [adult frog and queen ant replays](frog-foraging-and-queen-returns.md). Each replay uses natural reproduction and 18,000 ordinary simulation ticks. The established save started with no living ants or viable ant brood.

## Why fresh islands ran short of frog food

On fresh island 42, the previous build went from 18 to 203 frogs in 270 simulated seconds. Of the 97 shallow soil cells occupied by frogs at that point, 75 had little exposed worm stock (0.02 or less). At the end of day two that rose to 79 of 82 occupied cells. The island-wide exposed stock fell from 144 to 33.8 over two days. The pond edge had plenty of food initially, but the early cohort grew faster than the feeding patches could recover. The buried reserve remains unavailable to foragers.

The revised build triples the worm recruitment coefficient in moist soil. Recruitment still consumes finite litter and depends on the existing worm population. Dry soil and soil without litter receive no boost. At the end of day two, island 42 had 88 low-stock patches out of the 95 occupied by frogs. Faster recruitment still left most active feeding patches depleted.

| Fresh island | Adult worm energy per frog-second, previous → revised | Adult starvation deaths per 1,000 frog-seconds, previous → revised | Day-ten frogs, previous → revised |
| --- | ---: | ---: | ---: |
| 42 | 0.131 → 0.160 | 4.75 → 3.31 | 0 → 0 |
| 123 | 0.132 → 0.130 | 4.22 → 3.75 | 0 → 50 |
| 7823 | 0.132 → 0.167 | 4.08 → 3.66 | 0 → 0 |

On island 123, 138 frogs born during the revised replay later produced hatchlings. There were 33 viable frog embryos on day nine and none at the day-ten census. This island kept a breeding population through the trial, with worm intake per adult about the same as before. On islands 42 and 7823, the last frogs disappeared by day six even with better worm intake.

The established save regressed from 94 frogs and 73 viable embryos at day ten to one frog and no brood. Adult worm intake rose from 0.083 to 0.204 energy per frog-second and adult starvation fell from 6.50 to 5.06 deaths per 1,000 frog-seconds. The island still had fewer hatchlings (795 → 536), and snakes killed more frogs (22 → 49). Both runs ended with five living species. These paired outcomes show a trade-off across starting islands. One replay per start cannot isolate why each later breeding or predation event changed.

## What changed for ants

A worker carrying food can keep heading home during an alarm if the hill is dry and the route leads away from the predator or passes clear of it. Its cover search scores the live predator’s position when available. On succession, the colony favors an eligible female already inside the laying radius and otherwise picks the closest eligible female. A queen can eat from the nursery reserve while she is inside, so a small delivery can help keep her alive even below the normal worker reserve threshold.

| Fresh island | Delivery trips, previous → revised | Energy delivered, previous → revised | Loaded workers killed by predators, previous → revised | Hatchlings, previous → revised |
| --- | ---: | ---: | ---: | ---: |
| 42 | 112 → 127 | 366 → 401 | 21 → 10 | 29 → 35 |
| 123 | 96 → 89 | 348 → 318 | 22 → 17 | 43 → 32 |
| 7823 | 30 → 172 | 95 → 538 | 18 → 23 | 23 → 42 |

Across the fresh islands, deliveries brought back 55% more energy and seven island-born ants went on to produce hatchlings, up from three. The three colonies still lost their last workers and viable brood by the day-two census. Predators killed 109 of the 127 ants that died. On island 7823, frogs killed 21 ants and birds killed 20 despite the increase in food deliveries. This comparison changes the food web as well as ant behaviour, so differences in colony results include changes in encounters with predators.

## Reproducing the comparison

The previous gameplay was `0dca426`. The ant changes are in `a34b458` and worm recovery is in `2f4801f`. Run the command with seeds 42, 123 and 7823. For the fourth run replace `--seed 42` with `--save path/to/island.blob` and use the same packed save as in the previous study.

```sh
node scripts/equilibrium-diagnostics.mjs --seed 42 --days 10 --foraging --progress --output fresh-42.json
```
