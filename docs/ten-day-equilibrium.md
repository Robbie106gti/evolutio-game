# Ten days on the same islands

The same four starts were replayed locally on the previous game (`c6a983c`), the first foraging change (`96ba4bd`) and the final gameplay build (`d4a7edf`). Three were fresh sandboxes (seeds 42, 123 and 7823). The fourth was the established sandbox copy used in the earlier equilibrium trial. All 17 animal species were tracked. Each run covered 1,800 simulated seconds, or ten island days, in 18,000 normal 0.1-second ticks. Natural mating was enabled and no animals were added. The original save was preserved.

## Did the frogs and ants last?

**Both still disappeared on all three fresh islands.** Ants raised another generation on two maps, but every colony was empty by the day-two census. Frogs raised young on every map. They vanished one day earlier on two maps and lasted one extra day on the third. On that third map, the frogs fell from 112 at day two to 17 at day four, rebounded to 84 at day six, and still disappeared by day nine. The established sandbox had a different food supply. Frogs there got most of their energy from bugs and mosquitoes and finished with 19 living animals and 17 viable eggs. Its ant colony was already extinct before the replay.

| Fresh-map experiment | Frog first empty census, by seed | Ant first empty census, by seed | Island-born frog parents, by seed | Island-born ant parents, by seed |
| --- | --- | --- | --- | --- |
| Previous game | 5 / 8 / 5 | 3 / 2 / 2 | 47 / 49 / 43 | 3 / 0 / 0 |
| Local food choice and ant loads | 4 / 7 / 4 | 2 / 2 / 1 | 45 / 48 / 36 | 0 / 0 / 0 |
| Longer frog search and brood reserve | 4 / 9 / 4 | 2 / 2 / 2 | 54 / 81 / 56 | 2 / 0 / 2 |

A census is empty when there are no living individuals and no viable brood. Columns list seeds 42, 123 and 7823. A parent counts only when a trial-born animal produced young that hatched or were born alive. With two known parents both receive credit.

## Food the frogs could reach

In the previous game on seed 42, 229 adult frogs starved in the first five days. During their final two seconds, 180 had more than 0.02 exposed worm units underfoot, but only two cleared the old feeding threshold of 0.04. Thirty-three had insects or small spiders of a usable size and height in their search radius. Only two were within the distance predicted by local light and cover, and none was within strike range. One had an unguarded, exposed egg within reach. These are final snapshots, so they can miss a brief encounter between samples.

Frogs now strike an insect already within tongue range before digging for worms. When prey is farther away they can take exposed worms at their feet or head to a closer worm patch. A hungry frog with no prey target can search shallow ground up to 16 map units away, up from eight. A buried worm reserve of 0.04 per soil cell stays inaccessible.

| Seed 42, first five days | Adults sampled before starvation | With exposed worms underfoot¹ | With eligible prey in search radius | Within modeled sight | Within strike range | Median energy in last recorded feeding bout |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous | 229 | 180 | 33 | 2 | 0 | 0.11 |
| Local food choice | 215 | 3 | 58 | 1 | 0 | 0.06 |
| Longer search | 191 | 6 | 28 | 1 | 0 | 0.06 |

¹ A common measuring threshold of 0.02 lets the three experiments be compared. The last feeding bout can include several bites. The game records the event that exhausted the animal as its cause of death.

Across the three fresh maps on the final build, 695 starving adults had a recent sample. 24 had exposed worms at their feet, 371 had a qualifying patch at their feet or within the standard eight-unit shore search, and 0 had a size- and height-eligible insect in geometric tongue range. Moving prey can still escape, and the animal may be fleeing or resting. A few crumbs close by can produce a recent meal in the journal while the animal continues to lose energy.

On seed 42, all 191 starving adults were tracked through their final ten simulated seconds. Together they obtained **22.69 food energy** while **502.87 energy** was depleted, as measured by food intake plus the net fall in body energy. Feeding covered **4.5%** of that expenditure. Fifty-six took no food at all. Of the 121 frogs with a shallow worm patch in the extended search at the final sample, the median chosen patch was six units away and contained only 0.0203 exposed worm units, barely above the 0.02 threshold. Frogs spent 51% of their last ten seconds seeking worms and 2% actually foraging them.

## Food the ants brought home

Scouts now compare the food left at a plant against the trip to the plant and back to the hill. They can pack ripe seeds ahead of trace liquids. Hungry workers can eat small finds on site, and workers advertise a source after finding a useful load. Each measured trip below is a completed deposit, including food eaten from the pantry later on the same simulation tick.

| Build and seed | Deliveries | Food energy deposited | Energy per delivery | Deliveries below one energy |
| --- | ---: | ---: | ---: | ---: |
| Previous, 42 | 446 | 554.3 | 1.24 | 306 |
| Previous, 123 | 274 | 220.0 | 0.80 | 221 |
| Local food choice, 42 | 183 | 563.5 | 3.08 | 39 |
| Local food choice, 123 | 85 | 291.6 | 3.43 | 8 |
| Brood reserve, 42 | 209 | 622.3 | 2.98 | 41 |
| Brood reserve, 123 | 109 | 370.0 | 3.39 | 11 |

Across the two matched hills, mean energy per completed delivery rose from **1.08 to 3.12**. They received 992 units of energy in 318 trips on the final build, compared with 774 in 720 trips previously. The queen can use part of a delivery for a small brood while hungry workers retain food. Well-fed workers also leave brood food in storage.

The previous-build deposit probe ran for five days on these two islands. Both colonies were already gone by then. New-build probes ran for ten days. Pantry energy measures what arrived at home. It excludes meals eaten out in the field.

Across the three fresh runs on the final build, predators caused 142 of 148 ant deaths. The most frequent predators were frogs (68) and birds (64). Four island-born ants produced young that hatched. On seed 42, 17 of the 52 ants killed by predators still had food in transit. The median kill was 4.0 map units from the hill. Colony losses occurred on the route even when food was coming in.

## Survival by species

Island persistence is the number of fresh maps with living animals or viable brood on day ten. Early survival is the fraction of young born or hatched during days 0–5 that reached breeding age by day ten. Young born during days 6–10 are excluded so every cohort member has at least five days of follow-up. Losses inside eggs are excluded. A species can score highly on early survival and disappear later. Three paired maps show what happened in these runs. They are too few to estimate a general extinction probability.

| Species | Islands persisting, previous → updated (of 3) | Day-ten living, by seed | Early survival to breeding age | Island-born parents, by seed |
| --- | ---: | --- | ---: | --- |
| Frog | 0 → 0 | 0 / 0 / 0 | 97.1% (1,119/1,152) | 54 / 81 / 56 |
| Ant | 0 → 0 | 0 / 0 / 0 | 98.5% (128/130) | 2 / 0 / 2 |
| Fly | 0 → 0 | 0 / 0 / 0 | 92.1% (35/38) | 0 / 0 / 10 |
| Mosquito | 2 → 1 | 318 / 0 / 0 | 94.4% (1,623/1,719) | 1,131 / 764 / 76 |
| Bug | 1 → 2 | 292 / 0 / 187 | 97.1% (3,056/3,148) | 757 / 910 / 1,078 |
| Spider | 0 → 0 | 0 / 0 / 0 | 89.7% (52/58) | 0 / 3 / 4 |
| Scorpion | 0 → 0 | 0 / 0 / 0 | 100.0% (30/30) | 3 / 1 / 4 |
| Crab | 1 → 0 | 0 / 0 / 0 | 100.0% (12/12) | 0 / 1 / 2 |
| Fish | 3 → 3 | 56 / 18 / 24 | 98.4% (546/555) | 107 / 96 / 80 |
| Turtle | 3 → 3 | 91 / 274 / 162 | 92.1% (58/63) | 38 / 140 / 76 |
| Crocodile | 3 → 3 | 2 / 3 / 1 | 46.4% (141/304) | 11 / 11 / 5 |
| Mouse | 0 → 0 | 0 / 0 / 0 | 98.3% (1,393/1,417) | 148 / 270 / 203 |
| Bird | 3 → 3 | 56 / 150 / 124 | 98.1% (155/158) | 66 / 121 / 99 |
| Snake | 3 → 3 | 113 / 278 / 181 | 99.8% (1,771/1,774) | 151 / 205 / 214 |
| Fox | 0 → 0 | 0 / 0 / 0 | 100.0% (51/51) | 4 / 9 / 8 |
| Cat | 0 → 0 | 0 / 0 / 0 | 100.0% (8/8) | 0 / 1 / 0 |
| Wolf | 1 → 2 | 0 / 5 / 3 | 100.0% (42/42) | 5 / 10 / 9 |

![Daily persistence on three fresh islands](ten-day-persistence.png)

The daily census includes living animals, viable brood and the four free-living age groups for every species on all four islands and all three builds. [Download the daily counts](ten-day-census.csv).

## Where each population came under pressure

Counts below pool the three fresh islands on the final build. Food sources are ranked by recorded energy consumed. Last food describes the animals that subsequently starved and does not establish that a particular food caused death.

| Species | Two most frequent recorded causes of death | Most frequent predator | Leading food by energy | Last food most often recorded before starvation |
| --- | --- | --- | --- | --- |
| Frog | starvation (697) and predation (399) | snake (178) | worms | worms (598) |
| Ant | predation (142) and old age (6) | frog (68) | grass seeds | None recorded |
| Fly | old age (32) and predation (24) | spider (10) | fruit juice | None recorded |
| Mosquito | predation (2,357) and old age (1,545) | snake (851) | nectar | nectar (147) |
| Bug | old age (2,746) and predation (2,090) | snake (1,129) | tree | mushrooms (62) |
| Spider | predation (39) and old age (17) | bird (30) | bug | worms (10) |
| Scorpion | starvation (19) and exposure (10) | bird (2) | bug | carrion (11) |
| Crab | old age (18) and starvation (7) | scorpion (2) | dead plants | carrion (3) |
| Fish | old age (400) and starvation (187) | crocodile (168) | pond food | pond food (123) |
| Turtle | predation (49) and old age (28) | wolf (43) | grass | grass (3) |
| Crocodile | starvation (198) and disease (88) | fox (3) | fish | no recorded meal (105) |
| Mouse | predation (1,177) and old age (421) | snake (853) | tree seeds | tree seeds (42) |
| Bird | old age (160) and starvation (115) | wolf (52) | mushrooms | worms (66) |
| Snake | starvation (1,340) and disease (811) | scorpion (2) | mouse | no recorded meal (552) |
| Fox | starvation (38) and old age (21) | None recorded | mouse | eggs (13) |
| Cat | old age (18) and starvation (11) | None recorded | mouse | no recorded meal (6) |
| Wolf | starvation (37) and old age (19) | None recorded | mouse | no recorded meal (13) |

### What the life stages show

- **Frogs and ants.** Of 96,600 frog eggs laid, 1,279 hatched. Of 275 ant eggs, 130 hatched. Once free-living, 97% of the early frog cohort and 98% of the early ant cohort reached breeding age. The main observed losses came later. Frogs were obtaining tiny last meals and adult ants were being caught outside the hill.
- **Flies, mosquitoes and bugs.** Only 38 flies hatched from 612 eggs, and two maps saw no island-born flies produce hatched young. Mosquitoes and bugs produced thousands of hatchlings and successful parents, yet mosquitoes persisted on only one map and bugs on two. Snakes alone took 851 mosquitoes and 1,129 bugs.
- **Spiders, scorpions and crabs.** Birds accounted for 30 of 39 spider kills by predators. Scorpions had 19 starvation deaths, including 11 whose last food was carrion. Crabs produced only 12 hatchlings across three islands. All 12 reached breeding age, but only three island-born crabs produced hatched young.
- **Fish, turtles and crocodiles.** Fish mostly fed on pond food. Crocodiles caught 168 fish, but all three fish populations endured. Turtles ended with 527 living animals and 228 viable eggs despite 43 wolf kills. Crocodiles ended with just one to three animals on each map and zero brood. Only 46% of their early cohort reached breeding age and 105 starving crocodiles had no recorded meal.
- **Mice, snakes and birds.** Snakes accounted for 853 of 1,177 mouse deaths by predation. On seed 42 mice went from 50 to 168 to zero. Snakes went from 10 to 453 and finished at 113. Snakes themselves recorded 1,340 starvation and 811 disease deaths across the three maps. Birds persisted on every map, with mushrooms their largest energy source.
- **Foxes, cats and wolves.** Mice supplied the most energy for all three. Foxes produced 58 live young and 21 island-born parents, then vanished. Cats produced only eight young and one island-born parent. Wolves persisted on two maps, with just five and three animals left. All three species recorded starvation, including foxes whose last meal was eggs.

The clearest next experiment is to let frogs skip worm patches whose available energy cannot repay the trip and try the places where insects actually land. For ants, test routes with cover or an alternative when predators repeatedly take returning workers. Adult survival, completed deliveries and island-born parents would show whether those changes help through the next population trough.

## The established sandbox

The saved island started with 3,262 animals. After ten more simulated days there were 524 on the previous game and 1,062 on the final build. Its age structure and inherited clutches differ from the fresh founders. Ants and flies were already absent at the start. Turtles made up 635 of the 1,062 animals at the end. Spiders ended with 57 living and 26 viable eggs after disappearing on all three fresh islands.

| Species | Start | Day ten, previous | Day ten, updated | Viable brood, updated |
| --- | ---: | ---: | ---: | ---: |
| Frog | 67 | 41 | 19 | 17 |
| Ant | 0 | 0 | 0 | 0 |
| Fly | 0 | 0 | 0 | 0 |
| Mosquito | 86 | 0 | 137 | 293 |
| Bug | 119 | 164 | 56 | 132 |
| Spider | 55 | 0 | 57 | 26 |
| Scorpion | 7 | 0 | 0 | 0 |
| Crab | 788 | 7 | 30 | 12 |
| Fish | 118 | 112 | 125 | 9 |
| Turtle | 457 | 199 | 635 | 87 |
| Crocodile | 3 | 0 | 0 | 0 |
| Mouse | 57 | 0 | 0 | 0 |
| Bird | 2 | 0 | 0 | 0 |
| Snake | 1,346 | 1 | 3 | 0 |
| Fox | 3 | 0 | 0 | 0 |
| Cat | 151 | 0 | 0 | 0 |
| Wolf | 3 | 0 | 0 | 0 |

The established island started with 67 frogs and 18 viable frog eggs. The previous build finished with 41 frogs and 53 viable eggs. The first change finished with 72 frogs, and the final build with **19 frogs and 17 viable eggs**. The daily counts on the final build were 67 → 20 → 14 → 29 → 41 → 36 → 64 → 76 → 51 → 14 → 19. During those ten days, 110 island-born frogs produced young that hatched. Bugs and mosquitoes supplied the most food energy to these frogs.

## Repeat the measurements

```sh
npm run diagnose:equilibrium -- --seed 42 --days 10 --foraging --progress
npm run diagnose:equilibrium -- --save path/to/island.blob --days 10 --foraging --progress
```

The CLI prints the path to its JSON report. It includes daily stage counts, brood, food, deaths by species, the early cohort and successful parents. The separate five-day check on seed 42 also used local light and cover to distinguish prey inside a search radius from prey a frog could see.
