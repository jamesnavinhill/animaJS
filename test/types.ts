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
import { loadAnimalSculpt, sculptKeys, loadAnimalPack, loadAnimalWorld, loadInsectPack, loadInsectWorld } from '../src/loader.js'
import type {
  AnimalKind,
  AnimalLibrary,
  AnimalModel,
  AnimalMotionActivityFor,
  AnimalMotionFrame,
  AnimalMotionOptions,
  AnimalPackKey,
  AnimalPose,
  AnimalSpeciesIdentity,
  AnimalSpeciesKey,
  AnimalSpeciesMotion,
  AnimalSpeciesMotionFor,
  AnimalSpeciesPack,
  CarnivoreActivityFor,
  CarnivoreGait,
  PaddleActivity,
  BirdActivityFor,
  BirdGamebirdActivity,
  BirdPackFor,
  BirdSpeciesKey,
  BirdWingControl,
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
  RegionalAnimalKey,
  WoodlandBoundActivity,
  HoofActivity,
  HoofActivityFor,
  ProwlActivity,
  ProwlActivityFor,
} from '../src/index.js'
import {
  createWildlife,
  marginPatches,
  wildlifeProfiles,
} from '../src/wildlife.js'
import type {
  WildlifeAttackStyle,
  WildlifeActor,
  WildlifeEvent,
  WildlifePatch,
  WildlifeProfile,
  WildlifeId,
  WildlifeSpeciesKey,
  WildlifeWorld,
} from '../src/wildlife.js'
import { makeWildlifeLayer, makeWildlifePose } from '../src/wildlife-motion.js'
import type { WildlifeLayerStats } from '../src/wildlife-motion.js'
import { addCloseDetail, type CloseDetailOptions } from '../src/detail.js'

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
  ...allPackKeys, 'litter', 'mammals', 'amphibians', 'hedges', 'farmland', 'treetops', 'streets', 'raptors', 'riverside',
  'waterbirds', 'twilight', 'freshwater', 'gastropods', 'carnivores', 'woodlandEdge', 'reptiles',
  'deer', 'boars', 'highlands', 'mustelids', 'predators', 'burrows', 'riverbank', 'gamebirds',
  'equines', 'cattle', 'flock', 'farmyard', 'companions', 'cats', 'poultry',
] as const satisfies readonly AnimalPackKey[]
type AllAnimalPacksAreListed = Expect<Equal<typeof allAnimalPackKeys[number], AnimalPackKey>>

const birdPackByKey = {
  rooster: 'poultry', hen: 'poultry', chick: 'poultry', turkey: 'poultry',
  'guinea-fowl': 'poultry', 'domestic-duck': 'poultry', 'domestic-goose': 'poultry',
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
  'pheasant-hen': 'gamebirds', 'grey-partridge': 'gamebirds', 'common-quail': 'gamebirds',
  capercaillie: 'gamebirds', 'black-grouse': 'gamebirds', 'hazel-grouse': 'gamebirds', 'rock-ptarmigan': 'gamebirds',
} as const satisfies { [K in BirdSpeciesKey]: BirdPackFor<K> }
type EveryBirdPackKeyIsMapped = Expect<Equal<keyof typeof birdPackByKey, BirdSpeciesKey>>
type BirdRuntimeKeysAreExact = Expect<Equal<typeof birdKeys[number], BirdSpeciesKey>>
type AddedAnimalKey = Exclude<AnimalSpeciesKey, InsectSpeciesKey | BirdSpeciesKey>
const addedAnimalSpecies = {
  'glow-worm': ['litter', 'insect', 'glimmer'],
  earthworm: ['litter', 'annelid', 'burrow'],
  'european-mole': ['mammals', 'mammal', 'dig'],
  'edible-dormouse': ['mammals', 'mammal', 'creep'],
  'common-vole': ['mammals', 'mammal', 'creep'],
  'common-shrew': ['mammals', 'mammal', 'creep'],
  'common-frog': ['amphibians', 'amphibian', 'hop'],
  'tree-frog': ['amphibians', 'amphibian', 'hop'],
  'marsh-frog': ['amphibians', 'amphibian', 'hop'],
  'fire-salamander': ['amphibians', 'amphibian', 'crawl'],
  'alpine-salamander': ['amphibians', 'amphibian', 'crawl'],
  'common-mosquito': ['twilight', 'insect', 'swarm'],
  'common-midge': ['twilight', 'insect', 'swarm'],
  'lesser-glow-worm': ['twilight', 'insect', 'signal'],
  'common-pipistrelle': ['twilight', 'mammal', 'hawking'],
  roach: ['freshwater', 'fish', 'school'],
  stickleback: ['freshwater', 'fish', 'school'],
  'roman-snail': ['gastropods', 'mollusc', 'glide'],
  'red-slug': ['gastropods', 'mollusc', 'glide'],
  'domestic-cat': ['carnivores', 'mammal', 'stride'],
  'red-fox': ['carnivores', 'mammal', 'stride'],
  'red-squirrel': ['woodlandEdge', 'mammal', 'bound'],
  hedgehog: ['woodlandEdge', 'mammal', 'amble'],
  'brown-hare': ['woodlandEdge', 'mammal', 'bound'],
  'wild-rabbit': ['woodlandEdge', 'mammal', 'bound'],
  'wood-mouse': ['mammals', 'mammal', 'creep'],
  'red-deer': ['deer', 'mammal', 'hoof'],
  'red-hind': ['deer', 'mammal', 'hoof'],
  'red-deer-calf': ['deer', 'mammal', 'hoof'],
  'roe-deer': ['deer', 'mammal', 'hoof'],
  'roe-doe': ['deer', 'mammal', 'hoof'],
  'roe-fawn': ['deer', 'mammal', 'hoof'],
  'fallow-deer': ['deer', 'mammal', 'hoof'],
  'fallow-doe': ['deer', 'mammal', 'hoof'],
  'sika-deer': ['deer', 'mammal', 'hoof'],
  'wild-boar': ['boars', 'mammal', 'hoof'],
  'wild-sow': ['boars', 'mammal', 'hoof'],
  'boar-piglet': ['boars', 'mammal', 'hoof'],
  chamois: ['highlands', 'mammal', 'hoof'],
  'alpine-ibex': ['highlands', 'mammal', 'hoof'],
  mouflon: ['highlands', 'mammal', 'hoof'],
  'european-bison': ['highlands', 'mammal', 'hoof'],
  'eurasian-elk': ['highlands', 'mammal', 'hoof'],
  reindeer: ['highlands', 'mammal', 'hoof'],
  badger: ['mustelids', 'mammal', 'prowl'],
  'pine-marten': ['mustelids', 'mammal', 'prowl'],
  'stone-marten': ['mustelids', 'mammal', 'prowl'],
  polecat: ['mustelids', 'mammal', 'prowl'],
  stoat: ['mustelids', 'mammal', 'prowl'],
  'least-weasel': ['mustelids', 'mammal', 'prowl'],
  otter: ['mustelids', 'mammal', 'prowl'],
  wolf: ['predators', 'mammal', 'stride'],
  lynx: ['predators', 'mammal', 'stride'],
  wildcat: ['predators', 'mammal', 'stride'],
  'brown-bear': ['predators', 'mammal', 'stride'],
  raccoon: ['predators', 'mammal', 'stride'],
  'raccoon-dog': ['predators', 'mammal', 'stride'],
  'golden-jackal': ['predators', 'mammal', 'stride'],
  leveret: ['burrows', 'mammal', 'bound'],
  'rabbit-kit': ['burrows', 'mammal', 'bound'],
  'mountain-hare': ['burrows', 'mammal', 'bound'],
  'alpine-marmot': ['burrows', 'mammal', 'amble'],
  'european-hamster': ['burrows', 'mammal', 'amble'],
  'european-ground-squirrel': ['burrows', 'mammal', 'amble'],
  'eurasian-beaver': ['riverbank', 'mammal', 'paddle'],
  coypu: ['riverbank', 'mammal', 'paddle'],
  muskrat: ['riverbank', 'mammal', 'paddle'],
  'water-vole': ['riverbank', 'mammal', 'paddle'],
  'sand-lizard': ['reptiles', 'reptile', 'scuttle'],
  'wall-lizard': ['reptiles', 'reptile', 'scuttle'],
  'slow-worm': ['reptiles', 'reptile', 'slither'],
  'grass-snake': ['reptiles', 'reptile', 'slither'],
  'smooth-snake': ['reptiles', 'reptile', 'slither'],
  adder: ['reptiles', 'reptile', 'slither'],
  horse: ['equines', 'mammal', 'hoof'],
  'grey-horse': ['equines', 'mammal', 'hoof'],
  'draft-horse': ['equines', 'mammal', 'hoof'],
  pony: ['equines', 'mammal', 'hoof'],
  foal: ['equines', 'mammal', 'hoof'],
  donkey: ['equines', 'mammal', 'hoof'],
  cow: ['cattle', 'mammal', 'hoof'],
  'simmental-cow': ['cattle', 'mammal', 'hoof'],
  'highland-cow': ['cattle', 'mammal', 'hoof'],
  bull: ['cattle', 'mammal', 'hoof'],
  calf: ['cattle', 'mammal', 'hoof'],
  'water-buffalo': ['cattle', 'mammal', 'hoof'],
  sheep: ['flock', 'mammal', 'hoof'],
  ram: ['flock', 'mammal', 'hoof'],
  lamb: ['flock', 'mammal', 'hoof'],
  goat: ['flock', 'mammal', 'hoof'],
  'billy-goat': ['flock', 'mammal', 'hoof'],
  'goat-kid': ['flock', 'mammal', 'hoof'],
  alpaca: ['flock', 'mammal', 'hoof'],
  llama: ['flock', 'mammal', 'hoof'],
  pig: ['farmyard', 'mammal', 'hoof'],
  'saddleback-pig': ['farmyard', 'mammal', 'hoof'],
  piglet: ['farmyard', 'mammal', 'hoof'],
  'domestic-rabbit': ['farmyard', 'mammal', 'bound'],
  'lop-rabbit': ['farmyard', 'mammal', 'bound'],
  'border-collie': ['companions', 'mammal', 'stride'],
  'shepherd-dog': ['companions', 'mammal', 'stride'],
  dachshund: ['companions', 'mammal', 'stride'],
  kitten: ['companions', 'mammal', 'stride'],
  'persian-cat': ['cats', 'mammal', 'stride'],
  'persian-kitten': ['cats', 'mammal', 'stride'],
  'norwegian-forest-cat': ['cats', 'mammal', 'stride'],
  'norwegian-forest-kitten': ['cats', 'mammal', 'stride'],
  'siamese-cat': ['cats', 'mammal', 'stride'],
  'siamese-kitten': ['cats', 'mammal', 'stride'],
} as const satisfies {
  [K in AddedAnimalKey]: readonly [
    AnimalSpeciesPack<K>,
    Extract<AnimalSpeciesIdentity, { key: K }>['kind'],
    AnimalSpeciesMotionFor<K>,
  ]
}
type AddedAnimalKeysAreComplete = Expect<Equal<keyof typeof addedAnimalSpecies, AddedAnimalKey>>
type RegionalKeysAreNarrowed = Expect<Equal<typeof regionalAnimalKeys[number], RegionalAnimalKey>>
type EveryAnimalIdentityIsCovered = Expect<Equal<
  AnimalSpeciesIdentity['key'],
  InsectSpeciesKey | keyof typeof birdPackByKey | keyof typeof addedAnimalSpecies
>>
type AnimalIdentityKindsAreComplete = Expect<Equal<AnimalSpeciesIdentity['kind'], AnimalKind>>
type AnimalIdentityMotionsAreComplete = Expect<Equal<AnimalSpeciesIdentity['motion'], AnimalSpeciesMotion>>
type WormPackIsLitter = Expect<Equal<AnimalSpeciesPack<'earthworm'>, 'litter'>>
type MoleMotionIsDig = Expect<Equal<AnimalSpeciesMotionFor<'european-mole'>, 'dig'>>
type BirdMotionIsBird = Expect<Equal<AnimalSpeciesMotionFor<'blackbird'>, 'bird'>>
type BlackbirdCanFlyOrPerch = Expect<Equal<BirdActivityFor<'blackbird'>, 'flight' | 'perch'>>
type OldPheasantGamebirdActivities = Expect<Equal<BirdActivityFor<'pheasant'>, BirdGamebirdActivity>>
type NewPheasantGamebirdActivities = Expect<Equal<BirdActivityFor<'pheasant-hen'>, BirdGamebirdActivity>>
type DeerHoofActionsAreNarrow = Expect<Equal<AnimalMotionActivityFor<'red-deer'>,
  HoofActivity | 'roar'>>
type DogCanPant = Expect<Equal<CarnivoreActivityFor<'border-collie'>, CarnivoreGait | 'pant'>>
type ShepherdDogCanPant = Expect<Equal<CarnivoreActivityFor<'shepherd-dog'>, CarnivoreGait | 'pant'>>
type DachshundCanPant = Expect<Equal<CarnivoreActivityFor<'dachshund'>, CarnivoreGait | 'pant'>>
type WolfCanPant = Expect<Equal<CarnivoreActivityFor<'wolf'>, CarnivoreGait | 'pant'>>
type BrownBearCanRear = Expect<Equal<CarnivoreActivityFor<'brown-bear'>, CarnivoreGait | 'rear'>>
type FoxHasBaseCarnivoreActions = Expect<Equal<CarnivoreActivityFor<'red-fox'>, CarnivoreGait>>
type WildcatCannotUseDogAction = Expect<Equal<AnimalMotionActivityFor<'wildcat'>, CarnivoreGait>>
type RabbitHoppersKeepBoundActions = Expect<Equal<AnimalMotionActivityFor<'domestic-rabbit'>,
  WoodlandBoundActivity>>
type RiverbankRodentsKeepPaddleActions = Expect<Equal<AnimalMotionActivityFor<'water-vole'>, PaddleActivity>>
type RedDeerModelOptionStaysExact = Expect<Equal<AnimalMotionOptions<'red-deer'>['model'], AnimalModel<'red-deer'>>>
type FallowPronkIsSpeciesSpecific = Expect<Equal<AnimalMotionActivityFor<'fallow-deer'>,
  HoofActivity | 'pronk'>>
type BoarRootIsSpeciesSpecific = Expect<Equal<HoofActivityFor<'wild-boar'>,
  HoofActivity | 'root'>>
type BadgerDoesNotSwim = Expect<Equal<ProwlActivityFor<'badger'>, ProwlActivity>>
type OtterCanSwim = Expect<Equal<ProwlActivityFor<'otter'>, ProwlActivity | 'swim'>>
type HedgehogHasCurlAction = Expect<Equal<AnimalMotionActivityFor<'hedgehog'>,
  'walk' | 'forage' | 'idle' | 'curl'>>

for (const pack of allAnimalPackKeys) {
  animalPacks[pack] satisfies string
  loadAnimalPack('assets/', pack, manager)
  animalPackFiles(pack).near satisfies string
}
animalPackFiles('core').near satisfies 'insects.glb'
animalPackFiles('lowlands').far satisfies 'insects-lowlands-far.glb'
animalPackFiles('hedges').near satisfies 'animals-hedges.glb'
animalPackFiles('waterbirds').far satisfies 'animals-waterbirds-far.glb'
animalPackFiles('twilight').near satisfies 'animals-twilight.glb'
animalPackFiles('freshwater').far satisfies 'animals-freshwater-far.glb'
animalPackFiles('gastropods').near satisfies 'animals-gastropods.glb'
animalPackFiles('carnivores').far satisfies 'animals-carnivores-far.glb'
animalPackFiles('woodlandEdge').near satisfies 'animals-woodlandEdge.glb'
animalPackFiles('reptiles').far satisfies 'animals-reptiles-far.glb'
animalPackFiles('deer').near satisfies 'animals-deer.glb'
animalPackFiles('boars').far satisfies 'animals-boars-far.glb'
animalPackFiles('highlands').near satisfies 'animals-highlands.glb'
animalPackFiles('mustelids').far satisfies 'animals-mustelids-far.glb'
animalPackFiles('predators').near satisfies 'animals-predators.glb'
animalPackFiles('burrows').far satisfies 'animals-burrows-far.glb'
animalPackFiles('riverbank').near satisfies 'animals-riverbank.glb'
animalPackFiles('gamebirds').far satisfies 'animals-gamebirds-far.glb'
animalPackFiles('equines').near satisfies 'animals-equines.glb'
animalPackFiles('cattle').far satisfies 'animals-cattle-far.glb'
animalPackFiles('flock').near satisfies 'animals-flock.glb'
animalPackFiles('farmyard').far satisfies 'animals-farmyard-far.glb'
animalPackFiles('companions').near satisfies 'animals-companions.glb'
animalPackFiles('poultry').far satisfies 'animals-poultry-far.glb'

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
  const gamebirdMotion = makeAnimalMotion({
    model: pheasantModel,
    ground,
    activity: 'flush',
    wingControl: { flush: 1, flushStart: 0.25, approach: 0.5 },
  })
  gamebirdMotion({ seconds: 0.5, gait: 'flush' })
  makeAnimalMotion({ model: pheasantModel, ground, activity: 'walk' })({ seconds: 0.5 })
  makeAnimalMotion({ model: pheasantModel, ground, activity: 'forage' })({ seconds: 0.5 })
  makeAnimalMotion({ model: pheasantModel, ground, activity: 'alert' })({ seconds: 0.5 })
  makeAnimalMotion({ model: pheasantModel, ground, activity: 'flight' })({ seconds: 0.5 })
  // @ts-expect-error a gamebird cannot use an aquatic activity
  makeAnimalMotion({ model: pheasantModel, activity: 'swim' })
}
const pheasantHenModel = animals.get('pheasant-hen')
if (pheasantHenModel) {
  const control: BirdWingControl = { flush: 0.7, flushStart: 0.1, approach: 0.8 }
  makeAnimalMotion({ model: pheasantHenModel, ground, activity: 'flush', wingControl: control })({ seconds: 0.5 })
  // @ts-expect-error a gamebird cannot use a perch-only activity
  makeAnimalMotion({ model: pheasantHenModel, activity: 'perch' })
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

const redDeerModel = animals.get('red-deer')
const redHindModel = animals.get('red-hind')
if (redDeerModel) {
  const motion = makeAnimalMotion({
    model: redDeerModel,
    activity: 'roar',
    phase: 0.17,
    path: (seconds, out) => out.set(seconds, 0),
  })
  motion({ seconds: 1, gait: 'roar' })
  motion({ seconds: 1, gait: 'gallop' })
  const hoofPose = makeAnimalMotion({ model: redDeerModel, activity: 'walk' })({
    seconds: 1, stridePhase: 1.75,
  })
  hoofPose?.paws?.[0]?.position satisfies Vector3 | undefined
  hoofPose?.paws?.[0]?.up satisfies Vector3 | undefined
  hoofPose?.paws?.[0]?.toe satisfies Vector3 | undefined
  hoofPose?.paws?.[0]?.planted satisfies boolean | undefined
  hoofPose?.paws?.[0]?.toeDown satisfies boolean | undefined
  // @ts-expect-error only the red-deer stag has the roar action
  motion({ seconds: 1, gait: 'pronk' })
  // @ts-expect-error hoof actions cannot be selected for a stride model
  makeAnimalMotion({ model: redDeerModel, activity: 'run' })
}
if (redHindModel) {
  // @ts-expect-error roar is specific to the red-deer stag
  makeAnimalMotion({ model: redHindModel, activity: 'roar' })
}

const fallowModel = animals.get('fallow-deer')
if (fallowModel) {
  makeAnimalMotion({ model: fallowModel, activity: 'pronk' })({ seconds: 1, gait: 'pronk' })
  // @ts-expect-error root is a boar action
  makeAnimalMotion({ model: fallowModel, activity: 'root' })
}
const boarModel = animals.get('wild-boar')
const pigletModel = animals.get('boar-piglet')
if (boarModel) {
  makeAnimalMotion({ model: boarModel, activity: 'root' })({ seconds: 1, gait: 'root' })
  // @ts-expect-error pronk is fallow-specific
  makeAnimalMotion({ model: boarModel, activity: 'pronk' })
}
if (pigletModel) makeAnimalMotion({ model: pigletModel, activity: 'root' })

const badgerModel = animals.get('badger')
if (badgerModel) {
  const motion = makeAnimalMotion({ model: badgerModel, activity: 'forage' })
  motion({ seconds: 1, gait: 'bound' })
  // @ts-expect-error only otters have the prowl swim action
  makeAnimalMotion({ model: badgerModel, activity: 'swim' })
}
const otterModel = animals.get('otter')
if (otterModel) makeAnimalMotion({ model: otterModel, activity: 'swim' })({ seconds: 1 })

const borderCollieModel = animals.get('border-collie')
const shepherdDogModel = animals.get('shepherd-dog')
const dachshundModel = animals.get('dachshund')
const wolfModel = animals.get('wolf')
const brownBearModel = animals.get('brown-bear')
if (borderCollieModel) {
  const motion = makeAnimalMotion({ model: borderCollieModel, activity: 'pant' })
  const pantFrame: AnimalMotionFrame<'border-collie'> = {
    seconds: 1, gait: 'pant', stridePhase: 1.75,
  }
  motion(pantFrame)
  motion({ seconds: 1.2, gait: 'pant', stridePhase: 2.25 })
  // @ts-expect-error dogs expose pant, not the brown bear's rear action
  makeAnimalMotion({ model: borderCollieModel, activity: 'rear' })
}
if (shepherdDogModel) makeAnimalMotion({ model: shepherdDogModel, activity: 'pant' })({ seconds: 1 })
if (dachshundModel) makeAnimalMotion({ model: dachshundModel, activity: 'pant' })({ seconds: 1 })
if (wolfModel) makeAnimalMotion({ model: wolfModel, activity: 'pant' })({ seconds: 1 })
if (brownBearModel) {
  const motion = makeAnimalMotion({ model: brownBearModel, activity: 'rear' })
  motion({ seconds: 1, gait: 'rear', stridePhase: 0.5 })
  // @ts-expect-error rear is brown-bear specific
  makeAnimalMotion({ model: brownBearModel, activity: 'pant' })
}
if (otterModel) {
  // @ts-expect-error otter activities do not include dog panting
  makeAnimalMotion({ model: otterModel, activity: 'pant' })
}
if (borderCollieModel) {
  // @ts-expect-error stride phase is measured in numeric cycles
  makeAnimalMotion({ model: borderCollieModel })({ seconds: 1, stridePhase: 'next' })
}

const squirrelModel = animals.get('red-squirrel')
if (squirrelModel) makeAnimalMotion({ model: squirrelModel, activity: 'bound' })({ seconds: 1 })
const hedgehogModel = animals.get('hedgehog')
if (hedgehogModel) {
  makeAnimalMotion({ model: hedgehogModel, activity: 'curl' })({ seconds: 1 })
  // @ts-expect-error hedgehog actions do not include galloping
  makeAnimalMotion({ model: hedgehogModel, activity: 'gallop' })
}
const marmotModel = animals.get('alpine-marmot')
if (marmotModel) makeAnimalMotion({ model: marmotModel, activity: 'run' })({ seconds: 1 })
const beaverModel = animals.get('eurasian-beaver')
if (beaverModel) makeAnimalMotion({ model: beaverModel, activity: 'swim' })({ seconds: 1 })

animalSpecies['common-mosquito'].kind satisfies 'insect'
animalSpecies['common-mosquito'].pack satisfies 'twilight'
animalSpecies['common-mosquito'].motion satisfies 'swarm'
animalSpecies['common-midge'].kind satisfies 'insect'
animalSpecies['common-pipistrelle'].kind satisfies 'mammal'
animalSpecies['common-pipistrelle'].motion satisfies 'hawking'
animalSpecies.roach.kind satisfies 'fish'
animalSpecies.stickleback.pack satisfies 'freshwater'
animalSpecies['roman-snail'].kind satisfies 'mollusc'
animalSpecies['red-slug'].motion satisfies 'glide'
animalSpecies['domestic-cat'].pack satisfies 'carnivores'
animalSpecies['red-squirrel'].motion satisfies 'bound'
animalSpecies.hedgehog.motion satisfies 'amble'
animalSpecies['red-deer'].pack satisfies 'deer'
animalSpecies['red-deer'].motion satisfies 'hoof'
animalSpecies['red-deer-calf'].motion satisfies 'hoof'
animalSpecies['wild-boar'].pack satisfies 'boars'
animalSpecies['wild-boar'].motion satisfies 'hoof'
animalSpecies.badger.motion satisfies 'prowl'
animalSpecies.otter.motion satisfies 'prowl'
animalSpecies['eurasian-beaver'].motion satisfies 'paddle'
animalSpecies['pheasant-hen'].pack satisfies 'gamebirds'
animalSpecies['pheasant-hen'].activity satisfies 'ground'
animalSpecies['sand-lizard'].kind satisfies 'reptile'
animalSpecies['wall-lizard'].motion satisfies 'scuttle'
animalSpecies['slow-worm'].motion satisfies 'slither'
animalSpecies['grass-snake'].pack satisfies 'reptiles'
// @ts-expect-error twilight insects are wildlife species, not insectSpecies catalogue entries
insectSpecies['common-mosquito']

type WildlifeProfilesCoverTheRegionalCatalogue = Expect<Equal<keyof typeof wildlifeProfiles, RegionalAnimalKey>>
type WildlifeProfileKeysAreRegional = Expect<Equal<WildlifeSpeciesKey, RegionalAnimalKey>>
const foxProfile: WildlifeProfile<'red-fox'> = wildlifeProfiles['red-fox']
foxProfile.kind satisfies 'mammal'
foxProfile.attack satisfies WildlifeAttackStyle | undefined
foxProfile.prey[0] satisfies WildlifeSpeciesKey | undefined
foxProfile.clearance satisfies number | undefined
const roeProfile = wildlifeProfiles['roe-fawn']
roeProfile.family satisfies WildlifeSpeciesKey | undefined
roeProfile.sex satisfies 'm' | 'f' | undefined
roeProfile.juvenile satisfies boolean | undefined
roeProfile.mother satisfies WildlifeSpeciesKey | undefined
roeProfile.adultMale satisfies WildlifeSpeciesKey | undefined
roeProfile.adultFemale satisfies WildlifeSpeciesKey | undefined
roeProfile.young satisfies WildlifeSpeciesKey | undefined
const foalProfile: WildlifeProfile<'foal'> = wildlifeProfiles.foal
foalProfile.family satisfies WildlifeSpeciesKey | undefined
foalProfile.mother satisfies WildlifeSpeciesKey | undefined
foalProfile.adultMale satisfies WildlifeSpeciesKey | undefined
foalProfile.adultFemale satisfies WildlifeSpeciesKey | undefined
foalProfile.juvenile satisfies boolean | undefined
const leveretProfile: WildlifeProfile<'leveret'> = wildlifeProfiles.leveret
leveretProfile.mother satisfies WildlifeSpeciesKey | undefined
leveretProfile.juvenile satisfies boolean | undefined
// @ts-expect-error tropical display insects do not have a regional ecology profile
wildlifeProfiles['hercules-beetle']

const world = createWildlife({
  seed: 87,
  limit: 24,
  site: { biome: 'woodland', afterRain: true, range: 'europe' },
  population: { 'red-fox': 1, 'common-vole': 3, 'roman-snail': 2 },
  animals: [
    { id: 'fox-1', key: 'red-fox', sex: 'f', age: 2 },
    { id: 'roe-fawn-1', key: 'roe-fawn', leader: 'roe-doe-1' },
    { key: 'common-vole', x: 0.1, z: 0.2, energy: 0.8 },
  ],
  patches: [{ id: 'nest', kind: 'burrow', x: 0, z: 0, cover: 0.9 }],
  profiles: { 'red-fox': { dash: 3.2, prey: ['common-vole'] } },
})
const typedWorld: WildlifeWorld = world
const foxActor = world.spawn({ id: 'fox-2', key: 'red-fox', sex: 'f' })
const ledFawn = world.spawn({ id: 'roe-fawn-2', key: 'roe-fawn', leader: 'roe-doe-2' })
ledFawn?.leader satisfies WildlifeId | undefined
ledFawn?.age satisfies number | undefined
ledFawn?.scale satisfies number | undefined
const newborn = world.spawn({ key: 'roe-fawn', age: 0, leader: 'roe-doe-1' })
newborn?.scale satisfies number | undefined
const snailPatch = world.addPatch({ id: 2, kind: 'leaf', x: 0.4, z: -0.2, amount: 0.6 })
snailPatch.species satisfies string | null
const updatedPatch: WildlifePatch = world.updatePatch(snailPatch.id, { cover: 0.7 })
updatedPatch.amount satisfies number
world.removePatch(updatedPatch.id) satisfies boolean
const worldStats = world.step(1 / 30, {
  site: { weather: 'rain', moisture: 0.91 },
  eye: { x: 0, y: 1.6, z: 0 },
  players: [{ id: 'player', x: 1, z: 0, noise: 0.5 }],
})
worldStats.births satisfies number
const events: WildlifeEvent[] = world.drainEvents()
events[0]?.key satisfies WildlifeSpeciesKey | undefined
const matureEvent: WildlifeEvent = { time: 4, type: 'mature', actor: 'roe-fawn-2', key: 'roe-fawn' }
void matureEvent
world.count('red-fox') satisfies number
const spawnedFox = world.spawn({ key: 'red-fox', id: 22 })
spawnedFox?.key satisfies 'red-fox' | undefined
spawnedFox?.stridePhase satisfies number | undefined
world.elapsed satisfies number
const interpolation = world.interpolate(22, { x: 0 }, world.elapsed)
interpolation?.heading satisfies number | undefined
interpolation?.distance satisfies number | undefined
interpolation?.stridePhase satisfies number | undefined
// @ts-expect-error interpolation output must be a writable coordinate record
world.interpolate(22, 'origin')
// @ts-expect-error elapsed is read-only simulation time
world.elapsed = 3
// @ts-expect-error this display-only insect has no regional simulation profile
world.spawn({ key: 'hercules-beetle' })
// @ts-expect-error regional populations only accept known wildlife keys
createWildlife({ population: { 'house-spider': 1 } })
// @ts-expect-error profile overrides cannot change the species identity
createWildlife({ profiles: { 'red-fox': { kind: 'reptile' } } })

const birdRule = habitatRules['blackbird']
birdRule.cycle satisfies 'any' | 'day' | 'sun' | 'night' | 'dusk' | 'glow' | 'damp' | 'frog' | 'crepuscular' | 'swarm'
selectAnimals({ biome: 'town', hour: 5, sunrise: 6.25, sunset: 19.5, afterRain: true })
// @ts-expect-error ecology cycles use the current closed set
const invalidCycle: HabitatRule['cycle'] = 'midnight'

const foxModel = animals.get('red-fox')
if (foxActor && foxModel) {
  foxActor.pickup = { x: 0, y: 0.1, z: 0, heading: 0.4 }
  foxActor.pickup?.heading satisfies number | undefined
  const sampler = makeWildlifePose({ world, actor: foxActor, model: foxModel, ground })
  const wildlifePose = sampler(2.5)
  wildlifePose?.scale satisfies number | undefined
  wildlifePose?.skin?.[0] satisfies Matrix4 | undefined
  wildlifePose?.paws?.[0]?.position satisfies Vector3 | undefined
  wildlifePose?.paws?.[0]?.planted satisfies boolean | undefined
  wildlifePose?.paws?.[0]?.up satisfies Vector3 | undefined

  const motion = makeAnimalMotion({ model: foxModel, ground })
  const frame: AnimalMotionFrame<'red-fox'> = {
    seconds: 2,
    gait: 'jump',
    jumpPhase: 0.48,
    strideWeight: 0.9,
    lookYaw: 0.2,
    lookDown: 0.1,
    bite: 0.4,
    heading: 1.2,
  }
  const animalPose = motion(frame)
  animalPose?.skin?.[0] satisfies Matrix4 | undefined
  animalPose?.scale satisfies number | undefined
  animalPose?.flight satisfies number | undefined
  animalPose?.rise satisfies number | undefined
  // @ts-expect-error carnivore gaits are constrained to the public gait names
  motion({ seconds: 2, gait: 'hop' })
  // @ts-expect-error only dogs and wolves expose pant
  motion({ seconds: 2, gait: 'pant' })
  // @ts-expect-error only brown bears expose rear
  motion({ seconds: 2, gait: 'rear' })
  // @ts-expect-error jump phase must be numeric
  motion({ seconds: 2, gait: 'jump', jumpPhase: 'takeoff' })

  const beforeDetail: AnimalModel<'red-fox'> | undefined = foxModel.close
  const foxGroup = makeAnimalGroup(new Group(), foxModel, 2)
  foxGroup.stats.close satisfies number
  foxGroup.dispose()
  const detailOptions: CloseDetailOptions = {
    density: 0.75,
    coat: true,
    tileSize: 0.153,
    normalStrength: 0.582,
    inspect: 'normals',
  }
  addCloseDetail(foxModel, detailOptions)
  addCloseDetail(foxModel, { density: 0.5, coat: false, inspect: 'roughness' })
  const afterDetail: AnimalModel<'red-fox'> | undefined = foxModel.close
  void beforeDetail
  void afterDetail
  // @ts-expect-error detail density is limited to positive numbers
  addCloseDetail(foxModel, { density: 'dense' })
  // @ts-expect-error close-detail inspection has only the documented views
  addCloseDetail(foxModel, { inspect: 'albedo' })
  // @ts-expect-error coat controls are boolean
  addCloseDetail(foxModel, { coat: 'fur' })
  // @ts-expect-error close coat repeat size is numeric
  addCloseDetail(foxModel, { tileSize: 'small' })
  // @ts-expect-error close coat normal strength is numeric
  addCloseDetail(foxModel, { normalStrength: 'soft' })
  const birdModel = animals.get('blackbird')
  if (birdModel) {
    // @ts-expect-error the simulator actor and rig must represent the same species
    makeWildlifePose({ world, actor: foxActor, model: birdModel })
  }
}

const closeView = makeAnimalView({ closeSpans: 2.4, nearSpans: 18 }).update(camera)
closeView.closeSpans satisfies number
const wildlifeLayer = makeWildlifeLayer({ parent: new Group(), world, models: animals, ground, batchFar: true })
const layerStats: WildlifeLayerStats = wildlifeLayer.update(closeView, world.time)
layerStats.sampled satisfies number
wildlifeLayer.poses.get('fox-1')?.scale satisfies number | undefined
wildlifeLayer.missing.has('red-fox') satisfies boolean
wildlifeLayer.dispose()
// @ts-expect-error makeWildlifeLayer requires a Three.js scene parent
makeWildlifeLayer({ parent: {}, world, models: animals })
// @ts-expect-error closeSpans is numeric
makeAnimalView({ closeSpans: 'near' })

const meadowProfile = {
  sample: (_x: number, _z: number) => ({ open: 0.4, damp: 0.8, poppy: 0.65, cornflower: 0.2, chamomile: 0.1 }),
  grass: { densityAt: (_x: number, _z: number) => 0.42 },
}
const generatedPatches = marginPatches(meadowProfile, [
  { x: 1, z: 2, species: 'poppy', vigor: 0.9, height: 0.31 },
])
generatedPatches[0]?.kind satisfies string | undefined
// @ts-expect-error root coordinates are required
marginPatches(meadowProfile, [{ species: 'cornflower' }])

void typedWorld
void invalidCycle

const animalView = makeAnimalView({ maxDistance: 12, nearSpans: 20 }).update(camera)
animalView.visible(new Vector3()) satisfies boolean
const animalGroup = blackbirdModel && makeAnimalGroup(new Group(), blackbirdModel, 4)
animalGroup?.reset(animalView)
animalGroup?.finish().calls satisfies number | undefined
animalGroup?.dispose()
loadAnimalWorld('assets/animals.glb') satisfies Promise<AnimalLibrary>
loadAnimalSculpt('extras/sculpts',sculptKeys[0]) satisfies Promise<AnimalLibrary>
// @ts-expect-error a regular animal key need not have an optional sculpt
loadAnimalSculpt('extras/sculpts','honeybee')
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

import { animalActivity, habitatRules, selectAnimals, type HabitatRule, type HabitatSite } from '../src/ecology.js'
import { makeKestrelHunt, makeVoleHunt, type KestrelHuntState } from '../src/hunt.js'
const summerMeadow = { biome: 'meadow', hour: 14, weather: 'cloud' } as const satisfies HabitatSite
const centralMeadow = { biome: 'meadow', range: 'central' } as const satisfies HabitatSite
const europeanMeadow = { biome: 'meadow', range: 'europe' } as const satisfies HabitatSite
// @ts-expect-error habitat range is a closed key filter
const invalidRange: HabitatSite['range'] = 'north'
selectAnimals(summerMeadow) satisfies AnimalSpeciesKey[]
selectAnimals(centralMeadow) satisfies RegionalAnimalKey[]
selectAnimals(europeanMeadow) satisfies RegionalAnimalKey[]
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
