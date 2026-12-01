# Ant deliveries and a froglet’s first meal on shore

**The established island still finished with four species.** Foraging changed how frogs and ants fed, and fewer laden ants died across the fresh islands. Neither change extended the number of fresh islands with living frogs or ants at day ten.

Three fresh sandboxes and one established island ran for ten simulated days on the previous build and on the build with covered ant routes and revised froglet feeding. Each replay used natural mating and 18,000 ordinary 0.1-second ticks. The starting state was identical within each pair. The established save began with 3,262 animals across 15 species. Its ant hills contained food but had no living ants or viable ant brood. Flies were also absent at the start.

| Day-ten census | Previous living species | Covered ant routes alone | Both changes | Living frogs, previous → both |
| --- | ---: | ---: | ---: | ---: |
| Fresh 42 | 8 | 4 | 4 | 0 → 0 |
| Fresh 123 | 9 | 4 | 9 | 4 → 6 |
| Fresh 7823 | 8 | 8 | 7 | 0 → 0 |
| Established save | 4 | — | 4 | 0 → 0 |

“Living species” counts species with at least one free-living animal. None of the absent species had viable brood at the end of the four paired comparisons. Ants were absent on all four at day ten. The extra ant-only replay on fresh 42 matched every daily snapshot with both changes. On 123 the froglet change mattered to the outcome, with six frogs remaining and five more species present than in the ant-only replay. The established save had no ants to steer, so it needed only the two paired runs.

On the established save, the day-ten counts were fish **95 → 108**, turtles **109 → 124**, crabs **14 → 6** and bugs **133 → 118**. Frogs briefly recovered. There were 105 on day five and six on day seven. By day nine both the last frog and the last viable frog brood were gone.

## What reached the ant hill?

A worker carrying food now samples the direct route and four short detours that move it toward home. It uses the game’s existing tree, bush, grass and rock cover and checks the midpoint and end of a detour for water and reported danger. Predators can still catch it. In a controlled return trip, the worker passed under a tree and deposited all four units of crop.

| Fresh island | Loaded worker samples under cover, previous → new | Deliveries | Energy reaching the hill | Loaded workers killed by predators |
| --- | ---: | ---: | ---: | ---: |
| 42 | 9.6% → 7.2% | 151 → 133 | 476 → 409 | 20 → 23 |
| 123 | 8.1% → 14.7% | 54 → 75 | 193 → 241 | 20 → 11 |
| 7823 | 9.2% → 24.6% | 57 → 72 | 173 → 187 | 29 → 21 |

Across the three fresh islands, time spent under cover on return trips rose from 8.8% to 16.3%. Predators killed 69 loaded workers before the changes and 55 afterwards. The food they were carrying fell from 247 to 202 energy. The surviving workers completed more trips, but the typical load was still small. Mean deposited energy per delivery fell from 3.22 to 2.99, leaving total food delivered almost flat at 843 versus 837.

Cover was sampled every half simulated second while a loaded worker was more than one world unit from the hill. A sample counts as sheltered at a habitat cover score of at least 0.35. The percentages weight time spent on the route. They also reflect where food, predators and surviving workers ended up over the course of each replay.

All three colonies produced workers. On island 123, two island-born ants even became parents of hatchlings. Nevertheless, all three colonies lost their last brood before the end of day one. Following the same colonies until their last worker died showed where the deliveries stopped supporting replacement.

| Island | Last brood gone at | Last ant gone at | What was happening near the end |
| --- | ---: | ---: | --- |
| 42 | 170.2 s | 222.8 s | At 210 s the queen was at the entrance, alone, with 2.37 energy in the pantry. Reserving food for her left too little to fund the two-egg minimum. |
| 123 | 176.2 s | 246.5 s | The pantry still held 3.92 energy when the last ant died. The queen was 0.95 units from the hill at 210, 220 and 230 s, outside the 0.85 laying radius. By then adult food reserves also constrained the next clutch. |
| 7823 | 107.0 s | 225.3 s | With four ants left at 210 s, the pantry was empty and the queen was 11.29 units from the hill. |

## What could froglets eat?

A hungry froglet could previously start digging for worms or graze algae while a prey animal it had already spotted was within striking distance. It now strikes in that situation. Worms remain available when prey is farther away, and young frogs can still graze finite algae in reachable shallow water. In the same controlled pond encounter, a froglet previously took 0.08 energy from algae. With the change it took 4.86 from the bug. Moving that bug farther away restored the algae meal.

| Across the three fresh islands | Previous | With both changes |
| --- | ---: | ---: |
| Hatchlings observed | 1,460 | 1,609 |
| Crossed onto the bank before maturity | 1,150 | 1,275 |
| Had exposed worms, accessible eggs or eligible prey in reach at that crossing | 97 | 76 |
| Had a recorded first bite within 60 seconds after crossing | 1,017 (88%) | 1,060 (83%) |
| Took that bite while still immature | 550 | 576 |
| Median delay among frogs that ate | 8.8 s | 8.8 s |
| Frogs that starved as adults over the full ten days | 965 | 958 |

Among the 576 frogs that ate **while still immature** on the changed build, first bites consisted of algae (281), worms (229), eggs (39), mosquitoes (15), bugs (11) and an ant (1). Of the 709 first bites recorded on the **bank** in the young-arrival cohort, including frogs that had since matured, 601 were worms, 58 eggs, 24 bugs, 22 mosquitoes, three ants and one a fly. Only three of the 1,275 immature arrivals had eligible live prey already within striking distance at their first crossing. Food at the waterline was patchy, and the froglets often found their first meal later or back in the water.

On the **established island**, 470 of 480 frogs that crossed while immature took a bite in the next minute, up from 290 of 306. The larger loss came later. Of 428 frogs that starved as adults, 427 had a food-access check in their final two seconds. A worm patch was detectable within eight world units for 365 of them, yet just 45 had exposed worms underfoot and only two had an insect in tongue range. The median final feeding entry supplied about 0.056 energy. Across all ages, 412 of 429 frogs that starved had last eaten worms. These measurements point to the travel and food yield of adult worm foraging as the next issue to investigate.

The observer follows frogs seen hatching during the replay. A bank crossing means local depth changed from over 0.1 to 0.1 or less. Either movement or a receding shoreline can do this. The observer reads the current water grid, excludes the ambiguous crossing tick, and records the first subsequent increase in the frog’s meal journal. The 60-second window can include a return to water or maturation. Eggs at the bank must be exposed, unguarded and close enough. Their presence measures an opportunity, since the frog still has to discover them. For the 215 young arrivals without a recorded first bite on the changed build, 87 died within the observation window and 128 completed the window without a recorded bite.

## Reproducing the comparison

The previous simulation was `96887e0`, covered ant routes were added in `b2e8d81`, and froglet prey priority was added in `1f6baf0`. The offline observer is in `d88c281`. To compare the builds, use the same four diagnostic scripts from that last commit with the simulation source from each revision. Use seeds 42, 123 and 7823 for the fresh islands. The established sandbox came from the [previous ten-day trials](mouse-food-web.md). Its packed input has SHA-256 `d408eaae2abefa1285330c6e1148a6347987d24ca2f96478c5a4d42aff676f77`.

```sh
node scripts/equilibrium-diagnostics.mjs --seed 42 --days 10 --foraging --progress --output fresh-42.json
node scripts/equilibrium-diagnostics.mjs --save path/to/island.blob --days 10 --foraging --progress --output established.json
```

Each island contributes one deterministic trajectory per build. Events such as a new catch or a different route change later encounters and the random sequence, so a change in the count of a third species cannot by itself identify which animal caused it.
