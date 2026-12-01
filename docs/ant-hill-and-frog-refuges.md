# Ant hill approaches and frog refuges

The previous ten-day trial ended with no ants on any fresh island. On the established island, frog hatches had fallen from 795 to 536 and snake kills of frogs had risen from 22 to 49. This trial uses the same three fresh seeds and the same established save, with 18,000 ordinary ticks per island and natural reproduction.

## What the previous runs showed

The established island recorded fewer frog eggs laid (64,200 → 58,800), fewer embryos entering the tracked population (2,100 → 1,971), and more tracked embryo losses (1,250 → 1,453). Both laying and survival after laying contributed to the hatch decline.

In the instrumented ten-day established replay, predators ate 837 developing frog eggs, including 439 on day one. A further 498 failed at emergence and 118 lost all health while still submerged. These account for all 1,453 tracked losses. Tadpoles have a separate finite food budget. Previously a partially depleted algae patch could provide a fraction of the required ration while blocking access to litter in the same cell.

The established island started with 1,346 snakes and 57 mice. Both earlier runs lost their mice by the day-one census. At day three, the run with more snake kills had 302 snakes and 97 frogs, compared with 296 snakes and 18 frogs in the earlier run. The frog rebound brought more prey into the world while hundreds of snakes were still present. All 49 snake kills from that run had occurred by day four. At the time of the catch, 37 frogs were on ground with a water depth of at most 0.1 units and 43 were already fleeing at the start of the tick.

In the three fresh start traces, 50 of 109 ant kills over the first three days occurred within 3.5 world units of the ant's own hill. Twenty-two of those nearby kills involved ants that were carrying food at the start of the tick. These figures show where ants died. An estimate of the risk per trip would also need the time ants spent in each area.

## Changes tested

When the hill is on alert, a food carrier can receive protection from a nearby adult nestmate within 3.5 units of the hill, up from 2.5. Frogs that detect a snake look for deeper water nearby and away from the predator. Frogs also try slightly more sheltered, deeper pond margins for clutches. Tadpoles can supplement limited algae with finite local litter in shallow water.

## Fresh island results

| Island | Day-ten frogs, previous → revised | Day-ten viable frog brood, previous → revised | Ant hatchlings, previous → revised |
| --- | ---: | ---: | ---: |
| 42 | 0 → 33 | 0 → 37 | 35 → 48 |
| 123 | 50 → 26 | 0 → 86 | 32 → 78 |
| 7823 | 0 → 0 | 0 → 0 | 42 → 45 |

No fresh colony had workers or viable brood from the day-three census onward. Counts of loaded workers killed near the hill fell from 22 to 15 across the three maps. Counts of ant kills of any kind rose from 109 to 167, with 57 of the revised kills near hills. The larger hatch cohorts produced more workers for predators to encounter, and this count does not measure an individual worker's risk. Food delivered across the three maps rose from 1,257 to 1,653 energy.

## Established island results

At day ten, the revised build had 132 frogs and 71 viable frog embryos, compared with one frog and no brood on the previous build. Hatchlings rose from 536 to 879, and 211 frogs born during the trial went on to produce hatchlings, up from 112. Snake kills fell from 49 to 37. Both hatching and total embryo losses rose alongside the increase in laying. These are whole-island outcomes from the combined changes. There were no ants on this save.

## Reproducing the trial

The control uses `b215332`. The revised gameplay uses `1083d3a`. The [previous trial](ant-returns-and-worm-recovery.md) describes the same established save. Use seeds 42, 123 and 7823 for the fresh islands. The established replay uses the same command with `--save path/to/island.blob` in place of `--seed 42`.

```sh
node scripts/equilibrium-diagnostics.mjs --seed 42 --days 10 --foraging --progress --output fresh-42.json
```
