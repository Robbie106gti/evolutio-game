# Where the food went during the mouse boom

Mice consumed the island's seed crop. Across the three original ten-day replays, tree, grass and bush seeds supplied 261,258 of their 261,268 food energy. Seed harvest takes food from a plant without stripping its foliage. Ants can compete for that same crop. The game tracks seeds that can germinate separately. Mice can collect, bury and recover those individual seeds and thereby change where plants establish.

## What happened without the founder mice?

For each of the three fresh islands on the original build (`e225820`), two simulations started from the same serialized world. One kept its 50 founder mice. The other removed them before the first tick, leaving no carcasses. Each pair ran until the mouse population in the first simulation had grown to at least 100 and then fallen by half. The two copies of an island were measured at the same instant.

| Island | Elapsed days | Peak mice | Edible seeds, with / without mice | Living plants, with / without | Snakes, with / without |
| --- | ---: | ---: | ---: | ---: | ---: |
| 42 | 4.20 | 179 | 8,325 / 13,385 | 1,925 / 1,914 | 375 / 22 |
| 123 | 4.68 | 293 | 7,197 / 13,016 | 1,862 / 1,662 | 410 / 27 |
| 7823 | 4.12 | 221 | 9,374 / 13,553 | 1,797 / 1,840 | 453 / 19 |

![Edible seed stocks and snake populations with and without founder mice on three islands](mouse-food-web.png)

With mice present, 31–45% less edible seed remained. The island-wide plant count and biomass changed in different directions across the three pairs. Depletion killed 3,702 plants in total with mice present and 3,707 without. The consistent signal was loss of edible seed and an increase in snakes. Predators accounted for 741 of the mouse deaths up to the paired stopping points, compared with 30 deaths from starvation.

The mice also changed conditions for animals they hardly ever ate. Two islands ended the comparison with 193 and 296 living flies when mice were removed, versus zero when mice were present. On the third, flies disappeared in both copies. All six copies had lost their living ants. Removing the mice changed prey availability, competition and the sequence of later random events. The fly result identifies an indirect effect worth following, but the experiment cannot assign those losses to a particular predator.

## Changes tested on the same islands

- A mother mouse now funds each pup from her accumulated energy. Two or three pups are possible after good feeding. A mother with less energy can deliver one and keep enough in reserve to continue foraging.
- A snake can swallow a mouse only if the mouse fits its current body size. A clutch also costs the mother the energy carried by each hatchling. Well-fed snakes can still lay the full clutch.
- Hungry frogs weigh the obtainable energy in a worm patch against the trip. When there is no worthwhile patch or prey target, they can wait at a nearby place where insects recently fed.
- When ants witness a nestmate being taken, their colony briefly stops advertising trails through the attack site. Nearby workers can respond to the predator, while a safe route can still carry food home.

## Following the loaded ants

On island 42, the first combined build produced six island-born ant parents whose eggs hatched. Predators still took 44 ants, 27 of them carrying a combined 104 food energy. Of those 27 carriers, 26 were more than three map units from home when they died. Forty-one of the 44 victims were already fleeing.

A separate experiment let a loaded worker return from up to ten units away if the path was dry and clear of its attacker. Workers could also unload inside a threatened hill. In seed order 42, 123 and 7823, pantry deliveries changed from 659, 179 and 152 energy to 493, 251 and 243. Total food returned barely changed. The colonies first had no workers or viable eggs on days 3, 2 and 2, versus days 4, 2 and 2 before the experiment. A longer escape route helped two hills bring in food but did not improve replacement. The trial was set aside.

## Ten-day comparisons

Each full replay ran for 18,000 ordinary simulation ticks of 0.1 seconds with natural reproduction and no introductions. The starts were the same three fresh maps and a copy of the earlier established sandbox. Each fresh island started with all 17 species, including 50 mice, 10 snakes, 18 frogs and six ants. An island counts a species as present if it has a living animal or viable brood at the census.

| Fresh-map replay | Species present on day ten, by island | Mice present | Frogs present | Ants present | Largest daily snake count on each island |
| --- | --- | ---: | ---: | ---: | --- |
| Previous game | 7 / 6 / 7 | 0 of 3 | 0 of 3 | 0 of 3 | 453 / 618 / 642 |
| Parent-funded broods, snake prey sizes, ant alarms and revised frog foraging | 7 / 11 / 6 | 2 of 3 | 1 of 3 | 0 of 3 | 195 / 71 / 201 |
| Same changes with the longer ant retreat | 7 / 8 / 7 | 1 of 3 | 1 of 3 | 0 of 3 | 229 / 363 / 197 |
| Parent-funded broods, snake prey sizes and ant alarms with earlier frog foraging | 8 / 9 / 8 | 1 of 3 | 1 of 3 | 0 of 3 | 188 / 328 / 192 |

Better predator–prey balance did not consistently replenish the seed crop. At the exact times the original mouse populations halved, the original islands held 8,325 / 7,197 / 9,374 edible seed units. With the revised frog foraging they held 5,863 / 5,739 / 8,897. With the earlier frog foraging they held 6,909 / 5,071 / 9,209. Mice that survive longer can keep feeding. These are island-wide stocks, so an individual colony can still run out of nearby food.

## What stayed in the local game

The local game keeps the maternal energy costs, snake prey-size check, and short-lived ant alarm. It keeps the earlier frog foraging. This combination left eight, nine and eight species present on the fresh islands. Both bugs and mosquitoes persisted on all three. Peak daily snake counts fell by 47–70% relative to the original build. Only one fresh island sustained living mice to day ten, with 81 mice. It also had the only four surviving frogs.

The saved sandbox tells a more cautionary story. It started with 3,262 animals, including 1,346 snakes, 788 crabs, 457 turtles, 67 frogs and 57 mice. Ants and flies were already absent. The previous game kept eight species there at day ten. The combined frog experiment kept three, and the version retained locally kept four. In the retained version, 68 island-born frogs successfully reproduced. The frogs rose to 109 on day four, fell to one on day nine and disappeared by day ten. This build gives a fresh island a better chance of retaining a variety of species in these trials. The established save lost diversity.

Two bottlenecks remain especially clear.

- **Adult frogs** obtained most food from worms and bugs. Of 964 adults sampled shortly before starvation, only 21 had accessible worms above the feeding threshold underfoot. No sample placed an eligible insect within tongue range. A four-frog remnant is too small to establish continued replacement. The next comparison worth making is the number of froglets emerging on a particular bank against the renewable food those adults can reach there.
- **Ants** returned 843 food energy in 262 trips across the three fresh islands, about 3.22 per trip. Predators killed 105 ants and 15 others died of old age. Birds accounted for 44 kills, frogs for 40. Only one island-born ant became a parent of hatched young. The loss of workers outside the hill was more important than the energy value of an individual delivery. The next intervention to test is access to cover along the route between a hill and its food.

## Survival and losses by species

The fresh-map columns pool seeds 42, 123 and 7823 unless three counts are shown in that order. Early survival counts free-living young born or hatched in days 0–5 that reached breeding age by day ten. An island-born parent gets credit when its young hatch or are born alive. Death counts include all ages and generations during the ten days. The established column compares the day-ten living populations on the previous and retained builds using the same starting save.

| Species | Fresh islands persisting, previous → retained | Day-ten living on each fresh island | Early young reaching breeding age / born | Island-born successful parents | Main recorded losses on fresh islands | Established day-ten living, previous → retained |
| --- | ---: | --- | ---: | ---: | --- | ---: |
| Frog | 0 → 1 | 0 / 4 / 0 | 1087/1114 | 228 | starvation (966), predation (259) | 19 → 0 |
| Ant | 0 → 0 | 0 / 0 / 0 | 96/102 | 1 | predation (105), old age (15) | 0 → 0 |
| Mouse | 0 → 1 | 0 / 81 / 0 | 1317/1333 | 917 | predation (1,218), old age (716) | 0 → 0 |
| Snake | 3 → 3 | 127 / 328 / 38 | 450/450 | 337 | starvation (431), old age (120) | 3 → 0 |
| Fly | 0 → 0 | 0 / 0 / 0 | 30/33 | 6 | predation (28), old age (23) | 0 → 0 |
| Bug | 2 → 3 | 143 / 300 / 905 | 2483/2584 | 4338 | old age (4,253), predation (2,369) | 56 → 133 |
| Mosquito | 1 → 3 | 7 / 39 / 85 | 1366/1435 | 3630 | predation (2,941), old age (2,456) | 137 → 0 |
| Bird | 3 → 3 | 119 / 103 / 23 | 234/236 | 257 | starvation (160), old age (160) | 0 → 0 |
| Spider | 0 → 0 | 0 / 0 / 0 | 60/63 | 8 | predation (43), old age (17) | 57 → 0 |
| Scorpion | 0 → 0 | 0 / 0 / 0 | 23/23 | 4 | old age (17), starvation (15) | 0 → 0 |
| Crab | 0 → 1 | 0 / 0 / 43 | 35/35 | 59 | old age (82), starvation (34) | 30 → 14 |
| Fox | 0 → 0 | 0 / 0 / 0 | 20/20 | 6 | starvation (15), old age (15) | 0 → 0 |
| Cat | 0 → 0 | 0 / 0 / 0 | 20/20 | 8 | old age (22), starvation (19) | 0 → 0 |
| Wolf | 2 → 2 | 6 / 0 / 5 | 32/33 | 16 | old age (22), starvation (19) | 0 → 0 |
| Crocodile | 3 → 3 | 3 / 9 / 1 | 185/347 | 25 | starvation (215), disease (104) | 0 → 0 |
| Fish | 3 → 2 | 61 / 65 / 0 | 487/495 | 221 | old age (338), predation (156) | 125 → 95 |
| Turtle | 3 → 3 | 329 / 206 / 192 | 91/102 | 343 | predation (72), old age (33) | 635 → 109 |

All 17 species, their daily life stages and viable brood counts are available in the [daily census](mouse-food-web-census.csv). The original ten-day trials and their definitions are in the [earlier survival report](ten-day-equilibrium.md).

## Reproducing the trials

The original simulation is `e225820`. The combined experiment is `c3922c4`. The retained gameplay is `479ab63`. The paired mouse-removal utility was added in `23fbd81`. To repeat the removal experiment on the original simulation, use that utility with the source at `e225820`. Raw exclusion results sampled mouse intake for the four primary hunters (cat, fox, wolf and snake). The reusable utility also includes bird, scorpion and spider. Total mouse deaths cover all predators in both versions.

Run the paired study for each desired seed, then the full ten-day diagnostic on each map or on a copy of the saved island.

```sh
node scripts/mouse-food-study.mjs --seeds 42,123,7823 --seconds 1800 --dt 0.1 --sample-every 60
node scripts/equilibrium-diagnostics.mjs --seed 42 --days 10 --foraging --progress
node scripts/equilibrium-diagnostics.mjs --save path/to/island.blob --days 10 --foraging --progress
```

Each output describes one deterministic replay per starting condition. Three fresh islands and one established save show how different outcomes arise. They do not measure an extinction probability across all possible islands.
