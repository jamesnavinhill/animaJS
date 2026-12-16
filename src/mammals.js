import { Euler, Matrix4, Quaternion, Vector2, Vector3 } from 'three'
import { clamp, makeFrame, mod, orient, smooth, TAU } from './frame.js'

const profiles = {
  'european-mole': {
    cycle: 1.82, pause: 7.4, rest: 0.9, stride: [0.010, 0.006], lift: [0.0038, 0.0022],
    bob: 0.00055, path: [0.0032, 0.0015],
  },
  'edible-dormouse': {
    cycle: 2.45, pause: 8.6, rest: 1.25, stride: [0.005, 0.004], lift: [0.0027, 0.0032],
    bob: 0.00045, path: [0.0058, 0.0028],
  },
  'wood-mouse': {
    cycle: 0.398, pause: 3.17, rest: 0.92, stride: [0.008, 0.012], lift: [0.0026, 0.0032],
    bob: 0.00087, path: [0.0058, 0.0033],
  },
  'common-vole': {
    cycle: 0.63, pause: 4.2, rest: 0.72, stride: [0.005, 0.006], lift: [0.0014, 0.0016],
    bob: 0.00035, path: [0.0026, 0.0013],
  },
  'common-shrew': {
    cycle: 0.48, pause: 3.55, rest: 0.58, stride: [0.006, 0.008], lift: [0.0018, 0.0021],
    bob: 0.00038, path: [0.0035, 0.0017],
  },
}

function vector(value) {
  if (value?.isVector3) return value.clone()
  if (Array.isArray(value)) return new Vector3(value[0], value[1], value[2])
  return null
}

function modelParts(model) {
  const found = new Map()
  for (const part of model.parts || []) {
    const name = part.part || part.name
    const pivot = vector(part.pivot)
    if (name && pivot) found.set(name, { name, pivot })
  }
  return found
}

function writeMatrix(pose, part, quaternion, scale = 1) {
  let matrix = pose.transforms[part.name]
  if (!matrix) matrix = pose.transforms[part.name] = new Matrix4()
  const s = scaleVec.setScalar(scale)
  return matrix.compose(part.pivot, quaternion, s)
}

const scaleVec = new Vector3(1, 1, 1)

function cycleClock(seconds, phase, pauseEvery, pauseFor) {
  const elapsed = seconds + phase * 0.173
  const period = pauseEvery + pauseFor
  const lap = Math.floor(elapsed / period)
  const within = mod(elapsed, period)
  const paused = within >= pauseEvery
  return { paused, active: lap * pauseEvery + Math.min(within, pauseEvery), within }
}

function makeTransformParts(model) {
  const parts = modelParts(model)
  const keys = [
    ['foreLeft', 'foreLeftToe', 0], ['foreRight', 'foreRightToe', 0.5],
    ['hindLeft', 'hindLeftToe', 0.5], ['hindRight', 'hindRightToe', 0],
  ]
  const limbs = []
  for (const [partName, anchorName, phase] of keys) {
    const part = parts.get(partName), tip = vector(model.anchors?.[anchorName])
    if (!part || !tip) continue
    const rest = tip.sub(part.pivot)
    if (rest.lengthSq() < 1e-10) continue
    limbs.push({ part, anchorName, rest, phase, q: new Quaternion() })
  }
  if (limbs.length !== 4) return null
  const head = parts.get('head'), tail = parts.get('tail')
  if (!head || !tail) return null
  return { parts, limbs, head, tail }
}

// Analytic stance and expression for four small mammals.
// Every pose is derived only from the supplied timestamp, so 30 and 60 Hz runs
// agree exactly at shared timestamps and can be scrubbed in either direction.
export function makeMammal({ model, ground, path, phase = 0 } = {}) {
  const spec = profiles[model?.key]
  if (!spec || !Number.isFinite(phase) || typeof ground?.sample !== 'function') {
    throw new TypeError('Expected a supported mammal, finite phase, and sampled ground')
  }
  if (path != null && typeof path !== 'function') throw new TypeError('Expected path(seconds, outVector2)')
  const rig = makeTransformParts(model, makeFrame())
  if (!rig) throw new TypeError(`Mammal ${model.key} is missing four foot anchors or pivots`)

  const pose = makeFrame()
  pose.phase = phase
  pose.seconds = 0
  pose.state = 'resting'
  pose.action = 'Resting'
  pose.transforms = {}
  const base = makeFrame()
  const footSamples = rig.limbs.map(() => makeFrame())
  const chartOffsets = rig.limbs.map(() => ({ x: 0, z: 0, lift: 0, beat: 0 }))
  const heading = new Vector3()
  const uv = new Vector2(), before = new Vector2(), after = new Vector2()
  const targetWorld = new Vector3()
  const localTarget = new Vector3()
  const toLocal = new Vector3()
  const fromLocal = new Vector3()
  const axis = new Vector3()
  const qHead = new Quaternion(), qTail = new Quaternion()
  const eHead = new Euler(0, 0, 0, 'XYZ'), eTail = new Euler(0, 0, 0, 'XYZ')
  let bodyU = 0, bodyV = 0, yaw = 0

  return input => {
    const seconds = input?.seconds
    if (!Number.isFinite(seconds)) throw new TypeError('Expected finite elapsed seconds')
    const clock = cycleClock(seconds, phase, spec.pause, spec.rest)
    const stopped = input?.action === 'Resting' || input?.state === 'resting'
    const cycle = seconds * TAU / (spec.pause * 1.72) + phase
    let pathSpeed = 0, pathCycle = spec.cycle
    if (path) {
      path(seconds, uv)
      path(seconds - 0.005, before)
      path(seconds + 0.005, after)
      if (![uv.x, uv.y, before.x, before.y, after.x, after.y].every(Number.isFinite)) {
        throw new RangeError('Mammal path must return finite metre coordinates')
      }
      const dx = after.x - before.x, dz = after.y - before.y
      pathSpeed = Math.hypot(dx, dz) / 0.01
      yaw = pathSpeed > 1e-5 ? Math.atan2(dz, dx) : 0
      pathCycle = clamp(0.012 / Math.max(pathSpeed, 1e-5), 0.08, 2.4)
      bodyU = uv.x
      bodyV = uv.y
    } else {
      bodyU = spec.path[0] * Math.sin(cycle)
      bodyV = spec.path[1] * Math.sin(cycle * 0.69 + 0.7)
      yaw = 0.07 * Math.sin(cycle * 0.48)
    }
    const stoppedByPath = !!path && pathSpeed < 0.001
    const paused = stopped || (path ? stoppedByPath : clock.paused)
    const gaitTime = stopped ? 0 : clock.active
    ground.sample(bodyU, bodyV, seconds, base)

    const c = Math.cos(yaw), s = Math.sin(yaw)
    let meanHeight = 0
    for (let i = 0; i < rig.limbs.length; i++) {
      const limb = rig.limbs[i]
      const phaseOffset = phase / TAU + limb.phase
      const beat = paused ? 0.12 : mod((path ? seconds / pathCycle : gaitTime / spec.cycle) + phaseOffset, 1)
      const fore = limb.part.name.startsWith('fore')
      const row = fore ? 0 : 1
      const duty = model.key === 'european-mole' && fore ? 0.54 : 0.64
      const step = chartOffsets[i]
      const strideLength = path ? clamp(pathSpeed * pathCycle, 0, 0.020) : spec.stride[row]
      const liftScale = path ? clamp(pathSpeed / 0.04, 0, 1.3) : 1
      if (paused) {
        step.x = 0
        step.lift = 0
      } else if (beat < duty) {
        step.x = strideLength * (0.5 - beat / duty)
        step.lift = 0
      } else {
        const swing = smooth(duty, 1, beat)
        step.x = strideLength * (-0.5 + swing)
        step.lift = spec.lift[row] * liftScale * Math.sin(Math.PI * swing) ** 2
      }
      chartOffsets[i].beat = beat
      const x = limb.rest.x + limb.part.pivot.x + step.x
      const z = limb.rest.z + limb.part.pivot.z
      const u = bodyU + c * x - s * z
      const v = bodyV + s * x + c * z
      ground.sample(u, v, seconds, footSamples[i])
      meanHeight += toLocal.subVectors(footSamples[i].position, base.position).dot(base.up)
    }
    meanHeight /= rig.limbs.length

    const bob = path ? spec.bob * clamp(pathSpeed / 0.05, 0, 1.2) * Math.sin(seconds * TAU / pathCycle * 2) :
      paused ? 0.00012 * Math.sin(seconds * 1.7 + phase) : spec.bob * Math.sin(cycle * 2.2)
    pose.position.copy(base.position).addScaledVector(base.up, -model.foot + meanHeight + bob)
    heading.copy(base.forward).multiplyScalar(c).addScaledVector(base.across, s)
    orient(pose, base.up, heading)
    pose.seconds = seconds

    for (let i = 0; i < rig.limbs.length; i++) {
      const limb = rig.limbs[i]
      const sample = footSamples[i]
      const target = targetWorld.copy(sample.position).addScaledVector(sample.up, chartOffsets[i].lift)
      // Express the terrain target in the animal's body frame, then rotate the
      // complete leg from its measured rest vector to that target. A small,
      // positive uniform stretch absorbs mild grade changes and stride reach.
      fromLocal.subVectors(target, pose.position)
      localTarget.set(fromLocal.dot(pose.forward), fromLocal.dot(pose.up), fromLocal.dot(pose.across))
      localTarget.sub(limb.part.pivot)
      const restLength = limb.rest.length()
      const targetLength = localTarget.length()
      if (targetLength > 1e-8) limb.q.setFromUnitVectors(axis.copy(limb.rest).normalize(), localTarget.normalize())
      else limb.q.identity()
      const stretch = clamp(targetLength / restLength, 0.92, 1.08)
      writeMatrix(pose, limb.part, limb.q, stretch)
    }

    const pausePhase = clock.within - spec.pause
    if (model.key === 'european-mole') {
      const dig = !paused && mod(seconds + phase * 0.3, 5.9) < 4.2
      eHead.set(dig ? -0.025 - 0.045 * Math.sin(cycle * 2.1) : 0.012 * Math.sin(cycle),
        0.025 * Math.sin(cycle * 0.73), 0.035 * Math.sin(cycle * 1.2), 'XYZ')
      eTail.set(0.06 * Math.sin(cycle * 1.8), 0.09 * Math.sin(cycle * 0.83), 0.08 * Math.sin(cycle * 1.1), 'XYZ')
      pose.state = paused ? 'resting' : dig ? 'digging' : 'walking'
      pose.action = paused ? 'Pausing' : dig ? 'Digging' : 'Walking'
    } else if (model.key === 'wood-mouse') {
      const survey = paused ? 1 : smooth(-0.2, 0, pausePhase)
      eHead.set(0.048*Math.sin(seconds*4.6),0.21*survey*Math.sin(seconds*3.1)+0.051*Math.sin(seconds*8.6),
        0.143*survey+0.042*Math.sin(seconds*14.12),'XYZ')
      eTail.set(0.038*Math.sin(cycle*1.1),0.154*Math.sin(seconds*3.28+0.68),
        -0.024-0.022*Math.sin(seconds*3.63),'XYZ')
      pose.state=paused?'listening':'scurrying'
      pose.action=paused?'Listening':'Scurrying'
    } else if (model.key === 'common-vole') {
      const sniff = paused || (!path && pausePhase > -0.2)
      const sniffEase = paused ? 1 : smooth(-0.2, 0, pausePhase)
      eHead.set(0.018 + 0.052 * sniffEase + 0.012 * Math.sin(cycle * 3.7),
        0.045 * Math.sin(cycle * 1.7) + 0.035 * sniffEase * Math.sin(seconds * 3.1),
        0.025 * Math.sin(cycle * 2.1), 'XYZ')
      eTail.set(0.035 * Math.sin(cycle * 2.3), 0.055 * Math.sin(cycle * 1.4), 0.045 * Math.sin(cycle * 1.6), 'XYZ')
      pose.state = sniff ? 'sniffing' : pathSpeed > 0.045 ? 'scurrying' : 'walking'
      pose.action = sniff ? 'Sniffing' : pathSpeed > 0.045 ? 'Scurrying' : 'Walking'
    } else if (model.key === 'common-shrew') {
      const pauseEase = paused ? 1 : smooth(-0.16, 0, pausePhase)
      eHead.set(0.028 + 0.11 * Math.sin(seconds * 8.3 + phase) * (1 - 0.48 * pauseEase),
        0.075 * Math.sin(seconds * 3.4 + phase) + 0.12 * pauseEase * Math.sin(seconds * 4.6),
        0.035 * Math.sin(seconds * 5.2 + phase), 'XYZ')
      eTail.set(0.055 * Math.sin(seconds * 6.4 + phase),
        0.17 * Math.sin(seconds * 4.9 + phase) + 0.04 * Math.sin(cycle),
        0.10 * Math.sin(seconds * 4.2 + phase), 'XYZ')
      pose.state = paused ? 'pausing' : 'scurry'
      pose.action = paused ? 'Pausing' : 'Scurrying'
    } else {
      const sniff = paused || pausePhase > -0.28
      const sniffEase = paused ? 1 : smooth(-0.28, 0, pausePhase)
      eHead.set(0.015 + 0.11 * sniffEase + 0.018 * Math.sin(cycle * 1.4),
        0.09 * Math.sin(cycle * 0.53) + 0.06 * sniffEase * Math.sin(seconds * 2.8),
        0.025 * Math.sin(cycle * 0.91), 'XYZ')
      eTail.set(0.03 * Math.sin(cycle * 1.3),
        0.17 * Math.sin(seconds * 1.34 + phase) + 0.06 * Math.sin(cycle * 0.72),
        0.10 * Math.sin(seconds * 1.05 + phase * 0.7), 'XYZ')
      pose.state = sniff ? 'sniffing' : 'creeping'
      pose.action = sniff ? 'Sniffing' : 'Creeping'
    }
    qHead.setFromEuler(eHead)
    qTail.setFromEuler(eTail)
    writeMatrix(pose, rig.head, qHead)
    writeMatrix(pose, rig.tail, qTail)
    return pose
  }
}
