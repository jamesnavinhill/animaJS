import type { AnimalSpeciesKey } from './index.js'

export const biomes: Readonly<{
  meadow: 'Meadow'
  garden: 'Garden'
  hedgerow: 'Hedgerow'
  farmland: 'Farmland'
  woodland: 'Woodland'
  pond: 'Pond margin'
  river: 'Riverbank'
  town: 'Town'
  alpine: 'Alpine slopes'
}>
export type Biome = keyof typeof biomes
export type HabitatLayer = 'ground' | 'grass' | 'shrubs' | 'wood' | 'soil' | 'litter' |
  'canopy' | 'flowers' | 'buildings' | 'water' | 'shore' | 'air'
export interface HabitatSite {
  biome: Biome
  /** Decimal local hour in [0,24). */
  hour?: number
  sunrise?: number
  sunset?: number
  season?: 'spring' | 'summer' | 'autumn' | 'winter'
  /** Calendar month from 1 to 12. Overrides season. */
  month?: number
  weather?: 'sun' | 'cloud' | 'rain'
  /** Normalized fractions in [0,1]. */
  moisture?: number
  cover?: number
  nearWater?: boolean
  flowers?: boolean
  artificialLight?: boolean
}
export interface HabitatRule {
  readonly biomes: readonly Biome[]
  readonly layer: HabitatLayer
  readonly cycle: 'any' | 'day' | 'sun' | 'night' | 'dusk' | 'glow' | 'damp' | 'frog'
  readonly start: number
  readonly end: number
}
export const habitatRules: Readonly<Partial<Record<AnimalSpeciesKey, HabitatRule>>>
export interface AnimalActivity {
  active: boolean
  reason: string | null
  layer: HabitatLayer | null
}
export function animalActivity(key: AnimalSpeciesKey, site: HabitatSite): AnimalActivity
export function selectAnimals(site: HabitatSite): AnimalSpeciesKey[]
