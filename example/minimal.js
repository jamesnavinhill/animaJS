// Minimal WebGL2 host with a moving socket, a height field and a water plane.
import * as T from 'three'
import { makeSurface, makeDragonfly, makeBumblebee, makeGroundBeetle,
  makeInsectView, makeInsectGroup, disposeInsectLibrary } from '../src/index.js'
import { loadInsectWorld } from '../src/loader.js'

const models = await loadInsectWorld(new URL('../assets/insects.glb', import.meta.url),
  new URL('../assets/insects-far.glb', import.meta.url))
const scene = new T.Scene(), camera = new T.PerspectiveCamera(33, 1, 0.0005, 6)
const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
scene.background = new T.Color(0xd9e3de)
const sun = new T.DirectionalLight(0xffefd6, 2.4)
sun.position.set(1, 2, 1)
sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
sun.shadow.normalBias = 0.00013
Object.assign(sun.shadow.camera, { left: -0.31, right: 0.31, top: 0.31, bottom: -0.31, near: 1, far: 4 })
sun.shadow.camera.updateProjectionMatrix()
scene.add(sun, new T.HemisphereLight(0xe4f6ff, 0xf0cab6, 1.9))
function mesh(geometry, color) {
  const object = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }))
  object.receiveShadow = true
  scene.add(object)
  return object
}
const height = (x, z) => 0.0015 * Math.sin(x * 82) * Math.cos(z * 74)
const ground = makeSurface({ height })
const surface = new T.PlaneGeometry(0.39, 0.23, 160, 96).rotateX(-Math.PI / 2)
const p = surface.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
surface.computeVertexNormals()
const soil = mesh(surface, 0xac9f87)
const pond = mesh(new T.PlaneGeometry(0.39, 0.16).rotateX(-Math.PI / 2), 0x5b999d)
pond.position.set(0, -0.003, -0.195)
const water = makeSurface({ origin: pond.position })
const bloom = mesh(new T.CylinderGeometry(0.014, 0.01, 0.006, 32), 0xe7b32f)
const stem = mesh(new T.CylinderGeometry(0.0009, 0.0015, 0.069, 10), 0x448542)
const root = new T.Vector3(0.109, 0, -0.031), axis = new T.Vector3(0, 1, 0)
const socket = makeSurface({ origin: root }).sample(0, 0, 0)
const motions = {
  dragonfly: makeDragonfly({ water, length: 0.21, width: 0.068, clearance: 0.046, period: 3.8 }),
  bumblebee: makeBumblebee({ model: models.get('bumblebee'), flower: () => socket, home: socket }),
  'ground-beetle': makeGroundBeetle({ ground }),
}
const keys = Object.keys(motions), view = makeInsectView()
const batches = keys.map(key => makeInsectGroup(scene, models.get(key), 1))
for (const batch of batches) for (const p of batch.parts) p.mesh.castShadow = !p.side
const wind = new T.Vector3(0.7, 0, 0), aim = new T.Vector3()
const pause = document.querySelector('#pause'), lens = document.querySelector('#view')
let t = 3, previous = 0, request = 0, running = !matchMedia('(prefers-reduced-motion: reduce)').matches, focus = -1
pause.textContent = running ? 'Pause' : 'Play'
function render() {
  // Both the rendered pedestal and the six feet use the same local plane.
  socket.up.set(0.10 * Math.sin(t * 3.1), 1, 0.055 * Math.cos(t * 2.2)).normalize()
  socket.position.copy(root).addScaledVector(socket.up, 0.072)
  stem.position.copy(root).addScaledVector(socket.up, 0.0345)
  bloom.position.copy(root).addScaledVector(socket.up, 0.069)
  stem.quaternion.setFromUnitVectors(axis, socket.up)
  bloom.quaternion.copy(stem.quaternion)
  const poses = keys.map(key => motions[key]({ seconds: t, wind }))
  if (focus < 0) aim.set(0, 0.02, -0.073)
  else aim.copy(poses[focus].position)
  const distance = focus < 0 ? 0.78 : models.get(keys[focus]).span * 3
  camera.position.set(0.4, focus < 0 ? 0.98 : 0.53, 1).setLength(distance / Math.min(1, camera.aspect)).add(aim)
  camera.lookAt(aim)
  view.update(camera)
  let visible = 0
  for (const [i, batch] of batches.entries()) {
    batch.reset(view)
    if (focus === -1 || focus === i) batch.place(poses[i])
    visible += batch.finish().visible
  }
  renderer.render(scene, camera)
  document.querySelector('output').value = visible + ' visible · ' + renderer.info.render.calls + ' draws'
}
function tick(now) {
  request = 0
  if (!running || document.hidden) return
  if (!previous || now - previous >= 1000 / 60 - 0.4) {
    if (previous) t += Math.min(0.08, (now - previous) / 1000)
    previous = now
    render()
  }
  request = requestAnimationFrame(tick)
}
function schedule() {
  if (request) cancelAnimationFrame(request)
  previous = 0
  if (running && !document.hidden) request = requestAnimationFrame(tick)
}
function resize() {
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  render()
}
pause.onclick = () => { running = !running; pause.textContent = running ? 'Pause' : 'Play'; schedule() }
lens.onclick = () => {
  focus = focus === 2 ? -1 : focus + 1
  lens.textContent = ['Overview', 'Dragonfly', 'Bumblebee', 'Ground beetle'][focus + 1]
  render()
}
document.addEventListener('visibilitychange', schedule)
window.addEventListener('resize', resize)
window.addEventListener('pagehide', e => {
  if (e.persisted) return
  cancelAnimationFrame(request)
  for (const batch of batches) batch.dispose()
  for (const mesh of [pond, stem, bloom, soil]) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  disposeInsectLibrary(models)
  sun.shadow.dispose()
  renderer.dispose()
})
resize()
schedule()
