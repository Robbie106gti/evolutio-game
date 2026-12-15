# Starting diversity on Verdant Island

The revised start helped spiders and scorpions establish early generations. Ant colonies still failed, and crabs disappeared on two maps. The extra species present on day three came with higher total animal counts. This is an early comparison, with no evidence yet of a long-term equilibrium.

## Three days on matching seeds

Each run began with 232 animals and 17 species. The control uses the first three days of the [ant trail trials](ant-trail-recovery.md), with the same simulation rules as d330a0c. New runs used the revised start in f446b99. The shoreline fallback for raised terrain was added during the trials. All three standard starting worlds matched the tested ones byte for byte. Changing the founder mix changes the sequence of random draws after the initial vegetation, so these are matched maps with different individual histories. Counts, placement and age changed together.

| Seed | Living species before → after | Including viable eggs | Animals before → after | Plants before → after |
| --- | ---: | ---: | ---: | ---: |
| 42 | 15 → 15 | 15 → 16 | 544 → 578 | 2,026 → 2,025 |
| 123 | 14 → 15 | 14 → 15 | 676 → 812 | 1,888 → 1,931 |
| 7823 | 14 → 14 | 14 → 14 | 545 → 741 | 2,041 → 1,997 |

Counts below follow seed order 42, 123, 7823. The last column counts distinct animals born or hatched during each new trial whose own offspring were observed being born or hatching. An egg-only count means there were zero living animals at the census.

| Species | Founders | Day 3 before | Day 3 after | Island-born parents after |
| --- | ---: | ---: | ---: | ---: |
| fox | 4 → 4 | 5 / 8 / 14 | 9 / 6 / 8 | 2 / 0 / 1 |
| wolf | 3 → 4 | 8 / 3 / 5 | 4 / 9 / 19 | 0 / 2 / 5 |
| fish | 32 → 28 | 36 / 38 / 39 | 40 / 35 / 32 | 25 / 23 / 23 |
| turtle | 10 → 6 | 14 / 13 / 19 | 10 / 16 / 13 | 0 / 0 / 1 |
| crocodile | 5 → 4 | 28 / 30 / 13 | 13 / 19 / 29 | 0 / 0 / 2 |
| frog | 18 → 8 | 72 / 59 / 60 | 139 / 82 / 115 | 72 / 58 / 53 |
| mouse | 50 → 50 | 162 / 211 / 163 | 237 / 273 / 179 | 114 / 130 / 87 |
| cat | 8 → 6 | 11 / 8 / 5 | 6 / 8 / 9 | 1 / 0 / 1 |
| spider | 5 → 10 | 0 / 0 / 0 | 4 / 4 / 1 | 35 / 12 / 3 |
| scorpion | 4 → 8 | 5 / 9 / 6 | 14 / 53 / 15 | 8 / 28 / 8 |
| crab | 5 → 8 | 2 / 1 / 6 | 3 / 0 / 0 | 2 / 0 / 0 |
| mosquito | 6 → 8 | 8 / 5 / 3 | 7 / 77 / 25 | 15 / 114 / 41 |
| fly | 6 → 8 | 68 / 0 / 0 | 2 eggs / 67 / 0 | 56 / 79 / 4 |
| ant | 6 → 24 | 0 / 0 / 0 | 0 / 0 / 0 | 9 / 4 / 12 |
| bug | 42 → 40 | 48 / 221 / 119 | 51 / 106 / 245 | 91 / 105 / 281 |
| bird | 18 → 12 | 28 / 45 / 46 | 37 / 43 / 27 | 11 / 10 / 5 |
| snake | 10 → 4 | 49 / 25 / 47 | 4 / 14 / 24 | 0 / 1 / 4 |

## What to check next

- Ants hatched 415 workers across the three runs. Predators killed 302 of 487 ants that died. Birds accounted for 145, spiders 79 and frogs 60. All 79 spider kills were on seed 42, where the closest spider initially stood more than 18 units from either hill. Track encounters later in the run before increasing starting separation.
- Starvation accounted for 27 of 48 crab deaths. Compare food within reach of the shoreline with adult energy expenditure before increasing their starting numbers.
- Snakes fell from 121 to 42 at the combined day-three census. Mice rose from 536 to 689 and frogs from 191 to 336. Follow prey recovery and access to food over ten days before adopting the start as a lasting fix.

To reproduce the revised run, repeat with seeds 42, 123 and 7823 using natural mating, no introductions and 5,400 normal ticks per map.

```sh
node scripts/equilibrium-diagnostics.mjs --seed 42 --days 3 --sample-every 180 --foraging --progress --output reports/founder-shore/42.json
```
