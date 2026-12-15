import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Group, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { insectLibrary, makeInsectView, makeInsectGroup, makeSurface, makeDragonfly,
  makeGroundBeetle, makeBumblebee, disposeInsectLibrary, makeWhirligig, makeCaddisfly,
  makeHoverfly, makeHawkMoth, makeDamselfly } from '../src/index.js'

const file = name => readFile(new URL('../assets/' + name, import.meta.url))
const manifest = JSON.parse(await file('insects.json'))
const hash = data => createHash('sha256').update(data).digest('hex')
async function load(entry) {
  const data = await file(entry.file)
  assert.equal(hash(data), entry.sha256)
  assert.equal(data.byteLength, entry.bytes)
  return new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
}
const near = await load(manifest), far = await load(manifest.distant)
const models = insectLibrary(near, far)
const y = new Vector3(0, 1, 0), x = new Vector3(1, 0, 0), zero = new Vector3()
const close = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b)

test('pinned model pair, eight scenes, scale, MIT notice and licence owner', async () => {
  assert.equal(hash(await file(manifest.notice)), '50bf1fd37dd107e16709f096328c3930bc4abbf500145b4a6b3139736d9e5678')
  for (const gltf of [near, far]) {
    assert.equal(gltf.asset.extras.license, String(await file(manifest.notice)))
    assert.equal(gltf.asset.extras.revision, manifest.revision)
  }
  assert.equal(models.size, 8)
  for (const data of manifest.report) {
    const m = models.get(data.key)
    assert.equal(m.parts.reduce((n, p) => n + p.triangles, 0), data.triangles)
    assert.equal(m.distant.parts.reduce((n, p) => n + p.triangles, 0), data.fieldTriangles)
    assert.equal(m.span, m.distant.span)
    for (const p of m.parts) if (p.side) {
      const opposite = m.parts.find(q => q.role === p.role && q.side === -p.side)
      close(p.pivot.z, -opposite.pivot.z)
      assert.ok(Math.abs(p.pivot.z) > 0)
    }
  }
  assert.throws(() => insectLibrary({ scenes: [near.scenes[0], near.scenes[0]] }), /duplicate/)
  assert.throws(() => insectLibrary(near, { scenes: far.scenes.slice(1) }), /mismatch/)
})

test('tripods hold the same chart point on uneven moving ground, including an antipodal patch', () => {
  const m = new Matrix4(), tip = new Vector3(), a = new Vector3()
  for (const up of [y, new Vector3(0, -1, 0), x, new Vector3(-2, 1, 3).normalize()]) {
    const radius = up === y ? Infinity : 0.9
    const ground = makeSurface({ radius, up, origin: up.clone().multiplyScalar(0.9),
      height: (u, v, t) => 0.0007 * Math.sin(119 * u + 67 * v) + 0.00033 * Math.cos(108 * v + t) })
    const walk = makeGroundBeetle({ ground })
    const group = makeInsectGroup(new Group(), models.get('ground-beetle'), 1)
    const previous = Array(6).fill(null), counts = new Set()
    for (let j = 0; j <= 420; j++) {
      const t = j / 60, pose = walk({ seconds: t })
      const planted = pose.feet.filter(f => f.planted)
      counts.add(planted.length)
      assert.ok(planted.length >= 3)
      group.reset()
      group.place(pose)
      assert.equal(group.finish().calls, 2)
      const legs = group.parts.find(p => p.dynamicLegs && !p.coarse).mesh
      assert.equal(legs.count, 18)
      for (const [i, f] of pose.feet.entries()) {
        ground.point(f.uv.x, f.uv.y, t, a)
        close(a.distanceTo(f.position), f.lift)
        if (f.planted && previous[i]) close(f.uv.distanceTo(previous[i]), 0, 1e-12)
        previous[i] = f.planted ? f.uv.clone() : null
        legs.getMatrixAt(i * 3 + 2, m)
        assert.ok(m.determinant() > 0)
        close(tip.set(0, 1, 0).applyMatrix4(m).distanceTo(f.position), 0, 0.00000012)
      }
    }
    assert.deepEqual([...counts].sort(), [3, 6])
    group.dispose()
  }
})

test('windborne flower contact, rest, harvest, recovery and replay', () => {
  const model = models.get('bumblebee'), group = makeInsectGroup(new Group(), model, 1)
  const home = makeSurface().sample(0, 0, 0)
  const site = makeSurface({ up: new Vector3(0.1, 1, -0.3), forward: new Vector3(0, 0, 1) })
  let present = true
  const flower = ({ seconds: t }) => present ? site.sample(0.013 * Math.sin(2 * t), 0.022 * Math.cos(t), t) : null
  const visit = makeBumblebee({ model, home, flower })
  let last
  const local = new Matrix4(), wing = new Matrix4()
  for (let j = 180; j <= 300; j++) {
    const frame = { seconds: j / 60, wind: x }
    const pose = visit(frame)
    assert.ok(pose.landed)
    assert.equal(pose.flight, 0)
    group.reset()
    group.place(pose)
    group.finish()
    group.parts[0].mesh.getMatrixAt(0, local)
    close(new Vector3(0.001924, model.foot, 0).applyMatrix4(local).distanceTo(flower(frame).position), 0, 3e-8)
    const target = flower(frame)
    for (let i = 0; i < 6; i++) {
      const contact = new Vector3().fromArray(model.anchors['foot' + i])
      assert.deepEqual(contact.toArray(), model.distant.anchors['foot' + i])
      const delta = contact.applyMatrix4(local).sub(target.position)
      close(delta.dot(target.up), 0, 3e-8)
      assert.ok(delta.length() < 0.0062)
    }
    group.parts[1].mesh.getMatrixAt(0, wing)
    const matrix = wing.premultiply(local.invert())
    if (last) for (let k = 0; k < 16; k++) close(last.elements[k], matrix.elements[k])
    last = matrix.clone()
  }
  const before = visit({ seconds: 5 }).position.clone()
  present = false
  close(visit({ seconds: 5 }).position.distanceTo(before), 0)
  const escaped = visit({ seconds: 5.6 })
  assert.equal(escaped.landed, false)
  assert.equal(escaped.flight, 1)
  assert.ok(escaped.position.distanceTo(before) > 0.04)
  const previous = escaped.position.clone()
  present = true
  close(visit({ seconds: 5.6 }).position.distanceTo(previous), 0)
  close(visit({ seconds: 5 }).position.distanceTo(before), 0)
  group.dispose()
})

test('30, 60 and 120 Hz match at common timestamps and keep independent wing roots', () => {
  for (const key of ['dragonfly', 'bumblebee', 'hoverfly', 'hawk-moth', 'damselfly', 'caddisfly']) {
    const model = models.get(key), water = makeSurface({ up: new Vector3(0, 0, -1), radius: 2 })
    const home = water.sample(0, 0, 0)
    const baseline = [], states = new Set(), m = new Matrix4(), inverse = new Matrix4(), pos = new Vector3()
    for (const hz of [30, 60, 120]) {
      const maker = { dragonfly: makeDragonfly, bumblebee: makeBumblebee, hoverfly: makeHoverfly,
        'hawk-moth': makeHawkMoth, damselfly: makeDamselfly, caddisfly: makeCaddisfly }[key]
      const motion = maker({ water, model, home, flower: () => home, perch: () => home })
      const group = makeInsectGroup(new Group(), model, 1)
      for (let j = 0; j <= hz * 8; j++) {
        const pose = motion({ seconds: j / hz, wind: x })
        states.add(pose.state)
        group.reset()
        group.place(pose)
        group.finish()
        group.parts[0].mesh.getMatrixAt(0, inverse)
        inverse.invert()
        const output = []
        for (const p of group.parts) {
          if (!p.mesh.count) continue
          p.mesh.getMatrixAt(0, m)
          close(m.determinant(), 1, 3e-6)
          output.push(...m.elements)
          if (p.side) close(pos.setFromMatrixPosition(m.premultiply(inverse)).distanceTo(p.pivot), 0, 1e-7)
        }
        if (hz === 30) baseline.push(output)
        else if (j % (hz / 30) === 0) assert.deepEqual(output, baseline[j / (hz / 30)])
      }
      group.dispose()
    }
    const expected = { dragonfly: ['glide', 'turn', 'patrol'], bumblebee: ['landed', 'takeoff', 'approach'],
      hoverfly: ['approach', 'hover'], 'hawk-moth': ['approach', 'feeding'],
      damselfly: ['excursion', 'folded'], caddisfly: ['excursion', 'roof'] }
    assert.deepEqual([...states].sort(), expected[key].sort())
  }
})

test('frustum, distance, true planet occlusion, zero draws and constant physical size', () => {
  const camera = new PerspectiveCamera(55, 1, 0.001, 100)
  camera.position.set(0, 0, 3)
  const view = makeInsectView({ planet: { center: zero, radius: 1 }, maxDistance: 6 }).update(camera)
  const group = makeInsectGroup(new Group(), models.get('bumblebee'), 1)
  for (const pos of [new Vector3(0, 0, -1), new Vector3(2, 0, 2.9), new Vector3(0, 0, 4), new Vector3(0, 0, -20)]) {
    group.reset(view)
    assert.equal(group.place(pos, y, x, 0, 0), null)
    assert.equal(group.finish().calls, 0)
    assert.ok(!group.root.visible)
  }
  for (const [z, level] of [[2.93, 'near'], [1, 'far']]) {
    group.reset(view)
    group.place(new Vector3(0, 0, z), y, y, 0, 0)
    assert.throws(() => group.place(new Vector3(0, 0, z), y, x, 0), /capacity/)
    const stats = group.finish()
    assert.equal(stats[level], 1)
    for (const p of group.parts) if (p.mesh.count) {
      const m = new Matrix4()
      p.mesh.getMatrixAt(0, m)
      close(m.determinant(), 1, 1e-6)
    }
  }
  group.reset(view)
  assert.equal(group.finish().visible, 0)
  group.dispose()
})

test('batch count, local origins, resource ownership and finite transforms', async () => {
  const pool = insectLibrary(await load(manifest))
  const model = pool.get('dragonfly'), parent = new Group(), pos = new Vector3(21944, 5005, -12)
  parent.position.copy(pos)
  parent.rotateY(0.3)
  const shared = model.parts[0].geo
  let released = 0
  shared.addEventListener('dispose', () => released++)
  const group = makeInsectGroup(parent, model, 64)
  group.reset()
  for (let i = 0; i < 64; i++) group.place(pos, y, x, 0.023, i)
  assert.equal(group.finish().calls, 5)
  const matrix = new Matrix4()
  group.parts[0].mesh.getMatrixAt(0, matrix)
  close(new Vector3().setFromMatrixPosition(matrix).length(), 0)
  group.reset()
  assert.throws(() => group.place(pos, zero, x, 0), /normal/)
  group.dispose()
  group.dispose()
  assert.equal(parent.children.length, 0)
  assert.equal(released, 0)
  disposeInsectLibrary(pool)
  assert.equal(released, 1)
})

test('nectar visitors keep a moving target, escape continuously and resume after harvest', () => {
  const ground = makeSurface({ radius: 2, up: new Vector3(-2, -3, 5), forward: new Vector3(3, 4, 1) })
  const home = ground.sample(0, 0, 0)
  let present = true
  const flower = ({ seconds: t }) => present ? ground.sample(Math.sin(2.8 * t) * 0.021, 0.028, t) : null
  const body = new Matrix4(), tip = new Vector3(), diff = new Vector3()
  for (const [key, maker] of [['hawk-moth', makeHawkMoth], ['hoverfly', makeHoverfly], ['bumblebee', makeBumblebee]]) {
    const model = models.get(key), group = makeInsectGroup(new Group(), model, 1)
    const visit = maker({ model, home, flower })
    const sample = t => {
      const pose = visit({ seconds: t, wind: x })
      group.reset()
      group.place(pose)
      group.finish()
      group.parts.find(p => p.part === 'body').mesh.getMatrixAt(0, body)
      return pose
    }
    const motion = []
    for (let j = 145; j <= 259; j++) {
      const seconds = j / 60, pose = sample(seconds), site = flower({ seconds })
      if (key === 'hawk-moth') {
        tip.fromArray(model.anchors.proboscis).applyMatrix4(body)
        close(tip.distanceTo(site.position), 0, 5e-8)
        assert.ok(diff.setFromMatrixPosition(body).distanceTo(tip) > 0.015)
        assert.equal(pose.state, 'feeding')
      } else if (key === 'hoverfly') {
        diff.subVectors(pose.position, site.position)
        motion.push(diff.dot(site.across))
        close(diff.dot(site.up), 0.023, 0.00081)
      }
    }
    if (key === 'hoverfly') assert.ok(Math.max(...motion) - Math.min(...motion) > 0.018)
    for (const t of [4.34, 8.53]) {
      sample(t)
      const before = body.clone()
      present = false
      assert.equal(sample(t).state, 'escape')
      for (let k = 0; k < 16; k++) close(body.elements[k], before.elements[k], 1e-6)
      const away = sample(t + 0.9).position.clone()
      present = true
      close(sample(t + 0.9).position.distanceTo(away), 0)
      if (key === 'bumblebee') {
        assert.equal(sample(t + 1.94).flight, 1)
        if (t > 8) assert.equal(sample(t + 2.45).flight, 0)
      }
    }
    group.dispose()
  }
})

test('a moving water chart passes between the two eye centres on both sides', () => {
  const model = models.get('whirligig-beetle'), group = makeInsectGroup(new Group(), model, 1)
  const water = makeSurface({ radius: 1.06, up: new Vector3(-2, -7, 3),
    height: (x, z, t) => 0.0016 * Math.sin(28 * x + 36 * z - 7 * t) })
  const skim = makeWhirligig({ model, water }), matrix = new Matrix4()
  for (let i = 0; i <= 390; i++) {
    const pose = skim({ seconds: i / 120 })
    group.reset()
    group.place(pose)
    group.finish()
    group.parts[0].mesh.getMatrixAt(0, matrix)
    for (const side of [-1, 1]) for (const name of ['upperEye', 'lowerEye']) {
      const eye = new Vector3().fromArray(model.anchors[name])
      eye.z *= side
      const delta = eye.applyMatrix4(matrix).sub(pose.position).dot(pose.up)
      close(delta, name === 'upperEye' ? 0.00062295 : -0.00062295, 1e-7)
    }
  }
  group.dispose()
})

test('missing perch releases the whole batch and reappears at the living socket', () => {
  const home = makeSurface({ up: new Vector3(0, -1, 0) }).sample(0, 0, 0)
  for (const [key, maker] of [['damselfly', makeDamselfly], ['caddisfly', makeCaddisfly]]) {
    const model = models.get(key), group = makeInsectGroup(new Group(), model, 1)
    let target = home
    const fly = maker({ model, perch: () => target })
    for (const present of [true, false, true]) {
      target = present ? home : null
      const pose = fly({ seconds: 5.3 })
      group.reset()
      group.place(pose)
      const stats = group.finish()
      assert.equal(stats.visible, Number(present))
      if (present) {
        assert.ok(pose.landed)
        close(pose.flight, 0)
        close(pose.position.distanceTo(home.position), 0)
      } else assert.equal(stats.calls, 0)
    }
    group.dispose()
  }
})

test('near and distant instances share scale, phase and pivots across a lens change', () => {
  const model = models.get('dragonfly'), group = makeInsectGroup(new Group(), model, 2)
  const camera = new PerspectiveCamera(38, 1.3, 0.001, 50)
  const view = makeInsectView().update(camera)
  const near = new Vector3(0, 0, -0.31), far = new Vector3(0, 0, -2.0)
  group.reset(view)
  for (const p of [near, far]) group.place(p, y, x, 0.478)
  assert.equal(group.finish().calls, 10)
  const a = new Matrix4(), b = new Matrix4()
  for (const lhs of group.parts.filter(p => !p.coarse)) {
    lhs.mesh.getMatrixAt(0, a)
    group.parts.find(p => p.coarse && p.part === lhs.part).mesh.getMatrixAt(0, b)
    a.elements[14] -= near.z
    b.elements[14] -= far.z
    for (let k = 0; k < 16; k++) close(a.elements[k], b.elements[k], 1.5e-7)
  }
  assert.throws(() => group.place(far, y, x, 0), /reset/)
  group.root.scale.z = -1
  assert.throws(() => group.reset(), /Mirrored/)
  group.dispose()
})
