import * as T from 'three'
import { addCloseDetail } from '../src/detail.js'
import { loadInsectWorld } from '../src/loader.js'
import {
  makeInsectView, makeInsectGroup, makeBumblebee, makeDragonfly, makeGroundBeetle,
  makeCaddisfly, makeDamselfly, makeHawkMoth, makeHoverfly, makeWhirligig,
  disposeInsectLibrary, makeFrame, makeAnimalMotion, animalSpecies as insectSpecies, animalPackFiles as packFiles,
} from '../src/index.js'
import { clamp, mod, orient, smooth, offset } from '../src/frame.js'
import { makePlot, freePlot, canopy } from './habitat.js'
import { makeWake, makeReflection } from './wake.js'
import { aviary, birdFlight } from './aviary.js'
import { makeVoleHunt } from '../src/hunt.js'
import { hunting, fieldSite, suitability } from './sites.js'

export const labels = Object.fromEntries(Object.values(insectSpecies).map(s => [s.key, [s.name, s.latin]]))
export const core = Object.keys(labels).slice(0, 3)
export const crepuscular = key => ['caddisfly', 'firefly', 'silk-moth', 'dobsonfly', 'mosquito','edible-dormouse','glow-worm',
  'tawny-owl','barn-owl','eagle-owl','wood-mouse','common-mosquito','common-pipistrelle','hedgehog'].includes(key)
const embeddedPacks = null
export function loadPack(pack) {
  const { near, far } = packFiles(pack)
  const asset = name => embeddedPacks ? embeddedPacks[name] : new URL('../assets/' + name, import.meta.url)
  return loadInsectWorld(asset(near), asset(far))
}
const magnification = {
  dragonfly: 2.45, bumblebee: 2.76, 'ground-beetle': 2.48, damselfly: 2.58,
  hoverfly: 4.35, 'hawk-moth': 2.49, 'whirligig-beetle': 3.18, caddisfly: 2.63,
}
// Antennae, ovipositors and long hind legs can exceed the body length.
// Frame the thorax more closely for these species in the macro lens only.
const closeLens = new Set(['great-green','katydid','stick-insect','mantis','cricket','locust','ichneumon-wasp',
  'longhorn-beetle','mosquito','crane-fly','lacewing','mantidfly','hercules-beetle','dead-leaf-butterfly'])
const bg = new T.Color(0x9ca9a2)

export async function createRenderer(canvas, backend, bench) {
  const options = { canvas, antialias: true, alpha: false }
  let renderer
  if (backend === 'gpu') {
    const { WebGPURenderer } = await import('three/webgpu')
    renderer = new WebGPURenderer({ ...options, trackTimestamp: bench })
    await renderer.init()
    if (!renderer.backend.isWebGPUBackend) {
      renderer.dispose()
      throw new Error('WebGPU is unavailable in this browser.')
    }
  } else {
    renderer = new T.WebGLRenderer(options)
    if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 is required.')
  }
  renderer.info.autoReset = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  return renderer
}

// Only the close-up rig gets a local light. A field instance needs just
// the emissive ventral plates baked into the model.
function lanternLight(scene,group) {
  const mesh=group.parts.find(p=>p.part==='lantern'&&!p.coarse).mesh
  const light=new T.PointLight(0xc0fc49,0.000032,0.017)
  const matrix=new T.Matrix4()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(48,48,1,48,48,48)
  g.addColorStop(0,'#e4ff83')
  g.addColorStop(0.25,'#caff596a')
  g.addColorStop(0.56,'#bcff3729')
  g.addColorStop(1,'#aff93900')
  ctx.fillStyle=g
  ctx.fillRect(0,0,96,96)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const halo=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,opacity:0.48,
    transparent:true,depthWrite:false,depthTest:false,toneMapped:false}))
  halo.scale.setScalar(0.0098)
  scene.add(halo,light)
  return {
    update(active) {
      light.visible=halo.visible=active
      if(!active) return
      mesh.getMatrixAt(0,matrix)
      light.position.set(0,-0.00128,0).applyMatrix4(matrix).applyMatrix4(group.root.matrixWorld)
      halo.position.copy(light.position)
    },
    dispose(){ halo.material.dispose();map.dispose() },
  }
}

function lightRig(scene) {
  const sky = new T.HemisphereLight(0xebf3ff, 0xcda675, 1.74)
  const sun = new T.DirectionalLight(0xffedcb, 3.28)
  const rim = new T.DirectionalLight(0xfff3d9, 2.64)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.00022
  sun.shadow.radius = 1.8
  scene.add(sky, sun, sun.target, rim, rim.target)
  const frame = makeFrame()
  return function illuminate(site, target, span, settings) {
    const noon = settings.hour === 14, night = settings.hour === 23
    const cloud = settings.weather !== 'sun'
    const exposure = night ? settings.species==='glow-worm'?0.46:0.26 : noon ? 1 : 0.82
    sky.intensity = (cloud ? 2.16 : 1.67) * exposure
    sun.intensity = (cloud ? 0.91 : 3.26) * exposure
    rim.intensity = night?1.26:(cloud ? 1.42 : 2.41) * exposure
    rim.color.setHex(night?0x83a6f1:0xfff3d9)
    sun.color.setHex(night ? 0xa2c8ea : noon ? 0xfff1d8 : 0xffbc82)
    sky.color.setHex(night ? 0x7ca9df : 0xe7f3ff)
    sky.position.copy(site.up)
    frame.position.copy(target)
    orient(frame, site.up, site.forward)
    offset(sun.position, frame, 1.2 * span, (noon ? 2.3 : 1.24) * span, 1.16 * span)
    offset(rim.position, frame, -0.75 * span, 0.94 * span, -1.7 * span)
    if(site.state==='swim'||site.state==='wade'||hunting(settings)){
      rim.intensity*=0.64
      offset(rim.position,frame,0.43*span,2.1*span,-1.34*span)
    }
    if(settings.species==='mute-swan'&&site.state==='flight'){
      sun.intensity*=0.69
      rim.intensity*=0.63
    }
    sun.target.position.copy(target)
    rim.target.position.copy(target)
    const c = sun.shadow.camera
    if (c.right !== span) {
      c.left = c.bottom = -span
      c.right = c.top = span
      c.near = 0.001
      c.far = span * 6
      c.updateProjectionMatrix()
      sun.shadow.normalBias = span * 0.00045
    }
  }
}

// Camera is strictly downstream of the evaluated poses. No phase depends on
// the camera. Local tangent axes remain stable when following a tight turn.
function makeCameraRig(camera) {
  const aim = new T.Vector3(), right = new T.Vector3(), base = makeFrame()
  const face = new T.Vector3(), head = new T.Vector3()
  const up = new T.Vector3(), forward = new T.Vector3(), point = new T.Vector3(), aligned = makeFrame()
  return function frameCamera(settings, plot, poses, models, seconds) {
    const { species, yaw, elevation, zoom, camera: mode } = settings
    const pose = poses[species], model = models.get(species)
    const macro = mode === 'macro'
    const portrait = camera.aspect < 0.96
    const bird=model.kind==='bird', flight=bird && pose.flight, flock=bird&&settings.activity==='flock'
    const hunt=hunting(settings),large=bird&&!hunt
    const design = flock?model.span*8.27:flight?model.span*1.94:
      model.fit ? model.fit * (model.motion === 'flutter' ? 2.34 : bird?2.12:2.46) : model.span * magnification[species]
    const center = plot.ground.sample(0, -0.136, seconds, base)
    up.copy(pose.up)
    forward.copy(center.forward)
    aim.copy(pose.position)
    if (pose.contact) {
      orient(aligned, pose.up, pose.forward, pose.bank, pose.pitch)
      aim.addScaledVector(aligned.up, -pose.contact.y).addScaledVector(aligned.forward, -pose.contact.x)
        .addScaledVector(aligned.across, -pose.contact.z)
    }
    if (model.focus && macro && !flight) {
      orient(aligned, pose.up, pose.forward, pose.bank, pose.pitch)
      const [x, y, z] = model.focus
      aim.addScaledVector(aligned.forward, x).addScaledVector(aligned.up, y).addScaledVector(aligned.across, z)
      if (model.motion === 'flutter' && insectSpecies[species].pack !== 'butterflies') {
        aim.addScaledVector(aligned.up, model.fit * (0.22 - 0.15 * pose.flight))
          .addScaledVector(aligned.forward, -model.fit * 0.08)
      }
    }
    if (macro && species === 'hoverfly') aim.addScaledVector(pose.up, -0.008)
    let az = 0.48, el = species === 'dragonfly' ? 0.52 : species === 'bumblebee' ? 0.37 : 0.51
    let distance = design
    let fov = 32
    let subject = species
    if (species === 'whirligig-beetle') el = 0.85
    if (macro && closeLens.has(species)) distance *= 0.80
    if (model.motion === 'flutter' || model.motion === 'silk') el = 0.89
    if (insectSpecies[species].pack === 'butterflies') {
      // Keep the lens stable while the subject folds or opens its wings.
      const folded=species==='comma'||species==='brimstone'||species==='common-blue'
      el=folded?0.42:species==='meadow-brown'?0.79:1.12
      az=folded?0.21:species==='meadow-brown'?0.55:0.84
      if (macro && folded) aim.addScaledVector(pose.up,model.span*0.164)
    }
    if (macro && (species==='great-green'||model.motion==='hop') && !settings.studio) {
      // Leave some of the jump in frame instead of tracking away its height.
      aim.addScaledVector(pose.up,-0.44*Math.min(1,zoom)*Math.max(0,pose.rise))
    }
    if (model.motion === 'skate' || model.motion === 'dive') el = 0.81
    if (macro && model.motion === 'skate') distance *= 0.89
    if (model.motion === 'glow') { el = 0.16; az = -0.81 }
    if (bird) {
      forward.copy(pose.forward)
      const owl=insectSpecies[species].profile==='owl'
      az=flight?0.79:owl?1.36:0.47
      el=flock?0.62:flight?0.53:owl?0.105:pose.state==='swim'?0.328:0.153
      if (pose.state==='swim') aim.addScaledVector(pose.up,model.fit*0.056)
      if (macro && !flock && flight) distance*=0.992
    } else if (model.kind==='mammal'||model.kind==='reptile'||model.kind==='annelid'||model.kind==='amphibian'||species==='glow-worm') {
      forward.copy(pose.forward)
      el=species==='glow-worm'?0.326:species==='earthworm'?0.74:model.motion==='crawl'?0.706:model.motion==='hop'?0.211:0.314
      az=species==='glow-worm'?-0.39:model.motion==='hop'?0.603:0.39
      if (macro) distance*=model.motion==='hop'?0.94:species==='common-shrew'?0.765:0.85
    }
    if(macro&&model.motion==='stride'){
      el=0.135
      az=settings.activity==='jump'?0.12:0.39
      if(settings.activity==='jump'){
        aim.addScaledVector(pose.up,-0.055*pose.rise+0.063*model.anchors.scale)
        distance*=1.247
      } else if(['sit','groom'].includes(settings.activity)){
        aim.addScaledVector(pose.up,0.057*model.anchors.scale)
        az=0.73
        distance*=0.896
      } else if(settings.activity==='sleep'){
        aim.addScaledVector(pose.up,0.022*model.anchors.scale)
        az=0.46
        el=0.32
        distance*=0.805
      }
    }
    if(macro&&['bound','amble'].includes(model.motion)) {
      distance*=species==='red-squirrel'?1.26:1.04
      el=species==='hedgehog'?0.23:0.192
      az=0.482
      aim.addScaledVector(pose.up,-0.24*(pose.rise??0))
    }
    if(macro&&model.motion==='hawking'){
      forward.copy(pose.forward)
      el=0.56;az=0.96
      distance=model.fit*2.08
    }
    if(macro&&model.motion==='swarm'){
      forward.copy(pose.forward)
      el=0.286;az=0.52
      distance*=0.744
    }
    if(macro&&model.kind==='fish'){
      forward.copy(pose.forward)
      el=0.059;az=0.33
      distance*=0.817
    }
    if(macro&&model.kind==='mollusc'){
      forward.copy(pose.forward)
      el=species==='roman-snail'?.184:.237
      az=species==='roman-snail'?.073:.32
      distance*=0.771
    }
    if(macro&&model.kind==='reptile') {
      el=model.motion==='scuttle'?0.305:0.744
      az=model.motion==='scuttle'?0.225:0.291
    }
    if(macro&&!hunt&&zoom<.89&&pose.skin&&['stride','scuttle','slither','school'].includes(model.motion)) {
      // Long animals can have most of their face outside a crop centred
      // on the torso. Ease the focus onto the animated skull as we zoom.
      const {headBone,head:anchor,eyes,eyeLeft,eyeRight}=model.anchors
      if(eyeLeft&&eyeRight)face.fromArray(eyeLeft).lerp(head.fromArray(eyeRight),.5)
      else if(eyes)face.fromArray(eyes[0]).lerp(head.fromArray(eyes[1]),.5)
      else face.fromArray(anchor)
      const id=headBone??(model.motion==='stride'?4:0)
      face.applyMatrix4(pose.skin[id])
      offset(head,pose,face.x,face.y,face.z)
      const tight=1-smooth(.2,.89,zoom)
      aim.lerp(head,tight)
      if(model.motion==='slither')el-=.467*tight
    }
    if(hunt&&macro) {
      const t=mod(seconds,16),target=poses['common-vole']
      const chase=smooth(1.48,3.54,t)*(1-smooth(5.25,5.98,t))
      const contact=smooth(4.43,5.97,t)*(1-smooth(7.05,9.55,t))
      const watch=chase*0.49
      if(target.visible) aim.lerp(target.position,watch)
      const depart=smooth(6.32,9.82,t)
      aim.addScaledVector(pose.up,0.076*contact+0.106*chase)
      aim.addScaledVector(pose.forward,.106*depart)
      el=0.25+0.23*chase-0.084*contact-.095*depart
      az=0.55+0.29*Math.sin(t*0.5)-1.04*depart
      distance=1.52+1.071*chase-0.259*contact+Math.max(0,model.span-0.75)*1.13+.37*depart
    }
    if (mode === 'two') {
      distance = 2
      fov = 37
      el = 0.49
    } else if (mode === 'wide') {
      up.copy(center.up)
      aim.copy(plot.planet?.center ?? center.position)
      if (large&&plot.planet) aim.multiplyScalar(8)
      distance = (plot.planet ? 3.88 : hunt?3.5:1.71)*(large?8:1)
      fov = 42
      el = plot.planet ? 0.97 : 0.65
      az = plot.planet ? -0.46 : 0.32
    } else if (mode === 'back' && plot.planet) {
      up.copy(center.up).negate()
      aim.copy(plot.planet.center)
      el = 1.558
      if(large) aim.multiplyScalar(8)
      distance = large?32:3.6
      fov = 43
    } else if (mode === 'ride' && (!core.includes(species)||settings.biome)) {
      const u = (1 - Math.cos(seconds * Math.PI / 8)) / 2
      distance = design + ((bird?Math.max(8,design*1.6):Math.max(0.86,design)) - design) * (1 - u) ** 4
      az += 0.84 * Math.sin(seconds * Math.PI / 8)
      el += 0.21 * u
    } else if (mode === 'ride') {
      const time = mod(seconds, 16)
      const subjects = [poses.dragonfly, poses.bumblebee, poses['ground-beetle']]
      const i = time < 5 ? 0 : time < 10.5 ? 1 : 2
      const u = (time - [0, 5, 10.5][i]) / [5, 5.5, 5.5][i]
      const current = subjects[i]
      subject = core[i]
      aim.copy(current.position)
      if (current.contact) aim.addScaledVector(current.up, -current.contact.y)
      up.copy(current.up)
      az = [-0.46, 0.86, 0.31][i] + [0.81, -0.72, 0.66][i] * u
      el = [0.41, 0.24, 0.65][i] + [0.22, 0.28, -0.39][i] * u
      distance = [0.274, 0.081, 0.122][i] + [1.73, 0.68, 0.39][i] * (1 - smooth(0, 0.82, u))
      fov = 38
    }
    if (mode !== 'two') distance *= zoom
    if (portrait) {
      const ratio=bird?1.05:model.motion==='stride'?1.186:model.kind==='reptile'?1.17:model.kind==='fish'?1.125:.88
      distance *= mode === 'two' ? 1 : Math.max(1.05,ratio/camera.aspect)
      if(macro&&model.motion==='stride'&&zoom>.8) {
        aim.addScaledVector(pose.forward,-.047*model.span)
        aim.addScaledVector(pose.up,-.052*model.span)
      }
    }
    if (macro && species === 'bumblebee') distance *= 1 + 0.42 * pose.flight
    if (macro && (species === 'ground-beetle' || species === 'whirligig-beetle' ||
      ['walk','trail','scurry','jump','spring','leap','skate','dive','glow','tucked'].includes(model.motion))) forward.copy(pose.forward)
    if (macro && species === 'dragonfly') {
      forward.copy(pose.forward)
      up.copy(center.up).lerp(pose.up, plot.planet ? 0.97 : 0.26).normalize()
    }
    orient(base, up, forward)
    az += yaw
    const minAngle = !macro || settings.studio ? -1.49 :
      bird&&!flight?0.071:model.kind==='mammal'||model.kind==='amphibian'||model.kind==='annelid'||species==='glow-worm'?0.152:
      model.kind==='reptile'||model.kind==='mollusc'?0.105:
      model.motion==='forage' || model.motion==='flutter' || species==='bumblebee' ? 0.22 :
      model.motion==='leaf' || model.motion==='sally' ? 0.13 :
      pose.feet || species==='whirligig-beetle' || model.motion==='dive' ? 0.15 : -1.49
    el = clamp(el + elevation, minAngle, 1.558)
    offset(point, { ...base, position: aim }, distance * Math.sin(az) * Math.cos(el),
      distance * Math.sin(el), distance * Math.cos(az) * Math.cos(el))
    if (macro && !settings.clean) {
      right.subVectors(aim, point).cross(up).normalize()
      const bias = (portrait ? 0 : -0.041) * distance * camera.aspect
      aim.addScaledVector(right, bias)
      point.addScaledVector(right, bias)
    }
    camera.position.copy(point)
    camera.up.copy(up)
    camera.lookAt(aim)
    const near = bird?0.011:macro || mode === 'ride' ? 0.0007 : 0.008
    if (camera.fov !== fov || camera.near !== near) {
      camera.near = near
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    return { aim, distance, subject }
  }
}

function diagnostics(scene) {
  const geo = new T.SphereGeometry(1, 10, 8)
  const mat = new T.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true })
  const dots = new T.InstancedMesh(geo, mat, 36)
  const matrix = new T.Matrix4(), position = new T.Vector3(), shade = new T.Color()
  dots.frustumCulled = false
  dots.renderOrder = 100
  scene.add(dots)
  function dot(p, radius, color) {
    matrix.makeScale(radius, radius, radius).setPosition(p)
    dots.setMatrixAt(dots.count, matrix)
    dots.setColorAt(dots.count++, shade.set(color))
  }
  return {
    update(enabled, groups, poses) {
      dots.count = 0
      if (enabled) for (const [key, g] of Object.entries(groups)) {
        if (!g.stats.visible) continue
        const pose = poses[key]
        for (const foot of pose.feet??pose.paws??[]) dot(foot.position, g.model.span * 0.0195, foot.planted ? 0x66ff9e : 0xff974b)
        if (g.model.anchors.foot0) {
          const body = g.parts.find(p => p.part === 'body' && p.mesh.count)
          const root = new T.Matrix4()
          body.mesh.getMatrixAt(0, root)
          for (let i = 0; i < 6; i++) {
            if (!g.model.anchors['foot' + i]) break
            position.fromArray(g.model.anchors['foot' + i]).applyMatrix4(root).applyMatrix4(g.root.matrixWorld)
            dot(position, 0.0124*g.model.span, pose.landed ? 0x66ff9e : 0xff974b)
          }
          const probe=g.parts.find(p=>p.part==='probe' && p.mesh.count)
          if (probe) {
            probe.mesh.getMatrixAt(0, root)
            position.fromArray(g.model.anchors.proboscis).sub(probe.pivot)
              .applyMatrix4(root).applyMatrix4(g.root.matrixWorld)
            dot(position,0.011*g.model.span,0xffd24f)
          }
        } else if (pose.contact) dot(pose.position, g.model.span * 0.021, 0x51ffbc)
        if (key === 'whirligig-beetle') {
          const body = g.parts.find(p => p.part === 'body' && p.mesh.count)
          const root = new T.Matrix4()
          body.mesh.getMatrixAt(0, root)
          for (const eye of ['lowerEye', 'upperEye']) {
            position.fromArray(g.model.anchors[eye]).applyMatrix4(root).applyMatrix4(g.root.matrixWorld)
            dot(position, 0.00018, eye === 'lowerEye' ? 0x559dff : 0xffc548)
          }
        }
        if (pose.transforms) for (const part of g.parts) {
          if (!part.mesh.count||part.part==='body') continue
          for(let j=0;j<Math.min(part.copies??1,part.mesh.count);j++) {
            part.mesh.getMatrixAt(j,matrix)
            position.setFromMatrixPosition(matrix).applyMatrix4(g.root.matrixWorld)
            if (dots.count<dots.instanceMatrix.count) dot(position,0.008*g.model.fit,0xffd26d)
          }
        }
        for (const p of g.parts) {
          if (!p.side || !p.mesh.count) continue
          p.mesh.getMatrixAt(0, matrix)
          position.setFromMatrixPosition(matrix).applyMatrix4(g.root.matrixWorld)
          dot(position, g.model.span * 0.016, p.role === 'fore' ? 0x37e8fb : 0xffba39)
        }
      }
      dots.visible = dots.count > 0
      if (dots.visible) {
        dots.instanceMatrix.needsUpdate = true
        dots.instanceColor.needsUpdate = true
      }
    },
    dispose() { dots.dispose(); geo.dispose(); mat.dispose() },
  }
}

// Deliberately host-owned ecological policy. Games may substitute their own
// seasonal, rain, hour or density constraints without any library edits.
export function active(key, frame) {
  if (key==='earthworm'||key==='european-mole'||insectSpecies[key].kind==='mollusc') return frame.season!=='winter'
  if (insectSpecies[key].kind==='fish') return true
  if (insectSpecies[key].kind==='bird') return crepuscular(key)?frame.hour>=18:frame.hour<22
  if (frame.season === 'winter') return false
  if (key === 'ground-beetle') return true
  if (crepuscular(key)) return frame.hour >= 18 && frame.weather !== 'rain'
  if (key === 'whirligig-beetle') return frame.hour < 22
  if (frame.weather === 'rain' || frame.hour < 7 || frame.hour > 20) return false
  return !['dragonfly', 'damselfly'].includes(key) || frame.season === 'summer'
}

export async function makeStudy(canvas, settings) {
  const [renderer, models] = await Promise.all([
    createRenderer(canvas, settings.backend, settings.bench),
    loadPack('core'),
  ])
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, 0.0007, 145)
  if (settings.backend === 'gpu') camera.coordinateSystem = T.WebGPUCoordinateSystem
  const illuminate = lightRig(scene), frameCamera = makeCameraRig(camera), debug = diagnostics(scene)
  const green = canopy(settings.seed), blue = canopy(settings.seed + 11, true)
  const night=canopy(settings.seed+19,false,true)
  let lamp
  const groups = {}, poses = {}, localView = makeInsectView(), skyView=makeInsectView({maxDistance:120,nearSpans:6})
  let view=localView, birdSite, flock, flightKey, huntMotion, encounter, selectedSite, siteKey
  const keys = [], pending = new Map()
  function addGroup(key) {
    keys.push(key)
    addCloseDetail(models.get(key))
    const group = groups[key] = makeInsectGroup(scene, models.get(key), models.get(key).kind==='bird'?18:1)
    for (const p of group.parts) p.mesh.castShadow = !p.side
  }
  for (const key of models.keys()) addGroup(key)
  async function ensure(key,withPrey=false) {
    if(withPrey) await ensure('common-vole')
    const pack = insectSpecies[key].pack
    if (!models.has(key)) {
      if (!pending.has(pack)) pending.set(pack, loadPack(pack).then(extra => {
        for (const [k, model] of extra) models.set(k, model)
      }).finally(() => pending.delete(pack)))
      await pending.get(pack)
    }
    if (!groups[key]) addGroup(key)
  }
  await ensure(settings.species,hunting(settings))
  let plot, motions, wake, birdWake, reflection, frames = 0, info, keyLast, frame
  const wind = new T.Vector3()

  const meadow=()=>hunting(settings)?'hunt':
    ['carnivores','reptiles','woodlandEdge','gastropods'].includes(insectSpecies[settings.species].pack)?'clearing':false
  function rebuild() {
    wake?.dispose()
    wake = null
    birdWake?.dispose()
    birdWake=null
    reflection?.dispose()
    reflection=null
    if (plot) freePlot(plot.root)
    plot = makePlot({ kind: settings.world, seed: settings.seed, latitude: settings.tilt,meadow:meadow() })
    scene.add(plot.root)
    localView.planet = plot.planet
    skyView.planet = plot.planet && {center:plot.planet.center,radius:plot.planet.radius*8}
    birdSite=flock=flightKey=huntMotion=encounter=siteKey=null
    const flower = () => settings.flower ? plot.flower.socket : null
    const perch = () => plot.reed.socket
    motions = {
      dragonfly: makeDragonfly({ water: plot.air }),
      bumblebee: makeBumblebee({
        model: models.get('bumblebee'), flower, home: plot.home,
      }),
      'ground-beetle': makeGroundBeetle({ ground: plot.ground }),
      damselfly: makeDamselfly({ model: models.get('damselfly'), perch }),
      caddisfly: makeCaddisfly({ model: models.get('caddisfly'), perch, period: 6.6 }),
      hoverfly: makeHoverfly({ model: models.get('hoverfly'), flower, home: plot.home }),
      'hawk-moth': makeHawkMoth({ model: models.get('hawk-moth'), flower, home: plot.home }),
      'whirligig-beetle': makeWhirligig({ model: models.get('whirligig-beetle'), water: plot.water }),
    }
    keyLast = [settings.world, settings.seed,meadow()].join('/')
  }
  function resize(w, h, dpr = devicePixelRatio) {
    const ratio = Math.min(dpr, 1.75, Math.sqrt(3200000 / Math.max(1, w * h)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(Math.max(1, w), Math.max(1, h), false)
    camera.aspect = w / Math.max(1, h)
    for (const texture of [green, blue, night]) {
      texture.repeat.set(Math.min(1, camera.aspect), Math.min(1, 1 / camera.aspect))
      texture.offset.set(0.5 - texture.repeat.x / 2, 0.5 - texture.repeat.y / 2)
    }
    camera.updateProjectionMatrix()
  }
  function render(seconds, repeatCamera = false) {
    if (repeatCamera && (settings.visible || seconds !== info?.seconds)) {
      throw new Error('A baseline repeats the preceding camera and time with insects off')
    }
    if (keyLast !== [settings.world, settings.seed,meadow()].join('/')) rebuild()
    const start = performance.now()
    const { species, camera: mode, studio } = settings
    const macro = mode === 'macro'
    plot.tilt(settings.tilt)
    wind.copy(plot.home.forward).multiplyScalar(0.94).addScaledVector(plot.home.across, 0.34).multiplyScalar(settings.wind)
    frame = { seconds, wind, season: settings.season, weather: settings.weather, hour: settings.hour }
    const selectedModel = models.get(species)
    const entry=insectSpecies[species],bird=entry.kind==='bird'
    const activity=bird?(settings.activity==='rest'?entry.habitat:settings.activity||entry.activity):null
    const hunt=hunting(settings),aviation=bird&&!hunt
    if(entry.pack==='carnivores') frame.gait=settings.activity||'walk'
    const signature=[species,activity,settings.biome,settings.hour,settings.season,settings.weather,
      settings.moisture,settings.cover,settings.nearWater,settings.artificialLight].join('/')
    if(siteKey!==signature) {
      selectedSite=suitability(settings)
      huntMotion=hunt?makeVoleHunt({predator:selectedModel,vole:models.get('common-vole'),
        ground:plot.ground,site:fieldSite(settings)}):null
      siteKey=signature
    }
    view=aviation?skyView:localView
    view.closeSpans=settings.detail==='standard'||settings.detail==='far'?0:settings.detail==='close'?Infinity:3.65
    view.nearSpans=settings.detail==='far'?0:settings.detail==='close'?Infinity:aviation?6:19
    if (aviation) {
      birdSite??=aviary(plot,8)
      birdSite.update(entry,activity,seconds,macro)
      if (flightKey!==species+'/'+activity) {
        flock=birdFlight(selectedModel,birdSite,activity)
        flightKey=species+'/'+activity
        motions[species]=flock.evaluate
      }
    } else {
      if (birdSite) { birdSite.branch.visible=false; plot.root.scale.setScalar(1) }
      plot.focus(species, macro, hunt?{motion:'hunt'}:selectedModel)
      if(hunt) plot.flower.root.visible=plot.reed.root.visible=false
    }
    plot.update(frame, settings.flower)
    plot.lake.material.roughness=bird?0.633:0.435
    plot.lake.material.map.repeat.setScalar(aviation?4.7:1)
    plot.root.visible = !studio
    scene.background = studio ? bg : macro ? settings.hour===23?night:(species === 'dragonfly' || species === 'whirligig-beetle' || bird&&['flight','flock','swim','wade'].includes(activity) ||
      ['dive', 'skate', 'drift'].includes(selectedModel.motion) ? blue : green)
      : mode === 'back' || (mode === 'wide' && plot.planet) ? space : sky
    if(macro&&!studio&&entry.kind==='fish') scene.background=blue
    if(hunt&&!plot.planet&&!studio) scene.background=horizonSky
    scene.fog = !studio && !plot.planet && (!macro||hunt) ? hunt?valley:haze : null
    const motionStart = performance.now()
    const primary = core.includes(species)&&!selectedSite
    if (!hunt&&!motions[species]) motions[species] = makeAnimalMotion({
      model: selectedModel, ground: plot.ground, water: plot.water,
      perchSurface: plot.reed.surface,
      flower: () => settings.flower ? plot.flower.socket : null, home: plot.home, perch: () => plot.reed.socket,
    })
    if (!repeatCamera) {
      if(hunt){
        encounter=huntMotion({seconds:mod(seconds,16)})
        poses[species]=encounter.predator
        poses['common-vole']=encounter.prey
      } else if (primary && !macro) for (const key of core) poses[key] = motions[key](frame)
      else poses[species] = motions[species](frame)
    }
    const motionMs = performance.now() - motionStart
    const shot = frameCamera(settings, plot, poses, models, seconds)
    view.update(camera)
    if (aviation) birdSite.cull(view.eye)
    else plot.cullLand(view.eye)
    const stats = { visible: 0, near: 0, close: 0, far: 0, calls: 0, triangles: 0, culled: 0 }
    const focus = poses[shot.subject], placeStart = performance.now()
    for (const key of keys) {
      const group = groups[key]
      const selected = primary && !macro ? core.includes(key) : key === species || hunt&&key==='common-vole'
      if (!selected && !group.root.visible) continue
      group.reset(view)
      if (settings.visible && selected && (hunt|| (selectedSite?.active??active(key,frame)))) {
        if (aviation) for (const member of flock.poses) group.place(member)
        else group.place(poses[key])
      }
      const rendered = group.finish()
      for (const name in stats) stats[name] += rendered[name]
    }
    const insectMs = motionMs + performance.now() - placeStart
    debug.update(settings.contacts, groups, poses)
    const lighting=species==='glow-worm'&&macro&&stats.near>0&&!studio
    if(lighting&&!lamp) lamp=lanternLight(scene,groups[species])
    lamp?.update(lighting)
    const skater = selectedModel.motion === 'skate' && groups[species].stats.near && focus.feet?.length === 6
    const skimming = !studio && (!!groups['whirligig-beetle'].stats.visible || !!skater)
    if (skimming && !wake) {
      wake = makeWake(models.get('whirligig-beetle'), plot.water)
      scene.add(wake.mesh)
    }
    wake?.update(seconds, skimming, skater ? focus.feet : null)
    const swimming=activity==='swim'&&stats.visible>0&&!studio
    if(swimming&&!birdWake) {
      birdWake=makeWake(null,birdSite.water)
      scene.add(birdWake.mesh)
    }
    birdWake?.update(seconds,swimming,null,focus,entry.length)
    if(swimming&&macro&&stats.near) {
      if(reflection?.model!==selectedModel) {
        reflection?.dispose()
        reflection=makeReflection(selectedModel,birdSite.water,birdSite.air)
        scene.add(reflection.mesh)
      }
      reflection.update(focus,view.eye,seconds,entry.length,settings.hour)
    } else if(reflection) reflection.mesh.visible=false
    const lit = macro ? focus : plot.home
    illuminate(lit, shot.aim, bird?Math.max(selectedModel.span,shot.distance*0.69):macro ? models.get(species).span * 1.94 : mode === 'ride' ? 0.34 : 1.6, settings)
    renderer.shadowMap.enabled = !studio
    const after = performance.now()
    renderer.info.reset()
    renderer.render(scene, camera)
    const end = performance.now(), r = renderer.info.render
    const calls = r.drawCalls ?? r.calls
    info = {
      frame: ++frames, seconds, ...stats, totalCalls: calls, totalTriangles: r.triangles,
      wakeCalls:Number(skimming||swimming),
      reflectionCalls:Number(!!reflection?.mesh.visible),
      reflectionTriangles:reflection?.mesh.visible?reflection.mesh.geometry.index.count/3:0,
      wakeTriangles:skimming?wake.mesh.geometry.index.count/3:swimming?birdWake.mesh.geometry.index.count/3:0,
      simulationMs: after - start, renderMs: end - after, cpuMs: end - start, insectMs,
      subject: shot.subject, population: hunt?2:aviation?flock.poses.length:primary && !macro ? 3 : 1,
      reason:settings.visible&&selectedSite?.reason||null,layer:selectedSite?.layer??null,
      caught:hunt&&encounter.caught,missDistance:hunt?encounter.missDistance:null,
      action: stats.visible && mode !== 'back' ? focus.action : null,
      distance: shot.distance, state: !settings.visible ? 'hidden' : !(selectedSite?.active??active(shot.subject,frame)) ? 'inactive'
        : mode === 'back' ? 'back' : focus.state,
      perSpecies: Object.fromEntries(keys.map(key => [key, groups[key].stats.visible])),
    }
    return info
  }
  const sky = new T.Color(0xb9c9ae), space = new T.Color(0x1e3636),horizonSky=new T.Color(0x83adc4)
  const haze = new T.Fog(sky, 2.5, 6.5)
  const valley = new T.Fog(0xa5bb96, 2.7, 8.86)
  function dispose() {
    wake?.dispose()
    birdWake?.dispose()
    reflection?.dispose()
    for (const group of Object.values(groups)) group.dispose()
    if (plot) freePlot(plot.root)
    green.dispose()
    blue.dispose()
    night.dispose()
    lamp?.dispose()
    debug.dispose()
    scene.traverse(o => o.shadow?.dispose())
    disposeInsectLibrary(models)
    renderer.dispose()
  }
  return {
    scene, groups, camera, renderer, resize, render, dispose, poses, models, ensure,
    get info() { return info }, get plot() { return plot }, get frame() { return frame },
  }
}
