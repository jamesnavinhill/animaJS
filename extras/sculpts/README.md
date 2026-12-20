# Textured sculpts

[![All twelve sculpts rendered in animaJS](https://maxliebscher.github.io/animaJS/extras/sculpts/atlas.webp)](https://maxliebscher.github.io/animaJS/?catalog=sculpts&pause)

[Browse the twelve sculpts](https://maxliebscher.github.io/animaJS/?catalog=sculpts&pause) · [Watch the mare and foal](https://maxliebscher.github.io/animaJS/?living=stable&sculpt=1) · [Visit the barn cats](https://maxliebscher.github.io/animaJS/?living=kittens&sculpt=1)

These twelve optional files replace existing models. Each uses the same key, motion API and wildlife profile as its counterpart. Press **M** in a supported specimen view to compare the two. Open **Textured sculpts** in the catalogue and use **←** and **→** to cycle through the collection.

## Files

One GLB contains a detailed mesh with an embedded 2048 × 2048 base colour image and a separate distant mesh with vertex colours. Each level takes one animal draw for a single specimen. The table counts triangles before optional close-up grooming. The twelve GLBs together take 22,510,620 bytes. The preview atlas is separate.

| Try it in the lab | File | Bytes | Near | Far |
| --- | --- | ---: | ---: | ---: |
| [Domestic cat](https://maxliebscher.github.io/animaJS/?species=domestic-cat&activity=walk&sculpt=1&detail=close) | [`domestic-cat.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/domestic-cat.glb) | 1,953,356 | 34,368 | 2,260 |
| [Kitten](https://maxliebscher.github.io/animaJS/?species=kitten&activity=walk&sculpt=1&detail=close) | [`kitten.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/kitten.glb) | 1,523,260 | 28,794 | 2,260 |
| [Blue Persian](https://maxliebscher.github.io/animaJS/?species=persian-cat&activity=groom&sculpt=1&detail=close) | [`persian-cat.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/persian-cat.glb) | 1,846,592 | 34,548 | 2,260 |
| [Norwegian Forest Cat](https://maxliebscher.github.io/animaJS/?species=norwegian-forest-cat&activity=walk&sculpt=1&detail=close) | [`norwegian-forest-cat.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/norwegian-forest-cat.glb) | 2,604,752 | 36,732 | 2,260 |
| [Seal point Siamese](https://maxliebscher.github.io/animaJS/?species=siamese-cat&activity=walk&sculpt=1&detail=close) | [`siamese-cat.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/siamese-cat.glb) | 1,583,748 | 33,090 | 2,260 |
| [Bay horse](https://maxliebscher.github.io/animaJS/?species=horse&activity=walk&sculpt=1&detail=close) | [`horse.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/horse.glb) | 1,865,840 | 40,940 | 2,248 |
| [Foal](https://maxliebscher.github.io/animaJS/?species=foal&activity=walk&sculpt=1&detail=close) | [`foal.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/foal.glb) | 1,517,464 | 33,112 | 2,257 |
| [Holstein cow](https://maxliebscher.github.io/animaJS/?species=cow&activity=walk&sculpt=1&detail=close) | [`cow.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/cow.glb) | 1,937,632 | 40,838 | 2,251 |
| [Roe deer fawn](https://maxliebscher.github.io/animaJS/?species=roe-fawn&activity=walk&sculpt=1&detail=close) | [`roe-fawn.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/roe-fawn.glb) | 1,596,656 | 30,412 | 2,259 |
| [European brown hare](https://maxliebscher.github.io/animaJS/?species=brown-hare&activity=bound&sculpt=1&detail=close) | [`brown-hare.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/brown-hare.glb) | 1,825,872 | 29,494 | 2,260 |
| [European bison](https://maxliebscher.github.io/animaJS/?species=european-bison&activity=walk&sculpt=1&detail=close) | [`european-bison.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/european-bison.glb) | 1,895,444 | 40,712 | 2,257 |
| [Brown bear](https://maxliebscher.github.io/animaJS/?species=brown-bear&activity=walk&sculpt=1&detail=close) | [`brown-bear.glb`](https://raw.githubusercontent.com/maxliebscher/animaJS/main/extras/sculpts/brown-bear.glb) | 2,360,004 | 37,412 | 2,258 |

## Use one in a scene

Copy just the files you want to serve into a folder such as `public/sculpts/`. The optional GLBs live in the [source repository](https://github.com/maxliebscher/animaJS/tree/main/extras/sculpts). The standard package and the self-contained offline lab omit them.

```js
import { makeAnimalMotion, makeAnimalGroup, makeSurface, disposeAnimalLibrary } from 'animajs'
import { loadAnimalSculpt } from 'animajs/loader'
import { addCloseDetail } from 'animajs/detail'

const library = await loadAnimalSculpt('/sculpts', 'horse')
const model = addCloseDetail(library.get('horse'))
const walk = makeAnimalMotion({ model, ground: makeSurface(), activity: 'walk' })
const horse = makeAnimalGroup(scene, model, 1)

function placeHorse(seconds, view) {
  horse.reset(view)
  horse.place(walk({ seconds }))
  return horse.finish()
}

function dispose() {
  horse.dispose()
  disposeAnimalLibrary(library)
}
```

Update the view from the camera before placing the horse. Follow the [camera pass](../../docs/API.md#submit-a-camera-pass) when drawing more than one animal. Omit `addCloseDetail` if you do not need the extra coat. For distant-only populations, use the smaller [standard far packs](../../docs/API.md#load-just-the-distant-models). The sculpt loader fetches both levels in one request.

## How motion is stored

The GLB contains two scenes with the same model key and different `lod` values. Vertex attributes `_BONES` and `_BLEND` carry up to four joint influences. animaJS reads these attributes, binds a skeleton and evaluates the [motion](../../docs/MOTION.md) at runtime. A generic glTF viewer can show the rest surface. There are no baked animation clips.

The two surfaces share fitted joint positions. We tested the weights through sampled poses and adjusted them around the breastbone, shoulders and pelvis. The distant surface was reduced using changes in vertex position across poses, then fitted again at its own resolution. All fitting happens before export.

## Origin and reuse

[Tripo Studio](https://www.tripo3d.ai/) generated the original HD 3.1 shapes and base colours. The versions here use reduced geometry, revised rest poses, new weights and transferred textures. The animation and level selection run in animaJS. The full Studio exports stay outside this collection.

The [MIT license](../../LICENSE) applies to these adaptations to the extent of the rights held by the authors. Keep the notice when distributing them. See [credits](../../THIRD_PARTY.md) and [Tripo’s terms, section 5.2](https://www.tripo3d.ai/terms).
