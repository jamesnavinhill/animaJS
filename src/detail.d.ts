import type { AnimalModel, AnimalSpeciesKey } from './index.js'

export interface CloseDetailOptions {
  /** Multiplier for the deterministic generated close-detail geometry, in (0, 2]. */
  density?: number
  /** Add mipmapped coat and plumage textures on supported mammals and birds. Defaults to true. */
  coat?: boolean
  /** Repeat size of the close coat in metres, 0.004 through 2. */
  tileSize?: number
  /** Strength of the close surface normals, 0 through 2. */
  normalStrength?: number
  /** Show the normal or roughness texture on the lit mesh for inspection. */
  inspect?: 'normals' | 'roughness'
}

/** Add optional close-range geometry to supported bird and mammal models. */
export function addCloseDetail<K extends AnimalSpeciesKey>(
  model: AnimalModel<K>,
  options?: CloseDetailOptions,
): AnimalModel<K>
