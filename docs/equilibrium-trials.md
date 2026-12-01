# Island equilibrium trials

November 30, 2026

Birds established several generations, and egg predators lost a large artificial food supply. Several species still disappeared after reproducing. Frogs illustrate why hatching alone is a poor measure of balance. On seed 42, 411 hatched and 47 island-born frogs went on to produce young, but the last frog died before the 15-minute mark.

## Trial conditions

Compared main at `f134530` with the game at `6479b32`. Fresh sandboxes used natural mating, normal simulation ticks of 0.1 seconds and no introductions. Each seed ran for five simulated minutes and seed 42 also ran to 15 minutes. Founder placement changed, so the same seed gives a matched starting scenario with different individual histories. A separate one-minute replay started both builds from a copy of the same established sandbox save. These runs measure persistence on specific islands. A longer trial across more seeds is needed to estimate extinction probabilities.

## Five-minute results across three maps

Each cell lists the results for seeds 42, 123 and 7823 in that order. Population includes all free-living ages. A successful island-born parent is a distinct animal born during the trial that subsequently produced at least one hatched or live-born offspring. Both parents count when their identities are known.

| Species | Previous population | Updated population | Successful island-born parents on updated build |
| --- | --- | --- | --- |
| Fox | 4 / 4 / 4 | 4 / 9 / 9 | 0 / 0 / 1 |
| Wolf | 3 / 3 / 3 | 4 / 3 / 6 | 0 / 0 / 0 |
| Fish | 119 / 138 / 133 | 127 / 116 / 121 | 22 / 15 / 15 |
| Turtle | 11 / 12 / 15 | 12 / 12 / 13 | 0 / 0 / 0 |
| Crocodile | 5 / 5 / 5 | 5 / 5 / 5 | 0 / 0 / 0 |
| Frog | 174 / 180 / 180 | 169 / 149 / 133 | 46 / 36 / 40 |
| Mouse | 77 / 119 / 109 | 129 / 113 / 52 | 29 / 22 / 7 |
| Cat | 8 / 7 / 10 | 8 / 8 / 9 | 0 / 0 / 0 |
| Spider | 7 / 2 / 2 | 4 / 5 / 0 | 0 / 2 / 0 |
| Scorpion | 13 / 13 / 15 | 11 / 10 / 14 | 3 / 1 / 2 |
| Crab | 7 / 6 / 6 | 5 / 6 / 8 | 0 / 0 / 0 |
| Mosquito | 12 / 0 / 1 | 1 / 1 / 2 | 9 / 8 / 13 |
| Fly | 11 / 0 / 13 | 1 / 0 / 0 | 0 / 0 / 5 |
| Ant | 1 / 1 / 0 | 11 / 0 / 0 | 3 / 0 / 0 |
| Bug | 27 / 74 / 57 | 20 / 101 / 70 | 3 / 37 / 26 |
| Bird | 14 / 22 / 16 | 25 / 18 / 29 | 3 / 0 / 2 |
| Snake | 63 / 55 / 33 | 62 / 49 / 44 | 4 / 6 / 5 |

At five minutes seed 42 had one mosquito and 77 viable mosquito eggs or larvae. Seed 7823 had no free-living flies and two tracked fly embryos remaining. On seed 123 the six founder flies laid no eggs. These outcomes call for different changes even though the fly counts look similar.

## What lasted for 15 minutes on seed 42

The previous build ended with 989 animals and 2,423 plants. The updated build ended with 672 animals and 2,360 plants. The food column shows the two largest sources of recorded feeding energy over the updated trial. The habitat snapshots record available pond algae and litter. These animal meal totals exclude the food consumed during larval development.

| Species | Previous living | Updated living | Updated hatches or live births | Island-born parents with offspring | Largest recorded food sources |
| --- | ---: | ---: | ---: | ---: | --- |
| Fox | 0 | 0 | 3 | 0 | frog, mouse |
| Wolf | 2 | 2 | 4 | 0 | frog, bird |
| Fish | 56 | 14 | 180 | 43 | pond food, algae |
| Turtle | 50 | 52 | 44 | 17 | grass, bush |
| Crocodile | 18 | 75 | 125 | 7 | fish, frog |
| Frog | 0 | 0 | 411 | 47 | worms, mosquito |
| Mouse | 97 | 52 | 389 | 148 | tree seeds, grass seeds |
| Cat | 2 | 2 | 2 | 0 | mouse, bird |
| Spider | 0 | 0 | 10 | 0 | worms, bug |
| Scorpion | 0 | 3 | 15 | 5 | bug, worms |
| Crab | 1 | 0 | 4 | 0 | dead plants, carrion |
| Mosquito | 48 | 23 | 434 | 180 | nectar, fruit juice |
| Fly | 0 | 0 | 5 | 0 | fruit juice, carrion |
| Ant | 0 | 0 | 34 | 3 | dead plants, grass |
| Bug | 253 | 17 | 217 | 85 | tree, mushrooms |
| Bird | 0 | 42 | 94 | 33 | mushrooms, frog |
| Snake | 462 | 390 | 545 | 112 | mouse, mosquito |

- **Frogs.** Recorded deaths included 229 from energy exhaustion, 116 from predation, 61 from exposure and 23 from old age. Worms supplied most feeding energy. The next experiment should measure reachable shoreline food and the interval between adult meals as the population crests.
- **Ants.** Seed 123 hatched 32 workers. Workers could be seen carrying food over repeated samples while the hill usually held about one energy unit or less after the first brood. Thirty of the 38 deaths were from predation. Seed 42 produced three island-born parents, then lost its colony. Trace food actually delivered and eaten per worker trip before increasing clutch size.
- **Birds and foxes.** At 15 minutes the old build had lost every bird and the updated build still had 42. Mushrooms supplied the largest share of recorded bird energy. Foxes caught frogs and mice but had no successful island-born parent and again died out. A count of prey on the map alone would have missed both outcomes.
- **Snakes, crocodiles and fish.** Snakes ended at 390 and crocodiles at 75, with only 14 fish still swimming. The updated snake population obtained most feeding energy from mice. Compare meal frequency, age at first breeding and the number of offspring reaching maturity in several long runs before changing predator costs.

## Replay of the established sandbox

The copied save began with 3,262 animals, including 1,346 snakes and 788 crabs. After one simulated minute the old build had 3,183 animals and the updated build had 3,118. The updated run still had 1,380 snakes. The short replay includes adults and clutches produced under the old rules.

| Egg-derived energy during the replay | Previous | Updated |
| --- | ---: | ---: |
| Crabs | 4,977.87 | 31.00 |
| Snakes | 2,309.97 | 7.39 |

Each newly laid clutch now divides its parent-funded energy among all eggs laid. Old eggs receive an estimated budget when the save loads. The save already contained no living ants or flies, so the fresh maps provided the colony and fly recruitment comparisons.

## Repeat a trial

Run from the repository root. The diagnostic writes its JSON report under the system temporary directory by default.

```sh
npm run diagnose:equilibrium -- --seed 42 --seconds 900
npm run diagnose:equilibrium -- --save path/to/island.blob --seconds 60
```
