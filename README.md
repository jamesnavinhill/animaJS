<h1 align="center">animaJS</h1>
<p align="center">Animated wildlife for <strong>Three.js</strong> · WebGPU &amp; WebGL 2</p>

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/"><img src="docs/media/open-lab.svg" width="328" alt="Launch live demo"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?species=common-blue&amp;t=3.62&amp;zoom=0.86"><img src="docs/media/wildlife-loop.gif" width="100%" alt="A common blue opening its wings, a robin on a branch, a swimming swan, a leaping frog, a vole and a hunting kestrel, a red kite in flight, a dormouse and a glow-worm at night"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?catalog&amp;pause">Animal library</a> ·
  <a href="#field-studies">Field studies</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/API.md">API guide</a> ·
  <a href="https://maxliebscher.github.io/animaJS/example.html">Minimal scene</a> ·
  <a href="LICENSE">MIT license</a>
</p>

A bumblebee lands on a flower that bends in the wind. A kestrel tracks a vole through the grass. After dark, a tiny green light appears at the edge of the meadow.

animaJS brings these encounters into your Three.js scene. Supply the terrain, perches, weather and time. Each animal returns a pose you can draw, pause or replay. The same motions work on flat ground, moving surfaces and a spherical world.

## Animal library

**151 models · 21 packs · 2 levels of detail · 98 Central European habitat presets**

Browse [85 insects and an earthworm](https://maxliebscher.github.io/animaJS/?catalog=invertebrates&pause), [56 birds](https://maxliebscher.github.io/animaJS/?catalog=birds&pause), [five amphibians](https://maxliebscher.github.io/animaJS/?catalog=amphibians&pause) and [four small mammals](https://maxliebscher.github.io/animaJS/?catalog=mammals&pause). Open any picture below to try its scene. Drag to orbit, scroll to zoom and press **Space** to pause.

### On the wing

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?species=common-blue&amp;t=3.62&amp;yaw=0.04&amp;elevation=0.015&amp;zoom=0.838"><img src="docs/media/common-blue.webp" width="49%" alt="A common blue on a flower with the spotted undersides of its wings facing the camera"></a>
  <a href="https://maxliebscher.github.io/animaJS/?species=robin&amp;t=2.3&amp;yaw=-0.17&amp;elevation=0.022&amp;zoom=0.842"><img src="docs/media/robin.webp" width="49%" alt="A European robin resting on a branch"></a>
</p>

Watch the orange spots disappear as the [common blue](https://maxliebscher.github.io/animaJS/?species=common-blue&t=3.62&zoom=0.86) opens its wings. The [robin](https://maxliebscher.github.io/animaJS/?species=robin) turns its head while both feet stay on the branch. Switch to **Flight** and slow the movement to follow the wrist and the outer feathers.

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?species=mute-swan&amp;t=3.51&amp;yaw=-0.588&amp;elevation=-0.057&amp;zoom=0.836"><img src="docs/media/mute-swan.webp" width="49%" alt="Mute swan lifting its folded wings above the water"></a>
  <a href="https://maxliebscher.github.io/animaJS/?species=red-kite&amp;activity=flight&amp;t=2.41&amp;yaw=0.26&amp;elevation=0.49&amp;zoom=0.87"><img src="docs/media/red-kite.webp" width="49%" alt="A red kite banking with its forked tail spread"></a>
</p>

Compare the [mute swan on water](https://maxliebscher.github.io/animaJS/?species=mute-swan&t=3.5&yaw=-0.59&zoom=0.84) with its [outstretched flight pose](https://maxliebscher.github.io/animaJS/?species=mute-swan&activity=flight&t=0.28&yaw=-0.49&elevation=0.26&zoom=0.91). Look for the forked tail of the [red kite](https://maxliebscher.github.io/animaJS/?species=red-kite&activity=flight) as it banks.

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?species=starling&amp;activity=flock&amp;hour=19&amp;t=2.16&amp;yaw=-0.16&amp;elevation=0.045&amp;zoom=1.015"><img src="docs/media/starling.webp" width="49%" alt="A flock of starlings changing direction"></a>
  <a href="https://maxliebscher.github.io/animaJS/?species=barn-owl&amp;hour=19&amp;t=1.45&amp;yaw=0.132&amp;elevation=0.026&amp;zoom=0.87"><img src="docs/media/barn-owl.webp" width="49%" alt="Barn owl looking across its perch at dusk"></a>
</p>

Follow [18 starlings](https://maxliebscher.github.io/animaJS/?species=starling&activity=flock) across the frame or visit a [barn owl at dusk](https://maxliebscher.github.io/animaJS/?species=barn-owl&hour=19). All 56 birds have a flight pose and a second activity on a perch, on the ground or in water.

## Field studies

### The kestrel and the vole

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?species=common-vole&amp;t=3.97&amp;yaw=0.335&amp;elevation=-0.08&amp;zoom=0.82"><img src="docs/media/common-vole.webp" width="49%" alt="A common vole running along a path in the grass"></a>
  <a href="https://maxliebscher.github.io/animaJS/?species=kestrel&amp;activity=hunt&amp;biome=meadow&amp;cover=0.25&amp;t=6.54&amp;yaw=0.12&amp;elevation=0.02&amp;zoom=0.91"><img src="docs/media/kestrel.webp" width="49%" alt="A kestrel taking off with the same vole in its feet"></a>
</p>

Run the same approach over [short grass](https://maxliebscher.github.io/animaJS/?species=kestrel&activity=hunt&biome=meadow&cover=0.25&t=3.7) and [dense cover](https://maxliebscher.github.io/animaJS/?species=kestrel&activity=hunt&biome=meadow&cover=0.88&t=3.7). The kestrel commits to its dive before the vole makes its last turn. At six seconds, the distance between the feet and the vole decides the outcome. A [buzzard](https://maxliebscher.github.io/animaJS/?species=buzzard&activity=hunt&biome=meadow&t=3.1) glides in. A [barn owl](https://maxliebscher.github.io/animaJS/?species=barn-owl&activity=hunt&biome=meadow&hour=19&t=3.1) approaches in the evening.

### After rain

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?species=tree-frog&amp;biome=pond&amp;weather=rain&amp;t=1.72&amp;yaw=-0.15&amp;elevation=0.18&amp;zoom=1.008"><img src="docs/media/tree-frog.webp" width="49%" alt="European tree frog extending its hind legs in mid-leap"></a>
  <a href="https://maxliebscher.github.io/animaJS/?species=fire-salamander&amp;biome=woodland&amp;weather=rain&amp;t=1.07&amp;yaw=-0.32&amp;elevation=0.08&amp;zoom=0.801"><img src="docs/media/fire-salamander.webp" width="49%" alt="Yellow markings along the back of a fire salamander"></a>
</p>

Step through the [tree frog’s jump](https://maxliebscher.github.io/animaJS/?species=tree-frog&biome=pond&weather=rain&t=1.72&pause). Watch the legs unfold, then follow a [fire salamander](https://maxliebscher.github.io/animaJS/?species=fire-salamander&biome=woodland&weather=rain&panel) across the woodland floor. Under **Environment**, change the soil moisture or move the frog to a [wet meadow](https://maxliebscher.github.io/animaJS/?species=tree-frog&biome=meadow&nearWater=1&weather=rain&panel) and remove nearby water.

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?species=european-mole&amp;t=3.43&amp;yaw=0.2&amp;elevation=-0.01&amp;zoom=0.851"><img src="docs/media/european-mole.webp" width="49%" alt="European mole extending its digging paws"></a>
  <a href="https://maxliebscher.github.io/animaJS/?species=earthworm&amp;biome=garden&amp;weather=rain&amp;t=1.42&amp;yaw=0.09&amp;elevation=0.19&amp;zoom=0.858"><img src="docs/media/earthworm.webp" width="49%" alt="Contraction travelling along the body of an earthworm"></a>
</p>

Watch the mole turn its broad forefeet outward as it digs. The earthworm moves by stretching and contracting 24 linked sections. Set the [garden soil](https://maxliebscher.github.io/animaJS/?species=earthworm&biome=garden&moisture=0.8&weather=cloud&panel) to **Dry**, then change the weather to **Rain**.

### After dark

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?species=edible-dormouse&amp;hour=19&amp;t=7.72&amp;yaw=-0.092&amp;elevation=-0.041&amp;zoom=0.858"><img src="docs/media/edible-dormouse.webp" width="49%" alt="An edible dormouse with a raised, bushy tail"></a>
  <a href="https://maxliebscher.github.io/animaJS/?species=glow-worm&amp;hour=23&amp;biome=meadow&amp;t=1.67&amp;yaw=-0.29&amp;elevation=0.1&amp;zoom=0.79"><img src="docs/media/glow-worm.webp" width="49%" alt="A common glow-worm signalling after sunset"></a>
</p>

The [edible dormouse](https://maxliebscher.github.io/animaJS/?species=edible-dormouse&hour=19) balances its bushy tail as it moves. A [female glow-worm](https://maxliebscher.github.io/animaJS/?species=glow-worm&hour=23&biome=meadow&panel) raises its luminous abdomen. Try switching on **Artificial light** or advancing to morning.

The optional [ecology module](docs/API.md#choose-a-site) filters the [regional selection](docs/REGIONS.md) before loading a model. Its nine biomes use the season, hour, moisture, weather, cover, water, flowers and artificial light. Your world chooses the exact location and population.

### Small contacts

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?species=dragonfly&amp;t=2.46&amp;yaw=0.01&amp;elevation=0.355&amp;zoom=0.847"><img src="docs/media/dragonfly.webp" width="49%" alt="A dragonfly over water with its two pairs of wings"></a>
  <a href="https://maxliebscher.github.io/animaJS/?species=bumblebee&amp;t=3.25&amp;yaw=0.04&amp;elevation=-0.071&amp;zoom=0.876"><img src="docs/media/bumblebee.webp" width="49%" alt="A bumblebee at rest on a windblown flower"></a>
</p>

A [dragonfly](https://maxliebscher.github.io/animaJS/?species=dragonfly&contacts=1) controls each pair of wings independently. Pick the [bumblebee’s flower](https://maxliebscher.github.io/animaJS/?species=bumblebee&panel) during its visit and restore it to watch the return.

<p align="center">
  <a href="https://maxliebscher.github.io/animaJS/?species=ground-beetle&amp;t=2.32&amp;yaw=-0.32&amp;elevation=0.17&amp;zoom=0.883"><img src="docs/media/ground-beetle.webp" width="49%" alt="A ground beetle walking on uneven soil"></a>
  <a href="https://maxliebscher.github.io/animaJS/?species=pond-skater&amp;t=2.34&amp;yaw=-0.6&amp;elevation=0.37&amp;zoom=0.802"><img src="docs/media/pond-skater.webp" width="49%" alt="A pond skater rowing across the water surface"></a>
</p>

Inspect the [ground beetle’s planted feet](https://maxliebscher.github.io/animaJS/?species=ground-beetle&world=globe&tilt=-110&contacts=1) on an inverted slope. The [pond skater](https://maxliebscher.github.io/animaJS/?species=pond-skater) rows with two legs and leaves four contact marks on the water. In the [three-animal overview](https://maxliebscher.github.io/animaJS/?camera=wide&world=globe&panel), use **View far side** to check that hidden animals submit zero draws.

## Quick start

Install from GitHub with Three.js r185. To pin a revision, replace `main` in the URL with a commit SHA.

```sh
npm install three@0.185.1 https://github.com/maxliebscher/animaJS/archive/main.tar.gz
```

Copy `animals-waterbirds.glb` and `animals-waterbirds-far.glb` from `node_modules/animajs/assets/` into `public/animals/`. The following Node.js script does this for any pack by name.

```js
import { mkdirSync, copyFileSync } from 'node:fs'
import { animalPackFiles } from 'animajs'

mkdirSync('public/animals', { recursive: true })
for (const file of Object.values(animalPackFiles('waterbirds'))) {
  copyFileSync('node_modules/animajs/assets/' + file, 'public/animals/' + file)
}
```

Serve `public/` at the site root. Add a mallard to a lit scene with water at `y = 0`. Aim your camera near the origin. Pass elapsed seconds from your existing render loop.

```js
import {
  makeSurface, makeAnimalMotion, makeAnimalView,
  makeAnimalGroup, disposeAnimalLibrary
} from 'animajs'
import { loadAnimalPack } from 'animajs/loader'

const models = await loadAnimalPack('/animals', 'waterbirds')
const model = models.get('mallard')
const swim = makeAnimalMotion({ model, activity: 'swim', water: makeSurface() })
const ducks = makeAnimalGroup(scene, model, 1)
const view = makeAnimalView({ nearSpans: 6, maxDistance: 60 })

function draw(seconds) {
  ducks.reset(view.update(camera))
  ducks.place(swim({ seconds }))
  ducks.finish()
  renderer.render(scene, camera)
}

function dispose() {
  ducks.dispose()
  disposeAnimalLibrary(models)
}
```

See the [complete minimal scene](example/minimal.js) for lights, camera, timing, a moving flower and ground contact. The [API guide](docs/API.md) covers surface sampling, TypeScript, [predator and prey](docs/API.md#pair-a-predator-and-prey) and cleanup.

### Rendering at a distance

Load one pack at a time. For a distant flock, [use just the small GLB](docs/API.md#load-just-the-distant-models). The eight farmland birds share a 375 KB distant file. In the [batching test](docs/VALIDATION.md#distant-draws), enabling `batchFar` reduced 18 flying starlings from eight draws to one. The host can skip whole patches before sampling poses.

## Run the lab locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/maxliebscher/animaJS.git
cd animaJS
npm ci
npm run dev
```

Open the URL printed by the server. Select **WebGL2** in **Environment** to switch to native WebGPU. The viewer caps playback at 60 fps, supports [30 fps](https://maxliebscher.github.io/animaJS/?fps=30) and stops rendering while paused and idle.

| Command | Result |
| --- | --- |
| `npm test` | Checks models, joints, terrain contact, hunting, activity, culling and TypeScript imports. |
| `npm run build` | Writes the self-contained lab and minimal scene to `dist/index.html` and `dist/example.html` for offline use. |
| `npm run build:pages` | Builds a static site in `dist/pages/` that fetches packs on demand. |
| `npm run check:pages` | Checks the staged site under its project path on both renderers. |
| `npm run qa` | Tests the offline build, camera, controls, layouts, transparency and 64 specimen views. |
| `npm run collection` | Compares every model against a hidden control on a plane and a globe with both renderers. |
| `npm run regional` · `npm run ecology` | Tests detailed contacts and the weather, habitat and hunting controls. |
| `npm run measure` · `npm run motion` · `npm run batch` | Measures scene cost, motion at two metres and distant batching. |
| `npm run gallery` · `npm run reel` | Renders the thumbnail atlas and a 1080p60 wildlife film. |

Browser checks use Chrome with hardware WebGPU support. Contact sheets and film exports use FFmpeg. The film check also uses ffprobe. See [measurements and test conditions](docs/VALIDATION.md).

## Credits

[MIT license](LICENSE) · © 2026 maxliebscher. animaJS includes 88 original models and 63 adaptations of [Insect World](https://github.com/xr843/insect-world/tree/f140a541239c16ac70fe774d077d4d1d8083a9dd) geometry by xr843, © 2026, [MIT](assets/credits/InsectWorld.txt). The lab uses [Three.js](assets/credits/Three.txt). Retain the accompanying [notices](THIRD_PARTY.md) when sharing the library or individual models.
