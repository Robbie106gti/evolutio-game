# Animal rendering and frame times

Open `gallery.html?species=fox` to compare newborns through elders. The age slider gives each growth interval equal space so the short baby stage is easy to inspect. It changes the gallery specimen only. On the island, maturation and longevity come from the live animal. The newborn label covers the first tenth of the time to maturity and remains part of the simulation's baby stage.

## Rendering budget

The island reuses instanced geometry for every animal. Below 9 CSS pixels per world unit at the camera target it draws compact mammals, snakes, turtles and crabs. Zooming in enables a padded camera frustum. Up to 24 nearby animals across all species share the budget for curved tails, projected coat and shell patterns, and face detail. The selected animal gets priority if large enough to see. Other animals continue to simulate offscreen. No population limit or save migration is involved.

Open `gallery.html?species=turtle` to compare walking, swimming and sleeping across five ages. Hatchling covers the first third of a turtle's time to maturity. The shell grows deeper as the turtle matures. The gallery uses a separate animation clock so a specimen can move while its age stays fixed.

## Desktop comparison

The starting snapshot contained 3,262 animals including 214 mammals, and 3,056 plants. The control used commit `c29308d`. Each run loaded a separate copy of the same established island, disabled writes, requested 1× simulation speed and orbited the camera in local Chrome with AMD Radeon graphics at 1280 × 800. Each view ran for 12 seconds with the first two seconds excluded. Camera distances were 155, 43 and 10 world units. Medium and close views centred on the densest starting mammal cluster.

| View | FPS before → after | 99th percentile interval in ms | Mean organism mesh update in ms | Mean triangles per frame |
| --- | ---: | ---: | ---: | ---: |
| Overview | 26.39 → 29.32 | 97.0 → 72.9 | 59.8 → 44.3 | 2.76M → 1.96M |
| Medium | 26.08 → 30.00 | 109.2 → 37.0 | 53.6 → 20.7 | 6.03M → 2.55M |
| Close | 26.25 → 29.99 | 103.0 → 48.5 | 51.3 → 18.2 | 5.99M → 2.20M |

An additional close-up test placed 500 extra mice within four world units of the origin on a test copy. It averaged 29.65 FPS with a 66.7 ms 99th percentile interval and a 72.9 ms worst interval. The widest view of the regular island had the longest single interval at 115.4 ms. A dense crowd can still hitch.

FPS measures the game's frame callbacks during continuous camera motion. The 30 FPS limiter now carries fractional intervals forward, which contributes to the average improvement. The mesh time includes building and binding organism instances and excludes GPU execution. Updates also happen on camera changes, so counts differ between runs. The new build recorded 8–18 mesh updates per measured view. These short runs describe local rendering performance. They do not establish simulation throughput or mobile performance.

## Cat, wolf, mouse and turtle follow-up

Repeated the same desktop test against `86be310`, with the 30 FPS limiter in both runs. The crowd test again added 500 mice to a separate copy of the starting snapshot.

| View | FPS before → after | 99th percentile interval in ms | Mean organism mesh update in ms |
| --- | ---: | ---: | ---: |
| Overview | 29.46 → 29.40 | 78.9 → 67.2 | 45.3 → 43.7 |
| Medium | 29.61 → 29.85 | 60.7 → 54.6 | 25.3 → 22.8 |
| Close | 29.76 → 29.99 | 54.6 → 48.5 | 19.9 → 17.7 |
| Close with extra mice | 29.43 → 29.51 | 78.8 → 66.8 | 36.4 → 32.6 |

Average rates stayed close to the cap. Individual frames still took up to 91.1 ms with the extra mice. Small differences between single runs may reflect timing and changes in the live simulation.

## Wildlife gallery and shared detail

Open `gallery.html?species=frog` to compare spawn, tadpole, froglet, adult and elder. Click a label to inspect one stage. The rotation slider turns the specimen around its own centre. Fish, birds, snakes, crocodiles and arthropods also use the five-stage gallery. The bird selector switches between raptors and insect eaters. These are stylised previews. Incubation uses the existing egg clock. The froglet tail shrinks as maturity approaches. The general bug, ant and crab use scaled young forms after incubation.

The live island and gallery share the same species models. At most 24 animals of any species get close-up detail on the island. The remaining animals use simpler shapes according to their projected size. Small joint segments use a separate batch with no individual shadows at medium distance. Close-ups retain shadowed legs. Eggs and larvae use a separate instanced batch with a mapping from every component to the original egg.

An early version stalled and lost its WebGL context in the extra-mice test. After separating the small joint geometry, increasing its initial buffer and omitting those individual shadows, two consecutive stress runs averaged 29.51 and 29.59 FPS. The worst interval was 84.9 ms. This is a local check on one GPU.

The final regular island pass averaged 29.73 FPS at overview, 29.72 at medium distance and 29.90 close up. The medium view drew 2.93 million triangles per frame compared with 2.57 million in the preceding pass. The close view rose from 2.22 million to 2.47 million. Devices with less graphics capacity may see a larger change in frame rate.
