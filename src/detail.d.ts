import type { AnimalModel, AnimalSpeciesKey } from './index.js'

export interface CloseDetailOptions {
  /** Multiplier for the deterministic generated close-detail geometry, in (0, 2]. */
  density?: number
}

/** Add optional close-range geometry to supported bird and mammal models. */
export function addCloseDetail<K extends AnimalSpeciesKey>(
  model: AnimalModel<K>,
  options?: CloseDetailOptions,
): AnimalModel<K>
