import type {
  BufferGeometry,
  Camera,
  Group,
  InstancedMesh,
  Matrix4,
  Material,
  Object3D,
  Vector2,
  Vector3,
} from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'

export const insectPacks: Readonly<{
  core: 'Original eight'
  meadow: 'Meadow'
  grass: 'Tall grass'
  pond: 'Water & banks'
  woodland: 'Woodland'
  floor: 'Forest floor'
  garden: 'Garden'
  tropics: 'Tropics'
  shelter: 'Buildings'
  butterflies: 'European butterflies'
  lowlands: 'European lowlands'
}>

export type InsectPackKey = keyof typeof insectPacks

export type InsectSpeciesIdentity =
  | { key: 'dragonfly'; pack: 'core'; motion: 'patrol' }
  | { key: 'bumblebee'; pack: 'core'; motion: 'flower' }
  | { key: 'ground-beetle'; pack: 'core'; motion: 'walk' }
  | { key: 'damselfly'; pack: 'core'; motion: 'reed' }
  | { key: 'hoverfly'; pack: 'core'; motion: 'hover' }
  | { key: 'hawk-moth'; pack: 'core'; motion: 'feeding' }
  | { key: 'whirligig-beetle'; pack: 'core'; motion: 'skim' }
  | { key: 'caddisfly'; pack: 'core'; motion: 'roof' }
  | { key: 'honeybee'; pack: 'meadow'; motion: 'forage' }
  | { key: 'ladybird'; pack: 'meadow'; motion: 'leaf' }
  | { key: 'monarch-butterfly'; pack: 'meadow'; motion: 'flutter' }
  | { key: 'swallowtail'; pack: 'meadow'; motion: 'flutter' }
  | { key: 'flower-chafer'; pack: 'meadow'; motion: 'leaf' }
  | { key: 'lacewing'; pack: 'meadow'; motion: 'lace' }
  | { key: 'robber-fly'; pack: 'meadow'; motion: 'dart' }
  | { key: 'checkered-beetle'; pack: 'meadow'; motion: 'leaf' }
  | { key: 'locust'; pack: 'grass'; motion: 'leap' }
  | { key: 'katydid'; pack: 'grass'; motion: 'leap' }
  | { key: 'cricket'; pack: 'grass'; motion: 'leap' }
  | { key: 'stick-insect'; pack: 'grass'; motion: 'sway' }
  | { key: 'mantis'; pack: 'grass'; motion: 'stalk' }
  | { key: 'treehopper'; pack: 'grass'; motion: 'jump' }
  | { key: 'assassin-bug'; pack: 'grass'; motion: 'stalk' }
  | { key: 'mantidfly'; pack: 'grass'; motion: 'lace' }
  | { key: 'water-strider'; pack: 'pond'; motion: 'skate' }
  | { key: 'diving-beetle'; pack: 'pond'; motion: 'dive' }
  | { key: 'water-scavenger'; pack: 'pond'; motion: 'dive' }
  | { key: 'crane-fly'; pack: 'pond'; motion: 'drift' }
  | { key: 'mosquito'; pack: 'pond'; motion: 'drift' }
  | { key: 'dobsonfly'; pack: 'pond'; motion: 'lace' }
  | { key: 'earwig'; pack: 'pond'; motion: 'scurry' }
  | { key: 'rove-beetle'; pack: 'pond'; motion: 'scurry' }
  | { key: 'stag-beetle'; pack: 'woodland'; motion: 'walk' }
  | { key: 'rhinoceros-beetle'; pack: 'woodland'; motion: 'walk' }
  | { key: 'longhorn-beetle'; pack: 'woodland'; motion: 'walk' }
  | { key: 'jewel-beetle'; pack: 'woodland'; motion: 'leaf' }
  | { key: 'cicada'; pack: 'woodland'; motion: 'roost' }
  | { key: 'ichneumon-wasp'; pack: 'woodland'; motion: 'search' }
  | { key: 'hornet'; pack: 'woodland'; motion: 'patrol' }
  | { key: 'silk-moth'; pack: 'woodland'; motion: 'silk' }
  | { key: 'ant'; pack: 'floor'; motion: 'trail' }
  | { key: 'tiger-beetle'; pack: 'floor'; motion: 'scurry' }
  | { key: 'bombardier-beetle'; pack: 'floor'; motion: 'scurry' }
  | { key: 'dung-beetle'; pack: 'floor'; motion: 'walk' }
  | { key: 'burying-beetle'; pack: 'floor'; motion: 'walk' }
  | { key: 'hister-beetle'; pack: 'floor'; motion: 'tucked' }
  | { key: 'darkling-beetle'; pack: 'floor'; motion: 'walk' }
  | { key: 'mole-cricket'; pack: 'floor'; motion: 'walk' }
  | { key: 'firefly'; pack: 'garden'; motion: 'glow' }
  | { key: 'weevil'; pack: 'garden'; motion: 'walk' }
  | { key: 'click-beetle'; pack: 'garden'; motion: 'spring' }
  | { key: 'tortoise-beetle'; pack: 'garden'; motion: 'leaf' }
  | { key: 'blister-beetle'; pack: 'garden'; motion: 'leaf' }
  | { key: 'net-winged-beetle'; pack: 'garden'; motion: 'leaf' }
  | { key: 'leaf-beetle'; pack: 'garden'; motion: 'leaf' }
  | { key: 'shining-chafer'; pack: 'garden'; motion: 'leaf' }
  | { key: 'hercules-beetle'; pack: 'tropics'; motion: 'walk' }
  | { key: 'goliath-beetle'; pack: 'tropics'; motion: 'walk' }
  | { key: 'orchid-mantis'; pack: 'tropics'; motion: 'sway' }
  | { key: 'dead-leaf-butterfly'; pack: 'tropics'; motion: 'flutter' }
  | { key: 'termite-soldier'; pack: 'shelter'; motion: 'trail' }
  | { key: 'house-fly'; pack: 'shelter'; motion: 'sally' }
  | { key: 'cockroach'; pack: 'shelter'; motion: 'scurry' }
  | { key: 'small-white'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'brimstone'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'orange-tip'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'peacock'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'small-tortoiseshell'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'red-admiral'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'common-blue'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'meadow-brown'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'old-world-swallowtail'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'marbled-white'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'comma'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'speckled-wood'; pack: 'butterflies'; motion: 'flutter' }
  | { key: 'rose-chafer'; pack: 'lowlands'; motion: 'leaf' }
  | { key: 'european-stag'; pack: 'lowlands'; motion: 'walk' }
  | { key: 'firebug'; pack: 'lowlands'; motion: 'trail' }
  | { key: 'garden-ant'; pack: 'lowlands'; motion: 'trail' }
  | { key: 'european-hornet'; pack: 'lowlands'; motion: 'patrol' }
  | { key: 'red-mason-bee'; pack: 'lowlands'; motion: 'forage' }
  | { key: 'pond-skater'; pack: 'lowlands'; motion: 'skate' }
  | { key: 'great-green'; pack: 'lowlands'; motion: 'leap' }
  | { key: 'common-earwig'; pack: 'lowlands'; motion: 'scurry' }

export type InsectSpeciesKey = InsectSpeciesIdentity['key']
export type InsectSpeciesMotion = InsectSpeciesIdentity['motion']
export type CoreInsectKey = Extract<InsectSpeciesIdentity, { pack: 'core' }>['key']
export type FieldInsectKey = Exclude<InsectSpeciesKey, CoreInsectKey>
export type InsectSpeciesPack<K extends InsectSpeciesKey> =
  Extract<InsectSpeciesIdentity, { key: K }>['pack']
export type InsectSpeciesMotionFor<K extends InsectSpeciesKey> =
  Extract<InsectSpeciesIdentity, { key: K }>['motion']

export type InsectSpeciesEntry<K extends InsectSpeciesKey = InsectSpeciesKey> =
  Extract<InsectSpeciesIdentity, { key: K }> & { name: string; latin: string }

export type InsectSpeciesCatalog = Readonly<{
  [K in InsectSpeciesKey]: Readonly<InsectSpeciesEntry<K>>
}>

export const insectSpecies: InsectSpeciesCatalog
/** A shortlist for the host, without inferred local occurrence. */
export const centralEuropeanKeys: readonly InsectSpeciesKey[]

export type PackBase<P extends InsectPackKey> = P extends 'core' ? 'insects' : `insects-${P}`
export function packFiles<P extends InsectPackKey>(pack: P): {
  near: `${PackBase<P>}.glb`
  far: `${PackBase<P>}-far.glb`
}

export type Vec3Tuple = [number, number, number]

export interface FieldLegJoint {
  knee: Vec3Tuple
  ankle: Vec3Tuple
  row: 0 | 1 | 2
  radius: number
  color: number
  girth: number
}

/** A model data shape with a known catalogue key. */
export interface InsectModelData<K extends string = string> {
  key: K
  /** 0 for detailed geometry, 1 for a distant scene. A lone distant model stays on that level. */
  lod?: 0 | 1
  span: number
  foot: number
  head: number | undefined
  /** Model-specific sockets and rig metadata. Interpret values per species. */
  anchors: Partial<Record<string, Vec3Tuple>> | null
  radius: number
  parts: InsectModelPart[]
  distant?: InsectModelData<K>
  /** Optional close-range geometry installed by the detail add-on. */
  close?: InsectModelData<K>
  fit: number | undefined
  focus: Vec3Tuple | undefined
  feet: Vec3Tuple[] | undefined
  joints?: FieldLegJoint[] | undefined
  motion: InsectSpeciesMotion | undefined
}

export type InsectModel<K extends string = string> =
  K extends unknown ? InsectModelData<K> : never

export interface InsectModelPart {
  part: string
  side: -1 | 1 | undefined
  role: string | undefined
  row: number | undefined
  limb: number | undefined
  paddle: number | undefined
  pivot: Vector3
  geo: BufferGeometry
  mat: Material
  triangles: number
  sourceTriangles?: number
}

export interface InsectLibrary extends Map<string, InsectModel> {
  get<K extends InsectSpeciesKey>(key: K): InsectModel<K> | undefined
}

export interface InsectFrame {
  position: Vector3
  up: Vector3
  forward: Vector3
  across: Vector3
}

export interface InsectPose {
  position: Vector3
  up: Vector3
  forward: Vector3
  across?: Vector3
  seconds?: number
  phase?: number
  flight?: number
  stride?: number
  bank?: number
  pitch?: number
  /** Positive scale used by animal and skinned groups. */
  scale?: number
  /** Optional additional longitudinal scale for a growing animal. */
  aspect?: number
  /** Direct bind-to-pose joint transforms for a skinned model. */
  skin?: Matrix4[]
  contact?: Vector3 | null
  visible?: boolean
  state?: string
  /** Optional plain English description of the current regional behaviour. */
  action?: string
  /** Mouthpart extension between zero and one on flower visitors. */
  probe?: number
}

export type InsectMotionState =
  | 'flight' | 'glide' | 'turn' | 'patrol' | 'escape' | 'landed' | 'approach' | 'takeoff' | 'walk'
  | 'folded' | 'roof' | 'excursion' | 'hover' | 'feeding' | 'skimming'
  | 'search' | 'dart' | 'jump' | 'dive' | 'glow' | 'scurry'

export interface DragonflyPose extends InsectPose {
  seconds: number
  phase: number
  pitch: number
  bank: number
  flight: number
  speed: number
  state: 'glide' | 'turn' | 'patrol'
}

export interface BumblebeePose extends InsectPose {
  seconds: number
  phase: number
  pitch: number
  bank: number
  flight: number
  contact: Vector3
  landed: boolean
  state: 'escape' | 'landed' | 'approach' | 'takeoff'
}

export interface GroundBeetleFoot {
  x: number
  z: number
  tripod: 0 | 1
  position: Vector3
  up: Vector3
  planted: boolean
  uv: Vector2
  lift: number
}

export type GroundBeetleFeet = [
  GroundBeetleFoot,
  GroundBeetleFoot,
  GroundBeetleFoot,
  GroundBeetleFoot,
  GroundBeetleFoot,
  GroundBeetleFoot,
]

export interface GroundBeetlePose extends InsectPose {
  seconds: number
  phase: number
  flight: 0
  state: 'walk'
  feet: GroundBeetleFeet
}

export interface SurfaceOptions {
  origin?: Vector3
  up?: Vector3
  forward?: Vector3
  radius?: number
  height?: ((x: number, z: number, seconds: number) => number) | null
  epsilon?: number
}

export interface InsectSurface {
  /** Map local chart coordinates in metres and time in seconds to world space. */
  point(x: number, z: number, seconds: number, out: Vector3): Vector3
  sample(x: number, z: number, seconds: number, out?: InsectFrame): InsectFrame
  center: Vector3 | null
  radius: number
  frame: InsectFrame
}

export interface PlanetOcclusion {
  center: Vector3
  radius: number
}

export interface InsectViewOptions {
  maxDistance?: number
  nearSpans?: number
  closeSpans?: number
  planet?: PlanetOcclusion | null
}

export interface InsectView {
  eye: Vector3
  maxDistance: number
  nearSpans: number
  closeSpans: number
  planet: PlanetOcclusion | null
  /** Refresh camera culling data before calling visible for this camera pass. */
  update(camera: Camera): this
  visible(position: Vector3, radius?: number): boolean
}

export interface InsectStats {
  visible: number
  near: number
  close: number
  far: number
  culled: number
  triangles: number
  calls: number
}

export interface InsectGroupPart extends Omit<
  InsectModelPart,
  'pivot' | 'side' | 'role' | 'row' | 'limb' | 'paddle'
> {
  pivot?: Vector3
  side?: -1 | 1 | undefined
  role?: string | undefined
  row?: number | undefined
  limb?: number | undefined
  paddle?: number | undefined
  mesh: InstancedMesh
  coarse: boolean
  dynamicLegs?: boolean
}

export interface InsectGroup {
  model: InsectModel
  root: Group
  parts: InsectGroupPart[]
  stats: InsectStats
  /** Begin one camera pass; place each visible pose, then call finish once. */
  reset(view?: InsectView | null): void
  place(pose: InsectPose | null | undefined): Vector3 | null
  place(
    position: Vector3,
    up: Vector3,
    forward: Vector3,
    seconds: number,
    phase?: number,
    flight?: number,
    stride?: number,
    bank?: number,
    pitch?: number,
    contact?: Vector3 | null,
  ): Vector3 | null
  finish(): InsectStats
  dispose(): void
}

export interface InsectMotionFrame {
  seconds: number
  wind?: Vector3
}

export type InsectPoseProvider = (frame: InsectMotionFrame) => InsectFrame | null | undefined
export type WingStroke = [frequency: number, arc: number, delay: number, fold: number]

export interface DragonflyOptions {
  water: InsectSurface
  length?: number
  width?: number
  clearance?: number
  period?: number
  phase?: number
  path?: (seconds: number, out: Vector2) => void
}

export interface BumblebeeOptions {
  model: InsectModel<'bumblebee'>
  flower: InsectPoseProvider
  home: InsectFrame
  phase?: number
  period?: number
}

export interface BumblebeeMotion {
  (frame: InsectMotionFrame): BumblebeePose
  reset(): void
}

export interface GroundBeetleOptions {
  ground: InsectSurface
  phase?: number
  frequency?: number
  duty?: number
  lift?: number
  height?: number
  path?: (seconds: number, out: Vector2) => void
}

export interface PercherOptions<K extends 'damselfly' | 'caddisfly'> {
  model: InsectModel<K>
  perch: InsectPoseProvider
  phase?: number
  period?: number
}

export interface DamselflyPose extends InsectPose {
  seconds: number
  phase: number
  flight: number
  pitch: number
  bank: number
  contact: Vector3
  landed: boolean
  state: 'folded' | 'excursion'
}

export interface CaddisflyPose extends InsectPose {
  seconds: number
  phase: number
  flight: number
  pitch: number
  bank: number
  contact: Vector3
  landed: boolean
  state: 'roof' | 'excursion'
}

export interface PercherMotion<P extends DamselflyPose | CaddisflyPose> {
  (frame: InsectMotionFrame): P | null
}

export interface NectarVisitorOptions<K extends 'hoverfly' | 'hawk-moth'> {
  model: InsectModel<K>
  flower: InsectPoseProvider
  home: InsectFrame
  phase?: number
  period?: number
}

export interface HoverflyPose extends InsectPose {
  seconds: number
  phase: number
  flight: 1
  pitch: number
  bank: number
  contact: Vector3 | null
  state: 'escape' | 'approach' | 'hover'
}

export interface HawkMothPose extends InsectPose {
  seconds: number
  phase: number
  flight: 1
  pitch: number
  bank: number
  contact: Vector3
  state: 'escape' | 'approach' | 'feeding'
}

export interface NectarVisitorMotion<P extends HoverflyPose | HawkMothPose> {
  (frame: InsectMotionFrame): P
  reset(): void
}

export interface WhirligigOptions {
  model: InsectModel<'whirligig-beetle'>
  water: InsectSurface
  phase?: number
  period?: number
  radius?: number
}

export interface WhirligigPose extends InsectPose {
  seconds: number
  phase: number
  flight: 0
  stride: number
  contact: Vector3
  uv: Vector2
  state: 'skimming'
}

export type FieldFlowerKey = Extract<InsectSpeciesIdentity, { motion: 'flutter' | 'forage' }>['key']
export type FieldPerchFlightKey = Extract<InsectSpeciesIdentity, { motion: 'silk' | 'sally' | 'lace' }>['key']
export type FieldAirKey = Extract<InsectSpeciesIdentity, { motion: 'search' | 'patrol' | 'dart' | 'drift' }>['key'] & FieldInsectKey
export type FieldPerchCrawlerKey = Extract<InsectSpeciesIdentity, { motion: 'sway' | 'stalk' | 'roost' | 'leaf' }>['key']
export type FieldWaterKey = Extract<InsectSpeciesIdentity, { motion: 'skate' | 'dive' }>['key']
export type FieldGroundKey = Exclude<
  FieldInsectKey,
  FieldFlowerKey | FieldPerchFlightKey | FieldAirKey | FieldPerchCrawlerKey | FieldWaterKey
>

type FieldSpeciesMotion<K extends FieldInsectKey> = InsectSpeciesMotionFor<K>
type FieldAirMotion = 'search' | 'patrol' | 'dart' | 'drift'

type FieldProvidersFor<K extends FieldInsectKey> =
  [K] extends [FieldFlowerKey]
    ? { flower: InsectPoseProvider; home: InsectFrame }
    : [K] extends [FieldPerchFlightKey]
      ? { perch: InsectPoseProvider; home: InsectFrame }
      : [K] extends [FieldAirKey]
        ? { home: InsectFrame; perch?: InsectPoseProvider }
        : [K] extends [FieldPerchCrawlerKey]
          ? { perch: InsectPoseProvider; perchSurface?: Pick<InsectSurface, 'sample'> }
          : [K] extends [FieldWaterKey]
            ? { water: InsectSurface }
            : [K] extends [FieldGroundKey]
              ? { ground: InsectSurface }
              : never

type FieldInsectOptionsFor<K extends FieldInsectKey> =
  { model: InsectModel<K>; phase?: number } & FieldProvidersFor<K>

export type FieldInsectOptions<K extends FieldInsectKey = FieldInsectKey> =
  K extends FieldInsectKey ? FieldInsectOptionsFor<K> : never

export interface FieldBumblebeePose extends BumblebeePose {
  stroke: WingStroke
  wingAngle: number
  wingSweep: number
  wingRoll: number
}

export interface FieldBumblebeeMotion {
  (frame: InsectMotionFrame): FieldBumblebeePose
  reset(): void
}

export type FieldAirState<M extends 'search' | 'patrol' | 'dart' | 'drift'> =
  M extends 'search' ? 'search'
    : M extends 'patrol' ? 'patrol'
      : M extends 'dart' ? 'dart' | 'hover'
        : 'hover'

export interface FieldAirPose<M extends 'search' | 'patrol' | 'dart' | 'drift'> extends InsectPose {
  seconds: number
  phase: number
  flight: 1
  pitch: number
  bank: number
  state: FieldAirState<M>
  stroke: WingStroke
  wingAngle: number
  wingSweep: number
  wingRoll: number
}

export interface FieldInsectFoot {
  x: number
  y: number
  z: number
  tripod: 0 | 1
  position: Vector3
  up: Vector3
  lift: number
  planted: boolean
  uv: Vector2
}

export type FieldCrawlerState<M extends InsectSpeciesMotion> =
  M extends 'skate' ? 'skimming'
    : M extends 'dive' ? 'dive'
      : M extends 'leap' | 'jump' | 'spring' ? 'walk' | 'jump'
        : M extends 'glow' ? 'glow'
          : M extends 'sway' | 'stalk' | 'roost' | 'tucked' ? 'landed'
            : M extends 'trail' | 'scurry' ? 'scurry'
              : 'walk'

export interface FieldCrawlerPose<M extends InsectSpeciesMotion> extends InsectPose {
  seconds: number
  phase: number
  flight: 0
  pitch: number
  bank: number
  glow: number
  state: FieldCrawlerState<M>
  feet?: FieldInsectFoot[]
}

export type FieldInsectPose<K extends FieldInsectKey> = K extends FieldInsectKey
  ? K extends FieldFlowerKey | FieldPerchFlightKey
    ? FieldBumblebeePose
    : K extends FieldAirKey
      ? FieldAirPose<Extract<FieldSpeciesMotion<K>, FieldAirMotion>>
      : FieldCrawlerPose<FieldSpeciesMotion<K>>
  : never

export type FieldInsectMotion<K extends FieldInsectKey> = K extends FieldFlowerKey | FieldPerchFlightKey
  ? FieldBumblebeeMotion
  : K extends FieldPerchCrawlerKey
    ? (frame: InsectMotionFrame) => FieldInsectPose<K> | null
    : (frame: InsectMotionFrame) => FieldInsectPose<K>

export function insectLibrary(gltf: GLTF, distant?: GLTF | null): InsectLibrary
/** Release shared catalogue resources after every group using them has been disposed. */
export function disposeInsectLibrary(models: InsectLibrary): void

export function makeFrame(): InsectFrame
export function makeSurface(options?: SurfaceOptions): InsectSurface
export function makeInsectView(options?: InsectViewOptions): InsectView
export function makeInsectGroup(parent: Object3D, model: InsectModel, capacity: number): InsectGroup

export function makeDragonfly(options: DragonflyOptions): (frame: InsectMotionFrame) => DragonflyPose
export function makeBumblebee(options: BumblebeeOptions): BumblebeeMotion
export function makeGroundBeetle(options: GroundBeetleOptions): (frame: Pick<InsectMotionFrame, 'seconds'>) => GroundBeetlePose
export function makeDamselfly(options: PercherOptions<'damselfly'>): PercherMotion<DamselflyPose>
export function makeCaddisfly(options: PercherOptions<'caddisfly'>): PercherMotion<CaddisflyPose>
export function makeHoverfly(options: NectarVisitorOptions<'hoverfly'>): NectarVisitorMotion<HoverflyPose>
export function makeHawkMoth(options: NectarVisitorOptions<'hawk-moth'>): NectarVisitorMotion<HawkMothPose>
export function makeWhirligig(options: WhirligigOptions): (frame: Pick<InsectMotionFrame, 'seconds'>) => WhirligigPose
export function makeFieldInsect<K extends FieldInsectKey>(options: FieldInsectOptionsFor<K>): FieldInsectMotion<K>
export function makeFieldInsect(options: FieldInsectOptions): FieldInsectMotion<FieldInsectKey>

/** Additional habitat packs exposed by the combined animal catalogue. */
export const animalPacks: Readonly<typeof insectPacks & {
  litter: 'Soil & leaf litter'
  amphibians: 'Frogs & salamanders'
  mammals: 'Small mammals'
  hedges: 'Garden birds'
  farmland: 'Farmland birds'
  treetops: 'Woodland birds'
  streets: 'Town birds'
  raptors: 'Raptors & owls'
  riverside: 'River birds'
  waterbirds: 'Swimming birds'
  twilight: 'Twilight flight'
  freshwater: 'Freshwater fish'
  gastropods: 'Snails & slugs'
  carnivores: 'Cat & fox'
  woodlandEdge: 'Woodland mammals'
  reptiles: 'Lizards & snakes'
  deer: 'Deer & fawns'
  boars: 'Wild boar family'
  highlands: 'Mountains & northern forests'
  mustelids: 'Badger, otter & martens'
  predators: 'Forest carnivores'
  burrows: 'Hares & burrowers'
  riverbank: 'River mammals'
  gamebirds: 'Pheasants & grouse'
  equines: 'Horses & donkey'
  cattle: 'Cattle & buffalo'
  flock: 'Sheep, goats & camelids'
  farmyard: 'Pigs & rabbits'
  companions: 'Dogs & kitten'
  cats: 'Pedigree cats'
  poultry: 'Chickens & farm birds'
}>

export type AnimalPackKey = keyof typeof animalPacks

type BirdPackSpecies = {
  poultry: 'rooster' | 'hen' | 'chick' | 'turkey' | 'guinea-fowl' | 'domestic-duck' | 'domestic-goose'
  hedges: 'robin' | 'blackbird' | 'blue-tit' | 'great-tit' | 'house-sparrow' | 'wren' | 'goldfinch' | 'chaffinch'
  farmland: 'yellowhammer' | 'skylark' | 'white-wagtail' | 'starling' | 'linnet' | 'tree-sparrow' | 'barn-swallow' | 'pheasant'
  treetops: 'great-spotted-woodpecker' | 'green-woodpecker' | 'jay' | 'nuthatch' | 'song-thrush' | 'wood-pigeon' | 'bullfinch' | 'cuckoo'
  streets: 'feral-pigeon' | 'collared-dove' | 'house-martin' | 'swift' | 'magpie' | 'carrion-crow' | 'jackdaw' | 'black-redstart'
  raptors: 'buzzard' | 'red-kite' | 'kestrel' | 'peregrine' | 'sparrowhawk' | 'tawny-owl' | 'barn-owl' | 'eagle-owl'
  riverside: 'white-stork' | 'crane' | 'grey-heron' | 'great-egret' | 'kingfisher' | 'black-headed-gull' | 'common-tern' | 'cormorant'
  waterbirds: 'mallard' | 'mute-swan' | 'greylag-goose' | 'canada-goose' | 'coot' | 'moorhen' | 'great-crested-grebe' | 'tufted-duck'
  gamebirds: 'pheasant-hen' | 'grey-partridge' | 'common-quail' | 'capercaillie' | 'black-grouse' | 'hazel-grouse' | 'rock-ptarmigan'
}

export type BirdPackKey = keyof BirdPackSpecies
export type BirdSpeciesKey = BirdPackSpecies[BirdPackKey]
export type BirdPackFor<K extends BirdSpeciesKey> = {
  [P in BirdPackKey]: K extends BirdPackSpecies[P] ? P : never
}[BirdPackKey]

export type BirdHabitatFor<K extends BirdSpeciesKey> =
  K extends BirdPackSpecies['waterbirds'] | 'domestic-duck' | 'domestic-goose' ? 'swim'
    : K extends BirdPackSpecies['poultry'] ? 'ground'
    : K extends 'white-stork' | 'crane' | 'grey-heron' | 'great-egret' ? 'wade'
      : K extends BirdPackSpecies['gamebirds'] | 'pheasant' | 'skylark' | 'white-wagtail' | 'wood-pigeon' | 'black-headed-gull' ? 'ground'
        : K extends 'feral-pigeon' | 'carrion-crow' | 'jackdaw' | 'black-redstart' ? 'ground'
          : 'perch'

export type BirdGamebirdActivity = 'ground' | 'walk' | 'forage' | 'alert' | 'flush' | 'flight'
export type BirdActivityFor<K extends BirdSpeciesKey> =
  K extends BirdPackSpecies['gamebirds'] | 'pheasant' | 'rooster' | 'hen' | 'turkey' | 'guinea-fowl' ? BirdGamebirdActivity
    : K extends 'chick' ? 'walk' | 'alert' | 'forage' | 'ground'
    : K extends 'domestic-duck' | 'domestic-goose' ? 'ground' | 'walk' | 'forage' | 'alert' | 'swim' | 'flight'
    : 'flight' | BirdHabitatFor<K>

export type BirdDefaultActivityFor<K extends BirdSpeciesKey> =
  K extends 'buzzard' | 'red-kite' | 'kestrel' | 'peregrine' | 'sparrowhawk'
    | 'barn-swallow' | 'house-martin' | 'swift' | 'black-headed-gull' | 'common-tern'
    | 'crane' | 'white-stork' | 'cormorant'
    ? 'flight'
    : BirdHabitatFor<K>

export type BirdSpeciesIdentity<K extends BirdSpeciesKey = BirdSpeciesKey> = K extends BirdSpeciesKey
  ? {
      key: K
      pack: BirdPackFor<K>
      kind: 'bird'
      motion: 'bird'
      habitat: BirdHabitatFor<K>
      activity: BirdDefaultActivityFor<K>
    }
  : never

export type AnimalKind =
  | 'bird' | 'insect' | 'mammal' | 'annelid' | 'amphibian' | 'reptile' | 'mollusc' | 'fish'
export type AnimalSpeciesMotion = InsectSpeciesMotion
  | 'bird' | 'glimmer' | 'signal' | 'burrow' | 'dig' | 'creep' | 'hop' | 'crawl'
  | 'stride' | 'bound' | 'amble' | 'scuttle' | 'slither' | 'glide' | 'swarm' | 'hawking' | 'school'
  | 'hoof' | 'prowl' | 'paddle'
export type BirdHabitat = 'swim' | 'ground' | 'perch' | 'wade'
export type BirdActivity = BirdHabitat | 'flight' | Exclude<BirdGamebirdActivity, 'ground' | 'flight'>
export type BirdProfile =
  | 'round' | 'thrush' | 'finch' | 'wren' | 'lark' | 'wagtail' | 'starling' | 'swallow' | 'pheasant'
  | 'gamebird' | 'poultry'
  | 'woodpecker' | 'jay' | 'nuthatch' | 'pigeon' | 'cuckoo' | 'dove' | 'martin' | 'swift' | 'magpie'
  | 'crow' | 'soar' | 'kite' | 'falcon' | 'hawk' | 'owl' | 'stork' | 'crane' | 'heron'
  | 'kingfisher' | 'gull' | 'tern' | 'cormorant' | 'duck' | 'swan' | 'goose' | 'rail' | 'grebe'

export type RegionalAnimalIdentity =
  | { key: 'glow-worm'; pack: 'litter'; kind: 'insect'; motion: 'glimmer' }
  | { key: 'earthworm'; pack: 'litter'; kind: 'annelid'; motion: 'burrow' }
  | { key: 'european-mole'; pack: 'mammals'; kind: 'mammal'; motion: 'dig' }
  | { key: 'edible-dormouse'; pack: 'mammals'; kind: 'mammal'; motion: 'creep' }
  | { key: 'common-vole'; pack: 'mammals'; kind: 'mammal'; motion: 'creep' }
  | { key: 'common-shrew'; pack: 'mammals'; kind: 'mammal'; motion: 'creep' }
  | { key: 'common-frog'; pack: 'amphibians'; kind: 'amphibian'; motion: 'hop' }
  | { key: 'tree-frog'; pack: 'amphibians'; kind: 'amphibian'; motion: 'hop' }
  | { key: 'marsh-frog'; pack: 'amphibians'; kind: 'amphibian'; motion: 'hop' }
  | { key: 'fire-salamander'; pack: 'amphibians'; kind: 'amphibian'; motion: 'crawl' }
  | { key: 'alpine-salamander'; pack: 'amphibians'; kind: 'amphibian'; motion: 'crawl' }
  | { key: 'common-mosquito'; pack: 'twilight'; kind: 'insect'; motion: 'swarm' }
  | { key: 'common-midge'; pack: 'twilight'; kind: 'insect'; motion: 'swarm' }
  | { key: 'lesser-glow-worm'; pack: 'twilight'; kind: 'insect'; motion: 'signal' }
  | { key: 'common-pipistrelle'; pack: 'twilight'; kind: 'mammal'; motion: 'hawking' }
  | { key: 'roach'; pack: 'freshwater'; kind: 'fish'; motion: 'school' }
  | { key: 'stickleback'; pack: 'freshwater'; kind: 'fish'; motion: 'school' }
  | { key: 'roman-snail'; pack: 'gastropods'; kind: 'mollusc'; motion: 'glide' }
  | { key: 'red-slug'; pack: 'gastropods'; kind: 'mollusc'; motion: 'glide' }
  | { key: 'domestic-cat'; pack: 'carnivores'; kind: 'mammal'; motion: 'stride' }
  | { key: 'red-fox'; pack: 'carnivores'; kind: 'mammal'; motion: 'stride' }
  | { key: 'red-squirrel'; pack: 'woodlandEdge'; kind: 'mammal'; motion: 'bound' }
  | { key: 'hedgehog'; pack: 'woodlandEdge'; kind: 'mammal'; motion: 'amble' }
  | { key: 'brown-hare'; pack: 'woodlandEdge'; kind: 'mammal'; motion: 'bound' }
  | { key: 'wild-rabbit'; pack: 'woodlandEdge'; kind: 'mammal'; motion: 'bound' }
  | { key: 'wood-mouse'; pack: 'mammals'; kind: 'mammal'; motion: 'creep' }
  | { key: 'red-deer'; pack: 'deer'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'red-hind'; pack: 'deer'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'red-deer-calf'; pack: 'deer'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'roe-deer'; pack: 'deer'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'roe-doe'; pack: 'deer'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'roe-fawn'; pack: 'deer'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'fallow-deer'; pack: 'deer'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'fallow-doe'; pack: 'deer'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'sika-deer'; pack: 'deer'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'wild-boar'; pack: 'boars'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'wild-sow'; pack: 'boars'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'boar-piglet'; pack: 'boars'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'chamois'; pack: 'highlands'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'alpine-ibex'; pack: 'highlands'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'mouflon'; pack: 'highlands'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'european-bison'; pack: 'highlands'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'eurasian-elk'; pack: 'highlands'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'reindeer'; pack: 'highlands'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'badger'; pack: 'mustelids'; kind: 'mammal'; motion: 'prowl' }
  | { key: 'pine-marten'; pack: 'mustelids'; kind: 'mammal'; motion: 'prowl' }
  | { key: 'stone-marten'; pack: 'mustelids'; kind: 'mammal'; motion: 'prowl' }
  | { key: 'polecat'; pack: 'mustelids'; kind: 'mammal'; motion: 'prowl' }
  | { key: 'stoat'; pack: 'mustelids'; kind: 'mammal'; motion: 'prowl' }
  | { key: 'least-weasel'; pack: 'mustelids'; kind: 'mammal'; motion: 'prowl' }
  | { key: 'otter'; pack: 'mustelids'; kind: 'mammal'; motion: 'prowl' }
  | { key: 'wolf'; pack: 'predators'; kind: 'mammal'; motion: 'stride' }
  | { key: 'lynx'; pack: 'predators'; kind: 'mammal'; motion: 'stride' }
  | { key: 'wildcat'; pack: 'predators'; kind: 'mammal'; motion: 'stride' }
  | { key: 'brown-bear'; pack: 'predators'; kind: 'mammal'; motion: 'stride' }
  | { key: 'raccoon'; pack: 'predators'; kind: 'mammal'; motion: 'stride' }
  | { key: 'raccoon-dog'; pack: 'predators'; kind: 'mammal'; motion: 'stride' }
  | { key: 'golden-jackal'; pack: 'predators'; kind: 'mammal'; motion: 'stride' }
  | { key: 'leveret'; pack: 'burrows'; kind: 'mammal'; motion: 'bound' }
  | { key: 'rabbit-kit'; pack: 'burrows'; kind: 'mammal'; motion: 'bound' }
  | { key: 'mountain-hare'; pack: 'burrows'; kind: 'mammal'; motion: 'bound' }
  | { key: 'alpine-marmot'; pack: 'burrows'; kind: 'mammal'; motion: 'amble' }
  | { key: 'european-hamster'; pack: 'burrows'; kind: 'mammal'; motion: 'amble' }
  | { key: 'european-ground-squirrel'; pack: 'burrows'; kind: 'mammal'; motion: 'amble' }
  | { key: 'eurasian-beaver'; pack: 'riverbank'; kind: 'mammal'; motion: 'paddle' }
  | { key: 'coypu'; pack: 'riverbank'; kind: 'mammal'; motion: 'paddle' }
  | { key: 'muskrat'; pack: 'riverbank'; kind: 'mammal'; motion: 'paddle' }
  | { key: 'water-vole'; pack: 'riverbank'; kind: 'mammal'; motion: 'paddle' }
  | { key: 'sand-lizard'; pack: 'reptiles'; kind: 'reptile'; motion: 'scuttle' }
  | { key: 'wall-lizard'; pack: 'reptiles'; kind: 'reptile'; motion: 'scuttle' }
  | { key: 'slow-worm'; pack: 'reptiles'; kind: 'reptile'; motion: 'slither' }
  | { key: 'grass-snake'; pack: 'reptiles'; kind: 'reptile'; motion: 'slither' }
  | { key: 'smooth-snake'; pack: 'reptiles'; kind: 'reptile'; motion: 'slither' }
  | { key: 'adder'; pack: 'reptiles'; kind: 'reptile'; motion: 'slither' }
  | { key: 'horse'; pack: 'equines'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'grey-horse'; pack: 'equines'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'draft-horse'; pack: 'equines'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'pony'; pack: 'equines'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'foal'; pack: 'equines'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'donkey'; pack: 'equines'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'cow'; pack: 'cattle'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'simmental-cow'; pack: 'cattle'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'highland-cow'; pack: 'cattle'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'bull'; pack: 'cattle'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'calf'; pack: 'cattle'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'water-buffalo'; pack: 'cattle'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'sheep'; pack: 'flock'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'ram'; pack: 'flock'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'lamb'; pack: 'flock'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'goat'; pack: 'flock'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'billy-goat'; pack: 'flock'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'goat-kid'; pack: 'flock'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'alpaca'; pack: 'flock'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'llama'; pack: 'flock'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'pig'; pack: 'farmyard'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'saddleback-pig'; pack: 'farmyard'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'piglet'; pack: 'farmyard'; kind: 'mammal'; motion: 'hoof' }
  | { key: 'domestic-rabbit'; pack: 'farmyard'; kind: 'mammal'; motion: 'bound' }
  | { key: 'lop-rabbit'; pack: 'farmyard'; kind: 'mammal'; motion: 'bound' }
  | { key: 'border-collie'; pack: 'companions'; kind: 'mammal'; motion: 'stride' }
  | { key: 'shepherd-dog'; pack: 'companions'; kind: 'mammal'; motion: 'stride' }
  | { key: 'dachshund'; pack: 'companions'; kind: 'mammal'; motion: 'stride' }
  | { key: 'kitten'; pack: 'companions'; kind: 'mammal'; motion: 'stride' }
  | { key: 'persian-cat'; pack: 'cats'; kind: 'mammal'; motion: 'stride' }
  | { key: 'persian-kitten'; pack: 'cats'; kind: 'mammal'; motion: 'stride' }
  | { key: 'norwegian-forest-cat'; pack: 'cats'; kind: 'mammal'; motion: 'stride' }
  | { key: 'norwegian-forest-kitten'; pack: 'cats'; kind: 'mammal'; motion: 'stride' }
  | { key: 'siamese-cat'; pack: 'cats'; kind: 'mammal'; motion: 'stride' }
  | { key: 'siamese-kitten'; pack: 'cats'; kind: 'mammal'; motion: 'stride' }

export type AnimalSpeciesIdentity =
  | (InsectSpeciesIdentity & { kind: 'insect' })
  | RegionalAnimalIdentity
  | BirdSpeciesIdentity
export type AnimalSpeciesKey = AnimalSpeciesIdentity['key']
export type AnimalSpeciesPack<K extends AnimalSpeciesKey> = Extract<AnimalSpeciesIdentity, { key: K }>['pack']
export type AnimalSpeciesMotionFor<K extends AnimalSpeciesKey> = Extract<AnimalSpeciesIdentity, { key: K }>['motion']

/** Regional wildlife keys with ecology and life profiles. */
export type RegionalInsectKey =
  | 'dragonfly' | 'bumblebee' | 'damselfly' | 'hoverfly' | 'hawk-moth' | 'honeybee'
  | 'ladybird' | 'earwig' | 'house-fly' | 'cockroach'
  | Extract<InsectSpeciesIdentity, { pack: 'butterflies' | 'lowlands' }>['key']
export type RegionalAnimalKey = RegionalInsectKey | Exclude<AnimalSpeciesKey, InsectSpeciesKey>

export type AnimalSpeciesEntry<K extends AnimalSpeciesKey = AnimalSpeciesKey> =
  K extends InsectSpeciesKey
    ? InsectSpeciesEntry<K> & { kind: 'insect' }
    : K extends BirdSpeciesKey
      ? Extract<BirdSpeciesIdentity, { key: K }> & {
          name: string
          latin: string
          length: number
          span: number
          profile: BirdProfile
          beat: number
        }
      : Extract<RegionalAnimalIdentity, { key: K }> & { name: string; latin: string }

export type AnimalSpeciesCatalog = Readonly<{
  [K in AnimalSpeciesKey]: Readonly<AnimalSpeciesEntry<K>>
}>

export const animalSpecies: AnimalSpeciesCatalog
export const birdKeys: readonly BirdSpeciesKey[]
/** A host-facing shortlist; it does not assert local occurrence of every animal. */
export const regionalAnimalKeys: readonly RegionalAnimalKey[]

export type AnimalPackBase<P extends AnimalPackKey> = P extends InsectPackKey ? PackBase<P> : `animals-${P}`
export function animalPackFiles<P extends AnimalPackKey>(pack: P): {
  near: `${AnimalPackBase<P>}.glb`
  far: `${AnimalPackBase<P>}-far.glb`
}

export interface AnimalModelPart extends InsectModelPart {
  copies?: number
}

export type AnimalModelAnchors<K extends AnimalSpeciesKey> = K extends InsectSpeciesKey
  | 'glow-worm' | 'earthworm' | 'european-mole' | 'edible-dormouse' | 'common-vole' | 'common-shrew'
  | 'common-frog' | 'tree-frog' | 'marsh-frog' | 'fire-salamander' | 'alpine-salamander'
  | 'common-mosquito' | 'common-midge' | 'lesser-glow-worm' | 'wood-mouse'
  ? Partial<Record<string, Vec3Tuple>> | null
  : Record<string, unknown> | null

export interface AnimalModelData<K extends AnimalSpeciesKey = AnimalSpeciesKey> extends Omit<
  InsectModelData<K>,
  'parts' | 'motion' | 'kind' | 'distant' | 'close' | 'anchors'
> {
  parts: AnimalModelPart[]
  distant?: AnimalModelData<K>
  close?: AnimalModelData<K>
  anchors: AnimalModelAnchors<K>
  kind?: Extract<AnimalSpeciesIdentity, { key: K }>['kind'] | undefined
  motion: AnimalSpeciesMotionFor<K> | undefined
}

export type AnimalModel<K extends AnimalSpeciesKey = AnimalSpeciesKey> =
  K extends AnimalSpeciesKey ? AnimalModelData<K> : never

export interface AnimalLibrary extends Map<string, AnimalModel> {
  get<K extends AnimalSpeciesKey>(key: K): AnimalModel<K> | undefined
}

export type AnimalGroup = Omit<InsectGroup, 'model'> & { model: AnimalModel }
export type AnimalView = InsectView

export interface AnimalPose extends InsectPose {
  /** Per-part local transforms; null suppresses that part for this pose. */
  transforms?: Record<string, Matrix4 | readonly Matrix4[] | null>
  feet?: FieldInsectFoot[]
  /** Chart coordinates for poses that expose their route. */
  uv?: Vector2
  /** Height of a leap above the support, in metres. */
  rise?: number
  glow?: number
  stroke?: WingStroke
  wingAngle?: number
  wingSweep?: number
  wingRoll?: number
  /** Articulated mammal contact pads where the rig exposes them. */
  paws?: AnimalPawPose[]
  /** Whether a bank animal is floating on its water chart. */
  afloat?: boolean
  /** Gamebird contact flags and intended vertical clearance in metres. */
  support?: readonly boolean[]
  footLift?: readonly number[]
  /** Reach point used for feeding, strikes, and carried prey. */
  grip?: Vector3
  breath?: number
  headLook?: number
}

export interface AnimalPawPose {
  position: Vector3
  planted: boolean
  /** Surface normal at the paw or hoof contact. Not all rigs expose it. */
  up?: Vector3
  /** Projected toe tip on tracked hooves and paws. */
  toe?: Vector3
  /** Whether the toe tip touches the surface, even with the heel raised. */
  toeDown?: boolean
}

export interface AnimalMotionBaseOptions {
  ground?: InsectSurface
  water?: InsectSurface
  phase?: number
  perch?: InsectPoseProvider
  home?: InsectFrame
  flower?: InsectPoseProvider
  perchSurface?: Pick<InsectSurface, 'sample'>
  /** Close the mustelid preview path after this interval. Omit for a meandering route. */
  loopSeconds?: number
  /** Write chart positions for birds in flight or small mammals. */
  path?: (seconds: number, out: Vector2) => Vector2 | void
}

export type CarnivoreGait = 'walk' | 'stalk' | 'trot' | 'run' | 'jump' | 'sit' | 'groom' | 'sleep' | 'idle'
export type CarnivoreActivityFor<K extends AnimalSpeciesKey> = CarnivoreGait
  | (K extends 'border-collie' | 'shepherd-dog' | 'dachshund' | 'wolf' ? 'pant' : never)
  | (K extends 'brown-bear' ? 'rear' : never)
export type HoofActivity = 'walk' | 'trot' | 'gallop' | 'jump' | 'alert' | 'idle' | 'graze' | 'rest'
export type HoofActivityFor<K extends AnimalSpeciesKey> = HoofActivity
  | (K extends 'horse' | 'grey-horse' | 'draft-horse' | 'pony' | 'foal' | 'donkey' ? 'canter' : never)
  | (K extends 'wild-boar' | 'wild-sow' | 'boar-piglet' | 'pig' | 'saddleback-pig' | 'piglet' ? 'root' : never)
  | (K extends 'fallow-deer' | 'fallow-doe' ? 'pronk' : never)
  | (K extends 'red-deer' ? 'roar' : never)
export type ProwlActivity = 'walk' | 'trot' | 'run' | 'bound' | 'forage' | 'alert' | 'idle' | 'rest' | 'shake'
export type ProwlActivityFor<K extends AnimalSpeciesKey> = ProwlActivity | (K extends 'otter' ? 'swim' : never)
export type WoodlandBoundActivity = 'idle' | 'alert' | 'forage' | 'bound' | 'run'
export type HedgehogActivity = 'walk' | 'forage' | 'idle' | 'curl'
export type BurrowAmbleActivity = 'walk' | 'forage' | 'alert' | 'run' | 'idle'
export type PaddleActivity = 'walk' | 'swim' | 'forage' | 'idle' | 'alert'
export type AnimalMotionActivityFor<K extends AnimalSpeciesKey> = K extends AnimalSpeciesKey
  ? K extends BirdSpeciesKey ? BirdActivityFor<K>
    : AnimalSpeciesMotionFor<K> extends 'stride' ? CarnivoreActivityFor<K>
      : AnimalSpeciesMotionFor<K> extends 'hoof' ? HoofActivityFor<K>
        : AnimalSpeciesMotionFor<K> extends 'prowl' ? ProwlActivityFor<K>
          : AnimalSpeciesMotionFor<K> extends 'bound' ? WoodlandBoundActivity
            : AnimalSpeciesMotionFor<K> extends 'dig' ? BurrowAmbleActivity | 'dig'
              : AnimalSpeciesMotionFor<K> extends 'creep' ? BurrowAmbleActivity
              : AnimalSpeciesMotionFor<K> extends 'amble' ? K extends 'hedgehog' ? HedgehogActivity : BurrowAmbleActivity
              : AnimalSpeciesMotionFor<K> extends 'paddle' ? PaddleActivity
                : never
  : never
export type AnimalSeason = 'spring' | 'summer' | 'autumn' | 'winter'
export type AnimalWeather = 'sun' | 'cloud' | 'rain'

export interface BirdWingControl {
  glide?: number
  lift?: number
  nod?: number
  power?: number
  stroke?: number
  /** Flush extension from folded (0) to fully open (1). */
  flush?: number
  /** Optional start time and approach blend for a ground flush. */
  flushStart?: number
  approach?: number
}

/** Seekable pose input shared by the public animal motion factories. */
export interface AnimalMotionFrame<K extends AnimalSpeciesKey = AnimalSpeciesKey> extends InsectMotionFrame {
  heading?: number
  bank?: number
  pitch?: number
  alarm?: number
  state?: string
  action?: string
  /** Optional gait/action override accepted by the selected model's motion. */
  gait?: AnimalMotionActivityFor<K>
  jumpPhase?: number
  jumpSeconds?: number
  pathDistance?: number
  /** Float while resting, watching or feeding in deep water. */
  afloat?: boolean
  hopPhase?: number
  /** Open the lesser glow-worm's wing covers and unfold its hindwings, from 0 to 1. */
  wingOpen?: number
  /** Earthworm drape, from resting on the ground to hanging from a bill. */
  suspension?: number
  /** Stride cycle count, including fractional cycles. */
  stridePhase?: number
  /** Time for one full cycle on a host path, in seconds. */
  strideSeconds?: number
  strideWeight?: number
  lookYaw?: number
  lookDown?: number
  bite?: number
  season?: AnimalSeason
  weather?: AnimalWeather
  hour?: number
  sunrise?: number
  sunset?: number
  artificialLight?: boolean
}

type NonBirdAnimalMotionOptions<K extends AnimalSpeciesKey> =
  [AnimalMotionActivityFor<K>] extends [never]
    ? { activity?: never }
    : { activity?: AnimalMotionActivityFor<K> }

export type AnimalMotionOptions<K extends AnimalSpeciesKey = AnimalSpeciesKey> = K extends AnimalSpeciesKey
  ? AnimalMotionBaseOptions & { model: AnimalModel<K> } & (
      K extends BirdSpeciesKey ? {
        activity?: BirdActivityFor<K>
        /** Optional terrain beneath shallow water, in the same chart as water. */
        bed?: BirdHabitatFor<K> extends 'wade' ? InsectSurface : never
        wingControl?: BirdWingControl
      } : NonBirdAnimalMotionOptions<K>
    )
  : never

export interface AnimalMotion<K extends AnimalSpeciesKey = AnimalSpeciesKey> {
  (frame: AnimalMotionFrame<K>): AnimalPose | null
}

export function animalLibrary(gltf: GLTF, distant?: GLTF | null): AnimalLibrary
/** Release shared catalogue resources after every group using them has been disposed. */
export function disposeAnimalLibrary(models: AnimalLibrary): void
export interface AnimalGroupOptions {
  /** Combine compatible distant opaque parts with the same material into one draw. */
  batchFar?: boolean
}
export function makeAnimalGroup(parent: Object3D, model: AnimalModel, capacity: number, options?: AnimalGroupOptions): AnimalGroup
export function makeAnimalView(options?: InsectViewOptions): AnimalView
export function makeAnimalMotion<K extends AnimalSpeciesKey>(options: AnimalMotionOptions<K>): AnimalMotion<K>
