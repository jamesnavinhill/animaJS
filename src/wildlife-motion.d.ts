import type { Group, Object3D } from 'three'
import type {
  AnimalModel,
  AnimalPose,
  AnimalView,
  InsectSurface,
} from './index.js'
import type {
  WildlifeActor,
  WildlifeId,
  WildlifeSpeciesKey,
  WildlifeWorld,
} from './wildlife.js'

export type MakeWildlifePoseOptions<K extends WildlifeSpeciesKey = WildlifeSpeciesKey> =
  K extends WildlifeSpeciesKey ? {
    world: WildlifeWorld
    actor: WildlifeActor<K>
    model: AnimalModel<K>
    ground?: InsectSurface
    water?: InsectSurface
  } : never

/**
 * Sampled rig pose. Depending on the animal, optional data can include
 * articulated paw/hoof contacts, airborne flight, or vertical rise.
 */
export type WildlifePoseSampler = (seconds?: number) => AnimalPose | null

/** Adapt one persistent simulator actor to the matching animal rig. */
export function makeWildlifePose<K extends WildlifeSpeciesKey>(
  options: MakeWildlifePoseOptions<K>,
): WildlifePoseSampler

export interface WildlifeLayerOptions {
  parent: Object3D
  world: WildlifeWorld
  /** Loaded near/far animal models, commonly the result of animalLibrary(). */
  models: Map<string, AnimalModel>
  ground?: InsectSurface
  water?: InsectSurface
  batchFar?: boolean
  castShadow?: boolean
}

export interface WildlifeLayerStats {
  visible: number
  near: number
  close: number
  far: number
  calls: number
  triangles: number
  culled: number
  sampled: number
  missing: number
}

export interface WildlifeLayer {
  root: Group
  stats: WildlifeLayerStats
  poses: Map<WildlifeId, AnimalPose>
  missing: Set<WildlifeSpeciesKey>
  /** Sample actors and submit one render pass for the supplied camera view. */
  update(view?: AnimalView | null, seconds?: number): WildlifeLayerStats
  dispose(): void
}

/**
 * Batch the current wildlife world. Model loading, simulation time, and
 * quality budgets remain controlled by the host application.
 */
export function makeWildlifeLayer(options: WildlifeLayerOptions): WildlifeLayer
