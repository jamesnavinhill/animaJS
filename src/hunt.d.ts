import type { Vector2, Vector3 } from 'three'
import type { AnimalModel, AnimalPose, InsectSurface } from './index.js'
import type { HabitatSite } from './ecology.js'

export interface KestrelHuntOptions {
  kestrel: AnimalModel<'kestrel'>
  vole: AnimalModel<'common-vole'>
  ground: Pick<InsectSurface, 'sample'>
  site: HabitatSite
  /** Write chart coordinates in metres. The sampler can revisit earlier timestamps. */
  preyPath?: (seconds: number, out: Vector2) => void
  /** Host-owned presence and reservation check. */
  available?: (seconds: number) => boolean
}
export const voleHunters: readonly ['kestrel','buzzard','barn-owl']
export type VoleHunter = typeof voleHunters[number]
export type KestrelHuntState = 'inactive' | 'patrol' | 'hover' | 'glide' | 'dive' | 'reach' | 'carry' | 'miss'
export interface KestrelEncounter {
  predator: AnimalPose
  prey: AnimalPose
  state: KestrelHuntState
  caught: boolean
  grip: Vector3
  contact: Vector3
  missDistance: number | null
  strikeTime: number
}
/** A single seekable encounter. Returned poses are reused on each sample. */
export function makeKestrelHunt(options: KestrelHuntOptions): (frame: { seconds: number }) => KestrelEncounter
export interface VoleHuntOptions extends Omit<KestrelHuntOptions,'kestrel'> {
  predator: AnimalModel<VoleHunter>
}
export type VoleEncounter = KestrelEncounter
export function makeVoleHunt(options: VoleHuntOptions): (frame: { seconds: number }) => VoleEncounter
