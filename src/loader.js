import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { insectLibrary } from './catalog.js'
import { packFiles } from './species.js'
import { animalPackFiles } from './animals.js'

/** A single far GLB retains its baked level for distant populations. */
export async function loadInsectWorld(url, distantUrl = null, manager) {
  const loader = new GLTFLoader(manager)
  const [near, far] = await Promise.all([
    loader.loadAsync(String(url)),
    distantUrl ? loader.loadAsync(String(distantUrl)) : null,
  ])
  return insectLibrary(near, far)
}

/** Load only the requested pack, resolving file names against an asset folder. */
export function loadInsectPack(base, pack, manager) {
  const { near, far } = packFiles(pack)
  const prefix = String(base).replace(/\/?$/, '/')
  return loadInsectWorld(prefix + near, prefix + far, manager)
}
export { loadInsectWorld as loadAnimalWorld }
export function loadAnimalPack(base,pack,manager) {
  const {near,far}=animalPackFiles(pack)
  const prefix=String(base).replace(/\/?$/,'/')
  return loadInsectWorld(prefix+near,prefix+far,manager)
}
