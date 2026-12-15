import * as T from 'three'

const EPS = 1e-8
const BAD_TAXA = new Set([
  // These are built around water contact or paddle-like legs.
  'diving-beetle', 'water-scavenger', 'water-strider',
  // Raptorial forelegs are intentionally outside the walking support tripod.
  'assassin-bug', 'mantidfly', 'mantis', 'orchid-mantis',
  // Keep the source poses for long-hind jumpers and their custom leg chains.
  'cricket', 'katydid', 'locust', 'mole-cricket', 'treehopper',
])

const _v0 = new T.Vector3()
const _q0 = new T.Quaternion()
const fittedModels = new WeakMap()

function finiteVector(v) {
  return v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)
}

function cachedResult(result) {
  return {
    ...result,
    feet: result.feet.map((p) => p.clone()),
    hips: result.hips.map((p) => p.clone()),
    rows: [...result.rows],
  }
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const n = sorted.length
  return n % 2 ? sorted[(n - 1) >> 1] : (sorted[n / 2 - 1] + sorted[n / 2]) * 0.5
}

function hasAncestor(node, roots) {
  for (let o = node; o; o = o.parent) if (roots.has(o)) return true
  return false
}

function footTipLocal(leg) {
  const toTarsus = leg.tarsus.matrixWorld.clone().invert()
  const p = new T.Vector3()
  let best = null
  let bestD = -1
  leg.tarsus.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return
    const positions = o.geometry.attributes.position
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i).applyMatrix4(o.matrixWorld).applyMatrix4(toTarsus)
      const d = p.lengthSq()
      if (d > bestD) {
        bestD = d
        best = p.clone()
      }
    }
  })

  // kit.leg() stores a centerline endpoint on its outer wrapper. Prefer it to
  // the mesh envelope when it agrees, since the mesh radius is not the contact.
  const wrapper = leg.coxa.parent
  const marker = wrapper?.userData?.tip
  let marked = null
  if (marker?.isVector3) marked = wrapper.localToWorld(marker.clone())
  else if (Array.isArray(marker) && marker.length === 3) marked = wrapper.localToWorld(new T.Vector3(...marker))
  if (finiteVector(marked)) {
    marked.applyMatrix4(toTarsus)
    if (!best || marked.distanceTo(best) <= Math.max(0.004, Math.sqrt(bestD) * 0.14)) return marked
  }
  return best
}

function footTipWorld(leg, localTip) {
  return leg.tarsus.localToWorld(localTip.clone())
}

function bodyFloorY(model, excluded) {
  const values = []
  const v = new T.Vector3()
  model.group.traverse((o) => {
    if (!o.isMesh || hasAncestor(o, excluded) || !o.geometry?.attributes?.position) return
    const p = o.geometry.attributes.position
    // Sample all source vertices. The low percentile ignores a few hanging
    // mouthparts, antenna tips, or hairs without letting the underside vanish.
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      values.push(v.y)
    }
  })
  if (!values.length) return null
  values.sort((a, b) => a - b)
  return values[Math.min(values.length - 1, Math.floor(values.length * 0.02))]
}

function pairLegs(legs, box) {
  const ordered = legs.map((leg, index) => ({
    index,
    leg,
    hip: leg.coxa.getWorldPosition(new T.Vector3()),
  })).sort((a, b) => b.hip.x - a.hip.x)
  const spanX = Math.max(box.max.x - box.min.x, 1e-4)
  const tolerance = spanX * 0.055
  const pairs = []
  for (let i = 0; i < ordered.length; i += 2) {
    const a = ordered[i]
    const b = ordered[i + 1]
    if (!b || Math.abs(a.hip.x - b.hip.x) > tolerance) return null
    const sideA = Math.sign(a.hip.z)
    const sideB = Math.sign(b.hip.z)
    if (!sideA || !sideB || sideA === sideB) return null
    // Keep an extra guard against a source model whose apparent mirror is
    // rooted on the wrong side of the thorax.
    const zScale = Math.max(Math.abs(a.hip.z), Math.abs(b.hip.z), spanX * 0.03)
    if (Math.abs(Math.abs(a.hip.z) - Math.abs(b.hip.z)) > zScale * 0.75) return null
    pairs.push({ x: (a.hip.x + b.hip.x) * 0.5, legs: [a, b] })
  }
  pairs.sort((a, b) => b.x - a.x)
  const rows = new Array(legs.length)
  for (let rank = 0; rank < pairs.length; rank++) {
    for (const item of pairs[rank].legs) {
      const right = Math.sign(item.hip.z) > 0
      rows[item.index] = (rank + Number(right)) % 2
    }
  }
  return rows
}

function candidateKnee(hip, knee, ankle, upperLength, lowerLength) {
  const axis = ankle.clone().sub(hip)
  const distance = axis.length()
  if (distance < EPS) return null
  axis.multiplyScalar(1 / distance)
  const along = (upperLength * upperLength - lowerLength * lowerLength + distance * distance) / (2 * distance)
  const heightSq = upperLength * upperLength - along * along
  if (heightSq < -1e-7) return null
  let bend = knee.clone().sub(hip)
  bend.addScaledVector(axis, -bend.dot(axis))
  if (bend.lengthSq() < 1e-10) {
    const side = Math.abs(axis.z) < 0.85 ? new T.Vector3(0, 0, Math.sign(hip.z) || 1) : new T.Vector3(1, 0, 0)
    bend.crossVectors(axis, side)
  }
  if (bend.lengthSq() < 1e-10) return null
  return hip.clone().addScaledVector(axis, along).addScaledVector(bend.normalize(), Math.sqrt(Math.max(0, heightSq)))
}

function directionInParent(worldDirection, parent) {
  if (!parent) return worldDirection.clone().normalize()
  const inverse = parent.matrixWorld.clone().invert()
  return worldDirection.clone().transformDirection(inverse).normalize()
}

function angleBetween(a, b) {
  return Math.acos(T.MathUtils.clamp(a.clone().normalize().dot(b.clone().normalize()), -1, 1))
}

function prepareLeg(leg, index, planeY, limits, itemTipLocal = null) {
  const hip = leg.coxa.getWorldPosition(new T.Vector3())
  const knee = leg.tibia.getWorldPosition(new T.Vector3())
  const ankle = leg.tarsus.getWorldPosition(new T.Vector3())
  const tipLocal = itemTipLocal ?? footTipLocal(leg)
  const toe = tipLocal ? footTipWorld(leg, tipLocal) : null
  if (!finiteVector(toe)) return { failure: `leg ${index}: no toe` }

  const upperLength = hip.distanceTo(knee)
  const lowerLength = knee.distanceTo(ankle)
  const footOffset = toe.clone().sub(ankle)
  const reach = upperLength + lowerLength
  if (!(upperLength > EPS && lowerLength > EPS && footOffset.length() > EPS)) return { failure: `leg ${index}: zero segment` }

  let targetToe = toe.clone()
  targetToe.y = planeY
  let targetAnkle = targetToe.clone().sub(footOffset)
  const dy = targetAnkle.y - hip.y
  const maxD = reach - limits.reachMargin
  const minD = Math.abs(upperLength - lowerLength) + limits.reachMargin
  if (Math.abs(dy) >= maxD) return { failure: `leg ${index}: plane beyond vertical reach` }
  const maxR = Math.sqrt(Math.max(0, maxD * maxD - dy * dy))
  const minR = dy * dy < minD * minD ? Math.sqrt(Math.max(0, minD * minD - dy * dy)) : 0
  const radial = Math.hypot(targetAnkle.x - hip.x, targetAnkle.z - hip.z)
  const fittedR = T.MathUtils.clamp(radial, minR, maxR)
  const shift = Math.abs(fittedR - radial)
  if (shift > Math.min(limits.maxHorizontalShift, reach * limits.maxHorizontalFraction)) return { failure: `leg ${index}: horizontal correction ${shift.toFixed(3)}` }
  if (radial > EPS && shift > 0) {
    const ratio = fittedR / radial
    targetAnkle.x = hip.x + (targetAnkle.x - hip.x) * ratio
    targetAnkle.z = hip.z + (targetAnkle.z - hip.z) * ratio
    targetToe.x = targetAnkle.x + footOffset.x
    targetToe.z = targetAnkle.z + footOffset.z
  }

  const targetKnee = candidateKnee(hip, knee, targetAnkle, upperLength, lowerLength)
  if (!targetKnee) return { failure: `leg ${index}: knee solve` }
  const hipAngle = angleBetween(knee.clone().sub(hip), targetKnee.clone().sub(hip))
  const kneeAngle = angleBetween(ankle.clone().sub(knee), targetAnkle.clone().sub(targetKnee))
  if (hipAngle > limits.maxHipAngle || kneeAngle > limits.maxKneeAngle) return { failure: `leg ${index}: angle hip ${T.MathUtils.radToDeg(hipAngle).toFixed(1)} knee ${T.MathUtils.radToDeg(kneeAngle).toFixed(1)}` }

  return { index, leg, hip, knee, ankle, toe, tipLocal, footOffset, targetKnee, targetAnkle, targetToe, hipAngle, kneeAngle }
}

function applyPlan(item) {
  const { leg, hip, knee, targetKnee, targetAnkle, tipLocal } = item
  const originalFoot = item.footOffset.clone()

  const upperCurrent = knee.clone().sub(hip)
  const upperTarget = targetKnee.clone().sub(hip)
  const upperLocalCurrent = directionInParent(upperCurrent, leg.coxa.parent)
  const upperLocalTarget = directionInParent(upperTarget, leg.coxa.parent)
  leg.coxa.quaternion.premultiply(_q0.setFromUnitVectors(upperLocalCurrent, upperLocalTarget))
  leg.coxa.updateWorldMatrix(true, true)

  const movedKnee = leg.tibia.getWorldPosition(new T.Vector3())
  const movedAnkle = leg.tarsus.getWorldPosition(new T.Vector3())
  const lowerCurrent = movedAnkle.clone().sub(movedKnee)
  const lowerTarget = targetAnkle.clone().sub(movedKnee)
  const lowerLocalCurrent = directionInParent(lowerCurrent, leg.tibia.parent)
  const lowerLocalTarget = directionInParent(lowerTarget, leg.tibia.parent)
  leg.tibia.quaternion.premultiply(_q0.setFromUnitVectors(lowerLocalCurrent, lowerLocalTarget))
  leg.tibia.updateWorldMatrix(true, true)

  // Counter-rotate the tarsus so the contact segment keeps its world-space
  // direction while the tibia reaches its new ankle point.
  const tarsusParent = leg.tarsus.parent
  const invParent = tarsusParent.matrixWorld.clone().invert()
  const currentToe = footTipWorld(leg, tipLocal)
  const currentAnkle = leg.tarsus.getWorldPosition(new T.Vector3())
  const currentFootLocal = currentToe.clone().sub(currentAnkle).transformDirection(invParent)
  const targetFootLocal = originalFoot.clone().transformDirection(invParent)
  leg.tarsus.quaternion.premultiply(_q0.setFromUnitVectors(currentFootLocal, targetFootLocal))
  leg.tarsus.updateWorldMatrix(true, true)
}

/**
 * Fit a supported six-legged kit rig to a common local +Y contact plane.
 *
 * Returns null for special or unsupported anatomy. Otherwise the returned
 * `feet`, `hips`, and `rows` arrays use `model.rig.legs` order. Positions are
 * Three.js model-world coordinates in the builder's original units.
 */
export function fitStance(key, model) {
  if (!model?.group || !Array.isArray(model.rig?.legs) || model.rig.legs.length !== 6 || BAD_TAXA.has(key)) return null
  const cached = fittedModels.get(model)
  if (cached?.key === key) return cachedResult(cached.result)

  const group = model.group
  const legs = model.rig.legs
  group.updateMatrixWorld(true)
  const roots = new Set(legs.map((leg) => leg.coxa))
  const box = new T.Box3().setFromObject(group)
  const rows = pairLegs(legs, box)
  if (!rows || rows.length !== 6) return null

  const frames = legs.map((leg, index) => {
    const hip = leg.coxa.getWorldPosition(new T.Vector3())
    const knee = leg.tibia.getWorldPosition(new T.Vector3())
    const ankle = leg.tarsus.getWorldPosition(new T.Vector3())
    const tipLocal = footTipLocal(leg)
    const toe = tipLocal ? footTipWorld(leg, tipLocal) : null
    return finiteVector(toe) ? { leg, index, hip, knee, ankle, toe, tipLocal } : null
  })
  if (frames.some((x) => !x)) return null

  const toeYs = frames.map((x) => x.toe.y)
  const bodyBottom = bodyFloorY(model, roots)
  if (!Number.isFinite(bodyBottom)) return null
  const bodyHeight = Math.max(box.max.y - box.min.y, 1e-4)
  const clearance = Math.max(bodyHeight * 0.015, 0.006)
  const planeY = Math.min(median(toeYs), bodyBottom - clearance)
  const size = Math.max(box.getSize(_v0).length(), 0.1)
  const fitTolerance = Math.max(1e-5, size * 1e-4)
  const existingSpread = Math.max(...toeYs) - Math.min(...toeYs)
  const existingPlane = median(toeYs)
  if (existingSpread <= fitTolerance && existingPlane <= bodyBottom - Math.max(bodyHeight * 0.005, 0.002)) {
    const result = {
      feet: frames.map((frame) => frame.toe.clone()),
      hips: frames.map((frame) => frame.hip.clone()),
      rows,
      planeY: existingPlane,
      residual: existingSpread,
    }
    fittedModels.set(model, { key, result })
    return cachedResult(result)
  }
  const limits = {
    reachMargin: size * 0.008,
    maxHorizontalShift: size * 0.045,
    maxHorizontalFraction: 0.11,
    maxHipAngle: T.MathUtils.degToRad(52),
    maxKneeAngle: T.MathUtils.degToRad(62),
  }
  const plans = frames.map((frame) => prepareLeg(frame.leg, frame.index, planeY, limits, frame.tipLocal))
  const failed = plans.find((plan) => plan?.failure)
  if (failed || plans.some((plan) => !plan)) return null

  // Apply only after all six legs pass reachability and pose limits.
  const previous = legs.map((leg) => ({
    coxa: leg.coxa.quaternion.clone(),
    tibia: leg.tibia.quaternion.clone(),
    tarsus: leg.tarsus.quaternion.clone(),
  }))
  for (const plan of plans) applyPlan(plan)
  group.updateMatrixWorld(true)

  const feet = frames.map((frame) => footTipWorld(frame.leg, frame.tipLocal))
  const hips = legs.map((leg) => leg.coxa.getWorldPosition(new T.Vector3()))
  const invalidFeet = feet.some((p) => !finiteVector(p))
  const residual = invalidFeet ? Infinity : Math.max(...feet.map((p) => Math.abs(p.y - planeY)))
  if (invalidFeet || residual > fitTolerance) {
    legs.forEach((leg, i) => {
      leg.coxa.quaternion.copy(previous[i].coxa)
      leg.tibia.quaternion.copy(previous[i].tibia)
      leg.tarsus.quaternion.copy(previous[i].tarsus)
    })
    group.updateMatrixWorld(true)
    return null
  }

  for (const leg of legs) {
    if (leg.rest?.coxa) leg.rest.coxa.copy(leg.coxa.rotation)
    if (leg.rest?.femur) leg.rest.femur.copy(leg.femur.rotation)
    if (leg.rest?.tibia) leg.rest.tibia.copy(leg.tibia.rotation)
    if (leg.rest?.tarsus) leg.rest.tarsus.copy(leg.tarsus.rotation)
  }
  const result = { feet, hips, rows, planeY, residual }
  fittedModels.set(model, { key, result })
  return cachedResult(result)
}
