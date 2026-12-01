# Ant scouts and food trails

This trial repeats three fresh sandboxes and the established save from the [hill and frog refuge trial](ant-hill-and-frog-refuges.md). Each island runs for ten simulated days with natural reproduction and 18,000 ordinary simulation ticks.

## Where the ants were caught

The previous build recorded 167 ant kills across the three fresh islands. Of those, 25 were within 1.5 world units of a sampled point on the colony's currently advertised trail. Outside both the trail area and the immediate hill area, 47 ants without cargo and 45 laden workers were killed. The hill area extends 3.5 units from the entrance. A worker without cargo could have been scouting, feeding or fleeing when attacked.

At the start of the kill tick, 123 predators were in the Hunting state. Frogs accounted for 81 kills, birds for 46, snakes for 27, spiders for 12 and crabs for one. These samples show where ants were caught and what predators were doing immediately beforehand. They cannot establish where a predator waited earlier or reconstruct a trail that had expired.

## Changes tested

Workers used to advertise food as soon as they started carrying it, even if the carrier died on the return trip. Now they advertise the route at the hill after depositing food. Routes crossing the current alarm area remain ineligible for advertising.

A nearby worker without cargo can take shelter at its own dry hill if it has detected a predator and the homeward route is safe. The worker can use the same covered waypoints as returning carriers. A worker farther out still flees locally.

## Fresh-island results

| Island | Ants alive at day two, previous → revised | Hatchlings | Food brought home | Predator kills |
| --- | ---: | ---: | ---: | ---: |
| 42 | 0 → 1 | 48 → 54 | 502 → 511 | 49 → 49 |
| 123 | 1 → 0 | 78 → 32 | 695 → 419 | 74 → 26 |
| 7823 | 1 → 0 | 45 → 30 | 456 → 398 | 44 → 31 |

All three colonies were gone by day three, with no viable ant brood. Across the three maps, predators killed 106 ants, down from 167, and only 12 of those deaths were near an advertised trail point, down from 25. The colonies also hatched fewer workers (171 → 116) and brought back less food (1,653 → 1,328 energy). As a share of all ant deaths, predation fell from 88% to 79%. On 123 and 7823, fewer ants were caught but the colonies shrank sooner, alongside a smaller food supply and fewer hatchlings. This trial tests the two changes together.

The established save had no ants or ant brood at the start. Its ten daily snapshots, final population, and lifecycle and feeding totals matched the previous run exactly. It finished with 132 frogs and 71 viable frog embryos.

## Reproducing the replays

The control uses gameplay from `9dab84b`, and the changes are in `130ac8e`. Use seeds 42, 123 and 7823 together with the established save described in the earlier report. Replace the seed argument with `--save path/to/island.blob` for that replay.

```sh
node scripts/equilibrium-diagnostics.mjs --seed 42 --days 10 --foraging --progress --output fresh-42.json
```
