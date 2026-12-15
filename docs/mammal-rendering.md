# Mammal rendering and frame times

Open `gallery.html?species=fox` to compare newborns through elders. The age slider gives each growth interval equal space so the short baby stage is easy to inspect. It changes the gallery specimen only. On the island, maturation and longevity come from the live animal. The newborn label covers the first tenth of the time to maturity and remains part of the simulation's baby stage.

## Rendering budget

The island reuses instanced geometry for every animal. Below 9 CSS pixels per world unit at the camera target it draws compact mammals, snakes, turtles and crabs. Zooming in enables a padded camera frustum and prioritises up to 24 nearby mammals for curved tails, projected coat patterns and face detail. The selected mammal gets priority if large enough to see. Other animals continue to simulate offscreen. No population limit or save migration is involved.

## Desktop comparison

The starting snapshot contained 3,262 animals including 214 mammals, and 3,056 plants. The control used commit `c29308d`. Each run loaded a separate copy of the same established island, disabled writes, requested 1× simulation speed and orbited the camera in local Chrome with AMD Radeon graphics at 1280 × 800. Each view ran for 12 seconds with the first two seconds excluded. Camera distances were 155, 43 and 10 world units. Medium and close views centred on the densest starting mammal cluster.

| View | FPS before → after | 99th percentile interval in ms | Mean organism mesh update in ms | Mean triangles per frame |
| --- | ---: | ---: | ---: | ---: |
| Overview | 26.39 → 29.32 | 97.0 → 72.9 | 59.8 → 44.3 | 2.76M → 1.96M |
| Medium | 26.08 → 30.00 | 109.2 → 37.0 | 53.6 → 20.7 | 6.03M → 2.55M |
| Close | 26.25 → 29.99 | 103.0 → 48.5 | 51.3 → 18.2 | 5.99M → 2.20M |

An additional close-up test placed 500 extra mice within four world units of the origin on a test copy. It averaged 29.65 FPS with a 66.7 ms 99th percentile interval and a 72.9 ms worst interval. The widest view of the regular island had the longest single interval at 115.4 ms. A dense crowd can still hitch.

FPS measures the game's frame callbacks during continuous camera motion. The 30 FPS limiter now carries fractional intervals forward, which contributes to the average improvement. The mesh time includes building and binding organism instances and excludes GPU execution. Updates also happen on camera changes, so counts differ between runs. The new build recorded 8–18 mesh updates per measured view. These short runs describe local rendering performance. They do not establish simulation throughput or mobile performance.
