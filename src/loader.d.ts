import type { LoadingManager } from 'three'
import type { AnimalLibrary, AnimalPackKey, InsectLibrary, InsectPackKey } from './index.js'

/** Load the near catalogue and, optionally, a matching distant catalogue. */
export function loadInsectWorld(
  url: string | URL,
  distantUrl?: string | URL | null,
  manager?: LoadingManager,
): Promise<InsectLibrary>

/** Load the near and distant GLBs for one named pack from a base URL or folder. */
export function loadInsectPack(
  base: string | URL,
  pack: InsectPackKey,
  manager?: LoadingManager,
): Promise<InsectLibrary>

/** Load a pair or one level. A single far GLB keeps the distant rig and batching. */
export function loadAnimalWorld(
  url: string | URL,
  distantUrl?: string | URL | null,
  manager?: LoadingManager,
): Promise<AnimalLibrary>

/** Load the near and distant GLBs for one animal pack from a base URL or folder. */
export function loadAnimalPack(
  base: string | URL,
  pack: AnimalPackKey,
  manager?: LoadingManager,
): Promise<AnimalLibrary>

export const sculptKeys: readonly ['domestic-cat','kitten','persian-cat','norwegian-forest-cat','siamese-cat','horse','foal','cow','roe-fawn','brown-hare','european-bison','brown-bear']
export type SculptKey = typeof sculptKeys[number]

/** Fetch one optional sculpt, including its matching low-resolution mesh. */
export function loadAnimalSculpt(
  base: string | URL,
  key: SculptKey,
  manager?: LoadingManager,
): Promise<AnimalLibrary>
