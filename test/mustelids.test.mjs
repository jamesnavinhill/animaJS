import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Quaternion, Vector3 } from 'three'
import { buildMustelid } from '../tools/mustelids.mjs'
import { makeMustelid, mustelidActions } from '../src/mustelids.js'
import { makeSurface } from '../src/frame.js'

const keys = ['badger', 'pine-marten', 'stone-marten', 'polecat', 'stoat', 'least-weasel', 'otter']
const cache = new Map()

function modelFor(key, far = false) {
  const id = key + '/' + far
  if (!cache.has(id)) cache.set(id, { ...buildMustelid(key, far), key })
  return cache.get(id)
}

test('mustelid builders return seven distinct metre-scale weighted rigs within both LOD budgets', () => {
  const nearSpans = new Map()
  for (const key of keys) {
    const near = modelFor(key), far = modelFor(key, true)
    const g = near.geometry, low = far.geometry
    assert.ok(near.span > 0 && near.fit > 0 && near.foot < 0, key)
    assert.equal(near.anchors.skin, 34, key)
    assert.equal(near.anchors.legs.length, 4, key)
    assert.ok(near.anchors.legs.every(row => row.length === 5), key)
    assert.ok(near.anchors.nose.every(Number.isFinite), key)
    assert.ok(g.index.count / 3 <= 42000, key + ' near: ' + g.index.count / 3)
    assert.ok(low.index.count / 3 <= 2000, key + ' far: ' + low.index.count / 3)
    for (const geometry of [g, low]) {
      assert.equal(geometry.attributes._blend.count, geometry.attributes.position.count, key)
      assert.equal(geometry.attributes._bones.count, geometry.attributes.position.count, key)
      assert.ok(geometry.attributes.position.array.every(Number.isFinite), key)
      assert.ok(geometry.attributes.color.array.every(Number.isFinite), key)
      assert.ok(geometry.attributes._bones.array.every(i => i < 34), key)
      const weights = geometry.attributes._blend.array
      for (let i = 0; i < weights.length; i += 4) {
        assert.equal(weights[i] + weights[i + 1] + weights[i + 2] + weights[i + 3], 255, key)
      }
    }
    const bounds = new Box3().setFromBufferAttribute(g.attributes.position)
    assert.ok(!bounds.isEmpty(), key)
    assert.ok(bounds.max.x - bounds.min.x > near.span * 0.88, key + ' length')
    assert.ok(bounds.max.y - bounds.min.y > Math.abs(near.foot) * 1.35, key + ' height')
    nearSpans.set(key, near.span)
  }
  assert.ok(nearSpans.get('otter') > nearSpans.get('pine-marten'), 'otter should read larger than a marten')
  assert.ok(nearSpans.get('least-weasel') < nearSpans.get('stoat'), 'least weasel should read smaller than a stoat')
})

test('badger face and stoat tail keep their field marks through simplification', () => {
  const badger = modelFor('badger').geometry
  const p = badger.attributes.position, c = badger.attributes.color
  let darkStripe = 0, paleFace = 0
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = Math.abs(p.getZ(i))
    if (x < 0.22 || x > 0.37 || y < 0.025 || y > 0.10 || z < 0.014) continue
    const light = (c.getX(i) + c.getY(i) + c.getZ(i)) / 3
    if (light < 0.13) darkStripe++
    if (light > 0.48) paleFace++
  }
  assert.ok(darkStripe > 4, 'both dark eye stripes should survive as visible face color')
  assert.ok(paleFace > 4, 'the silver-white face should remain around the stripes')
  let pawSamples = 0, palePawSamples = 0
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getX(i) - 0.24) > 0.012 || Math.abs(p.getY(i) + 0.228) > 0.012 ||
      Math.abs(Math.abs(p.getZ(i)) - 0.073) > 0.018) continue
    pawSamples++
    const light = (c.getX(i) + c.getY(i) + c.getZ(i)) / 3
    if (light > 0.20) palePawSamples++
  }
  assert.ok(pawSamples > 20, 'the forward badger paws have sampled coat vertices')
  assert.equal(palePawSamples, 0, 'the white face field must not turn the dark forepaws into pale socks')

  const stoat = modelFor('stoat').geometry
  const sp = stoat.attributes.position, sc = stoat.attributes.color
  let blackTip = 0, brownTail = 0
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = Math.abs(sp.getZ(i))
    if (x > -0.16 || x < -0.19 || Math.abs(y + 0.0065) > 0.018 || z > 0.012) continue
    const light = (sc.getX(i) + sc.getY(i) + sc.getZ(i)) / 3
    if (light < 0.10) blackTip++
  }
  assert.ok(blackTip > 0, 'stoat tail has a black distal tip')
  brownTail = 0
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = Math.abs(sp.getZ(i))
    if (x < -0.14 || x > -0.09 || Math.abs(y + 0.0065) > 0.018 || z > 0.012) continue
    const light = (sc.getX(i) + sc.getY(i) + sc.getZ(i)) / 3
    if (light > 0.20) brownTail++
  }
  assert.ok(brownTail > 0, 'the stoat tail remains brown proximal to the tip')
})

test('action samples are repeatable, finite and articulate their own poses', () => {
  assert.deepEqual(mustelidActions,
    ['walk', 'trot', 'run', 'bound', 'forage', 'alert', 'idle', 'rest', 'swim', 'shake'])
  for (const key of keys) {
    const model = modelFor(key)
    const sample = makeMustelid({ model, phase: 0.37 })
    const actions = key === 'otter' ? mustelidActions : mustelidActions.filter(a => a !== 'swim')
    const states = new Set()
    const snapshots = new Map()
    for (const gait of actions) {
      const pose = sample({ seconds: 1.35, gait, strideWeight: 0.83, alarm: 0.25 })
      assert.equal(pose.skin.length, 34, key + '/' + gait)
      assert.ok(pose.skin.every(m => m.elements.every(Number.isFinite) && m.determinant() > 0),
        key + '/' + gait)
      assert.ok(pose.position.toArray().every(Number.isFinite), key + '/' + gait)
      assert.ok(pose.paws.every(p => p.position.toArray().every(Number.isFinite)), key + '/' + gait)
      states.add(pose.state)
      snapshots.set(gait, pose.skin.map(m => m.toArray()))
      const again = sample({ seconds: 1.35, gait, strideWeight: 0.83, alarm: 0.25 })
      assert.deepEqual(again.skin.map(m => m.toArray()), snapshots.get(gait), key + '/' + gait)
    }
    assert.ok(states.size >= (key === 'otter' ? 8 : 7), key + ' has distinct action states')
    const moving = sample({ seconds: 0.7, gait: 'walk' }).skin.map(m => m.toArray())
    const resting = sample({ seconds: 0.7, gait: 'rest' }).skin.map(m => m.toArray())
    assert.ok(moving.some((m, i) => m.some((x, j) => x !== resting[i][j])),
      key + ' walk and rest poses differ')
    if (key === 'otter') {
      const swim = sample({ seconds: 0.7, gait: 'swim' })
      assert.equal(swim.state, 'swimming')
      assert.ok(swim.paws.every(p => !p.planted), 'swimming feet do not claim ground contact')
      const strokeA = sample({ seconds: 0.12, gait: 'swim' }).paws.map(p => p.position.clone())
      const strokeB = sample({ seconds: 0.46, gait: 'swim' }).paws
      assert.ok(strokeA.some((p, i) => p.distanceTo(strokeB[i].position) > 0.025),
        'otter feet sweep through a distinct paddle stroke')
      const elevatedWater = makeSurface({ origin: new Vector3(0, 0.18, 0) })
      const afloat = makeMustelid({ model, ground: makeSurface(), water: elevatedWater })
      const swimmingHeight = afloat({ seconds: 0.4, gait: 'swim' }).position.y
      assert.ok(swimmingHeight > 0.12 && swimmingHeight < 0.18,
        'otter rides low enough to keep most of its body below the supplied water surface')
    }
    const tailA = sample({ seconds: 0.19, gait: 'idle' }).skin[17].toArray()
    const tailB = sample({ seconds: 1.31, gait: 'idle' }).skin[17].toArray()
    assert.ok(tailA.some((x, i) => Math.abs(x - tailB[i]) > 1e-5), key + ' tail moves over time')
  }
})

test('fallback travel follows a broad changing curve and otters swim forward', () => {
  const badger = modelFor('badger')
  const walk = makeMustelid({ model: badger, phase: 0.31 })
  const positions = [], headings = []
  for (let second = 0; second <= 8; second++) {
    const pose = walk({ seconds: second, gait: 'walk' })
    positions.push(new Vector3(pose.position.x, 0, pose.position.z))
    headings.push(Math.atan2(pose.forward.z, pose.forward.x))
  }
  assert.ok(positions[0].distanceTo(positions[8]) > badger.span * 3,
    'the fallback path keeps traveling instead of circling in place')
  const turns = headings.slice(1).map((heading, i) => Math.abs(Math.atan2(
    Math.sin(heading - headings[i]), Math.cos(heading - headings[i]),
  )))
  assert.ok(Math.max(...turns) < 0.16, 'the fallback heading changes smoothly')
  assert.ok(Math.abs(headings[8] - headings[0]) > 0.14,
    'the fallback route changes its curvature over time')

  const otter = modelFor('otter')
  const swim = makeMustelid({ model: otter, phase: 0.31 })
  const start = swim({ seconds: 0, gait: 'swim' }).position.clone()
  const later = swim({ seconds: 1, gait: 'swim' })
  assert.equal(later.state, 'swimming')
  assert.ok(Math.hypot(later.position.x - start.x,
    later.position.z - start.z) > otter.span * 0.55,
  'the standalone swim route makes clear forward progress')
})

test('gait changes blend from the previous pose without losing step phase', () => {
  const sample = makeMustelid({ model: modelFor('pine-marten'), phase: 0.23 })
  const walking = sample({ seconds: 0.4, gait: 'walk' }).skin.map(m => m.toArray())
  const transitionStart = sample({ seconds: 0.42, gait: 'trot' }).skin.map(m => m.toArray())
  const initialDelta = Math.max(...transitionStart.flatMap((m, i) =>
    m.map((value, j) => Math.abs(value - walking[i][j]))))
  assert.ok(initialDelta < 1e-12,
    'the first frame of a new gait starts from the previous pose')
  const transition = sample({ seconds: 0.46, gait: 'trot' }).skin.map(m => m.toArray())
  const largestStep = Math.max(...transition.flatMap((m, i) =>
    m.map((value, j) => Math.abs(value - transitionStart[i][j]))))
  assert.ok(largestStep < 0.12, 'the gait transition moves the joints gradually')
  const settled = sample({ seconds: 0.9, gait: 'trot' }).skin.map(m => m.toArray())
  assert.ok(settled.some((m, i) => m.some((value, j) => value !== walking[i][j])),
    'the new gait reaches its own pose')
})

test('default walk poses remain identical when sought at different sample rates', () => {
  const model = modelFor('badger')
  const second = 1.23
  const snapshot = sample => {
    const pose = sample({ seconds: second, gait: 'walk' })
    return {
      skin: pose.skin.map(matrix => matrix.toArray()),
      position: pose.position.toArray(),
      paws: pose.paws.map(paw => [paw.position.toArray(), paw.planted]),
    }
  }
  const expected = snapshot(makeMustelid({ model, phase: 0.31 }))
  for (const hz of [30, 60, 120]) {
    const sample = makeMustelid({ model, phase: 0.31 })
    for (let i = 0; i <= second * hz; i++) sample({ seconds: i / hz, gait: 'walk' })
    assert.deepEqual(snapshot(sample), expected, hz + ' Hz forward sampling')
    sample({ seconds: 0.17, gait: 'walk' })
    assert.deepEqual(snapshot(sample), expected, hz + ' Hz after seeking backward')
  }
})

test('gait changes blend while a continuous actor path advances', () => {
  const model = modelFor('badger')
  const path = (t, out) => out.set(
    model.span * (0.32 * t + 0.05 * Math.sin(0.3 * t)),
    model.span * (0.10 * t + 0.03 * Math.sin(0.25 * t)),
  )
  const sample = makeMustelid({ model, path, phase: 0.31 })
  const before = sample({ seconds: 0.40, gait: 'walk' }).position.clone()
  const after = sample({ seconds: 0.42, gait: 'run' }).position.clone()
  const planarStep = Math.hypot(after.x - before.x, after.z - before.z)
  assert.ok(planarStep < model.span * 0.02,
    'a host-supplied path advances continuously during a gait transition')
  assert.ok(planarStep > model.span * 0.005,
    'the actor path keeps moving while the new gait settles')
})

test('host cycle phase overrides local timing and stride seconds place contacts on its path', () => {
  const model = modelFor('badger')
  const path = (t, out) => out.set(
    model.span * (0.58 * t + 0.07 * Math.sin(0.35 * t)),
    model.span * (0.11 * t + 0.05 * Math.sin(0.3 * t)),
  )
  const frame = { seconds: 0.4, gait: 'walk', strideWeight: 0.9, stridePhase: 0.98 }
  const slowCycle = makeMustelid({ model, path, phase: 0.13 })({ ...frame, strideSeconds: 0.5 })
  const fastCycle = makeMustelid({ model, path, phase: 2.4 })({ ...frame, strideSeconds: 0.1 })
  assert.equal(slowCycle.paws[0].planted, false)
  assert.equal(fastCycle.paws[0].planted, false)
  assert.ok(slowCycle.paws[0].position.distanceTo(fastCycle.paws[0].position) > model.span * 0.02,
    'the supplied cycle duration maps the support station onto the moving host path')
  const differentPhase = makeMustelid({ model, path, phase: 2.4 })({
    ...frame, stridePhase: 0.20, strideSeconds: 0.1,
  })
  assert.equal(differentPhase.paws[0].planted, true,
    'external cumulative cycles take precedence over each model’s local phase')
})

test('eye lids blink on head-linked pivots', () => {
  const model = modelFor('badger')
  const sample = makeMustelid({ model, phase: 0.37 })
  const open = sample({ seconds: 0.1, gait: 'idle', lookYaw: 0.28 })
  const openHeadElements = open.skin[4].toArray()
  const openHead = open.skin[4].clone()
  const openEye = open.skin[7].clone()
  const openRelative = openHead.invert().multiply(openEye)
  const eyeAnchor = new Vector3(...model.anchors.eyes[0])
  const openPosition = eyeAnchor.clone().applyMatrix4(openRelative)
  const openScale = new Vector3()
  openRelative.decompose(new Vector3(), new Quaternion(), openScale)

  const closed = sample({ seconds: 0.58, gait: 'idle', lookYaw: 0.28 })
  const closedRelative = closed.skin[4].clone().invert().multiply(closed.skin[7])
  const closedPosition = eyeAnchor.clone().applyMatrix4(closedRelative)
  const closedScale = new Vector3()
  closedRelative.decompose(new Vector3(), new Quaternion(), closedScale)
  assert.ok(closedPosition.y < openPosition.y - model.anchors.eyeSize[1] * 0.22,
    'the eye opening travels down as the upper lid closes')
  assert.ok(openPosition.distanceTo(closedPosition) < model.anchors.eyeSize[1] * 2.2,
    'the lid remains attached to its head pivot')
  assert.ok(closedScale.y < openScale.y * 0.12, 'the visible aperture collapses into the waterline')
  assert.notDeepEqual(openHeadElements, closed.skin[4].elements,
    'the head continues moving while the lid closes')
})

test('support paws stay fixed on moving, sloped and inverted paths', () => {
  const curved = makeSurface({
    height: (x, z, t) => 0.006 * Math.sin(9 * x + 0.3 * t) + 0.003 * Math.cos(13 * z - 0.2 * t),
  })
  const inverted = makeSurface({
    up: new Vector3(0, -1, 0),
    height: (x, z, t) => 0.004 * Math.sin(7 * x + 0.15 * t),
  })
  const path = (t, out) => out.set(
    0.30 * 0.84 * t + 0.11 * 0.84 * Math.sin(0.37 * t),
    0.12 * 0.84 * t + 0.28 * 0.84 * Math.sin(0.23 * t + 0.2),
  )
  const stopped = (_t, out) => out.set(0.011, -0.004)
  for (const key of keys) {
    const model = modelFor(key)
    const sample = makeMustelid({ model, ground: curved, path, phase: 0.26 })
    const previous = Array.from({ length: 4 }, () => new Vector3())
    const held = [false, false, false, false]
    let contacts = 0
    for (let i = 0; i < 600; i++) {
      const pose = sample({ seconds: i / 160, gait: 'walk', strideWeight: 1 })
      for (let j = 0; j < pose.paws.length; j++) {
        const paw = pose.paws[j]
        if (paw.planted) {
          if (held[j]) assert.ok(previous[j].distanceTo(paw.position) < 1e-6, key + ' paw ' + j + ' slid at ' + i)
          previous[j].copy(paw.position)
          contacts++
        }
        held[j] = paw.planted
      }
    }
    assert.ok(contacts > 350, key + ' has stance support')

    const upsideDown = makeMustelid({ model, ground: inverted, path: stopped, phase: 0.52 })
    const pose = upsideDown({ seconds: 1.4, gait: 'idle' })
    assert.ok(pose.up.dot(new Vector3(0, -1, 0)) > 0.999, key + ' follows inverted ground')
    assert.ok(pose.paws.every(p => p.position.toArray().every(Number.isFinite)), key)
  }
})

test('a bound crosses suspension continuously, and all rolling toes keep their station', () => {
  const d = new Vector3(), q = new Vector3()
  for (const key of keys) {
    const model = modelFor(key), H = -model.foot
    for (const gait of ['walk','trot','bound','run']) {
      const sample = makeMustelid({ model, activity:gait, loopSeconds:16, phase:0.039 })
      const last = Array.from({length:4},()=>({toe:new Vector3(), down:false}))
      const joints = Array.from({length:16},()=>new Vector3())
      let flight=0, contacts=0
      for (let frame=0;frame<480;frame++) {
        const pose=sample({seconds:frame/360})
        if(pose.paws.every(f=>!f.toeDown))flight++
        for(let i=0;i<4;i++) {
          const foot=pose.paws[i],prev=last[i]
          if(foot.toeDown&&prev.down){
            assert.ok(foot.toe.distanceTo(prev.toe)<1e-8,key+' '+gait+' toe slide')
            contacts++
          }
          prev.down=foot.toeDown
          prev.toe.copy(foot.toe)
          const leg=model.anchors.legs[i]
          for(let j=0;j<4;j++) {
            const id=18+i*4+j,index=i*4+j
            d.fromArray(leg[j]).applyMatrix4(pose.skin[id])
            if(j){
              q.fromArray(leg[j]).applyMatrix4(pose.skin[id-1])
              assert.ok(d.distanceTo(q)<1e-8,key+' '+gait+' detached joint')
            }
            if(frame)assert.ok(d.distanceTo(joints[index])<H*.18,key+' '+gait+' snapped '+id)
            joints[index].copy(d)
          }
        }
      }
      assert.ok(contacts>220,key+' '+gait)
      if(gait==='bound')assert.ok(flight>53,key+' missing suspended phase')
      if(gait==='walk')assert.equal(flight,0)
    }
  }
})

test('a dry-off shake rolls from head to tail, damps and settles on planted paws', () => {
  const hz = 240, Z = new Vector3(0, 0, 1), back = new Vector3(-1, 0, 0), d = new Vector3()
  const slope = makeSurface({ height: (x, z) => 0.12 * x + 0.05 * z })
  const rollOf = m => Math.asin(d.copy(Z).transformDirection(m).y)
  const earOf = pose => {
    const inverse = pose.skin[4].clone().invert()
    return (rollOf(inverse.clone().multiply(pose.skin[5])) + rollOf(inverse.multiply(pose.skin[6]))) / 2
  }
  const peakOf = list => Math.max(...list.map(Math.abs))
  const onset = list => list.findIndex(x => Math.abs(x) > 0.5 * peakOf(list))
  const gap = (a, b) => Math.max(...a.flatMap((m, i) => m.elements.map((x, j) => Math.abs(x - b[i].elements[j]))))
  const bouts = {}
  for (const key of keys) {
    const model = modelFor(key)
    const shake = makeMustelid({ model, ground: slope }), idle = makeMustelid({ model, ground: slope })
    const head = [], rib = [], hip = [], tail = [], ear = []
    const station = []
    for (let i = 0; i <= 3.3 * hz; i++) {
      const a = shake({ seconds: i / hz, gait: 'shake', heading: 0.6 })
      const b = idle({ seconds: i / hz, gait: 'idle', heading: 0.6 })
      assert.equal(a.state, 'shaking')
      assert.equal(a.action, 'Shaking')
      assert.ok(a.forward.distanceTo(b.forward) < 1e-12 && a.up.distanceTo(b.up) < 1e-12,
        key + ' keeps the root heading and ground normal')
      // The shake may lower the body along the ground normal; only tangential drift counts as travel.
      assert.ok(d.subVectors(a.position, b.position).projectOnPlane(a.up).length() < 1e-12,
        key + ' root does not travel')
      assert.equal(a.paws.length, 4, key + ' has four paws')
      a.paws.forEach((paw, j) => {
        if (!i) station.push(paw.position.clone())
        assert.equal(paw.planted, true, key + ' paw ' + j + ' is planted at ' + i)
        assert.equal(paw.planted, b.paws[j].planted, key + ' paw contact ' + j)
        assert.ok(paw.position.distanceTo(station[j]) < 1e-9 && paw.toe.distanceTo(b.paws[j].toe) < 1e-9,
          key + ' paw ' + j + ' slid at ' + i)
        assert.ok(paw.up.distanceTo(b.paws[j].up) < 1e-12, key + ' paw normal ' + j)
      })
      head.push(rollOf(a.skin[4]) - rollOf(b.skin[4]))
      rib.push(rollOf(a.skin[2]) - rollOf(b.skin[2]))
      hip.push(rollOf(a.skin[0]) - rollOf(b.skin[0]))
      tail.push(Math.asin(d.copy(back).transformDirection(a.skin[17]).z) -
        Math.asin(d.copy(back).transformDirection(b.skin[17]).z))
      ear.push(earOf(a) - earOf(b))
      if (i === 720 || i === 790) assert.ok(gap(a.skin, b.skin) < 1e-12,
        key + ' returns to the idle pose between bouts')
    }
    const peak = peakOf(head)
    assert.ok(peak > 0.25 && peak < 0.5, key + ' head roll ' + peak)
    assert.ok(peakOf(hip) > 0.06 && peakOf(hip) < 0.5 * peak, key + ' hips roll less than the head')
    assert.ok(peakOf(tail) > 0.1, key + ' tail whips')
    assert.ok(Math.max(...head.slice(1).map((x, i) => Math.abs(x - head[i]))) < 0.12, key + ' rolls continuously')

    const start = onset(head), sign = Math.sign(head[start])
    assert.ok(onset(rib) > start && onset(hip) > onset(rib), key + ' roll reaches shoulders, then hips')
    assert.ok(onset(hip) - start > 0.08 * hz, key + ' hips trail the head')
    assert.ok(onset(tail) - onset(hip) > 0.05 * hz, key + ' tail trails the hips')
    const windUp = Math.max(...head.slice(0, start).map(x => -sign * x))
    assert.ok(windUp > 0.03 && windUp < 0.3 * peak, key + ' winds up against the first swing')

    const first = head.findIndex(x => Math.abs(x) > 0.02)
    const last = head.findLastIndex(x => Math.abs(x) > 0.02)
    const top = head.findIndex(x => Math.abs(x) === peak)
    assert.ok(top < first + 0.5 * (last - first), key + ' peaks early')
    assert.ok(peakOf(head.slice(Math.ceil(first + 0.7 * (last - first)))) < 0.6 * peak, key + ' damps')
    const still = head.findLastIndex(x => Math.abs(x) > 1e-4) + 2
    assert.ok(peakOf(ear.slice(still)) > 0.01, key + ' ears ring out after the skull stops')
    assert.ok(peakOf(head.filter((_, i) => i % 8 === 0)) > 0.75 * peak, key + ' reads at 30 Hz')
    bouts[key] = last - first

    const sought = shake({ seconds: 0.9, gait: 'shake', heading: 0.6 }).skin.map(m => m.toArray())
    const fresh = makeMustelid({ model, ground: slope })({ seconds: 0.9, gait: 'shake', heading: 0.6 })
    assert.deepEqual(fresh.skin.map(m => m.toArray()), sought, key + ' is the same when sought')
  }
  assert.ok(bouts.badger > 1.3 * bouts['least-weasel'], 'a badger shakes longer than a least weasel')

  const otter = modelFor('otter')
  const wet = makeMustelid({ model: otter }), afloat = makeMustelid({ model: otter })
  for (const seconds of [0.5, 0.9, 1.4]) {
    const a = wet({ seconds, gait: 'shake', afloat: true, submerged: 0.4 })
    const b = afloat({ seconds, gait: 'idle', afloat: true, submerged: 0.4 })
    assert.equal(a.state, 'swimming')
    assert.ok(a.paws.every(p => !p.planted), 'an afloat otter claims no ground contact')
    assert.ok(gap(a.skin, b.skin) < 1e-12 && Math.abs(a.position.y - b.position.y) < 1e-12,
      'an afloat otter keeps paddling instead of shaking')
  }
})
