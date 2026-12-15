import { Group, LoadingManager, Matrix4, PerspectiveCamera, Vector2, Vector3 } from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import {
  animalLibrary,
  animalPackFiles,
  animalPacks,
  animalSpecies,
  birdKeys,
  centralEuropeanKeys,
  disposeAnimalLibrary,
  disposeInsectLibrary,
  insectLibrary,
  insectPacks,
  insectSpecies,
  makeAnimalGroup,
  makeAnimalMotion,
  makeAnimalView,
  makeBumblebee,
  makeCaddisfly,
  makeDamselfly,
  makeDragonfly,
  makeFieldInsect,
  makeFrame,
  makeGroundBeetle,
  makeHawkMoth,
  makeHoverfly,
  makeInsectGroup,
  makeInsectView,
  makeSurface,
  makeWhirligig,
  packFiles,
  regionalAnimalKeys,
} from '../src/index.js'
import { loadAnimalPack, loadAnimalWorld, loadInsectPack, loadInsectWorld } from '../src/loader.js'
import type {
  AnimalKind,
  AnimalLibrary,
  AnimalModel,
  AnimalPackKey,
  AnimalPose,
  AnimalSpeciesIdentity,
  AnimalSpeciesKey,
  AnimalSpeciesMotion,
  AnimalSpeciesMotionFor,
  AnimalSpeciesPack,
  BirdActivityFor,
  BirdPackFor,
  BirdSpeciesKey,
  FieldAirKey,
  FieldFlowerKey,
  FieldGroundKey,
  FieldInsectKey,
  FieldInsectOptions,
  FieldPerchCrawlerKey,
  FieldPerchFlightKey,
  FieldWaterKey,
  CoreInsectKey,
  InsectPackKey,
  InsectModel,
  InsectSpeciesIdentity,
  InsectSpeciesMotionFor,
  InsectSpeciesPack,
  InsectSpeciesKey,
} from '../src/index.js'

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
  ? true
  : false
type Expect<T extends true> = T

const allPackKeys = [
  'core', 'meadow', 'grass', 'pond', 'woodland', 'floor', 'garden', 'tropics', 'shelter',
  'butterflies', 'lowlands',
] as const satisfies readonly InsectPackKey[]

type AllPacksAreListed = Expect<Equal<typeof allPackKeys[number], InsectPackKey>>
type DefaultFieldOptionsAreUsable = Expect<FieldInsectOptions extends never ? false : true>
declare const anyFieldOptions: FieldInsectOptions
makeFieldInsect(anyFieldOptions)({ seconds: 0 })

type NewPackSpeciesKey = Extract<InsectSpeciesIdentity, { pack: 'butterflies' | 'lowlands' }>['key']
const newPackSpecies = {
  'small-white': ['butterflies', 'flutter'],
  brimstone: ['butterflies', 'flutter'],
  'orange-tip': ['butterflies', 'flutter'],
  peacock: ['butterflies', 'flutter'],
  'small-tortoiseshell': ['butterflies', 'flutter'],
  'red-admiral': ['butterflies', 'flutter'],
  'common-blue': ['butterflies', 'flutter'],
  'meadow-brown': ['butterflies', 'flutter'],
  'old-world-swallowtail': ['butterflies', 'flutter'],
  'marbled-white': ['butterflies', 'flutter'],
  comma: ['butterflies', 'flutter'],
  'speckled-wood': ['butterflies', 'flutter'],
  'rose-chafer': ['lowlands', 'leaf'],
  'european-stag': ['lowlands', 'walk'],
  firebug: ['lowlands', 'trail'],
  'garden-ant': ['lowlands', 'trail'],
  'european-hornet': ['lowlands', 'patrol'],
  'red-mason-bee': ['lowlands', 'forage'],
  'pond-skater': ['lowlands', 'skate'],
  'great-green': ['lowlands', 'leap'],
  'common-earwig': ['lowlands', 'scurry'],
} as const satisfies {
  [K in NewPackSpeciesKey]: readonly [InsectSpeciesPack<K>, InsectSpeciesMotionFor<K>]
}

const flowerKeys = [
  'honeybee', 'monarch-butterfly', 'swallowtail', 'dead-leaf-butterfly', 'small-white', 'brimstone',
  'orange-tip', 'peacock', 'small-tortoiseshell', 'red-admiral', 'common-blue', 'meadow-brown',
  'old-world-swallowtail', 'marbled-white', 'comma', 'speckled-wood', 'red-mason-bee',
] as const satisfies readonly FieldFlowerKey[]

const perchFlightKeys = [
  'lacewing', 'mantidfly', 'dobsonfly', 'silk-moth', 'house-fly',
] as const satisfies readonly FieldPerchFlightKey[]

const airKeys = [
  'robber-fly', 'crane-fly', 'mosquito', 'ichneumon-wasp', 'hornet', 'european-hornet',
] as const satisfies readonly FieldAirKey[]

const perchCrawlerKeys = [
  'ladybird', 'flower-chafer', 'checkered-beetle', 'stick-insect', 'mantis', 'assassin-bug',
  'jewel-beetle', 'cicada', 'tortoise-beetle', 'blister-beetle', 'net-winged-beetle',
  'leaf-beetle', 'shining-chafer', 'orchid-mantis', 'rose-chafer',
] as const satisfies readonly FieldPerchCrawlerKey[]

const waterKeys = [
  'water-strider', 'diving-beetle', 'water-scavenger', 'pond-skater',
] as const satisfies readonly FieldWaterKey[]

const groundKeys = [
  'locust', 'katydid', 'cricket', 'treehopper', 'earwig', 'rove-beetle', 'stag-beetle',
  'rhinoceros-beetle', 'longhorn-beetle', 'ant', 'tiger-beetle', 'bombardier-beetle',
  'dung-beetle', 'burying-beetle', 'hister-beetle', 'darkling-beetle', 'mole-cricket',
  'firefly', 'weevil', 'click-beetle', 'hercules-beetle', 'goliath-beetle', 'termite-soldier',
  'cockroach', 'european-stag', 'firebug', 'garden-ant', 'great-green', 'common-earwig',
] as const satisfies readonly FieldGroundKey[]

type GroupedFieldKeys =
  | typeof flowerKeys[number]
  | typeof perchFlightKeys[number]
  | typeof airKeys[number]
  | typeof perchCrawlerKeys[number]
  | typeof waterKeys[number]
  | typeof groundKeys[number]
type AllFieldProvidersAreGrouped = Expect<Equal<GroupedFieldKeys, FieldInsectKey>>

const coreKeys = [
  'dragonfly', 'bumblebee', 'ground-beetle', 'damselfly', 'hoverfly', 'hawk-moth',
  'whirligig-beetle', 'caddisfly',
] as const satisfies readonly CoreInsectKey[]
const allSpeciesKeys = [
  ...coreKeys,
  ...flowerKeys,
  ...perchFlightKeys,
  ...airKeys,
  ...perchCrawlerKeys,
  ...waterKeys,
  ...groundKeys,
] as const satisfies readonly InsectSpeciesKey[]
type AllSpeciesAreListed = Expect<Equal<typeof allSpeciesKeys[number], InsectSpeciesKey>>

declare const gltf: GLTF
declare const manager: LoadingManager
const camera = new PerspectiveCamera(55, 1, 0.001, 100)
const library = insectLibrary(gltf, gltf)
const ground = makeSurface({ height: (x, z, seconds) => 0.001 * Math.sin(x + z + seconds) })
const water = makeSurface({ radius: 2, up: new Vector3(0, 0, 1) })
const home = makeSurface().sample(0, 0, 0)
const flower = ({ seconds }: { seconds: number }) =>
  makeSurface().sample(Math.sin(seconds), 0.02, seconds)
const perch = () => home

for (const pack of allPackKeys) {
  insectPacks[pack] satisfies string
  loadInsectPack('assets/', pack, manager)
  packFiles(pack).near satisfies string
}
packFiles('butterflies').near satisfies 'insects-butterflies.glb'
packFiles('lowlands').far satisfies 'insects-lowlands-far.glb'

for (const key of allSpeciesKeys) {
  insectSpecies[key].key satisfies typeof key
  insectSpecies[key].pack satisfies InsectPackKey
  const model = library.get(key)
  if (model) {
    model.key satisfies typeof key
    makeInsectGroup(new Group(), model, 4)
  }
}

for (const key of flowerKeys) {
  const model = library.get(key)
  if (model) makeFieldInsect({ model, home, flower })
}
for (const key of perchFlightKeys) {
  const model = library.get(key)
  if (model) makeFieldInsect({ model, home, perch })
}
for (const key of airKeys) {
  const model = library.get(key)
  if (model) makeFieldInsect({ model, home, perch })
}
for (const key of perchCrawlerKeys) {
  const model = library.get(key)
  if (model) makeFieldInsect({ model, perch })
}
for (const key of waterKeys) {
  const model = library.get(key)
  if (model) makeFieldInsect({ model, water })
}
for (const key of groundKeys) {
  const model = library.get(key)
  if (model) makeFieldInsect({ model, ground })
}

const bumblebeeModel = library.get('bumblebee')
if (bumblebeeModel) {
  const visit = makeBumblebee({ model: bumblebeeModel, home, flower })
  const pose = visit({ seconds: 1, wind: new Vector3() })
  pose.landed satisfies boolean
  visit.reset()

  const group = makeInsectGroup(new Group(), bumblebeeModel, 12)
  const view = makeInsectView({ maxDistance: 8, nearSpans: 16 }).update(camera)
  group.reset(view)
  group.place(pose)
  group.place(new Vector3(), new Vector3(0, 1, 0), new Vector3(1, 0, 0), 0, 0, 1, 0, 0, 0, null)
  // @ts-expect-error object poses require a surface normal
  group.place({ position: new Vector3(), forward: new Vector3(1, 0, 0) })
  group.finish().calls satisfies number
  group.dispose()
}

const dragonfly = makeDragonfly({ water, path: (seconds, out) => out.set(Math.sin(seconds), Math.cos(seconds)) })
dragonfly({ seconds: 2, wind: new Vector3(1, 0, 0) }).state satisfies 'glide' | 'turn' | 'patrol'

const groundBeetle = makeGroundBeetle({ ground })
const walkingPose = groundBeetle({ seconds: 0.5 })
walkingPose.feet.length satisfies 6
// @ts-expect-error the articulated contact list has exactly six entries
const invalidFeet: [] = walkingPose.feet

const damselflyModel = library.get('damselfly')
if (damselflyModel) {
  const motion = makeDamselfly({ model: damselflyModel, perch })
  const pose = motion({ seconds: 0.5 })
  if (pose) pose.state satisfies 'folded' | 'excursion'
}

const caddisflyModel = library.get('caddisfly')
if (caddisflyModel) {
  const motion = makeCaddisfly({ model: caddisflyModel, perch })
  const pose = motion({ seconds: 0.5 })
  if (pose) pose.state satisfies 'roof' | 'excursion'
}

const hoverflyModel = library.get('hoverfly')
if (hoverflyModel) {
  const motion = makeHoverfly({ model: hoverflyModel, home, flower })
  motion({ seconds: 0.5 }).state satisfies 'escape' | 'approach' | 'hover'
}

const hawkMothModel = library.get('hawk-moth')
if (hawkMothModel) {
  const motion = makeHawkMoth({ model: hawkMothModel, home, flower })
  motion({ seconds: 0.5 }).state satisfies 'escape' | 'approach' | 'feeding'
}

const whirligigModel = library.get('whirligig-beetle')
if (whirligigModel) {
  const motion = makeWhirligig({ model: whirligigModel, water })
  motion({ seconds: 0.5 }).uv.x satisfies number
}

const beeFieldModel = library.get('red-mason-bee')
if (beeFieldModel) {
  const motion = makeFieldInsect({ model: beeFieldModel, home, flower })
  const pose = motion({ seconds: 1 })
  pose.contact.x satisfies number
  pose.wingSweep satisfies number
  pose.state satisfies 'escape' | 'landed' | 'approach' | 'takeoff'
  motion.reset()
}

const flyerModel = library.get('robber-fly')
if (flyerModel) {
  const motion = makeFieldInsect({ model: flyerModel, home })
  const pose = motion({ seconds: 1 })
  pose.state satisfies 'dart' | 'hover'
  pose.stroke[0] satisfies number
  // @ts-expect-error generic field flyers do not expose nectar-visitor landing state
  pose.landed
}

const crawlerModel = library.get('ant')
if (crawlerModel) {
  const motion = makeFieldInsect({ model: crawlerModel, ground })
  const pose = motion({ seconds: 1 })
  pose.state satisfies 'scurry'
  pose.flight satisfies 0
  pose.feet?.[0]?.position satisfies Vector3 | undefined
}

const leafModel = library.get('orchid-mantis')
if (leafModel) {
  const motion = makeFieldInsect({ model: leafModel, perch })
  const pose = motion({ seconds: 1 })
  if (pose) pose.state satisfies 'landed'
}

centralEuropeanKeys satisfies readonly InsectSpeciesKey[]
const chafer = library.get('rose-chafer')
if (chafer) {
  const pose = makeFieldInsect({ model: chafer, perch, perchSurface: ground })({ seconds: 1.79 })
  pose?.action satisfies string | undefined
  chafer.joints?.[0]?.radius satisfies number | undefined
}
const comma = library.get('comma')
if (comma) {
  const visit = makeFieldInsect({ model: comma, home, flower })
  visit({ seconds: 3.2 }).probe satisfies number | undefined
}

const swimmerModel = library.get('pond-skater')
if (swimmerModel) {
  const motion = makeFieldInsect({ model: swimmerModel, water })
  motion({ seconds: 1 }).state satisfies 'skimming'
}

const hopperModel = library.get('great-green')
if (hopperModel) {
  const motion = makeFieldInsect({ model: hopperModel, ground })
  motion({ seconds: 1 }).state satisfies 'walk' | 'jump'
}

void loadInsectWorld('assets/insects.glb')
void loadInsectWorld('assets/insects.glb', 'assets/insects-far.glb', manager)
void loadInsectWorld('assets/insects.glb', null, manager)
void loadInsectPack('assets/', 'butterflies', manager)
void loadInsectPack('assets/', 'lowlands')
disposeInsectLibrary(library)
makeFrame()
ground.point(0.1, 0.2, 1, new Vector3())
ground.sample(0.1, 0.2, 1)

// A preloaded GLTF is required, not an arbitrary scene-shaped object.
// @ts-expect-error the catalogue requires a GLTF value
insectLibrary({ scenes: [] })

// Pack names are closed over the current catalogue.
// @ts-expect-error there is no aquatic pack
packFiles('aquatic')
// @ts-expect-error there is no aquatic asset pack
loadInsectPack('assets/', 'aquatic')

// The loading manager is the third loadInsectWorld argument.
// @ts-expect-error argument two is the distant GLB URL
loadInsectWorld('assets/insects.glb', manager)

// A core model needs its dedicated motion factory.
const coreDragonfly = library.get('dragonfly')
if (coreDragonfly) {
  // @ts-expect-error field motion is only defined for extended-pack species
  makeFieldInsect({ model: coreDragonfly, ground })
  // @ts-expect-error the flower-contact motion requires a bumblebee model
  makeBumblebee({ model: coreDragonfly, home, flower })
}

// Providers are specific to the selected field motion.
if (crawlerModel) {
  // @ts-expect-error ants use a ground surface rather than a water surface
  makeFieldInsect({ model: crawlerModel, water })
}
if (beeFieldModel) {
  // @ts-expect-error nectar visits require a home frame
  makeFieldInsect({ model: beeFieldModel, flower })
  // @ts-expect-error a flower callback must return a sampled frame, null, or undefined
  makeFieldInsect({ model: beeFieldModel, home, flower: () => new Vector3() })
}
if (bumblebeeModel) {
  const generatedAnchor = bumblebeeModel.anchors?.['future-contact']
  generatedAnchor?.[0] satisfies number | undefined
  // @ts-expect-error the whirligig motion requires its matching model
  makeWhirligig({ model: bumblebeeModel, water })
}

void allSpeciesKeys
void allPackKeys

const allAnimalPackKeys = [
  ...allPackKeys, 'litter', 'mammals', 'amphibians', 'hedges', 'farmland', 'treetops', 'streets', 'raptors', 'riverside', 'waterbirds',
] as const satisfies readonly AnimalPackKey[]
type AllAnimalPacksAreListed = Expect<Equal<typeof allAnimalPackKeys[number], AnimalPackKey>>

const birdPackByKey = {
  robin: 'hedges', blackbird: 'hedges', 'blue-tit': 'hedges', 'great-tit': 'hedges',
  'house-sparrow': 'hedges', wren: 'hedges', goldfinch: 'hedges', chaffinch: 'hedges',
  yellowhammer: 'farmland', skylark: 'farmland', 'white-wagtail': 'farmland', starling: 'farmland',
  linnet: 'farmland', 'tree-sparrow': 'farmland', 'barn-swallow': 'farmland', pheasant: 'farmland',
  'great-spotted-woodpecker': 'treetops', 'green-woodpecker': 'treetops', jay: 'treetops',
  nuthatch: 'treetops', 'song-thrush': 'treetops', 'wood-pigeon': 'treetops', bullfinch: 'treetops',
  cuckoo: 'treetops', 'feral-pigeon': 'streets', 'collared-dove': 'streets', 'house-martin': 'streets',
  swift: 'streets', magpie: 'streets', 'carrion-crow': 'streets', jackdaw: 'streets',
  'black-redstart': 'streets', buzzard: 'raptors', 'red-kite': 'raptors', kestrel: 'raptors',
  peregrine: 'raptors', sparrowhawk: 'raptors', 'tawny-owl': 'raptors', 'barn-owl': 'raptors',
  'eagle-owl': 'raptors', 'white-stork': 'riverside', crane: 'riverside', 'grey-heron': 'riverside',
  'great-egret': 'riverside', kingfisher: 'riverside', 'black-headed-gull': 'riverside',
  'common-tern': 'riverside', cormorant: 'riverside', mallard: 'waterbirds', 'mute-swan': 'waterbirds',
  'greylag-goose': 'waterbirds', 'canada-goose': 'waterbirds', coot: 'waterbirds', moorhen: 'waterbirds',
  'great-crested-grebe': 'waterbirds', 'tufted-duck': 'waterbirds',
} as const satisfies { [K in BirdSpeciesKey]: BirdPackFor<K> }
type EveryBirdPackKeyIsMapped = Expect<Equal<keyof typeof birdPackByKey, BirdSpeciesKey>>
type BirdRuntimeKeysAreExact = Expect<Equal<typeof birdKeys[number], BirdSpeciesKey>>
type EveryAnimalIdentityIsCovered = Expect<Equal<
  AnimalSpeciesIdentity['key'],
  InsectSpeciesKey | keyof typeof birdPackByKey | 'glow-worm' | 'earthworm' | 'european-mole' | 'edible-dormouse'
  | 'common-vole' | 'common-shrew' | 'common-frog' | 'tree-frog' | 'marsh-frog' | 'fire-salamander' | 'alpine-salamander'
>>
type AnimalIdentityKindsAreComplete = Expect<Equal<AnimalSpeciesIdentity['kind'], AnimalKind>>
type AnimalIdentityMotionsAreComplete = Expect<Equal<AnimalSpeciesIdentity['motion'], AnimalSpeciesMotion>>
type WormPackIsLitter = Expect<Equal<AnimalSpeciesPack<'earthworm'>, 'litter'>>
type MoleMotionIsDig = Expect<Equal<AnimalSpeciesMotionFor<'european-mole'>, 'dig'>>
type BirdMotionIsBird = Expect<Equal<AnimalSpeciesMotionFor<'blackbird'>, 'bird'>>
type BlackbirdCanFlyOrPerch = Expect<Equal<BirdActivityFor<'blackbird'>, 'flight' | 'perch'>>

for (const pack of allAnimalPackKeys) {
  animalPacks[pack] satisfies string
  loadAnimalPack('assets/', pack, manager)
  animalPackFiles(pack).near satisfies string
}
animalPackFiles('core').near satisfies 'insects.glb'
animalPackFiles('lowlands').far satisfies 'insects-lowlands-far.glb'
animalPackFiles('hedges').near satisfies 'animals-hedges.glb'
animalPackFiles('waterbirds').far satisfies 'animals-waterbirds-far.glb'

const animals: AnimalLibrary = animalLibrary(gltf, gltf)
animalSpecies['blackbird'].kind satisfies 'bird'
animalSpecies['blackbird'].kind satisfies AnimalKind
animalSpecies['blackbird'].pack satisfies 'hedges'
animalSpecies['blackbird'].motion satisfies 'bird'
animalSpecies['blackbird'].habitat satisfies 'perch'
animalSpecies['blackbird'].activity satisfies 'perch'
animalSpecies['mallard'].habitat satisfies 'swim'
animalSpecies['mallard'].activity satisfies 'swim'
animalSpecies['buzzard'].activity satisfies 'flight'
animalSpecies['glow-worm'].kind satisfies 'insect'
animalSpecies['glow-worm'].motion satisfies 'glimmer'
animalSpecies['earthworm'].kind satisfies 'annelid'
animalSpecies['earthworm'].motion satisfies 'burrow'
animalSpecies['european-mole'].kind satisfies 'mammal'
animalSpecies['european-mole'].motion satisfies 'dig'
animalSpecies['edible-dormouse'].motion satisfies 'creep'
animalSpecies['edible-dormouse'].motion satisfies AnimalSpeciesMotion
regionalAnimalKeys satisfies readonly AnimalSpeciesKey[]

const blackbirdModel = animals.get('blackbird')
if (blackbirdModel) {
  const typedAnimal: AnimalModel = blackbirdModel
  const motion = makeAnimalMotion({
    model: blackbirdModel,
    ground,
    perch,
    activity: 'flight',
    path: (seconds, out) => out.set(Math.sin(seconds), Math.cos(seconds)),
  })
  const pose = motion({ seconds: 1 })
  if (pose) {
    pose.action satisfies string | undefined
    pose.state satisfies string | undefined
    pose.transforms?.body satisfies Matrix4 | readonly Matrix4[] | null | undefined
    pose.feet?.[0]?.position satisfies Vector3 | undefined
    makeAnimalGroup(new Group(), typedAnimal, 8).place(pose)
  }
}

const mallardModel = animals.get('mallard')
if (mallardModel) {
  makeAnimalMotion({ model: mallardModel, water, activity: 'swim' })({ seconds: 0.5 })
}
const heronModel = animals.get('grey-heron')
if (heronModel) makeAnimalMotion({ model: heronModel, water, bed: ground, activity: 'wade' })
const redstartModel = animals.get('black-redstart')
if (redstartModel) makeAnimalMotion({ model: redstartModel, ground, activity: 'ground' })
const pheasantModel = animals.get('pheasant')
if (pheasantModel) {
  makeAnimalMotion({ model: pheasantModel, ground, activity: 'ground' })({ seconds: 0.5 })
}
const glowWormModel = animals.get('glow-worm')
if (glowWormModel) makeAnimalMotion({ model: glowWormModel, ground })({ seconds: 1 })
const earthwormModel = animals.get('earthworm')
if (earthwormModel) makeAnimalMotion({ model: earthwormModel, ground })({ seconds: 1 })
const moleModel = animals.get('european-mole')
if (moleModel) makeAnimalMotion({ model: moleModel, ground })({ seconds: 1 })
const dormouseModel = animals.get('edible-dormouse')
if (dormouseModel) makeAnimalMotion({ model: dormouseModel, ground, perch })({ seconds: 1 })
const masonBeeModel = animals.get('red-mason-bee')
if (masonBeeModel) {
  const stillAnInsectModel: InsectModel<'red-mason-bee'> = masonBeeModel
  makeFieldInsect({ model: stillAnInsectModel, home, flower })({ seconds: 1 })
  const motion = makeAnimalMotion({ model: masonBeeModel, ground, home, flower })
  motion({ seconds: 1 }) satisfies AnimalPose | null
}

const animalView = makeAnimalView({ maxDistance: 12, nearSpans: 20 }).update(camera)
animalView.visible(new Vector3()) satisfies boolean
const animalGroup = blackbirdModel && makeAnimalGroup(new Group(), blackbirdModel, 4)
animalGroup?.reset(animalView)
animalGroup?.finish().calls satisfies number | undefined
animalGroup?.dispose()
loadAnimalWorld('assets/animals.glb') satisfies Promise<AnimalLibrary>
loadAnimalWorld('assets/animals.glb', 'assets/animals-far.glb', manager)
disposeAnimalLibrary(animals)

// Animal catalog keys and packs are closed; bird identities stay separate from insects.
// @ts-expect-error not an animal species key
const unknownAnimal: AnimalSpeciesKey = 'red-panda'
// @ts-expect-error insects are not bird identities
const insectAsBird: BirdSpeciesKey = 'bumblebee'
// @ts-expect-error no invented pack keys
animalPackFiles('aquatic')
// @ts-expect-error no invented animal packs
loadAnimalPack('assets/', 'aquatic')
// @ts-expect-error makeAnimalMotion needs a catalog model
makeAnimalMotion({ ground })
if (blackbirdModel) {
  // @ts-expect-error only flight or the catalog habitat is accepted for this bird
  makeAnimalMotion({ model: blackbirdModel, activity: 'hover' })
}
if (earthwormModel) {
  // @ts-expect-error the activity override belongs to birds
  makeAnimalMotion({ model: earthwormModel, ground, activity: 'ground' })
}
if (blackbirdModel) {
  // @ts-expect-error flight paths can return the output Vector2 or no value
  makeAnimalMotion({ model: blackbirdModel, path: () => new Vector3() })
  makeAnimalMotion({ model: blackbirdModel, activity:'flight', ground, path:(t,out)=>{out.set(t,0)} })
  makeAnimalGroup(new Group(), blackbirdModel, 4, {batchFar:true})
}
// @ts-expect-error transform values are matrices, matrix arrays, or null
const invalidAnimalPose: AnimalPose = { position: new Vector3(), up: new Vector3(0, 1, 0), forward: new Vector3(0, 0, 1), transforms: { body: new Vector2() } }
// @ts-expect-error the animal loader's second argument is a distant catalogue URL
loadAnimalWorld('assets/animals.glb', manager)
void unknownAnimal
void insectAsBird
void invalidAnimalPose

import { animalActivity, habitatRules, selectAnimals, type HabitatSite } from '../src/ecology.js'
import { makeKestrelHunt, makeVoleHunt, type KestrelHuntState } from '../src/hunt.js'
const summerMeadow = { biome: 'meadow', hour: 14, weather: 'cloud' } as const satisfies HabitatSite
selectAnimals(summerMeadow) satisfies AnimalSpeciesKey[]
animalActivity('glow-worm', summerMeadow).active satisfies boolean
habitatRules['alpine-salamander']?.start satisfies number | undefined
const falconPack = await loadAnimalPack('assets', 'raptors', manager)
const smallMammals = await loadAnimalPack('assets', 'mammals', manager)
const kestrel = falconPack.get('kestrel'), vole = smallMammals.get('common-vole')
if (kestrel && vole) {
  const hunt = makeKestrelHunt({kestrel, vole, ground, site:summerMeadow,
    preyPath: (t, uv) => uv.set(0.02*t, 0), available:t=>t<5 })
  hunt({seconds: 6}).state satisfies KestrelHuntState
  const owl=falconPack.get('barn-owl')
  if(owl) makeVoleHunt({predator:owl,vole,ground,site:summerMeadow})({seconds:2}).caught satisfies boolean
  // @ts-expect-error a mouse cannot be used as the bird model
  makeKestrelHunt({kestrel:vole, vole, ground, site:summerMeadow})
}
