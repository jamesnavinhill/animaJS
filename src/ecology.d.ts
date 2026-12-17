import type { AnimalSpeciesKey, RegionalAnimalKey } from './index.js'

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
  /** Species range filter. Europe is used when omitted. */
  range?: 'europe' | 'central'
  /** Decimal local hour in [0,24). */
  hour?: number
  season?: 'spring' | 'summer' | 'autumn' | 'winter'
  weather?: 'sun' | 'cloud' | 'rain'
  /** Calendar month from 1 to 12. Overrides season. */
  month?: number
  /** Sunrise and sunset in local decimal hours. */
  sunrise?: number
  sunset?: number
  /** Normalized fractions in [0,1]. */
  moisture?: number
  cover?: number
  nearWater?: boolean
  flowers?: boolean
  artificialLight?: boolean
  afterRain?: boolean
}
export interface HabitatRule {
  readonly biomes: readonly Biome[]
  readonly layer: HabitatLayer
  readonly cycle:
    | 'any' | 'day' | 'sun' | 'night' | 'dusk' | 'glow' | 'damp' | 'frog' | 'crepuscular' | 'swarm'
  readonly start: number
  readonly end: number
}
export type HabitatRuleCatalog = Readonly<
  Record<RegionalAnimalKey, HabitatRule>
  & Partial<Record<Exclude<AnimalSpeciesKey, RegionalAnimalKey>, HabitatRule>>
>
export const habitatRules: HabitatRuleCatalog
export interface AnimalActivity {
  active: boolean
  reason: string | null
  layer: HabitatLayer | null
}
export function animalActivity(key: AnimalSpeciesKey, site: HabitatSite): AnimalActivity
export function selectAnimals(site: HabitatSite): RegionalAnimalKey[]
