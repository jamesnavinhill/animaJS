import * as T from 'three'
import { fitStance } from './stance.mjs'
import { stripedAbdomen, paintedShell, coat } from './temperate.mjs'

const p = new T.Vector3(), q = new T.Vector3()
const floorSamples = (object, test = v => -v.y) => {
  const best = new T.Vector3()
  let rank = -Infinity
  object.traverse(m => {
    if (!m.isMesh) return
    const a = m.geometry.attributes.position
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)
      const score = test(p)
      if (score > rank) { best.copy(p); rank = score }
    }
  })
  return best
}

function shell(group, center, radii, color, name = 'underbody') {
  const geometry = new T.SphereGeometry(1, 21, 13)
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }))
  mesh.position.fromArray(center)
  mesh.scale.fromArray(radii)
  mesh.name = name
  group.add(mesh)
  return mesh
}

// The original separate spot meshes can disappear into the curved cover.
// Put all seven pigment patches and the centre seam on the surface itself.
function spottedCover(group,anchors) {
  for (const part of [...group.children]) {
    if ([0xe2382a,0x231a17,0x15110f,0xf2ede0].includes(part.material?.color.getHex())) part.removeFromParent()
  }
  const geo=new T.SphereGeometry(1,144,92)
  const p=geo.attributes.position
  for (let i=0;i<p.count;i++) {
    const y=p.getY(i)
    p.setXYZ(i,-0.096+0.291*p.getX(i),0.014+(y>0?0.33:0.172)*y,0.308*p.getZ(i))
  }
  geo.computeVertexNormals()
  const cover=new T.Mesh(geo,new T.MeshStandardMaterial())
  const spots=[[0.057,0,0.046,0.065],[0.009,0.201,0.049,0.043],
    [-0.126,0.107,0.058,0.054],[-0.252,0.155,0.044,0.045]]
  paintedShell(cover,1,(x,y,z)=>{
    if (y<0) return 0x251810
    if (spots.some(([u,v,a,b])=>((x-u)/a)**2+((z-v)/b)**2<1)) return 0x15110f
    if (x>0.042 && x<0.112 && z>0.052 && z<0.094 && x>0.094-z*0.45) return 0xf3e7c7
    if (z<0.004) return 0x692311
    return y<0.038?0x911d12:0xdf3020
  })
  cover.name='seven-spots'
  group.add(cover)
  const crown=(x,z)=>new T.Vector3(x,0.014+0.33*Math.sqrt(1-((x+0.096)/0.291)**2-(z/0.308)**2),z).add(group.position)
  anchors.elytra=crown(-0.096,0)
  anchors.spot=crown(-0.126,0.107)
}

// Close open joints in the original teaching poses. The new surfaces go
// into the same opaque batch. All coordinates here are builder-local cm.
function reinforce(key, group) {
  const plate = (c, r, color) => shell(group, c, r, color)
  if (key === 'ladybird' || key === 'leaf-beetle') {
    const red = key === 'ladybird'
    plate([-0.045, -0.084, 0], [0.316, 0.111, 0.224], red ? 0x251810 : 0x28251c)
    plate([0.174, -0.066, 0], [0.118, 0.09, 0.173], 0x241e15)
    for (const s of [-1, 1]) {
      if (red) {
        plate([0.228, 0.122, 0.135 * s], [0.064, 0.046, 0.061], 0xe9dfbd)
        plate([0.334, 0.059, 0.042 * s], [0.029, 0.021, 0.024], 0xe9dfbd)
        plate([0.358, 0, 0.092 * s], [0.036, 0.035, 0.034], 0x130e09)
      }
    }
  }
  if (key === 'diving-beetle' || key === 'water-scavenger') {
    const dive = key === 'diving-beetle'
    plate(dive ? [-0.38, 0.018, 0] : [-0.32, 0.12, 0],
      dive ? [1.48, 0.442, 0.978] : [1.45, 0.493, 1.058], dive ? 0x1e2b1d : 0x131b1c)
    plate([1.13, 0.02, 0], [0.32, 0.327, 0.655], 0x1e281e)
  }
  if (key === 'firefly') {
    plate([0.327, 0, 0], [0.327, 0.13, 0.233], 0x3e2418)
    plate([-0.715, 0.019, 0], [0.151, 0.117, 0.193], 0xa8ba58).name = 'lantern'
  }
  if (key === 'earwig') {
    plate([0.319, -0.003, 0], [0.15, 0.093, 0.141], 0x422c1e)
    plate([0.854, 0.019, 0], [0.089, 0.071, 0.113], 0x2e2117)
  }
  if (key === 'honeybee') {
    for (const part of [...group.children]) {
      if (part.material?.color.getHex()===0x150f09 || [0xe5a12b,0xc99a52].includes(part.children[0]?.material?.color.getHex())) {
        part.removeFromParent()
      }
    }
    stripedAbdomen(group,true)
    plate([0.224, -0.01, 0], [0.242, 0.142, 0.145], 0x4e3822)
    plate([0.224,0.058,0],[0.22,0.174,0.159],0x83512a)
    coat(group,[0.224,0.058,0],[0.22,0.174,0.159],0xd4a15b,780,0.039)
    plate([0.525,0.04,0],[0.107,0.116,0.121],0x2d1f15)
    plate([0.414, 0.012, 0], [0.089, 0.076, 0.084], 0x281910)
    for (const s of [-1, 1]) plate([0.541, 0.061, 0.116 * s], [0.066, 0.079, 0.043], 0x241b0e)
  }
}

// The source attaches these details to the leg's outer container. Fit them
// to the actual posed tarsus or tibia and account for the mirrored parent.
function fitLegDetails(key, model, feet) {
  const {group,rig,anchors} = model
  for (const [i,leg] of rig.legs.entries()) {
    const parent=leg.coxa.parent
    const side=Math.sign(feet[i].z-group.position.z)
    const details=parent.children.filter(c=>c.isMesh)
    if (key==='house-fly') {
      const pads=details.filter(c=>c.name==='pulvillus')
      for (const [j,pad] of pads.entries()) {
        const centre=feet[i].clone().add(new T.Vector3(0.002,0.0077,j?0.009:-0.009))
        pad.position.copy(parent.worldToLocal(centre))
        pad.material.color.setHex(0x987e5a)
      }
      if (side>0 && feet[i].x>0 && feet[i].x<0.18) anchors.pulvillus.copy(feet[i])
    } else if (key==='honeybee' && details.length===2) {
      const centre=leg.tibia.getWorldPosition(new T.Vector3()).lerp(leg.tarsus.getWorldPosition(q),0.54)
      for (const [j,mesh] of details.entries()) {
        const at=centre.clone()
        at.z+=side*(j?0.091:0.034)
        if (j && side>0) anchors.pollenBasket.copy(at)
        mesh.position.copy(parent.worldToLocal(at))
      }
    }
  }
  group.updateMatrixWorld(true)
}

function joinCoxae(group, legs) {
  for (const leg of legs) {
    const at = leg.coxa.getWorldPosition(new T.Vector3()).sub(group.position)
    const length = at.distanceTo(leg.tibia.getWorldPosition(q).sub(group.position))
    if (length < 0.001) continue
    const r = Math.min(0.19 * length, 0.29 * Math.abs(at.z))
    const color = group.getObjectByName('head')?.material?.color || 0x33231a
    const bridge = new T.Mesh(new T.CylinderGeometry(r * 0.87, r * 1.41, 1, 8), new T.MeshStandardMaterial({ color }))
    const inner = new T.Vector3(at.x, at.y + r * 1.9, at.z * 0.18)
    const along = at.clone().sub(inner)
    bridge.position.lerpVectors(at, inner, 0.5)
    bridge.scale.y = along.length() + r * 0.72
    bridge.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize())
    group.add(bridge)
    shell(group, at.toArray(), [r, r, r], color)
  }
}

function placeTip(leg, target) {
  const hip = leg.coxa.getWorldPosition(new T.Vector3())
  for (let i = 0; i < 4; i++) {
    const tip = floorSamples(leg.tarsus)
    if (Math.abs(tip.y - target) < 1e-5) break
    const current = tip.sub(hip)
    const reach = current.length()
    const y = T.MathUtils.clamp(target - hip.y, -0.96 * reach, 0.96 * reach)
    const goal = current.clone()
    goal.y = 0
    goal.setLength(Math.sqrt(Math.max(0, reach ** 2 - y ** 2)))
    goal.y = y
    const parent = leg.coxa.parent.matrixWorld.clone().invert()
    const delta = new T.Quaternion().setFromUnitVectors(current.transformDirection(parent), goal.transformDirection(parent))
    leg.coxa.quaternion.premultiply(delta)
    leg.coxa.updateWorldMatrix(true, true)
  }
}

// Four tagged legs are intentional for mantises and grasshoppers. Their
// specialised forelegs or jumping legs remain attached to the main mesh.
export function fitContact(key, model, motion) {
  const { group, rig = {} } = model
  const legs = rig.legs || []
  if (key==='ladybird') spottedCover(group,model.anchors)
  reinforce(key, group)
  if (key==='honeybee') {
    delete model.anchors.stinger
    for (const wing of rig.wings) wing.pivot.traverse(part=>{
      if (!part.isMesh || part.material.opacity<0.5) return
      part.name='vein'
      part.material.color.setHex(0x75532f)
      part.material.opacity=0.63
    })
  }
  group.updateMatrixWorld(true)
  if (!legs.length) return null
  const fitted = motion === 'dive' || motion === 'skate' ? null : fitStance(key, model)
  const hips = legs.map(leg => leg.coxa.getWorldPosition(new T.Vector3()))
  if (motion === 'dive') return { hips, feet: legs.map(l => floorSamples(l.tarsus)) }
  const roots = new Set([...legs.map(l => l.coxa), ...(rig.wings || []).map(w => w.pivot)])
  let lower = Infinity
  group.traverse(o => {
    if (!o.isMesh) return
    let node = o
    while (node && !roots.has(node)) node = node.parent
    if (!node) lower = Math.min(lower, floorSamples(o).y)
  })
  const raw = legs.map(l => floorSamples(l.tarsus).y).sort((a,b) => a - b)
  const size = new T.Box3().setFromObject(group, true).getSize(q).length()
  const median = raw[Math.floor((raw.length - 1) / 2)]
  const clearanceFactor = key === 'honeybee' || key === 'house-fly' ? 0.035 : 0.015
  const plane = motion === 'skate' ? hips[0].y - 0.316 : motion === 'leap'
    ? median - 0.01 * size : Math.min(median, lower - clearanceFactor * size)
  if (!fitted || Math.abs(fitted.planeY - plane) > size * 0.00005) {
    for (const leg of legs) placeTip(leg, plane)
  }
  if (motion !== 'skate' && !['drift','search','patrol','dart'].includes(motion)) joinCoxae(group, legs)
  group.updateMatrixWorld(true)
  lower = Infinity
  group.traverse(o => {
    if (!o.isMesh) return
    let node = o
    while (node && !roots.has(node)) node = node.parent
    if (!node) lower = Math.min(lower, floorSamples(o).y)
  })
  const feet = legs.map(leg => floorSamples(leg.tarsus))
  if (key==='house-fly'||key==='honeybee') fitLegDetails(key,model,feet)
  return { hips, feet, plane, lower }
}
