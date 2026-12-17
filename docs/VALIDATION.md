# Rendering and performance

These runs used Chrome on Windows, Three.js 0.185.1, Node.js 24 and Playwright 1.60.0. WebGL 2 used ANGLE D3D11 on an NVIDIA GeForce RTX 3080 Laptop GPU. WebGPU used the native NVIDIA adapter. The test rejects a WebGL fallback when native WebGPU is requested.

## Distant draws

[Watch the flock](https://maxliebscher.github.io/animaJS/?species=starling&activity=flock) or [load the small GLB on its own](API.md#load-just-the-distant-models). In the distant rendering test, 18 flying starlings took eight ordinary instanced draws or one combined draw with `batchFar`. Both submitted 20,412 triangles.

`npm run batch` magnifies the distant geometry to make errors visible. On each renderer, 110 paired frames compare a two-level pack using ordinary instancing against its distant file alone with batching enabled. The frames cover single animals, groups, an empty submission and a return to one animal. In 43 pairs per renderer the draw count fell. Triangle counts matched. The largest mean of the per-pixel maximum colour-channel differences, normalised by foreground area, was under 0.69 on an 8-bit scale.

Choose a capacity close to the expected visible population. The optional batched mesh duplicates vertex data for rigid parts. Small skinned models use a shared joint palette for groups of up to 16 animals, limited to 240 joints per draw. Dense groups of one species can be more efficient with the default instancing. Both paths skip empty draws.

### File sizes

The 84 standard GLBs total 214,862,576 bytes. The 42 distant files together total 13,650,200 bytes. A flock of farmland birds can start with one 376,804-byte file. File sizes, model counts and checksums are in the [core](../assets/insects.json), [extended](../assets/extended.json) and [wildlife](../assets/animals.json) manifests.

The online specimen viewer requests a standard pair or one optional sculpt on first use and retains a small number of recent packs. The self-contained lab embeds all standard files. The [12 optional GLBs](https://github.com/maxliebscher/animaJS/tree/main/extras/sculpts) add 22,301,096 bytes if you download all of them. A single sculpt includes both levels and a 2K JPEG base colour image. Decoded GPU memory depends on texture format and mipmaps.

## Collection coverage

- `npm test` covers assembly, motion, deterministic replay, shared resources and the TypeScript API. Each of the 42 distant files also works alone. Birds have habitat and flight poses except for the grounded chick. Motion checks include contact on slopes and inverted terrain, replay across different frame rates, growing young and limb continuity.
- The [sculpt tests](https://github.com/maxliebscher/animaJS/blob/main/test/sculpts.test.mjs) bind each GLB and sample every supported action at both resolutions. They also measure edge stretch in selected poses. A separate horse test samples 24 poses each for walk, trot, canter, gallop, jump and grazing. The [feline tests](https://github.com/maxliebscher/animaJS/blob/main/test/carnivores.test.mjs) follow the raised paw through three grooming strokes and a pause at 120 samples per second.
- `npm run collection` covers every model on a plane at 3.2 s and on a globe at 1.16 s, at 640 × 416 on both renderers. The 1,052 comparisons match time, camera, wind, season, weather and hour against a hidden control. Near views used 1–11 animal draws and 2,213–63,600 triangles. The swimming swan used six draws and 34,412 triangles. The domestic cat used one draw and 53,471 triangles, the horse one and 51,784, and the Roman snail one and 35,226. Ripples, reflections and shadows have separate counters.
- `npm run ecology` exercises 21 cases per renderer, including weather, moisture, water access, light pollution, activity filters, harvesting, hunting, mobile layout and occlusion. The hunter samples the target's position at impact. A hidden or out-of-range target can escape.
- `npm run check:pages` verifies the built site under the repository path. The default view should request just the two core GLBs. It also checks the birds menu, every model pack, the optional sculpts, a hunt, swimming, a snail, the cat’s pounce, the school of fish and the minimal scene. The live check samples packs on demand.
- `npm run qa` covers offline use, notices, renderer switching, four minimal-host views, 14 viewport sizes and 64 core specimen views. A paused viewer with no changes submits no frames. Playback uses a 30 or 60 fps cap.

## Living habitats

[Try the 24 studies](WILDLIFE.md#try-the-encounters) or [connect your game](WILDLIFE.md#simulate-a-tile). The simulation can run without a renderer. Tests cover sight lines, movement and player alarms, hiding and return, prey choice, carried animals, reproduction, food recovery, immigration, departures and distance tiers. The capture tests include a missed strike after a target disappears and a second animal reuses its ID.

`npm run wildlife` checks all 24 encounters on each renderer, including changes to cover, weather, light and the observer. It also opens the self-contained file with networking disabled and exercises nine habitats. Run `npm run build` first.

### Mixed population

`npm run measure:wildlife` starts 256 animals and 64 habitat patches in a 36 × 38 metre tile. A moving camera looks across a meadow and river. The view uses a 23 m cut-off and switches to distant geometry beyond 12 body spans. The simulation changes update rate at 5 and 16 metres. After 25 warm-up frames, the test advances 120 frames at 1/60 s per step and draws to a 1920 × 1080 linear render target with 4× MSAA.

Add `-- --herd` to replace 24 slots with two copies of each mammal that supports a sculpt. Add `-- --sculpts` instead to repeat the herd setup with all twelve replacement meshes and their textures. The camera, initial actors and seed are identical between the two herd runs. Both enable close coats inside 2.9 spans. Body bounds can change which level the camera selects.

Both renderers reported the same median counts for each tile. The renderer’s own triangle and draw counters matched the layer on every frame. Samples count fresh pose evaluations.

| Tile | Residents | Visible | Far | Close | Samples | Draws | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Meadow | 254 | 97 | 91 | 0 | 20 | 60 | 349,703 |
| Herd | 254 | 108 | 91 | 2 | 36 | 74 | 866,912 |
| Herd with sculpts | 254 | 108 | 90 | 2 | 37 | 74 | 838,190 |

| Tile | Renderer | Simulation | Poses and grouping | Total CPU | CPU p95 | CPU maximum |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Meadow | WebGL 2 | 1.090 | 3.205 | 5.515 | 8.670 | 9.750 |
| Meadow | WebGPU | 0.905 | 3.665 | 7.110 | 10.635 | 51.205 |
| Herd | WebGL 2 | 0.870 | 3.975 | 6.390 | 9.375 | 48.370 |
| Herd | WebGPU | 0.860 | 4.545 | 7.955 | 10.805 | 52.260 |
| Herd with sculpts | WebGL 2 | 0.820 | 3.245 | 5.070 | 7.935 | 90.330 |
| Herd with sculpts | WebGPU | 0.795 | 4.460 | 7.560 | 11.670 | 90.950 |

Times are milliseconds. Simulation, poses and total CPU are separate medians. Total CPU includes submitting the animal pass through `renderer.render`. The maximum includes occasional frames above a 60 fps budget. The pass excludes asset loading, terrain, sky, host game logic, shadow maps, display conversion, post-processing and presentation. WebGPU timestamps were heavily quantised. Use the same test on your target machine and check the complete game before choosing a population limit.

## Core scene

The tables below are the 0.4 reference measurements for the original eight insects. The 0.5 population runs above include the new models.

`npm run measure` uses 1280 × 720, DPR 1, seed 1982, summer, sunlight, 1 m/s wind and 14:00, except for the caddisfly at 19:00. After 12 warm-up pairs the script records 45 pairs at successive 1/60 s simulation steps. The control reuses the first pass’s poses for camera tracking and submits zero insects. Each pair has identical world and projection matrices, time, wind, season, weather and hour.

The first eight rows isolate one near specimen. The next three show the same dragonfly, bee and ground beetle using their distant meshes. **Visible** counts animals accepted by the distance, frustum and planet tests. **Extra** includes shadows and the whirligig's one-draw wake. The host also culls the hidden land and its shadows. Looking across the globe from the far side added zero animal draws on both renderers.

| Test | Visible | Animal draws | Triangles | Extra draws | Extra triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dragonfly | 1 | 5 | 15,714 | 6 | 21,712 |
| Bumblebee | 1 | 5 | 7,620 | 6 | 13,484 |
| Ground beetle | 1 | 2 | 8,930 | 4 | 17,860 |
| Damselfly | 1 | 5 | 6,326 | 6 | 10,192 |
| Hoverfly | 1 | 3 | 6,940 | 4 | 12,964 |
| Hawk-moth | 1 | 5 | 9,682 | 6 | 17,552 |
| Whirligig beetle | 1 | 3 | 5,204 | 7 | 12,616 |
| Caddisfly | 1 | 5 | 4,908 | 6 | 8,840 |
| 2 m, bee centred | 3 | 12 | 5,033 | 16 | 9,778 |
| Plane overview | 3 | 12 | 5,033 | 16 | 9,778 |
| Sphere overview | 3 | 12 | 5,033 | 16 | 9,778 |
| Opposite side | 0 | 0 | 0 | 0 | 0 |

### Full scene timings

Columns show **with animals / without animals**. Times are median milliseconds, plus the 95th percentile CPU time for enabled frames. CPU includes the host's updates and submission through `renderer.render`. GPU uses `EXT_disjoint_timer_query_webgl2` or WebGPU `timestamp-query`. Quantisation and other workloads can obscure small differences. The samples exclude loading, shader warm-up, screenshot encoding and display synchronisation. Benchmark on the intended hardware before choosing a population limit.

#### WebGL 2

| Test | Draws | Triangles | CPU ms | GPU ms | CPU p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dragonfly | 8 / 2 | 66,570 / 44,858 | 0.455 / 0.300 | 0.234 / 0.147 | 0.525 |
| Bumblebee | 11 / 5 | 121,062 / 107,578 | 0.455 / 0.295 | 0.218 / 0.153 | 0.615 |
| Ground beetle | 8 / 4 | 150,622 / 132,762 | 0.430 / 0.245 | 0.211 / 0.184 | 0.545 |
| Damselfly | 9 / 3 | 12,162 / 1,970 | 0.460 / 0.280 | 0.120 / 0.051 | 0.610 |
| Hoverfly | 9 / 5 | 120,542 / 107,578 | 0.375 / 0.245 | 0.188 / 0.133 | 0.605 |
| Hawk-moth | 11 / 5 | 125,130 / 107,578 | 0.375 / 0.230 | 0.169 / 0.099 | 0.550 |
| Whirligig beetle | 9 / 2 | 57,474 / 44,858 | 1.075 / 0.240 | 0.199 / 0.118 | 1.525 |
| Caddisfly | 9 / 3 | 10,810 / 1,970 | 0.385 / 0.225 | 0.126 / 0.054 | 0.525 |
| 2 m, bee centred | 46 / 30 | 637,106 / 627,328 | 0.725 / 0.445 | 0.590 / 0.489 | 0.915 |
| Plane overview | 46 / 30 | 637,106 / 627,328 | 0.595 / 0.365 | 0.559 / 0.456 | 0.750 |
| Sphere overview | 46 / 30 | 631,722 / 621,944 | 0.625 / 0.390 | 0.496 / 0.380 | 0.780 |
| Opposite side | 1 / 1 | 87,232 / 87,232 | 0.260 / 0.225 | 0.161 / 0.162 | 0.360 |

#### Native WebGPU

| Test | Draws | Triangles | CPU ms | GPU ms | CPU p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dragonfly | 9 / 3 | 68,553 / 46,841 | 0.630 / 0.435 | 0.197 / 0.197 | 0.860 |
| Bumblebee | 12 / 6 | 123,045 / 109,561 | 0.600 / 0.455 | 0.197 / 0.197 | 0.800 |
| Ground beetle | 9 / 5 | 152,605 / 134,745 | 0.610 / 0.485 | 0.197 / 0.197 | 0.740 |
| Damselfly | 10 / 4 | 14,145 / 3,953 | 0.835 / 0.585 | 0.066 / 0.066 | 1.005 |
| Hoverfly | 10 / 6 | 122,525 / 109,561 | 0.595 / 0.455 | 0.197 / 0.197 | 0.780 |
| Hawk-moth | 12 / 6 | 127,113 / 109,561 | 0.670 / 0.465 | 0.131 / 0.131 | 0.880 |
| Whirligig beetle | 10 / 3 | 59,457 / 46,841 | 1.525 / 0.455 | 0.197 / 0.131 | 2.385 |
| Caddisfly | 10 / 4 | 12,793 / 3,953 | 0.705 / 0.435 | 0.066 / 0.066 | 0.905 |
| 2 m, bee centred | 47 / 31 | 637,107 / 627,329 | 1.165 / 0.705 | 0.590 / 0.590 | 1.585 |
| Plane overview | 47 / 31 | 637,107 / 627,329 | 1.180 / 0.780 | 0.524 / 0.524 | 1.705 |
| Sphere overview | 47 / 31 | 631,723 / 621,945 | 0.920 / 0.510 | 0.328 / 0.328 | 1.145 |
| Opposite side | 2 / 2 | 87,233 / 87,233 | 0.440 / 0.375 | 0.131 / 0.131 | 0.620 |

## Contacts and motion

- The core ground sampler held each planted foot at the same chart coordinates while the surface moved. Four patches, including an inverted normal, were sampled at 421 times each. There were always three or six feet in stance.
- Mesh checks cast rays at actual rendered triangles at 21 instants per surface. The largest planted toe error over 162 tests was 0.0133 mm. All 252 bee toe samples were within 0.00006 mm of the moving socket plane. The pollen mesh has small relief around this plane. The static feet on the core bee move with the body.
- The whirligig's upper and lower eye centres stayed on opposite sides in 84 paired tests against the animated mesh. Minimum separation from the surface exceeded 0.58 mm.
- `npm run regional` checks the 26 additional insect profiles on both surfaces and renderers. Maximum contact residuals were below 0.034 mm for ground and water, and below 0.00005 mm for flower planes and articulated leg targets. See `regional.json` for the separate contact categories. The other 50 insects sharing movement profiles have less detailed contact tests.
- A single dragonfly forewing rendered against black and white in linear colour yielded 48,466 partially transmitting pixels in WebGL 2 and 48,428 in WebGPU. Both retained 0.699 mean background contrast over those pixels. Normal display blending and tone mapping can still look different.

### Visibility at two metres

`npm run motion` captured the unscaled centre 100 × 100 pixels of a 1920 × 1080 frame at 37° vertical FOV. Each row samples one second at 121 instants, then takes every second and fourth sample for the lower rates. No sampled frame lost the complete signal. The interactive viewer stays capped at 60 or 30 FPS.

**Pixels** lists the minimum and median number of pixels with an absolute channel change above 8/255 versus an identical control. The signal can include contact shadows and the whirligig's wake. **Step** is the 95th percentile relative change in their summed maximum-channel contrast between adjacent samples, divided by the greater of the two sums. Columns read **30 / 60 / 120 Hz**. This detects abrupt contrast changes including genuine movement, turns and background changes. It is not a recognition score.

| Test | Start, s | GL pixels | GPU pixels | GL step | GPU step |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dragonfly | 0.7 | 211 / 330 | 164 / 301 | 0.103 / 0.086 / 0.045 | 0.126 / 0.141 / 0.076 |
| Bumblebee | 1.67 | 114 / 138 | 101 / 107 | 0.106 / 0.065 / 0.048 | 0.107 / 0.100 / 0.076 |
| Ground beetle | 2.67 | 320 / 342 | 253 / 264 | 0.037 / 0.024 / 0.019 | 0.024 / 0.021 / 0.019 |
| Damselfly | 1.04 | 63 / 77 | 63 / 76 | 0.236 / 0.173 / 0.120 | 0.236 / 0.172 / 0.150 |
| Hoverfly | 2.14 | 52 / 62 | 32 / 36 | 0.098 / 0.079 / 0.052 | 0.260 / 0.232 / 0.161 |
| Hawk-moth | 1.81 | 193 / 226 | 194 / 225 | 0.177 / 0.173 / 0.120 | 0.192 / 0.191 / 0.132 |
| Whirligig beetle | 0.5 | 35 / 45 | 23 / 32 | 0.132 / 0.123 / 0.109 | 0.137 / 0.169 / 0.183 |
| Caddisfly | 1.15 | 52 / 84 | 53 / 87 | 0.357 / 0.282 / 0.177 | 0.374 / 0.272 / 0.163 |

The caddisfly had the largest 30 Hz contrast change in the original eight. The additional 26 profiles also passed without a total loss of contrast in the sampled intervals. The garden ant sometimes changed only four pixels in WebGPU or five in WebGL. Use macro views for identification. See `motion.json` and `regional-motion.json` for the full readings.

The test commands write their logs and comparison images to `test-results/`. The [regional guide](REGIONS.md) covers habitat assumptions.
