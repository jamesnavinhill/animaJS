# Living habitats

[Open the lab](https://maxliebscher.github.io/animaJS/?living=rain) · [Animal API](API.md) · [Regional guide](REGIONS.md) · [Measurements](VALIDATION.md)

A blackbird drops from its perch after a shower. A worm disappears into the soil when you approach. The bird can leave, watch from another branch and return. Change the weather or move the player and the same animals can make different choices.

Two optional modules connect a game to the animal rigs. [`animajs/wildlife`](../src/wildlife.d.ts) advances a population in local metres without Three.js, a renderer or a model loader. [`animajs/wildlife-motion`](../src/wildlife-motion.d.ts) turns its actors into poses and draws them with the loaded models. You can also use [the seekable motion API](API.md#sample-an-animal) on its own.

## Try the encounters

Choose **Follow** or **Overview**. Click the ground to place an observer, press **A** to approach or step back, **R** to replay the starting conditions and **Space** to pause. The left and right arrows change habitats. Open the field notes to inspect an actor, recent events and the draw budget. Try the same setup with and without cover.

| Study | What to watch |
| --- | --- |
| [After the rain](https://maxliebscher.github.io/animaJS/?living=rain) | A blackbird probes for worms. Clear the sky and watch how long the ground stays damp. |
| [Through the grass](https://maxliebscher.github.io/animaJS/?living=cat) | A domestic cat stalks a vole. Raise the grass before the pounce. |
| [Above the meadow](https://maxliebscher.github.io/animaJS/?living=kestrel) | The kestrel chooses a vole. Watch its feet through the dive and the first loaded wingbeats. |
| [At the pond](https://maxliebscher.github.io/animaJS/?living=frog) | The frog lands, aims at a moving fly and retracts its tongue. |
| [Aerial pursuit](https://maxliebscher.github.io/animaJS/?living=swallow) | The barn swallow passes through the swarm. Select nightfall. |
| [Twilight flight](https://maxliebscher.github.io/animaJS/?living=dusk) | A pipistrelle intercepts midges at dusk. Switch to daylight. |
| [Woodland edge](https://maxliebscher.github.io/animaJS/?living=fox) | Compare the fox's stalk, launch and landing with the cat's. |
| [Nursery](https://maxliebscher.github.io/animaJS/?living=nest) | Follow the voles to a burrow. The life cycle runs faster here. |
| [The flower strip](https://maxliebscher.github.io/animaJS/?living=bloom) | Cut an occupied stem and follow the pollinator to another flower. |
| [In the sun](https://maxliebscher.github.io/animaJS/?living=bask) | The sand lizard hunts ants and seeks cover when it rains. |
| [Under the hedge](https://maxliebscher.github.io/animaJS/?living=night) | A hedgehog finds a slug. Switch on artificial light and watch the glow-worms. |
| [Below the surface](https://maxliebscher.github.io/animaJS/?living=stream) | Roach and sticklebacks steer apart, scatter and regroup. |

Each [starting setup](../example/encounters.js) supplies animals, food, resting places, bounds and a seed. Targets, capture outcomes and the time of each catch come from the simulation. To inspect an instant, open [a paused pounce](https://maxliebscher.github.io/animaJS/?living=cat&t=2.93&pause&notes). Add `&backend=gpu` for native WebGPU or `&fps=60` for a 60 fps cap. Living habitats default to 30 fps. A paused or hidden lab stops requesting animation frames.

## Simulate a tile

```js
import { createWildlife } from 'animajs/wildlife'

const world = createWildlife({
  seed: 1982, limit: 32, near: 7, far: 26,
  bounds: { minX: -4, maxX: 4, minZ: -3, maxZ: 3 },
  site: { biome: 'garden', season: 'summer', hour: 14, weather: 'rain' },
  animals: [
    { id: 'bird', key: 'blackbird', x: -0.35, z: 0, y: 0.38, heading: 0,
      home: 'elm', energy: 0.9, hunger: 0.91 },
    { key: 'earthworm', x: 0.06, z: 0.02 }
  ],
  patches: [
    { id: 'elm', kind: 'branch', x: -0.35, z: 0, y: 0.38, cover: 0.9 },
    { kind: 'soil', x: 0.13, z: 0 },
    { kind: 'litter', x: 0.3, z: -0.1 },
    { kind: 'source', species: 'earthworm', x: 0.14, z: 0.02 }
  ],
  population: { earthworm: 3 }, immigration: 8
})
```

`world.step(deltaSeconds, { eye, players, site })` advances elapsed time. All three context fields are optional. Pass the current observers on every step, for example `players: [{ id: 'walker', x: 1, z: 0, radius: 0.25, noise: 0.8 }]`. The camera affects update frequency. Only observers cause player alarms. Pass the eye and players in the **same local chart** as the actors. A flat chart at the world origin can use `camera.position` directly. Map positions back to chart coordinates for a planet or a moving platform.

Call `world.setSite({ weather: 'sun' })` to end the rain. Soil retains a 28-second rain cue unless the host supplies explicit conditions. The [site controls](API.md#choose-a-site) also accept season, month, hour, moisture, nearby water, cover, flowers and artificial light. A host owns the day and season clocks. Feed changes into the world when they occur.

## Render a tile

Copy the `hedges` and `litter` GLB pairs to `/animals` as in the [quick start](../README.md#quick-start). Continue the preceding example in a lit Three.js scene with a camera and renderer.

```js
import { makeSurface, makeAnimalView, disposeAnimalLibrary } from 'animajs'
import { loadAnimalPack } from 'animajs/loader'
import { addCloseDetail } from 'animajs/detail'
import { makeWildlifeLayer } from 'animajs/wildlife-motion'

const packs = await Promise.all(['hedges', 'litter'].map(k => loadAnimalPack('/animals', k)))
const models = new Map(packs.flatMap(pack => [...pack]))
addCloseDetail(models.get('blackbird'))

const view = makeAnimalView({ maxDistance: 45, nearSpans: 12, closeSpans: 3 })
const layer = makeWildlifeLayer({ parent: scene, world, models, ground: makeSurface() })

function draw(deltaSeconds, players = []) {
  view.update(camera)
  world.step(deltaSeconds, { eye: view.eye, players })
  const stats = layer.update(view)
  renderer.render(scene, camera)
  return stats
}

function dispose() {
  layer.dispose()
  disposeAnimalLibrary(models)
}
```

Advance the world once per simulation step. Render as many camera views as required. `layer.update(view)` interpolates the last two authoritative positions, including heading across a turn. It adapts feet to the terrain, connects prey to the bill, talons or mouth and handles the short tongue strike. Give it a separate `water` surface for swimmers. Fish use a negative depth below that surface. Use `castShadow: true` for nearby shadows. The lab supplies the scenery, light, water and camera. The library leaves these to the host.

- `layer.stats` reports visible, culled, close, near, far, sampled and missing animals, triangle count and draw calls. Close is a subset of near. Scene shadows and other host passes are separate.
- `layer.poses` holds this pass's visible poses by actor ID. `layer.missing` lists species without a model. Actors keep simulating while a host streams their packs. Insert loaded models into the same map. Removing a model from the map releases its cached rigs and draw groups on the next layer update. Keep ownership of the source geometry and materials until every layer has released them. For a permanent distant population the [far file alone](API.md#load-just-the-distant-models) is sufficient.
- `makeWildlifePose({ world, actor, model, ground, water })` returns a single sampler for custom submission. Call it with elapsed seconds. The layer manages the shared grip, interpolation, line mesh and grouping for a complete encounter.
- Groups reuse meshes, skeletons and instance buffers. `batchFar` defaults to true in the layer and can be disabled. Dispose the layer before releasing its models. If several tiles share a map, only its owner should dispose it, after the last tile closes.

## Decisions and population

The [118 profiles](../src/life-profiles.js) supply speed, escape response, sight distance, food, prey, refuge, nursery and breeding months. They include 78 potential hunters and 701 directed prey relationships. A local spatial index limits neighbour searches. A hungry animal weighs distance, movement, heading and target preference. A committed strike tests the target's actual position and cover. Moving out of reach, taking shelter or breaking line of sight can change the result.

| Host input | Effect |
| --- | --- |
| `environmentAt(x, z, seconds)` | Return a partial site for local light, water, weather or habitat changes. |
| `canSee(actor, other, seconds)` | Return false to block a sight line. Close observers can still be heard. |
| `walkable(x, z, subject)` | Test a proposed ground or swimming location. Limit fish to water and provide routes around obstacles. The subject can be a species key record during immigration. |
| `profiles: { 'domestic-cat': { alarm: 1.8 } }` | Override settings in this world only. Distances are metres and speeds are metres per second. |
| `population`, `immigration`, `limit` | Set optional target numbers, the interval between corrections in seconds and a hard total cap. Eligible animals enter from a matching source or tile edge. Excess adults can leave. |
| `needRate` | Scale hunger, energy, brood and growth time independently of locomotion. Zero freezes those clocks. One is the default. |
| `restFor`, `readyIn` | Optional spawn delays for rest or the first hunt. An animal can move during the latter. |

`world.spawn({ key, x, z })` returns the actor or `null` at capacity. `get(id)`, `count(key)` and `despawn(id)` expose membership. An adult can pair with a compatible neighbour in season if both have enough energy and find a nursery. The young animal grows from 54% of adult scale. No nest means no automatic offspring. Food patches deplete and regrow. Prolonged hunger can remove an individual. These compressed cycles, juvenile proportions and encounter ranges are adjustable game conventions. Local occurrence and population balance belong to the game.

`world.events` retains the last 192 records. Drain it with `world.drainEvents()` to handle each event once. Watch for `spot`, `strike`, `catch`, `miss`, `eat`, `alarm`, `return`, `feed`, `emerge`, `pair`, `nest`, `birth`, `arrive`, `depart` and `starve`. A caught animal stays attached until consumption. For deterministic replay, use the same seed, inputs, actor order and time steps. Recreate the world to rewind it.

## Connect plants and shelter

A patch supplies `kind`, `x`, `z` and optionally `id`, `y`, `cover`, `radius`, `capacity`, `amount` and `regrowth`. A branch or flower uses the actual height of the landing point. Keep the ID returned by `addPatch`, follow a moving stem with `updatePatch` and call `removePatch` when the plant is harvested.

The optional [WeedsJS](https://github.com/maxliebscher/WeedsJS) bridge accepts a public `createMarginProfile()` result and fixed roots in the same local metres. No foliage geometry is imported.

```js
import { marginPatches } from 'animajs/wildlife'

const sites = marginPatches(marginProfile, roots, { prefix: 'east', flowerHeight: 0.29 })
for (const site of sites) world.addPatch(site)
const bloom = sites.find(p => p.kind === 'flower')
if (bloom) world.updatePatch(bloom.id, { y: 0.31 })
```

Pass roots with `x` and `z` plus optional `species`, `scale`, `height`, `vigor` and `bloom`. The adapter samples flowers, grass cover and damp soil. Keep a distinct prefix per tile. The host can supply other patches such as `burrow`, `hedge`, `cavity`, `branch`, `nest`, `reed` or `water` directly.

## Work per frame

The fixed step is 1/30 second. Nearby movement runs at 30 Hz, middle distance at 10 Hz and far movement at 2 Hz. Initial thresholds are 7 and 26 metres. The decision intervals are longer and nearby players, chases, jumps and carries wake participants. The layer tests visibility before posing an animal. It reuses distant poses between samples while translating them to the interpolated position. Use `world.stats` to inspect moves, decisions, neighbours and population by tier. The [benchmark](VALIDATION.md#living-habitats) reports CPU and submission cost separately from the rest of a game.
