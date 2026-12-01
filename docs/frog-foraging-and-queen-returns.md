# Can adult frogs feed and queen ants get home?

Three fresh sandboxes and one established island each ran for ten simulated days on the previous and revised rules. Each pair began with the same animals, food, terrain and weather. A fresh island began with 18 frogs and six ants. The established save began with 67 frogs, 18 viable frog embryos and no ants or ant brood. No animals were introduced during the trials.

| Starting island | Day-ten frogs, previous → revised | Viable frog brood, revised | Day-ten ants, previous → revised | Living species, previous → revised |
| --- | ---: | ---: | ---: | ---: |
| Fresh 42 | 0 → 0 | 0 | 0 → 0 | 4 → 9 |
| Fresh 123 | 6 → 0 | 0 | 0 → 0 | 9 → 7 |
| Fresh 7823 | 0 → 0 | 0 | 0 → 0 | 7 → 8 |
| Established save | 0 → 94 | 73 | Absent throughout | 4 → 5 |

The established island finished with **94 frogs, 77 of breeding age and 73 viable embryos**. Its lowest daily frog census was 15, on day two. Over ten days, 795 frogs hatched and 135 frogs born during the trial went on to produce hatchlings. The previous replay had lost its last frog by the day-nine census. The other living species at day ten on the revised island were fish (63), turtles (108), bugs (144) and snakes (3). Crabs were among the survivors on the previous build and were gone on this one.

On this save, adult worm intake per frog-second was almost flat (0.0837 → 0.0826). The share of worm searches producing a bite fell from 41.6% to 36.0%. Across all frog ages, bugs supplied 30,947 energy on the revised island, more than four times the 7,089 from worms. The number of adult starvation deaths rose from 428 to 531 as more frogs lived long enough to be exposed. The rate per 1,000 adult frog-seconds fell from 6.86 to 6.50. This save shows a breeding population at day ten. Its recovery cannot be attributed to higher worm intake per adult.

## What changed in the game

A hungry adult frog compares the worms it could dig up where it stands with the worms it could get by moving. It estimates four seconds of digging, shares the exposed stock with frogs already digging there and accounts for the energy and time it would spend travelling. A weak frog can pass up a patch it would exhaust itself trying to reach. Frogs can swim to a shallow feeding spot. The search uses the same finite worm stock and bite size as an actual meal.

In a controlled shoreline encounter, the old frog kept nibbling a depleted patch. The revised frog made the short trip to a richer one. After 5.8 simulated seconds the two frogs had 48.86 and 53.25 energy respectively, from the same starting conditions.

During an alarm, a worker can retreat to within one world unit of its hill. A queen needs to get within 0.85 to lay. On island 123, a queen carrying carrion kept stopping at 0.952. The revised queen goes inside, deposits her load and can lay when the colony has the food. A more distant queen can also return if her route home is dry and leads away from the predator or passes clear of it. The predator can still intercept her.

## Adult frogs on the fresh islands

| Across the three fresh islands | Previous | Revised |
| --- | ---: | ---: |
| Worm searches that led to a bite | 11,527 / 52,020 (22.2%) | 1,649 / 3,342 (49.3%) |
| Worm energy per living adult frog per simulated second | 0.106 | 0.131 |
| Adult starvation deaths per 1,000 adult frog-seconds | 4.29 | 4.35 |
| Frog hatchlings | 1,609 | 1,080 |
| Fresh islands with frogs at day ten | 1 of 3 | 0 of 3 |

A search starts when an adult enters the worm-seeking state. It counts as successful once the frog actually gains worm energy before leaving that activity. Feeding where the frog already stands also contributes to energy intake. Frogs started far fewer searches, and a greater share of those searches ended in a bite. They still starved at a similar rate for the time adults were alive. The raw number of adult starvations fell from 958 to 717, alongside a drop in the number of hatchlings.

On fresh island 42, a separate replay checked 251 adult starvation deaths in the first four days. At the final one-second sample for each, 44 had no shallow patch with exposed worms in the sixteen-unit search area. For 205, a shallow patch was detectable but no available trip offered a worthwhile return even when scored with a full energy reserve. Two could still dig at their current position. This check used the same sampled locations, other diggers and four-second harvest forecast as the live choice. The existing prey observer found no insect in tongue range for any of these frogs at its final two-second check.

## Following the last queens

| Island | Last ant gone, previous → revised | What happened on the revised island |
| --- | ---: | --- |
| 42 | 222.8 → 245.8 s | The replacement queen reached 0.48 units from the hill. It held 3.63 food when the last brood was gone. By the time later deliveries raised stores above 30, the colony had no eligible queen. |
| 123 | 246.5 → 414.0 s | Queen #4483 returned past a distant frog, reached 0.53 units and produced another worker. By 310 s her pantry was empty. Later deliveries came after the last ant had lost breeding eligibility. |
| 7823 | 225.3 → 170.0 s | The queen was already inside at 0.21 units. Her last brood hatched after the colony lost its eligible queen. The remaining ants died with 1.93 food in the hill. |

On 123, fixing the entrance alone still let a replacement queen flee a frog 9.7 units away. By 260 s she was 13.50 units from the hill. Letting her take a clear route home brought that same individual inside by 230 s. The last egg hatched at 240.2 s, compared with 208.2 s in the entrance-only replay. One day is 180 simulated seconds.

Across the fresh islands, living assigned queens were inside the laying radius in 97.2% of half-second samples (1,365 / 1,404), up from 85.6% (1,112 / 1,299). The colonies hatched 95 ants, compared with 99 previously. Three ants born during the revised trials produced hatchlings of their own. The colonies still lost foragers and replacements quickly. Predators killed 97 of the 113 ants that died, including 49 eaten by frogs and 32 by birds. On two islands, late deliveries reached the hill after its last eligible queen was gone.

## Reproducing the trial

The control uses gameplay from `c0d693a`. The revised rules are in `0dca426`. The same offline observer from `b168b45` was used for both. A simulated day is 180 seconds. Each island ran 18,000 ordinary simulation ticks with natural reproduction enabled.

```sh
node scripts/equilibrium-diagnostics.mjs --seed 42 --days 10 --dt 0.1 --foraging --progress --output fresh-42.json
node scripts/equilibrium-diagnostics.mjs --save path/to/island.blob --days 10 --dt 0.1 --foraging --progress --output established.json
```

Repeat the seed command for 123 and 7823. The established save used in the [previous trials](ant-cover-and-froglet-meals.md) has SHA-256 `d408eaae2abefa1285330c6e1148a6347987d24ca2f96478c5a4d42aff676f77`. Each starting island gives one deterministic outcome per build. A change in a meal or a catch can alter later encounters throughout the island.
