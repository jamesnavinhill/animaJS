import * as T from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import pin from './builders.json' with { type: 'json' }
import { builderKeys, loadBuilder } from './builders.mjs'
import { insectPacks, insectSpecies, packFiles, centralEuropeanKeys } from '../src/species.js'
import { insectLibrary, disposeInsectLibrary } from '../src/catalog.js'
import { fitContact } from './anatomy.mjs'
import { buildTemperate } from './temperate.mjs'

await MeshoptSimplifier.ready
const notice = await readFile('assets/credits/InsectWorld.txt', 'utf8')
const ownLicense = await readFile('LICENSE', 'utf8')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
assert.equal(sha(notice), pin.notice)
if (!globalThis.FileReader) globalThis.FileReader = class {
  async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend() }
}
const unit = 0.01 // the author's geometry unit is a centimetre
const vector = v => v.toArray().map(n => +n.toFixed(9))
const flyers = new Set(['flutter', 'silk', 'forage', 'lace', 'drift', 'search', 'patrol', 'dart', 'sally'])
const walkers = new Set(['walk', 'trail', 'scurry', 'stalk', 'leaf', 'leap', 'jump', 'spring', 'glow', 'skate', 'sway','roost'])
const metal = new Set(['jewel-beetle', 'flower-chafer', 'shining-chafer', 'tiger-beetle', 'diving-beetle', 'water-scavenger','rose-chafer'])
const materials = new Map()
function material(kind) {
  if (!materials.has(kind)) {
    const glass = kind === 'membrane'
    materials.set(kind, new T.MeshStandardMaterial({
      name: kind, vertexColors: true, side: kind==='scales'?T.FrontSide:T.DoubleSide, transparent: glass, depthWrite: !glass,
      roughness: glass ? 0.31 : kind === 'metal' ? 0.33 : kind === 'shell' ? 0.47 : 0.71,
      metalness: kind === 'metal' ? 0.42 : kind === 'shell' ? 0.08 : 0,
      emissive: kind === 'lantern' ? 0x9eca3c : 0,
    }))
  }
  return materials.get(kind)
}

// Keep disconnected anatomical islands separate through simplification.
// An antenna, ocellus or tarsus cannot disappear into the thorax's budget.
function readIsland(mesh, pivot) {
  const { geometry: g, material: mat, matrixWorld } = mesh
  assert.ok(!mesh.isInstancedMesh && !mat.map && mat.color && g.attributes.normal)
  const { position, normal, color } = g.attributes
  const p = new T.Vector3(), n = new T.Vector3(), tone = new T.Color()
  const transform = new T.Matrix3().getNormalMatrix(matrixWorld)
  const points = [], attrs = [], faces = [], remap = [], byVertex = new Map()
  const bounds = new T.Box3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(matrixWorld).sub(pivot)
    n.fromBufferAttribute(normal, i).applyMatrix3(transform).normalize()
    const label = [p.x, p.y, p.z].map(v => Math.round(v * 1e6)).join('/')
    let j = byVertex.get(label)
    if (j === undefined) {
      j = points.length / 3
      byVertex.set(label, j)
      bounds.expandByPoint(p)
      if (color && mat.vertexColors) tone.fromBufferAttribute(color, i).multiply(mat.color)
      else tone.copy(mat.color)
      points.push(p.x, p.y, p.z)
      attrs.push(n.x, n.y, n.z, tone.r, tone.g, tone.b, mat.opacity)
    } else {
      const o = 7 * j
      if (attrs[o] * n.x + attrs[o + 1] * n.y + attrs[o + 2] * n.z > 0) {
        attrs[o] += n.x
        attrs[o + 1] += n.y
        attrs[o + 2] += n.z
      }
    }
    remap.push(j)
  }
  const at = i => remap[g.index ? g.index.getX(i) : i]
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  let sign = 0
  for (let k = 0; k < (g.index?.count ?? position.count); k += 3) {
    const x = at(k), y = at(k + 1), z = at(k + 2)
    if (x === y || y === z || z === x) continue
    a.fromArray(points, 3 * x)
    b.fromArray(points, 3 * y).sub(a)
    c.fromArray(points, 3 * z).sub(a)
    sign += b.cross(c).dot(n.fromArray(attrs, 7 * x))
    faces.push(x, y, z)
  }
  if (sign < 0) for (let i = 1; i < faces.length; i += 3) [faces[i], faces[i + 1]] = [faces[i + 1], faces[i]]
  for (let i = 0; i < attrs.length; i += 7) {
    n.fromArray(attrs, i).normalize()
    if (n.lengthSq() < 0.5) n.set(0, 1, 0)
    n.toArray(attrs, i)
  }
  return {
    p: new Float32Array(points), a: new Float32Array(attrs), f: new Uint32Array(faces),
    extent: bounds.getSize(a), name: mesh.name, opacity: mat.opacity,
  }
}

function simplify(part, span, low, regional) {
  const slots = new Map(), pos = [], normals = [], colors = [], indices = []
  const glass = part.kind === 'membrane', wing = !!part.meta.side
  const point = new T.Vector3()
  for (const island of part.islands) {
    const { p, a, f, extent } = island
    if (!f.length) continue
    const ratio = extent.length() / span
    const flat = island.opacity < 0.99
    const detail = /vein|hair|speck|bristle|fur|fine|fuzz/i.test(island.name)
    if (low && ((ratio < 0.048 && !flat) || detail || (wing && glass && !flat && ratio < 0.34))) continue
    const small = ratio < 0.085, main = ratio > 0.34
    const min = low ? (main ? 48 : small ? 6 : regional ? 12 : 16) : (main ? 160 : small ? 12 : 32)
    const ventral = island.name === 'ventral-scales'
    const blue=island.name==='blue-underside'||island.name==='blue-upper'
    const patterned = blue || ventral || island.name === 'patterned-scales'
    const spotted = island.name === 'seven-spots'
    const painted = spotted || island.name === 'painted-shell'
    const target = island.name==='fine-fur'?f.length : spotted?3*(low?152:1290) :
      blue ? 3*(island.name==='blue-underside'?(low?112:3240):(low?74:798)) :
      patterned ? 3 * (ventral ? (low?64:912) : (low?120:1920)) : painted ? 3 * (low ? 118 : 586) :
      Math.min(f.length, Math.max(min, Math.ceil(f.length * (low ? (regional?0.013:0.020) : 0.080))) * 3)
    const locks = new Uint8Array(p.length / 3)
    for (let axis = 0; axis < 3; axis++) {
      let l = 0, h = 0
      for (let i = 1; i < locks.length; i++) {
        if (p[3 * i + axis] < p[3 * l + axis]) l = i
        if (p[3 * i + axis] > p[3 * h + axis]) h = i
      }
      locks[l] = locks[h] = 1
    }
    const weight = patterned || painted ? (low ? 0.24 : 0.45) : low ? 0.13 : 0.035
    const [reduced] = target < f.length ? MeshoptSimplifier.simplifyWithAttributes(
      f, p, 3, a, 7, [0.006, 0.006, 0.006, weight, weight, weight, 0.03],
      locks, target, patterned || painted ? 0.42 : low ? (regional?0.35:0.15) : 0.054, ['Permissive']) : [f]
    const faces = reduced.length ? reduced : f
    slots.clear()
    for (const i of faces) {
      if (!slots.has(i)) {
        slots.set(i, pos.length / 3)
        point.fromArray(p, 3 * i).multiplyScalar(unit)
        pos.push(point.x, point.y, point.z)
        const u = 7 * i
        normals.push(a[u], a[u + 1], a[u + 2])
        for (let j = 0; j < (glass ? 4 : 3); j++) {
          colors.push(Math.round(65535 * T.MathUtils.clamp(a[u + 3 + j], 0, 1)))
        }
      }
      indices.push(slots.get(i))
    }
  }
  if (!indices.length && low) return simplify(part, span, false, regional)
  assert.ok(indices.length && pos.every(Number.isFinite) && normals.every(Number.isFinite), part.name)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setAttribute('color', new T.Uint16BufferAttribute(colors, glass ? 4 : 3, true))
  geo.setIndex(indices)
  geo.computeBoundingBox()
  return geo
}

function reflect(geometry) {
  const g = geometry.clone()
  for (const attr of [g.attributes.position, g.attributes.normal]) {
    for (let i = 0; i < attr.count; i++) attr.setZ(i, -attr.getZ(i))
  }
  const a = g.index.array
  for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]]
  g.computeBoundingBox()
  return g
}

const position = o => o.getWorldPosition(new T.Vector3())
function extract(key, model, stance) {
  const { group, rig = {}, anchors } = model
  const { motion } = insectSpecies[key]
  const full = new T.Box3().setFromObject(group, true)
  const origin = full.getCenter(new T.Vector3())
  origin.z = group.position.z
  // Original right-wing meshes are mirrored below, after measuring the body.
  const span = Math.max(...full.getSize(new T.Vector3()).toArray(),
    model.support ? 2 * Math.max(full.max.z - origin.z, origin.z - full.min.z) : 0)
  const local = p => p.clone().sub(origin).multiplyScalar(unit)
  const marks = Object.fromEntries(Object.entries(anchors).map(([k, v]) => [k, vector(local(v))]))
  const parts = [], pivots = new Map(), wings = []
  const skin = metal.has(key) ? 'metal' : /beetle|chafer|ladybird|cockroach|ant|weevil|earwig/.test(key) ? 'shell' : 'cuticle'
  const part = (name, pivot = origin, kind = skin, meta = {}) => {
    const entry = { name, pivot, kind, meta, meshes: [] }
    parts.push(entry)
    return entry
  }
  const body = part('body')
  let clear
  const glass = () => (clear ??= part('veil', origin, 'membrane'))
  if (flyers.has(motion)) {
    let order = 0
    for (const wing of rig.wings ?? []) {
      if (wing.side < 0) { pivots.set(wing.pivot, null); continue }
      const role = wing.role ?? (order > 0 ? 'hind' : 'fore')
      const entry = part(role + 'R', position(wing.pivot), insectSpecies[key].pack==='butterflies'?'scales':'cuticle', { side: 1, role })
      pivots.set(wing.pivot, entry)
      wings.push(entry)
      order++
    }
  }
  const feet = [], joints = []
  const regional = centralEuropeanKeys.includes(key)
  if (stance?.feet && stance.hips && (walkers.has(motion) || motion === 'dive')) {
    for (const [i, leg] of (rig.legs || []).entries()) {
      if (!stance.feet[i] || !stance.hips[i]) continue
      const limb = feet.length
      feet.push(vector(local(stance.feet[i])))
      if (regional) {
        const [radius,color] = leg.radius ? [leg.radius,leg.color] :
          key === 'ladybird' ? [0.016,0x211c14] : key === 'cockroach' ? [0.021,0x82421e] : [0.023,0x512916]
        const hip = stance.hips[i]
        const row = stance.hips.filter(h => h.z * hip.z > 0 && h.x > hip.x).length
        joints.push({knee:vector(local(leg.knee ?? position(leg.tibia))),
          ankle:vector(local(leg.ankle ?? position(leg.tarsus))),row,
          radius:radius*unit,color,girth:leg.girth||1})
      }
      const entry = part('leg' + limb, stance.hips[i], skin, { limb })
      pivots.set(leg.coxa, entry)
    }
  }
  if (motion === 'dive' && key === 'diving-beetle') {
    const pair = group.getObjectByName('hindleg-rig')
    if (pair) for (const [i, side] of pair.children.entries()) {
      const pivot = position(side)
      pivots.set(side, part('paddle' + i, pivot, skin, { paddle: i ? -1 : 1 }))
    }
  }
  let lantern
  if (motion === 'glow') lantern = part('lantern', anchors.lantern, 'lantern')
  group.traverse(o => {
    if (!o.isMesh) return
    if (key === 'water-strider' && o.name === 'hydrophobic-hair') return
    let node = o
    while (node && !pivots.has(node)) node = node.parent
    const destination = node ? pivots.get(node) : lantern && o.name === 'lantern' ? lantern :
      o.material.opacity < 0.88 ? glass() : body
    if (destination) destination.meshes.push(o)
  })
  const footPoints = stance?.feet?.filter(Boolean) || []
  if (footPoints.length) {
    const contact = new T.Vector3()
    for (const p of footPoints) contact.add(p)
    contact.multiplyScalar(1 / footPoints.length)
    if (stance.plane != null) contact.y = stance.plane
    marks.landing = vector(local(contact))
    if (regional && flyers.has(motion)) {
      for (const [i,point] of footPoints.entries()) marks['foot'+i]=vector(local(point))
      if (key==='honeybee') marks.mouth=vector(local(new T.Vector3(0.556,-0.048,0).add(group.position)))
      if (marks.mouth) marks.proboscis=[marks.mouth[0],marks.landing[1],marks.mouth[2]]
    }
  }
  for (const e of parts) {
    if (!e.meshes.length) throw Error(key + ' missing ' + e.name)
    if (e.meta.side && e.meshes.some(m => m.material.opacity < 0.95)) e.kind = 'membrane'
    e.islands = e.meshes.map(m => readIsland(m, e.pivot))
    if (e === body && motion === 'leap' && stance?.lower < stance.plane) {
      // The display pose leaves the long rear tibiae hanging below the
      // standing surface. Fold the low end in while retaining the femora.
      const start = stance.plane + 0.13 * span
      const factor = (start - stance.plane) / (start - stance.lower)
      for (const { p } of e.islands) for (let i = 1; i < p.length; i += 3) {
        const y = p[i] + origin.y
        if (y < start) p[i] = start + (y - start) * factor - origin.y
      }
    }
  }
  const near = new T.Scene(), far = new T.Scene()
  near.name = far.name = key
  for (const e of parts) for (const [lod, scene] of [near, far].entries()) {
    const geometry = simplify(e, span, !!lod, regional)
    for (const mirror of e.meta.side ? [false, true] : [false]) {
      const mesh = new T.Mesh(mirror ? reflect(geometry) : geometry, material(e.kind))
      const name = mirror ? e.meta.role + 'L' : e.name
      mesh.name = key + '-' + name
      mesh.userData = { part: name, ...e.meta }
      mesh.position.copy(local(e.pivot))
      if (mirror) {
        mesh.position.z *= -1
        mesh.userData.side = -1
      }
      scene.add(mesh)
    }
  }
  const solids = near.children.filter(m => !m.userData.side)
  const floor = Math.min(...solids.map(m => m.position.y + m.geometry.boundingBox.min.y))
  const foot = marks.landing?.[1] ?? floor
  const focus = new T.Box3()
  for (const m of solids) focus.union(m.geometry.boundingBox.clone().translate(m.position))
  const fit = Math.max(span * unit, ...wings.map(w => {
    const geo = near.children.find(m => m.userData.part === w.name).geometry
    const size = geo.boundingBox.getSize(new T.Vector3())
    return Math.max(size.x, size.y, size.z) * 2.1
  }))
  const data = { key, span: span * unit, foot, head: focus.max.x, anchors: marks,
    focus: vector(focus.getCenter(new T.Vector3())), fit, feet, motion }
  if (joints.length) {
    assert.equal(joints.length,6)
    data.joints=joints
  }
  near.userData = data
  far.userData = { ...data, lod: 1 }
  return [near, far]
}

async function encode(scenes, name, original) {
  const exporter = new GLTFExporter()
  exporter.register(writer => ({ beforeParse() {
    if (original) {
      writer.json.asset.extras = { source: 'animaJS original procedural geometry', license: ownLicense }
    } else {
      writer.json.asset.copyright = 'Insect World (c) 2026 xr843, MIT. See credits/InsectWorld.txt'
      writer.json.asset.extras = { license: notice, revision: pin.revision, source: pin.source }
    }
  } }))
  const glb = await exporter.parseAsync(scenes, { binary: true })
  const loaded = await new GLTFLoader().parseAsync(glb, '')
  if (!original) assert.equal(loaded.asset.extras.license, notice)
  const bytes = new Uint8Array(glb)
  await writeFile('assets/' + name, bytes)
  return [loaded, { file: name, bytes: bytes.length, sha256: sha(bytes) }]
}

const report = { revision: pin.revision, source: pin.source, notice: 'credits/InsectWorld.txt', packs: {} }
for (const pack of Object.keys(insectPacks)) {
  if (pack === 'core') continue
  const original = pack === 'butterflies' || pack === 'lowlands'
  const keys = Object.keys(insectSpecies).filter(key => insectSpecies[key].pack === pack)
  const near = [], far = []
  for (const key of keys) {
    assert.equal(builderKeys.includes(key), !original)
    const model = original ? buildTemperate(insectSpecies[key]) : await loadBuilder(key)
    const stance = original ? model.support : fitContact(key, model, insectSpecies[key].motion)
    model.group.updateMatrixWorld(true)
    const [n, f] = extract(key, model, stance)
    near.push(n)
    far.push(f)
  }
  const names = packFiles(pack)
  const [a, high] = await encode(near, names.near, original)
  const [b, low] = await encode(far, names.far, original)
  const catalogue = insectLibrary(a, b)
  const entries = [...catalogue.values()].map(m => {
    const count = o => o.parts.reduce((n, p) => n + p.triangles, 0)
    return { key: m.key, span: m.span, near: count(m), far: count(m.distant), parts: m.parts.length }
  })
  assert.equal(entries.length, keys.length)
  report.packs[pack] = { source: original ? 'animaJS' : 'Insect World', near: high, far: low, entries }
  disposeInsectLibrary(catalogue)
  console.log(pack, entries.length, 'near', high.bytes, 'far', low.bytes)
}
assert.equal(Object.values(report.packs).flatMap(p => p.entries).length, 76)
await writeFile('assets/extended.json', JSON.stringify(report, null, 2) + '\n')
