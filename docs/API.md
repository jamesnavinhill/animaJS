# animaJS API

[Open the lab](https://maxliebscher.github.io/animaJS/) · [Living habitats](WILDLIFE.md) · [All animals](https://maxliebscher.github.io/animaJS/?catalog&pause) · [Minimal scene](https://maxliebscher.github.io/animaJS/example.html)

[![A dragonfly, a bumblebee and a ground beetle](media/field.webp)](https://maxliebscher.github.io/animaJS/?camera=ride)

The [declarations](../src/index.d.ts) describe the core. It imports Three.js and has no dependency on the DOM, a renderer, a clock, a game or an asset server. [The optional loader](../src/loader.js) imports the Three.js [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html). Use the host's own Three.js instance.

## Animal catalogue

`animalSpecies` contains 263 immutable records with `key`, `kind`, `name`, `latin`, `pack` and `motion`. `animalPacks` gives 42 display labels, `animalPackFiles(pack)` returns the near and far filenames, and `birdKeys` selects the 70 bird entries. Bird records also give `length`, `span` in metres, `beat` in display cycles per second, `profile`, `habitat` and the default `activity`. The 84-key `insectSpecies` table is retained for existing hosts. Use the animal table to include both glow-worms, the house mosquito and the plumed midge.

`animalLibrary(nearGltf, farGltf?)` and `loadAnimalWorld(nearUrl, farUrl?, manager?)` use the same validated format as the insect entry points below. `loadAnimalPack(baseFolder, pack, manager?)` resolves the pair for any of the 42 packs. Load one map per required pack and share its models. The 31 [additional packs](../assets/animals.json) cover these groups.

| Pack | Count | Motion |
| --- | ---: | --- |
| `litter` | 2 | A wingless female glow-worm raises its abdomen. An earthworm alternates extension and contraction along 24 sections. |
| `mammals` | 5 | European mole, common vole, common shrew, wood mouse and edible dormouse, with foot targets, pauses, head and tail motion |
| `amphibians` | 5 | Three leaping frogs with solved hind legs and two walking salamanders with flexible tails |
| `hedges`, `farmland`, `treetops`, `streets` | 32 | Garden, field, woodland and town birds |
| `raptors`, `riverside`, `waterbirds` | 24 | Raptors and owls, river birds and swimmers |
| `carnivores` | 2 | Domestic cat and red fox with articulated paws, spine, head, ears, jaw and tail |
| `woodlandEdge` | 4 | Squirrel, hedgehog, hare and rabbit with separate bounding and walking cycles |
| `reptiles` | 6 | Two walking lizards, the legless slow worm and three snakes with travelling bends |
| `freshwater` | 2 | Roach and stickleback with articulated spines, fins and tails |
| `gastropods` | 2 | Roman snail and red slug with rhythmic foot contraction and retractable feelers |
| `twilight` | 4 | Common house mosquito, plumed midge, male lesser glow-worm and common pipistrelle |
| `deer`, `boars`, `highlands` | 18 | Four-beat walks, grazing or rooting, trots, gallops and species-specific displays |
| `mustelids`, `predators` | 14 | Long-bodied bounds, pursuit, digging, pouncing and the bear's upright stance |
| `burrows`, `riverbank` | 10 | Hops, short steps and surface swimming |
| `gamebirds`, `poultry` | 14 | Walking, feeding, flushing and flock flight, with separate actions for chicks and waterfowl |
| `equines`, `cattle`, `flock` | 20 | Hoof contacts, body roll and family groups, including the mare and foal |
| `farmyard`, `companions`, `cats` | 15 | Pigs, rabbits, dogs, kittens and adult cat breeds |

### Sample an animal

`makeAnimalMotion({ model, phase?, ...providers })` dispatches to the appropriate motion factory. Pass an elapsed time in seconds and optional world wind to the resulting function. Supply a separate sampler for each independent animal. Returned vectors, matrices and poses are reused. Pass the intact pose to `makeAnimalGroup(...).place(pose)`, including the `transforms` map. An array in that map places repeated parts. A null transform hides the part. Keep the same sampler when changing lenses or renderer.

| Model or activity | Required provider | Notes |
| --- | --- | --- |
| Original 84 | See [motion factories](#motion-factories) | The named insect factories are still available. |
| `litter`, `mammals`, `amphibians` | `ground` | A local surface with metre coordinates. A mammal can also follow `path(seconds, outVector2)`. |
| `carnivores`, `woodlandEdge`, `reptiles`, `gastropods` | `ground` | Use a continuous `path(seconds, outVector2)` for host-directed movement. |
| `freshwater` | `water` | Coordinates follow the chart. The fish swim below it. |
| `twilight` | `ground` or `water` | The height reference and optional path follow the local surface. |
| Bird `flight` | `ground` | A smooth height reference, optional `path(seconds, outVector2)` and wind. The hand rotates about the moving wrist. |
| Bird `perch` | `perch(frame)` | A socket under the feet. An unavailable branch returns a null pose. |
| Bird `ground` | `ground` | The two feet follow local grade independently and keep the animated step height. |
| Bird `swim` | `water` | A moving surface. `pose.uv` gives chart coordinates for a host wake. |
| Bird `wade` | `water` | Add `bed` for shallow water with a known bottom. The body and feet then follow the bed independently of waves. |

Supply `bed` as a surface using the same metre coordinates as `water`, for example `makeAnimalMotion({ model: heron, activity: 'wade', water, bed })`. Without it, waders retain their water-relative depth even when `ground` is also present. The host chooses a walking patch with a smooth bed and appropriate depth. Foot support samples the terrain under each toe and adjusts leg reach. It does not choose routes or prevent sliding along the surface.

Adult birds support `flight` and the activity named by their `habitat`. The chick stays on foot. Omit `activity` for the default. The lab's **Flock** places 18 independent flight samplers under a shared heading. A game can supply its own flock paths. Swimming and flying are separate poses. The swan has a continuous flight profile and a curved display neck with a shared breast ring in water. These activity selectors do not interpolate take-off and landing. The lab's ripples, perches, glowing halo and close-up lighting are optional host effects.

`makeAnimalView` and `makeAnimalGroup` follow the [camera pass](#submit-a-camera-pass) below. Use a longer `maxDistance` and fewer `nearSpans` for birds than for insects. The lab uses 120 m and six spans for birds. The host can cull whole cells before evaluating poses. Keep population updates independent of the camera.

### Glow-worms

The `litter` pack contains `glow-worm`, the wingless female of the common glow-worm. The `twilight` pack contains `lesser-glow-worm`, the flying male of a different species. Supply `hour`, `sunset`, `sunrise`, `artificialLight` and `weather` in the motion frame to control their signals. With no hour, both samplers show a display by default. A host can read `pose.glow` from 0 to 1 and attach a halo to `pose.transforms.lantern` in model space. The male also accepts `wingOpen` from 0 to 1. Its wingbeats are slowed in the lab.

### Cat and fox motion

The `carnivores` pack supports `walk`, `stalk`, `trot`, `run`, `jump`, `sit`, `groom`, `sleep` and `idle`. Pass the activity when creating the sampler or supply `gait` per sample. The four moving cycles have different phase offsets, support intervals and paw clearance. A joint chain follows the shoulders and hips. The jump includes a crouch, push, ballistic flight, front paw contact and hind paw recovery. See the [movement references](../THIRD_PARTY.md#motion-references).

```js
import { makeAnimalMotion, makeSurface } from 'animajs'
import { loadAnimalPack } from 'animajs/loader'

const pair = await loadAnimalPack('/animals', 'carnivores')
const walk = makeAnimalMotion({
  model: pair.get('domestic-cat'), ground: makeSurface(), activity: 'walk',
  path: (seconds, out) => out.set(0.53 * seconds, 0)
})
const pose = walk({ seconds: 0.45 })
```

Use local metres in the two coordinates of `path`. The sampler reads neighbouring timestamps, including before zero, to place the feet. A host that already integrates a pounce can pass `jumpPhase` (0 at takeoff, 1 at landing) and a positive `jumpSeconds` for the airborne interval. The sampler supplies the vertical arc. The [simulation adapter](WILDLIFE.md#render-a-tile) handles this integration and blends changes of gait. See [the jump](https://maxliebscher.github.io/animaJS/?species=domestic-cat&activity=jump&t=0.52) or [a live stalk](https://maxliebscher.github.io/animaJS/?living=cat).

### Herds and hoof motion

Load `equines` for `horse` and `foal` or `cattle` for `cow` and `calf`. Use the same sampler with `activity: 'walk'`, `'trot'`, `'gallop'`, `'jump'`, `'graze'`, `'alert'`, `'idle'` or `'rest'`. Riding horses can also canter. The [lab action lists](https://github.com/maxliebscher/animaJS/blob/main/example/activities.js) and [motion notes](MOTION.md) describe the choices for other animals. In the lab, append `&contacts=1` to inspect toe planting and the moving skeleton.

The [wildlife layer](WILDLIFE.md#render-a-tile) coordinates family movement, scales the contact frame as young grow and blends transitions between gaits. Direct samplers are seekable. A host that needs smooth switches can use the layer or provide its own transition policy.

### Optional textured models

`animajs/loader` exports `sculptKeys` and `loadAnimalSculpt(baseFolder, key, manager?)`. The [twelve replacements](https://github.com/maxliebscher/animaJS/tree/main/extras/sculpts) live separately from `assets/`. Host the desired GLBs in your own public folder. One request returns a one-entry library with both levels. The high-resolution material uses the embedded base colour. The distant surface uses vertex colours.

```js
import { loadAnimalSculpt } from 'animajs/loader'
import { addCloseDetail } from 'animajs/detail'

const library = await loadAnimalSculpt('/sculpts', 'horse')
const horse = addCloseDetail(library.get('horse'))
```

Pass `horse` to `makeAnimalMotion` and `makeAnimalGroup` as usual. The [lab comparison](https://maxliebscher.github.io/animaJS/?species=horse&activity=walk&sculpt=1&detail=close) switches with **M**. Keep the two original libraries alive when combining models from different owners. Dispose the groups before disposing the source libraries.

### Optional close detail

```js
import { addCloseDetail } from 'animajs/detail'
import { makeAnimalGroup, makeAnimalView } from 'animajs'

const cat = addCloseDetail(pair.get('domestic-cat'), { density: 1 })
const cats = makeAnimalGroup(scene, cat, 4, { batchFar: true })
const view = makeAnimalView({ closeSpans: 3.65, nearSpans: 19, maxDistance: 60 })
```

Call `addCloseDetail` once **before** creating any groups for that model. It returns the model, with a generated close level on supported bird and mammal rigs. Repeating the call reuses it. A distant-only model or a model of another kind is unchanged. Density is a multiplier in (0, 2]. The fibre and feather triangles share their base geometry's draw, including joint weights where needed. Generate this level only for animals likely to approach the camera. Release it with the original library.

With paired files, the view switches to the far level beyond `nearSpans × model.span`. Inside `closeSpans × model.span` it uses the optional close level if present. Set `closeSpans: 0` to disable it. `stats.close` is part of `stats.near`, so `near + far === visible`. The base domestic cat uses 1,848 triangles at distance, 41,931 at standard detail or 53,471 with the full coat. Its optional sculpt uses 2,260, 32,758 and 44,298 respectively. Each uses one draw for an individual. Compare [automatic](https://maxliebscher.github.io/animaJS/?species=domestic-cat&activity=walk&panel), [standard](https://maxliebscher.github.io/animaJS/?species=domestic-cat&activity=walk&detail=standard&panel) and [far](https://maxliebscher.github.io/animaJS/?species=domestic-cat&activity=walk&detail=far&panel) in the lab.

### Load just the distant models

For a flock that stays in the distance, request only the file returned by `animalPackFiles(pack).far`. The farmland file is 376,804 bytes. The paired files are 7,908,872 bytes. The GLB records its own level. Loading it alone skips the high-detail slots, uses the distant legs where applicable and reports each submission in `stats.far`, even when the camera is close.

```js
import { animalPackFiles, makeAnimalGroup, makeAnimalMotion } from 'animajs'
import { loadAnimalWorld } from 'animajs/loader'

const distant = await loadAnimalWorld('./assets/' + animalPackFiles('farmland').far)
const model = distant.get('starling')
const flock = makeAnimalGroup(scene, model, 18, { batchFar: true })
// Provide one surface per path or a common surface and a path per bird.
const fly = paths.map((path, i) => makeAnimalMotion({
  model, activity: 'flight', ground, path, phase: i * 0.47,
}))

function placeFlock(seconds, view) {
  flock.reset(view)
  for (const sample of fly) flock.place(sample({ seconds }))
  return flock.finish()
}
```

Here `paths` contains 18 functions with the [bird path signature](#sample-an-animal). A host can also pass its single preloaded GLTF to `animalLibrary`. A single level stays fixed. Use both files from the start for animals the camera will approach, or replace the group with a paired one at a tile change. Dispose the old group before releasing its library.

### Reduce distant draws

`makeAnimalGroup(parent, model, capacity, { batchFar: true })` optionally combines compatible distant opaque parts with the same standard material. Each slot is a rigid bone using the original placement matrix. Its index range follows the active part counts. Close meshes, transparent parts, the swan's display neck and mantle, and folding webbed feet keep their instanced draws. A combined mesh needs additional storage proportional to the requested capacity. Groups fall back to instancing above 65,534 vertices or 240 joints per material, and for materials with fewer than three eligible parts. Keep the default for dense single-species colonies until measured. See [WebGPU measurements](VALIDATION.md#distant-draws).

Distant weighted skins can also share a draw. The group allocates a block on demand, with up to 16 animals, 240 joints and 65,534 vertices per block. Each animal still has its own pose. A partial block draws only its occupied indices. The close and standard skins each use one draw per visible animal.

## Choose a site

The [optional ecology module](../src/ecology.js) imports no renderer or GLB loader. Query it when streaming a tile, when conditions change or at scheduled activity boundaries. The 210 keys in `regionalAnimalKeys` have explicit presets in `habitatRules`. Other keys stay available in the manual catalogue.

```js
import { animalSpecies } from 'animajs'
import { animalActivity, selectAnimals } from 'animajs/ecology'

const site = {
  biome: 'meadow', month: 7, hour: 22.5, sunrise: 5.5, sunset: 21,
  weather: 'cloud', moisture: 0.8, cover: 0.55,
  flowers: true, nearWater: true, artificialLight: false,
}
const candidates = selectAnimals(site)
const packs = new Set(candidates.map(key => animalSpecies[key].pack))
const { active, reason, layer } = animalActivity('glow-worm', site)
```

`biomes` includes `meadow`, `garden`, `hedgerow`, `farmland`, `woodland`, `pond`, `river`, `town` and `alpine`. The site needs a biome. Local time defaults to 14 h, sunrise to 6 h and sunset to 19 h. A month from 1 to 12 overrides `season`. The presets use representative months 5, 7, 9 and 1 for spring, summer, autumn and winter. Weather accepts `sun`, `cloud` or `rain`. The defaults are summer and sun.

Normalized soil moisture and plant cover range from 0 to 1. Omitted values follow weather and biome. Water defaults to present at ponds and rivers. Set `nearWater` explicitly for a meadow with a ditch or a temporarily dry bank. Flower patches default to available and artificial light defaults to off. `flowers` describes a whole patch. Harvesting one bloom is handled by the individual socket below.

Use the returned `layer` to find a surface or socket. For example, give an earthworm a soil patch, a dormouse a branch and a swallow a clear air corridor. The host chooses coordinates, density, occupancy and local distribution. An inactive result gives a short English `reason`. The [regional notes](REGIONS.md) explain the seasonal and geographic assumptions.

For a live population, use [`createWildlife` and `makeWildlifeLayer`](WILDLIFE.md). They handle target selection, cover, interruptions, breeding, movement and the visible poses. The sampler below is useful for a fixed, seekable comparison.

## Pair a predator and prey

`makeVoleHunt` samples one encounter independently of the renderer. It supports `kestrel`, `buzzard` and `barn-owl`. Keep the same vole in the same group throughout. The host owns prey selection, reservation, consequences and any later respawn.

```js
import { makeSurface } from 'animajs'
import { loadAnimalPack } from 'animajs/loader'
import { makeVoleHunt } from 'animajs/hunt'

const [birds, mammals] = await Promise.all([
  loadAnimalPack('./assets', 'raptors'),
  loadAnimalPack('./assets', 'mammals'),
])
const hunt = makeVoleHunt({
  predator: birds.get('kestrel'),
  vole: mammals.get('common-vole'),
  ground: makeSurface(),
  site: { biome: 'meadow', month: 7, hour: 14, cover: 0.25 },
})
const encounter = hunt({ seconds: 6.4 })
// After resetting both groups, place encounter.predator and encounter.prey.
```

The result contains `state`, `caught`, `strikeTime`, `grip`, `contact`, `missDistance` and both poses. The predator brakes into the catch, compresses its legs, starts the downstroke and accelerates into a banked turn. The local study starts with a patrol. A sighting at 2.2 s can lead to hovering or gliding, a dive, a reach and either a carry or a miss. The aim locks at 5.64 s. The actual position is checked at 6 s within a 0.027 m reach. A successful strike binds the vole's back to the midpoint between the feet. High cover causes the default trail to turn late. A custom `preyPath(seconds, outVector2)` writes ground coordinates in metres. `available(seconds)` controls whether the host permits a sighting and catch.

Make the path, availability and ground sampler deterministic and defined around the requested time. The sampler revisits earlier instants and estimates velocities with adjacent samples. When replaying or skipping frames, handle a catch once per encounter in the host. A site is evaluated at construction. Create a new encounter if the site changes. Only the lab loops it after 16 seconds. `makeKestrelHunt({ kestrel, ... })` is a convenience wrapper.

## Load a catalogue

```js
import { insectLibrary, makeInsectView, makeInsectGroup } from 'animajs'

const models = insectLibrary(nearGltf, farGltf)
const dragonflies = makeInsectGroup(scene, models.get('dragonfly'), 8)
const view = makeInsectView({ nearSpans: 19, maxDistance: 12 })
```

Pass complete GLTF results. `insectLibrary(gltf, distant?)` reads every entry of `gltf.scenes`. It returns a `Map<string, InsectModel>`. Each scene needs its exported `key`, `span`, `foot` and direct child meshes with named `part` metadata. Positions are local hinge origins. Wing sides must be ±1. The optional second file must match the keys, scales, foot heights, part names, sides, roles, rows and pivots. Mismatches throw. When loading one GLB, the scene keeps its baked level at every distance.

`loadInsectWorld(url, distantUrl?, manager?)` returns a promise for the same map. It accepts a string or URL for each GLB and an optional Three.js loading manager. Use `null` for the second argument when passing a manager and a single file. Copy both files and [their full notice](../assets/credits/InsectWorld.txt) to the host's static asset directory. Point the loader at the resulting URLs.

The [installation guide](../README.md#quick-start) uses the package exports `animajs`, `animajs/loader`, `animajs/ecology`, `animajs/hunt` and `animajs/assets/*`. Serve the model files from a public asset folder. In a source checkout, use the corresponding relative paths under `src/`.

### Select a pack

`insectSpecies` is a read-only table indexed by model key. Each record contains `key`, `name`, `latin`, `pack` and `motion`. The table can be read without loading any meshes. `insectPacks` maps each pack key to its display name. `packFiles(pack)` returns `{ near, far }` filenames and rejects unknown keys. `loadInsectPack(baseFolder, pack, manager?)` loads both GLBs. Pass a folder URL without query parameters. For signed URLs or other layouts pass two explicit URLs to `loadInsectWorld`.

| Pack | Count | Examples |
| --- | ---: | --- |
| `core` | 8 | Dragonfly, bumblebee, ground beetle, damselfly, hoverfly, hawk-moth, whirligig and caddisfly |
| `meadow` | 8 | Honey bee, seven-spot ladybird, monarch |
| `grass` | 8 | Locust, mantis, treehopper |
| `pond` | 8 | Water strider, diving beetle, crane fly |
| `woodland` | 8 | Stag beetle, cicada, ichneumon wasp |
| `floor` | 8 | Carpenter ant, tiger beetle, mole cricket |
| `garden` | 8 | Firefly, weevil, click beetle |
| `tropics` | 4 | Hercules beetle, orchid mantis |
| `shelter` | 3 | Termite soldier, house fly, German cockroach |
| `butterflies` | 12 | European peacock, red admiral, Old World swallowtail |
| `lowlands` | 9 | European stag beetle, firebug, pond skater |

These are units of loading. The frozen array `centralEuropeanKeys` lists the 31 [regional candidates](REGIONS.md) without importing any geometry. Choose the habitat and season in the host. Cache one map per loaded pack and share its models across groups. An application can prefetch the next pack before switching areas.

## Submit a camera pass

```js
function renderPass(camera, visibleActors, seconds, wind) {
  view.update(camera)
  dragonflies.reset(view)
  for (const actor of visibleActors) {
    dragonflies.place(actor.motion({ seconds, wind }))
  }
  const stats = dragonflies.finish()
  renderer.render(scene, camera)
  return { ...stats }
}
```

1. Set the camera's projection and transform first. For native WebGPU set `camera.coordinateSystem` to `WebGPUCoordinateSystem` before the first visibility update and refresh its projection.
2. Call `view.update(camera)` once per camera pass. Set `view.planet = { center, radius }` for an opaque sphere. Choose a radius that stays inside all visible relief. Use `null` on a flat map. The test uses a camera-to-bound segment, the view frustum and the range limit. The group inflates the bound by the contact offset.
3. Call `group.reset(view)` once per species, even if a species was active last frame and is now inactive. `reset()` without a view delegates all culling to the caller and uses near meshes.
4. Call `place(pose)` for each candidate. A missing pose or `visible: false` skips the candidate. A culled pose consumes no capacity. Visible overflow throws. The return value is the current body origin or `null`. Copy the vector if needed after the next placement.
5. Call `finish()` once, then render. Read `visible`, `near`, `far`, `culled`, `triangles` and `calls`. The statistics object is reused. Counts describe submitted instances after library culling and before the depth test. Shadows, the lab's water wake, overlays and host passes are separate. No populated mesh means zero draws.

Each occupied part and detail level uses one [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html). `nearSpans` is a distance in multiples of the model's exported reference span. At 19 spans a 25 mm bee switches detail beyond 475 mm. Both levels have the same physical size and use the same wing phase. A parent near the active patch preserves local float precision in large worlds. Update it before `reset`. Instances use the inverse parent transform and reject mirrored or singular parents.

For large maps, call `view.visible(patchCentre, patchRadius)` before evaluating the motions in each patch. Include the longest excursion and the model radius in that bound. After culling, finish each previously active batch with zero placements to clear its instances. Keep elapsed time in the host clock so reappearing actors resume at the correct phase. Preload the relevant packs and warm the visible materials before timing a populated scene.

## Coordinate system and direct placement

All distances are metres, times are simulation seconds, angles are radians and wind is a world-space velocity in metres per second. Local +X is forward, +Y is up and +Z is forward crossed with up. Supply a nonzero normal. The basis projects the intended heading onto its tangent plane. A parallel heading gets a stable fallback axis.

| Pose field | Meaning |
| --- | --- |
| `position`, `up`, `forward` | World vectors. Position is the body origin unless a contact is supplied. |
| `contact` | Optional body-local point that must land at `position` after pitch and bank. |
| `seconds`, `phase` | Absolute time and per-animal phase offset. Both default to zero. |
| `flight` | Wing opening and stroke weight from 0 to 1. Defaults to 1. |
| `pitch`, `bank` | Applied around the local side and then the forward axis. |
| `stride` | Travel in metres for the exported leg rows. Articulated beetle feet override the rows. |
| `feet` | World targets with normals. The core ground beetle expects front, middle, rear order, −Z then +Z. Field models follow the order of `model.feet`. |
| `probe` | Optional near mouthpart extension. Zero folds it under the head and one reaches the flower plane. |
| `action` | Optional English label for the detailed movement. Use `state` for the general motion phase. |
| `visible` | Optional host visibility decision. |

The positional form remains available for a host that already computes movement.

```js
group.place(position, up, forward, seconds, phase, flight, stride, bank, pitch, contact)
```

A sampler returns a reused pose. Consume it before the next call or clone the vectors you need. Use one sampler per animal, including when several animals share one instanced group. For multiple cameras, sample once and submit the same poses in each pass.

## Surface and socket providers

`makeFrame()` allocates a world-space frame with `position`, `up`, `forward` and `across`. `makeSurface(options)` constructs a tangent chart. It accepts `origin`, `up`, `forward`, `radius`, `height(x, z, seconds)` and a finite-difference step `epsilon`, default 0.00015 m. The default plane is y = 0. With a finite radius, the origin is a point on the base sphere. Its centre is `origin − up × radius` with a unit up vector. Local x and z are tangent-plane coordinates. They are projected radially, so use multiple local patches over long distances.

```js
import { makeSurface, makeGroundBeetle, makeBumblebee } from 'animajs'

const ground = makeSurface({
  origin: bankPosition, up: bankNormal, forward: bankHeading,
  height: (x, z, seconds) => 0.001 * Math.sin(95 * x + 24 * z + seconds),
})
const walk = makeGroundBeetle({ ground })
const home = ground.sample(0.1, 0, 0)
const visit = makeBumblebee({
  model: models.get('bumblebee'), home,
  flower: frame => plant.harvested ? null : plant.socket,
})
```

`surface.point(x, z, seconds, out)` writes a world position. `surface.sample(x, z, seconds, out?)` writes and returns a frame. A custom terrain or water adapter only needs `sample(x, z, seconds, out)`. Fill all four vectors of `out`. Keep a consistent tangent direction between frames. Use the same height or struck render triangle for both the terrain and the contacts.

Update a flower or reed before sampling its visitor. The socket origin is the contact surface, with a unit normal and two orthogonal unit tangents. The bee needs a supporting patch about 12.4 mm across. Its six static pads share one plane. On a curved flower provide a small tangent patch. The lab's moving flower uses its rendered head transform. Return `null` after harvest. A visitor leaves from the last world pose and approaches again after restoration. Call `visit.reset()` on a discontinuous forward seek if event history must be discarded. A backwards time jump also clears this history.

## Motion factories

Call each returned function with `{ seconds, wind?, hour?, season?, weather? }`. The clock comes from the host. A pause can simply stop time and skip rendering until something else changes. Every factory accepts an optional `phase`. Path callbacks fill the supplied `Vector2` in local chart coordinates and must support samples just before and after the current time, including negative values at start.

| Factory | Required inputs | Defaults and behaviour |
| --- | --- | --- |
| `makeDragonfly` | `water` | Mean water chart, 0.94 × 0.32 m patrol, 0.16 m clearance, 5.6 s period. Override `length`, `width`, `clearance`, `period` or `path(t, out)`. Smoothed water normals keep short ripples out of the roll calculation. |
| `makeBumblebee` | `model, flower, home` | 8 s `period`. Approach, touchdown, wing braking, restart and lift. `landed` reports physical contact. |
| `makeGroundBeetle` | `ground` | `frequency` 3.45 cycles/s, `duty` 0.61, `lift` 2.25 mm, `height` 10.5 mm. Supply `path(t, out)` for another route. Each foot locks to a chart point during stance. The hip, knee and ankle solve to the sampled toe position. Extreme slopes may stretch the segments to maintain contact. |
| `makeDamselfly` | `model, perch` | Short excursion and longitudinal rest. Default `period` 7.6 s. A missing perch returns `null`. |
| `makeCaddisfly` | `model, perch` | Independent wing roof at rest. Same inputs as the damselfly. The lab chooses a 6.6 s period and evening light. |
| `makeHoverfly` | `model, flower, home` | 6.8 s `period`. Holds above the target with brief lateral darts. |
| `makeHawkMoth` | `model, flower, home` | 6.8 s `period`. Docks the local proboscis tip and rotates the body around it. |
| `makeWhirligig` | `model, water` | Use the instantaneous water chart. `radius` 0.049 m and `period` 3.25 s. `uv` gives chart coordinates for a host wake. |

### Field motions

The 76 additional templates use `makeFieldInsect({ model, phase?, ...providers })`. Read `insectSpecies[key].motion` to determine the providers. Each field sampler uses the same host clock, poses and group lifecycle as the original eight. The factory selects a regional profile for 26 keys and a shared movement family for the other 50. Use matching code and assets when upgrading. The 0.2 models supply the new joint coordinates and mouthpart anchors.

| Field motion | Required providers | Behaviour |
| --- | --- | --- |
| `flutter`, `forage` | `home`, `flower` | Approach, settle and leave. A missing flower starts an escape. The butterfly wings can slowly open at rest. |
| `sally`, `lace`, `silk` | `home`, `perch` | Flights from a perch. The visitor can retreat to its home frame. |
| `search`, `patrol`, `dart`, `drift` | `home`, optional `perch` | Airborne paths about a supplied frame. |
| `leaf`, `sway`, `stalk`, `roost` | `perch` | Local motion on a supporting tangent patch. A missing perch returns `null`. |
| `skate`, `dive` | `water` | Surface stroke with feet on the instantaneous chart or a submerged route with a varying depth. |
| `walk`, `trail`, `scurry`, `tucked`, `jump`, `leap`, `spring`, `glow` | `ground` | Crawling, running, a tucked posture, jumping or a pulsing lantern. |

```js
import { loadInsectPack } from 'animajs/loader'
import { makeFieldInsect, makeInsectGroup, disposeInsectLibrary } from 'animajs'

const pack = await loadInsectPack('./assets', 'lowlands')
const model = pack.get('pond-skater')
const batch = makeInsectGroup(scene, model, 2)
const actors = [0, Math.PI].map(phase => makeFieldInsect({ model, water, phase }))

function placeSkaters(frame, view) {
  batch.reset(view)
  for (const actor of actors) batch.place(actor(frame))
  return batch.finish()
}

function releaseSkaters() {
  batch.dispose()
  disposeInsectLibrary(pack)
}
```

The ten field models with `model.joints` have six legs with individual hip, knee, ankle and toe positions. The solver uses the source lengths and bend directions, rolls the ankle near full extension and allows stretch if the target is otherwise unreachable. All 18 segments share one draw per occupied detail level. Each planted walking foot stays at fixed chart coordinates, including during a pause. The skater's feet slide across the instantaneous water surface. The lab uses `pose.feet[i].uv` for six small depressions in a separate near-only effect. A game can omit the effect.

For `ladybird` and `rose-chafer`, pass `perchSurface: { sample(x, z, seconds, out) { … } }` alongside `perch` to follow the visible leaf. The coordinates are metres from the socket, including the full width of a turn. Return the target frame in world space. A tangent plane is enough for a flat support. Returning `null` from `perch` hides the animal until the support returns.

Other walking templates use single hip-to-toe transforms. Some retain specialised limbs in the body mesh. Flight poses can carry `stroke` (visual cycles/s, amplitude, hindwing delay and rest sweep), `wingAngle`, `wingSweep`, `wingRoll` and `probe`. The two bees and twelve butterflies extend their mouthparts under the head after landing. Their pads move with the body on a local support plane. Pass the pose object intact to `group.place`.

Species keys and their biological templates appear in the [catalogue](../src/species.js). Motion frequencies and amplitudes are visual approximations. The optional site filter assists with placement. Check the [regional notes](REGIONS.md) before populating a world.

## Resource ownership

`group.dispose()` detaches the group and releases its instance buffers, temporary one-pass material copies and procedural leg mesh and optional combined geometry and skeleton. Other groups can keep using the catalogue. Once the last consumer has finished, its owner calls `disposeAnimalLibrary(models)` or `disposeInsectLibrary(models)` to dispose catalogue geometry and materials and clear the map. Some resources are shared with the input GLTF. Coordinate ownership with any external cache. A caller supplying its own textures retains ownership of them. The supplied insect GLBs use vertex colours and no images.

## Reproducible views

Use `?catalog&pause` to open all 263 models or `?catalog=regional&pause` to start with the regional selection. Pass a pack key such as `?catalog=butterflies&pause` for one pack. Use `?catalog=birds&pause` for all 70 birds. Use `?catalog=sculpts&pause` to see the optional collection. Left and right change animal within the selection. Up and down change motion. Press **/** to search, use a short horizontal swipe to browse or drag to orbit. Open a specimen directly with `?species=peacock&t=3.2&pause`.

Use `?living=cat`, `?living=rain` or another [encounter key](WILDLIFE.md#try-the-encounters) for the live simulation. A specimen accepts `?species=domestic-cat&activity=stalk&detail=close`. The detail choices are `auto`, `close`, `standard` and `far`.

Choose `?species=mute-swan&activity=rest`, `?species=red-kite&activity=flight` or `?species=starling&activity=flock`. Use `?species=kestrel&activity=hunt&biome=meadow&cover=0.88&panel` for dense cover. For the other conditions, try `?species=tree-frog&biome=meadow&nearWater=1&weather=rain&panel` and `?species=glow-worm&hour=23&biome=meadow&panel`.

The lab supports `?pause&species=dragonfly&world=globe&camera=macro&t=1.6&tilt=-90&seed=1982`. Choose `camera=macro|two|wide|ride|back`, `world=plane|globe` and `backend=gl|gpu`. `back` requires a globe. Add `&clean` to hide the interface, `&contacts=1` to inspect anchors or `&studio=1` to remove the habitat. `&fps=30` caps interactive drawing at 30 instead of 60. The offline motion checks use fixed sample times up to 120 Hz independently of the display refresh rate.
