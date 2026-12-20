import type { AnimalSpeciesIdentity, RegionalAnimalKey } from './index.js'
import type { HabitatLayer, HabitatSite } from './ecology.js'

export type WildlifeSpeciesKey = RegionalAnimalKey
export type WildlifeId = string | number
export type WildlifeEscape = 'hide' | 'flush' | 'freeze' | 'withdraw' | 'burrow' | 'jump'
export type WildlifeAttackStyle = 'bite' | 'peck' | 'dive' | 'pounce' | 'tongue' | 'snap' | 'snatch' | 'dabble'
export type WildlifeEventType =
  | 'arrive' | 'birth' | 'depart' | 'starve' | 'pair' | 'nest' | 'alarm' | 'return'
  | 'emerge' | 'feed' | 'spot' | 'strike' | 'catch' | 'miss' | 'eat' | 'mature'

/** Behaviour and habitat parameters for one species in the regional simulator. */
export interface WildlifeProfile<K extends WildlifeSpeciesKey = WildlifeSpeciesKey> {
  readonly key: K
  readonly kind: Extract<AnimalSpeciesIdentity, { key: K }>['kind']
  readonly layer: HabitatLayer
  readonly speed: number
  readonly dash: number
  readonly vision: number
  readonly alarm: number
  readonly reach: number
  readonly hit: number
  readonly food: readonly string[]
  readonly prey: readonly WildlifeSpeciesKey[]
  readonly refuge: readonly string[]
  readonly nursery: readonly string[]
  readonly breedFrom: number
  readonly breedTo: number
  readonly air?: number
  readonly water?: boolean
  readonly submerged?: boolean
  readonly aloft?: boolean
  readonly climb?: boolean
  readonly escape?: WildlifeEscape
  readonly attack?: WildlifeAttackStyle
  readonly clearance?: number
  readonly family?: WildlifeSpeciesKey
  readonly sex?: 'm' | 'f'
  readonly juvenile?: boolean
  readonly mother?: WildlifeSpeciesKey
  readonly adultMale?: WildlifeSpeciesKey
  readonly adultFemale?: WildlifeSpeciesKey
  readonly young?: WildlifeSpeciesKey
  readonly stealth?: number
  readonly social?: number
  readonly bask?: boolean
}

export type WildlifeProfileCatalog = Readonly<{
  [K in WildlifeSpeciesKey]: Readonly<WildlifeProfile<K>>
}>

export const wildlifeProfiles: WildlifeProfileCatalog

export interface WildlifePoint {
  x: number
  z: number
  y?: number
}

export interface WildlifeObserver extends WildlifePoint {
  id?: WildlifeId
  radius?: number
  noise?: number
}

export interface WildlifePatchInput extends WildlifePoint {
  id?: WildlifeId
  kind: string
  capacity?: number
  amount?: number
  regrowth?: number
  radius?: number
  cover?: number
  /** Species tag for a source patch or plant species for a flower patch. */
  species?: string | null
}

export interface WildlifePatch {
  id: WildlifeId
  kind: string
  x: number
  z: number
  y: number
  capacity: number
  amount: number
  regrowth: number
  radius: number
  cover: number
  species: string | null
}

export interface WildlifeClimbVector {
  x: number
  y: number
  z: number
}

/** Contact in the local wildlife chart. Axes are ground-forward, up, and across. */
export interface WildlifeClimbFrame {
  position: WildlifeClimbVector
  normal: WildlifeClimbVector
  tangent: WildlifeClimbVector
}

export interface WildlifeClimb {
  readonly patch: WildlifePatch
  readonly length: number
  readonly lead: number
  readonly stage: 'approach' | 'ascent' | 'perch' | 'turn' | 'descent'
}

export interface WildlifeSpawnOptions<K extends WildlifeSpeciesKey = WildlifeSpeciesKey> {
  id?: WildlifeId
  key: K
  x?: number
  y?: number
  z?: number
  heading?: number
  hunger?: number
  energy?: number
  age?: number
  sex?: 'f' | 'm'
  home?: WildlifeId | null
  restFor?: number
  /** Seconds of free movement before the first prey search. */
  readyIn?: number
  /** Optional social leader used to keep a young animal with its parent. */
  leader?: WildlifeId
}

export interface WildlifeAttack {
  start: number
  x: number
  z: number
  y: number
  tx: number
  tz: number
  ty: number
  angle: number
  reach: number
  windup: number
  effort: number
  duration: number
  style: WildlifeAttackStyle
  heading: number
}

export interface WildlifeBrood {
  patch: WildlifeId
  mate: WildlifeId
  left: number
}

export interface WildlifeSenses {
  prey: WildlifeId | null
  threat: WildlifeId | null
  same: WildlifeId | null
  mate: WildlifeId | null
  player: WildlifeObserver | null
}

export type WildlifeTier = 'near' | 'middle' | 'far'
export type WildlifeActorState =
  | 'idle' | 'rest' | 'sleep' | 'shelter' | 'feed' | 'eat' | 'forage' | 'wander' | 'group'
  | 'settle' | 'bask' | 'court' | 'nest' | 'flee' | 'flush' | 'watch' | 'hidden' | 'return'
  | 'retire' | 'leave' | 'burrow' | 'withdraw' | 'freeze' | 'stalk' | 'pursue' | 'recover'
  | 'carry' | 'carried' | WildlifeAttackStyle

export interface WildlifeHop {
  at: number
  x: number
  z: number
  y: number
  tx: number
  tz: number
  ty: number
  duration: number
}

/** Mutable individual retained by a WildlifeWorld between simulation steps. */
export interface WildlifeActor<K extends WildlifeSpeciesKey = WildlifeSpeciesKey> extends WildlifePoint {
  id: WildlifeId
  key: K
  y: number
  heading: number
  /** Velocity of the body's heading, in radians per second. */
  turnRate: number
  hunger: number
  energy: number
  age: number
  sex: 'f' | 'm'
  home: WildlifeId | null
  /** Current leader, when this actor follows another individual. */
  leader?: WildlifeId
  phase: number
  index: number
  vx: number
  vy: number
  vz: number
  gx: number
  gy: number
  gz: number
  baseX: number
  baseY: number
  baseZ: number
  returnX: number
  returnY: number
  returnZ: number
  state: WildlifeActorState
  since: number
  until: number
  calmAt: number
  readyAt: number
  breedAt: number
  starving: number
  unfit: number
  target: WildlifeId | null
  patch: WildlifeId | null
  carry: WildlifeId | null
  captor: WildlifeId | null
  mate: WildlifeId | null
  alarm: WildlifeId | 'observer' | null
  climb: WildlifeClimb | null
  /** Metres along the climb. Negative values are on the ground at its base. */
  climbTravel: number
  /** Facing angle in the contact plane, in radians from the ascent tangent. */
  climbYaw: number
  /** Signed speed along the climb, in metres per second. */
  climbSpeed: number
  pickup?: { x: number; y: number; z: number; heading: number }
  hop: WildlifeHop | null
  recentHop?: WildlifeHop
  attack: WildlifeAttack | null
  recentStrike?: WildlifeAttack
  brood: WildlifeBrood | null
  hidden: boolean
  senses: WildlifeSenses
  tier: WildlifeTier
  nextThink: number
  lastTick: number
  wake: boolean
  moving: number
  distance: number
  /** Continuous locomotion cycles, integrated from travel in metres. */
  stridePhase: number
  wing: number
  bank: number
  pitch: number
  alert: number
  /** Normalized life stage from 0.54 at birth to 1 at maturity. */
  scale: number
  /** Multiplier on the current rig's height and width. */
  rigScale: number
  /** Multiplier on its fore-aft length and stride. */
  rigLength: number
  /** Juvenile key retained while a newly mature animal fills out. */
  grewFrom: WildlifeSpeciesKey | null
  active: boolean
  reason: string | null
  removed: boolean
  checked: number
  consumeAt: number
}

export interface WildlifeWorldStats {
  ticks: number
  moves: number
  decisions: number
  neighbors: number
  near: number
  middle: number
  far: number
  hidden: number
  births: number
  arrivals: number
  departures: number
  catches: number
}

export interface WildlifeEvent {
  time: number
  type: WildlifeEventType
  actor: WildlifeId
  key: WildlifeSpeciesKey
  target?: WildlifeId
  other?: WildlifeSpeciesKey
  patch?: WildlifeId
  food?: string
  source?: 'predator' | 'observer'
  style?: WildlifeAttackStyle
  reason?: 'cover' | 'hidden' | 'out of reach'
}

export interface WildlifeStepContext {
  site?: Partial<HabitatSite>
  eye?: WildlifePoint | null
  players?: readonly WildlifeObserver[]
}

export type WildlifeProfileChanges<K extends WildlifeSpeciesKey> = Partial<
  Omit<WildlifeProfile<K>, 'key' | 'kind' | 'layer'>
>

export type WildlifeProfileOverrides = Partial<{
  [K in WildlifeSpeciesKey]: WildlifeProfileChanges<K>
}>

export interface WildlifeBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export type WildlifeSubject<K extends WildlifeSpeciesKey = WildlifeSpeciesKey> =
  Pick<WildlifeActor<K>, 'key'> & Partial<WildlifeActor<K>>

export interface WildlifeWorldOptions {
  seed?: number
  limit?: number
  population?: Partial<Record<WildlifeSpeciesKey, number>>
  patches?: readonly WildlifePatchInput[]
  animals?: readonly WildlifeSpawnOptions[]
  near?: number
  far?: number
  needRate?: number
  immigration?: number
  site?: Partial<HabitatSite>
  bounds?: WildlifeBounds
  environmentAt?: (x: number, z: number, seconds: number) => Partial<HabitatSite> | null | undefined
  canSee?: (actor: WildlifeActor, other: WildlifeActor | WildlifeObserver, seconds: number) => boolean
  walkable?: (x: number, z: number, subject: WildlifeSubject) => boolean
  /**
   * Sample a climb contact for a tree, cavity or branch. Progress is 0 at the
   * walkable base and 1 at the refuge. Return out, a frame, or null for a plain patch.
   */
  climbAt?: (
    patch: WildlifeId, progress: number, seconds: number, out: WildlifeClimbFrame,
  ) => WildlifeClimbFrame | null | undefined
  profiles?: WildlifeProfileOverrides
}

export interface WildlifeWorld {
  actors: WildlifeActor[]
  patches: WildlifePatch[]
  stats: WildlifeWorldStats
  events: WildlifeEvent[]
  profiles: WildlifeProfileCatalog
  readonly time: number
  /** Total elapsed simulation time, including the unintegrated substep. */
  readonly elapsed: number
  readonly site: HabitatSite
  step(seconds: number, context?: WildlifeStepContext): WildlifeWorldStats
  spawn<K extends WildlifeSpeciesKey>(input: WildlifeSpawnOptions<K>): WildlifeActor<K> | null
  despawn(id: WildlifeId): boolean
  setSite(changes: Partial<HabitatSite>): void
  addPatch(input: WildlifePatchInput): WildlifePatch
  updatePatch(id: WildlifeId, changes: Partial<WildlifePatchInput>): WildlifePatch
  removePatch(id: WildlifeId): boolean
  get(id: WildlifeId): WildlifeActor | undefined
  getPatch(id: WildlifeId): WildlifePatch | undefined
  /** Sample the selected route in the host's local wildlife chart. */
  sampleClimb(climb: WildlifeClimb, progress: number, seconds: number, out: WildlifeClimbFrame): WildlifeClimbFrame
  interpolate(
    id: WildlifeId,
    out?: Partial<Pick<WildlifeActor, 'x' | 'y' | 'z' | 'heading' | 'distance' | 'stridePhase' | 'climb' | 'climbTravel' | 'climbYaw'>>,
    seconds?: number,
  ): Pick<WildlifeActor, 'x' | 'y' | 'z' | 'heading' | 'distance' | 'stridePhase' | 'climb' | 'climbTravel' | 'climbYaw'> | undefined
  count(key: WildlifeSpeciesKey): number
  drainEvents(): WildlifeEvent[]
}

export function createWildlife(options?: WildlifeWorldOptions): WildlifeWorld

export interface MarginProfileSample extends Readonly<Record<string, number>> {
  open: number
  damp: number
}

export interface MarginProfile {
  sample(x: number, z: number): MarginProfileSample
  grass?: { densityAt(x: number, z: number): number }
}

export interface MarginRoot extends WildlifePoint {
  scale?: number
  vigor?: number
  species?: string | null
  bloom?: number
  height?: number
}

export interface MarginPatchOptions {
  prefix?: string
  flowerHeight?: number
}

/** Convert fixed plant roots and a sampled meadow profile into simulator patches. */
export function marginPatches(
  profile: MarginProfile,
  roots: readonly MarginRoot[],
  options?: MarginPatchOptions,
): WildlifePatchInput[]
