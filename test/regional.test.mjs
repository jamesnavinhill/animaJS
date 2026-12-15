import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Group, Matrix4, Vector3 } from 'three'
import {
  centralEuropeanKeys,
  disposeInsectLibrary,
  insectLibrary,
  insectSpecies,
  makeFieldInsect,
  makeInsectGroup,
  makeSurface,
} from '../src/index.js'

const manifest = JSON.parse(await readFile(new URL('../assets/extended.json', import.meta.url), 'utf8'))
const regionalPacks = ['meadow', 'butterflies', 'lowlands', 'shelter', 'pond']
const libraries = []
const models = new Map()

async function loadAsset(entry) {
  const data = await readFile(new URL('../assets/' + entry.file, import.meta.url))
  assert.equal(data.byteLength, entry.bytes, entry.file + ' byte count')
  assert.equal(createHash('sha256').update(data).digest('hex'), entry.sha256, entry.file + ' SHA-256')
  return new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
    '',
  )
}

for (const pack of regionalPacks) {
  const files = manifest.packs[pack]
  const [near, far] = await Promise.all([loadAsset(files.near), loadAsset(files.far)])
  const library = insectLibrary(near, far)
  libraries.push(library)
  for (const [key, model] of library) models.set(key, model)
}

after(() => {
  for (const library of libraries) disposeInsectLibrary(library)
})

const butterflyKeys = [
  'small-white', 'brimstone', 'orange-tip', 'peacock', 'small-tortoiseshell', 'red-admiral',
  'common-blue', 'meadow-brown', 'old-world-swallowtail', 'marbled-white', 'comma', 'speckled-wood',
]
const flowerVisitors = ['honeybee', 'red-mason-bee', ...butterflyKeys]
const perchingVisitors = ['house-fly']
const crawlerKeys = [
  'ladybird', 'earwig', 'cockroach', 'rose-chafer', 'european-stag',
  'firebug', 'garden-ant', 'pond-skater', 'great-green', 'common-earwig',
]
const regionalKeys = [...flowerVisitors, ...perchingVisitors, 'european-hornet', ...crawlerKeys]
assert.equal(regionalKeys.length, 26)

function makeMovingSurface({ up = new Vector3(0.31, 0.9, -0.28).normalize(), radius = Infinity } = {}) {
  const origin = Number.isFinite(radius) ? up.clone().multiplyScalar(radius) : new Vector3(0.07, 0.12, -0.04)
  return makeSurface({
    origin,
    up,
    forward: new Vector3(1, 0.14, 0.25),
    radius,
    height: (x, z, seconds) => 0.0013 * Math.sin(13 * x + 5 * z + 2 * seconds),
  })
}

function makeSocket(surface) {
  return ({ seconds }) => surface.sample(
    0.025 * Math.sin(1.4 * seconds),
    0.018 * Math.cos(0.8 * seconds),
    seconds,
  )
}

function makeMotion(key, phase, { surface, home, socket }) {
  const model = models.get(key)
  assert.ok(model, `Missing model ${key}`)
  const motion = insectSpecies[key].motion
  const options = { model, phase }

  if (motion === 'flutter' || motion === 'forage') {
    options.home = home
    options.flower = socket
  } else if (motion === 'silk' || motion === 'sally' || motion === 'lace') {
    options.home = home
    options.perch = socket
  } else if (motion === 'search' || motion === 'patrol' || motion === 'dart' || motion === 'drift') {
    options.home = home
  } else if (motion === 'sway' || motion === 'stalk' || motion === 'roost' || motion === 'leaf') {
    options.perch = socket
  } else if (motion === 'skate' || motion === 'dive') {
    options.water = surface
  } else {
    options.ground = surface
  }

  return makeFieldInsect(options)
}

function placePose(group, pose) {
  group.reset()
  const position = group.place(pose)
  const stats = group.finish()
  assert.ok(position, 'pose should be placed')
  assert.equal(stats.visible, 1)
  return position.clone()
}

function worldContact(group, pose, bodyPosition) {
  const body = group.parts.find(part => part.part === 'body' && !part.coarse)
  assert.ok(body, 'the model has a body instance')
  const instance = new Matrix4()
  body.mesh.getMatrixAt(0, instance)
  body.mesh.updateWorldMatrix(true, false)
  const world = new Matrix4().multiplyMatrices(body.mesh.matrixWorld, instance)
  return bodyPosition
    .addScaledVector(new Vector3().setFromMatrixColumn(world, 0).normalize(), pose.contact.x)
    .addScaledVector(new Vector3().setFromMatrixColumn(world, 1).normalize(), pose.contact.y)
    .addScaledVector(new Vector3().setFromMatrixColumn(world, 2).normalize(), pose.contact.z)
}

test('offline regional near/far pairs and all 26 catalogue keys are available', () => {
  assert.deepEqual(new Set(centralEuropeanKeys.filter(k=>insectSpecies[k].pack!=='core')), new Set(regionalKeys))
  assert.ok(models.size >= regionalKeys.length)
  for (const key of regionalKeys) {
    assert.ok(models.has(key), `Missing regional model ${key}`)
    assert.ok(models.get(key).distant, `Missing distant model ${key}`)
  }
})

test('the bush-cricket flies between two supports with local gravity even on an inverted chart', () => {
  const start=1.04, half=Math.sqrt(2*0.066/9.81)
  for (const sign of [1,-1]) {
    const up=new Vector3(0,sign,0)
    const ground=makeSurface({up})
    // A ridge halfway across cannot raise the airborne body.
    const ridge=makeSurface({up,height:(x,z)=>Math.hypot(x-0.037,z+0.037)<0.012?0.032:0})
    const sampler=surface=>makeMotion('great-green',0,{surface})
    const jump=sampler(ground), over=sampler(ridge)
    const height=jump({seconds:0.2}).position.dot(up)
    for (let i=1;i<20;i++) {
      const t=half*i/10, sample={seconds:start+t}
      const pose=jump(sample), other=over(sample)
      assert.equal(pose.state,'jump')
      assert.ok(pose.feet.every(f=>!f.planted))
      assert.ok(Math.abs(pose.position.dot(up)-height-4.905*t*(2*half-t))<1e-10)
      assert.ok(pose.position.distanceTo(other.position)<1e-10)
      for (const [j,foot] of pose.feet.entries()) assert.ok(foot.position.distanceTo(other.feet[j].position)<1e-10)
    }
    const last=jump({seconds:start+2*half-1e-7}).position.clone()
    const down=jump({seconds:start+2*half+1e-7})
    assert.ok(last.distanceTo(down.position)<1e-6)
    assert.ok(down.feet.every(f=>f.planted))
  }
})

test('supporting tripods stay at fixed chart coordinates, including pauses and reversals', () => {
  const surface=makeMovingSurface(), socket=makeSocket(surface)
  for (const key of crawlerKeys.filter(k=>k!=='pond-skater')) {
    const motion=makeMotion(key,0,{surface,socket}), previous=Array(6).fill(null)
    let still=0,steps=0
    for(let i=0;i<=16*120;i++){
      const state=motion({seconds:i/120})
      let held=0
      for(const [j,foot] of state.feet.entries()){
        if (foot.planted) {
          held++
          assert.equal(foot.lift,0)
          if (previous[j]) assert.ok(foot.uv.distanceTo(previous[j])<1e-10,key+' planted foot moved')
          else steps++
        }
        previous[j]=foot.planted?foot.uv.clone():null
      }
      if (state.state!=='jump') assert.ok(held>=3,key+' lost support')
      if (held===6) still++
    }
    assert.ok(still>12 && steps>30,key+' missing support phase or swing')
  }
})

test('ten articulated rigs match at common timestamps and batch 18 segments into one draw', () => {
  const surface=makeMovingSurface({up:new Vector3(0,-1,0),radius:1.6})
  const socket=makeSocket(surface)
  for(const key of crawlerKeys) {
    const group=makeInsectGroup(new Group(),models.get(key),1)
    const support=group.parts.find(p=>p.dynamicLegs && !p.coarse)
    const sample=rate=>{
      const motion=makeMotion(key,0,{surface,socket})
      const times=[]
      for (let n=0;n<=2*rate;n++) {
        const pose=motion({seconds:n/rate})
        placePose(group,pose)
        if (n%(rate/30)) continue
        assert.equal(group.stats.calls,2,key)
        assert.equal(support.mesh.count,18,key)
        times.push(support.mesh.instanceMatrix.array.slice())
      }
      return times
    }
    try {
      const slow=sample(30)
      for (const rate of [60,120]) assert.deepEqual(sample(rate),slow,key)
    } finally { group.dispose() }
  }
})

test('flower and perch visitors land on moving sockets and release/replay continuously', () => {
  const surface = makeMovingSurface()
  const home = surface.sample(-0.12, 0.06, 0)
  const visitors = [...flowerVisitors, ...perchingVisitors]

  for (const key of visitors) {
    let present = true
    const movingSocket = makeSocket(surface)
    const socket = frame => present ? movingSocket(frame) : null
    const motion = makeMotion(key, 0, { surface, home, socket })
    const landed = motion({ seconds: 3.2 })
    const target = socket({ seconds: 3.2 })
    assert.ok(landed.landed, `${key} should be settled at 3.2 seconds`)
    assert.equal(landed.flight, 0, `${key} should have stopped its wings after landing`)
    assert.ok(landed.contact?.isVector3, `${key} should expose its local contact anchor`)
    const landingPosition = landed.position.clone()
    const landingUp = landed.up.clone()
    const landingForward = landed.forward.clone()
    const landingContact = landed.contact.clone()

    const parent = new Group()
    parent.position.set(0.13, -0.09, 0.07)
    parent.rotation.set(0.19, -0.27, 0.13)
    const group = makeInsectGroup(parent, models.get(key), 1)
    try {
      const bodyPosition = placePose(group, landed)
      const mappedContact = worldContact(group, landed, bodyPosition)
      assert.ok(mappedContact.distanceTo(target.position) < 1e-8, `${key} contact must meet its socket`)
    } finally {
      group.dispose()
    }

    present = false
    const harvested = motion({ seconds: 3.2 })
    assert.ok(!harvested.landed, `${key} should release when its target is harvested`)
    assert.ok(harvested.position.distanceTo(landingPosition) < 1e-10, `${key} should not snap at harvest`)
    let previousPosition = harvested.position.clone()
    let previousFlight = harvested.flight
    for (let step = 1; step <= 120; step++) {
      const pose = motion({ seconds: 3.2 + step / 120 })
      assert.ok(pose.position.distanceTo(previousPosition) < 0.01, `${key} release should remain continuous`)
      assert.ok(Math.abs(pose.flight - previousFlight) < 0.16, `${key} wing release should remain continuous`)
      previousPosition = pose.position.clone()
      previousFlight = pose.flight
    }
    assert.ok(previousPosition.distanceTo(landingPosition) > 0.02, `${key} should leave the harvested socket`)

    motion.reset()
    present = true
    const replay = motion({ seconds: 3.2 })
    assert.ok(replay.landed)
    assert.equal(replay.flight, 0)
    assert.ok(replay.position.distanceTo(landingPosition) < 1e-10, `${key} replay position should match`)
    assert.ok(replay.up.distanceTo(landingUp) < 1e-12)
    assert.ok(replay.forward.distanceTo(landingForward) < 1e-12)
    assert.ok(replay.contact.distanceTo(landingContact) < 1e-12)
  }
})

test('the open-air regional hornet patrol moves smoothly', () => {
  const surface = makeMovingSurface()
  const home = surface.sample(-0.12, 0.06, 0)
  const motion = makeMotion('european-hornet', 0, { surface, home, socket: makeSocket(surface) })
  let first = null
  let previous = null
  let maximumStep = 0

  for (let frame = 0; frame <= 30; frame++) {
    const pose = motion({ seconds: frame / 60 })
    first ??= pose.position.clone()
    if (previous) maximumStep = Math.max(maximumStep, pose.position.distanceTo(previous))
    previous = pose.position.clone()
  }

  assert.ok(first.distanceTo(previous) > 0.02)
  assert.ok(maximumStep < 0.02)
})

test('regional crawlers keep six feet on moving flat and inverted-globe charts', () => {
  const surfaces = [
    makeMovingSurface(),
    makeMovingSurface({ up: new Vector3(0, -1, 0), radius: 1.6 }),
  ]

  for (const key of crawlerKeys) {
    const model = models.get(key)
    assert.equal(model.feet.length, 6, `${key} should have six source foot anchors`)

    for (const surface of surfaces) {
      const socket = makeSocket(surface)
      const group = makeInsectGroup(new Group(), model, 1)
      try {
        for (const phase of [0, Math.PI / 2]) {
          const motion = makeMotion(key, phase, { surface, home: surface.sample(0, 0, 0), socket })
          for (const seconds of [0.2, 0.51, 0.83]) {
            const pose = motion({ seconds })
            assert.ok(pose, `${key} should have a local pose on both chart orientations`)
            assert.equal(pose.feet.length, 6, `${key} should expose six current foot anchors`)
            placePose(group, pose)

            const socketFrame = socket({ seconds })
            for (const foot of pose.feet) {
              assert.ok(foot.position.toArray().every(Number.isFinite))
              assert.ok(foot.uv.toArray().every(Number.isFinite))
              const site = surface.sample(foot.uv.x, foot.uv.y, seconds)
              const delta = foot.position.clone().sub(site.position)
              const normalOffset = delta.dot(site.up)
              const tangentOffset = delta.clone().addScaledVector(site.up, -normalOffset)
              const followsChart = tangentOffset.length() < 1e-8 &&
                normalOffset >= foot.lift - 1e-8 && foot.up.distanceTo(site.up) < 1e-12
              const followsPerch = foot.position.distanceTo(socketFrame.position
                .clone()
                .addScaledVector(socketFrame.forward, foot.uv.x)
                .addScaledVector(socketFrame.across, foot.uv.y)
                .addScaledVector(socketFrame.up, foot.lift)) < 1e-8 &&
                foot.up.distanceTo(socketFrame.up) < 1e-12
              assert.ok(followsChart || followsPerch, `${key} foot should follow its sampled chart or perch`)
            }
          }
        }
      } finally {
        group.dispose()
      }
    }
  }
})

test('all regional keys keep independent phase and group transforms', () => {
  const surface = makeMovingSurface()
  const home = surface.sample(-0.12, 0.06, 0)
  const socket = makeSocket(surface)

  for (const key of regionalKeys) {
    const model = models.get(key)
    const poseA = makeMotion(key, 0, { surface, home, socket })({ seconds: 0.37 })
    const poseB = makeMotion(key, 1.13, { surface, home, socket })({ seconds: 0.37 })
    assert.notStrictEqual(poseA, poseB, `${key} phase samplers should own their poses`)
    assert.notStrictEqual(poseA.position, poseB.position, `${key} phase samplers should own their vectors`)
    assert.ok(poseA.position.distanceTo(poseB.position) > 1e-4, `${key} phase should alter its transform`)
    if (poseA.feet && poseB.feet) assert.notStrictEqual(poseA.feet, poseB.feet)

    const groupA = makeInsectGroup(new Group(), model, 1)
    const groupB = makeInsectGroup(new Group(), model, 1)
    try {
      placePose(groupA, poseA)
      placePose(groupB, poseB)
      const bodyA = groupA.parts.find(part => part.part === 'body' && !part.coarse)
      const bodyB = groupB.parts.find(part => part.part === 'body' && !part.coarse)
      assert.ok(bodyA && bodyB)
      assert.notStrictEqual(bodyA.mesh, bodyB.mesh, `${key} groups should own separate instances`)
      const before = new Matrix4()
      bodyB.mesh.getMatrixAt(0, before)
      const untouchedPose = poseB.position.clone()

      placePose(groupA, poseA)

      const after = new Matrix4()
      bodyB.mesh.getMatrixAt(0, after)
      assert.deepEqual(after.elements, before.elements, `${key} group A must not update group B`)
      assert.ok(poseB.position.distanceTo(untouchedPose) < 1e-12)
    } finally {
      groupA.dispose()
      groupB.dispose()
    }
  }
})
