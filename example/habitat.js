import {
  CanvasTexture, Color, DoubleSide, FrontSide, Group, RepeatWrapping,
  SRGBColorSpace, Vector3, Float32BufferAttribute, Quaternion,
  Mesh, MeshBasicMaterial, CylinderGeometry, BackSide,
} from 'three'
import { makeSurface, makeFrame } from '../src/index.js'
import { TAU, smooth, offset } from '../src/frame.js'
import { makeFlower, makeReed, randomSeed, SurfaceWriter } from './botany.js'

const warm = new Color(0x795435), loam = new Color(0x51341d), light = new Color(0xc9ac67)
const green = new Color(0x426127), lime = new Color(0x9ab749)
const deep = new Color(0x164c51), pale = new Color(0x659877)

function mapTexture(n, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  draw(canvas.getContext('2d'), n)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

// A synthetic out-of-focus canopy for the macro lens. The subject, perch,
// water, soil and all contacts are 3D surfaces. No photographic inputs.
export function canopy(seed, water = false, evening = false) {
  const random = randomSeed(seed)
  return mapTexture(1024, (ctx, n) => {
    const grad = ctx.createLinearGradient(0, 0, n, n)
    const shades = water ? ['#112e32', '#296362', '#7db292'] : ['#142c21', '#426238', '#acac5c']
    grad.addColorStop(0, shades[0])
    grad.addColorStop(0.52, shades[1])
    grad.addColorStop(1, shades[2])
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, n, n)
    for (let i = 0; i < 145; i++) {
      const x = n * random(), y = n * random(), r = n * (0.036 + 0.28 * random())
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      const bright = random() < 0.49
      g.addColorStop(0, bright ? (water ? '#bde3ce75' : '#c8d96e5c') : '#041d17b0')
      g.addColorStop(1, bright ? '#d9ee8300' : '#071d1400')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 128; i++) {
      const x = n * random(), y = n * random() ** 1.65, r = (0.012 + random() ** 2 * 0.077) * n
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, '#fffddbb0')
      g.addColorStop(0.7, '#fffde4c8')
      g.addColorStop(1, '#fffedb00')
      ctx.fillStyle = g
      ctx.globalAlpha = (0.055 + 0.23 * random()) * (0.31 + x / n)
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    if(evening) {
      ctx.globalAlpha=0.82
      ctx.fillStyle='#061331'
      ctx.fillRect(0,0,n,n)
    }
  })
}

function soilTexture(random) {
  const tex = mapTexture(512, (ctx, n) => {
    ctx.fillStyle = '#cfb897'
    ctx.fillRect(0, 0, n, n)
    const colors = ['#604128', '#9d785d', '#dfc7a5', '#fff1bb', '#886349', '#543b29']
    for (let i = 0; i < 22000; i++) {
      const r = 0.58 + 6 * random() ** 7
      ctx.fillStyle = colors[Math.floor(random() * colors.length)]
      ctx.globalAlpha = 0.23 + 0.44 * random()
      ctx.beginPath()
      ctx.ellipse(random() * n, random() * n, r, r * (0.43 + random() * 0.51), random() * 6, 0, TAU)
      ctx.fill()
    }
  })
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 4
  return tex
}

// At the edge of the small study plot let the soil dissolve into the
// distant, deliberately unfocused canopy instead of exposing a hard rim.
export function fadeEdge(mesh,r,underwater=false) {
  const {color,position}=mesh.geometry.attributes
  const attr=new Float32BufferAttribute(new Float32Array(color.count*4),4)
  for(let i=0;i<color.count;i++) {
    const x=position.getX(i),z=position.getZ(i)
    const reach=Math.hypot(x,z)
    const opacity=1-smooth(Math.max(0.73,1.08*r),Math.max(1.33,1.91*r),reach)
    attr.setXYZW(i,color.getX(i),color.getY(i),color.getZ(i),opacity)
  }
  mesh.geometry.setAttribute('color',attr)
  mesh.material.transparent=true
  mesh.material.forceSinglePass=true
  mesh.material.alphaTest=0.005
  mesh.renderOrder=underwater?-8:-10
}

// A single distant tree line gives the follow camera a fixed heading
// reference through a bank. Only the flat hunting study needs this draw.
function skyline(seed) {
  const rand=randomSeed(seed+1391),canvas=document.createElement('canvas')
  const w=canvas.width=3072,h=canvas.height=512
  const ctx=canvas.getContext('2d')
  const sky=ctx.createLinearGradient(0,0,0,h*.56)
  sky.addColorStop(0,'#83adc4')
  sky.addColorStop(.63,'#e3e3ce')
  sky.addColorStop(.78,'#f8eaca')
  sky.addColorStop(1,'#b9c9ae')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,w,h)
  const stops=['#bbc5b9','#a4b7a5','#889f8c','#778f71','#849a6b']
  for(let i=0;i<stops.length;i++) {
    ctx.fillStyle=stops[i]
    const height=x=>{
      const t=TAU*x/w
      return 204+i*14+12*Math.sin(5*t+i*1.7)+7*Math.cos(9*t-2.2*i)+4*Math.cos(17*t+3.1*i)
    }
    ctx.beginPath()
    ctx.moveTo(0,h)
    for(let x=0;x<=w;x+=3) ctx.lineTo(x,height(x))
    ctx.lineTo(w,h)
    ctx.fill()
    for(let k=0;k<660;k++) {
      const x=rand()*w,y=height(x)
      const size=(2+i*3.1)*(0.18+0.93*rand()**3)*(0.91+0.53*Math.cos(83*TAU*x/w))
      const poplar=rand()<.096
      for (let b=0;b<10;b++) {
        const r=(.21+.36*rand())*size
        const cx=x+(rand()-.5)*size*(poplar?.35:1.55)
        const cy=y-size*(rand()-.094)*(poplar?2.16:.91)
        for(const offset of Math.min(cx,w-cx)<size?[0,cx<w/2?w:-w]:[0]) {
          ctx.beginPath()
          ctx.ellipse(cx+offset,cy,r*(poplar?.66:1),r*(poplar?1.89:1.06),0,0,TAU)
          ctx.fill()
        }
      }
    }
  }
  const mist=ctx.createLinearGradient(0,199,0,283)
  mist.addColorStop(0,'#b9c9ae00')
  mist.addColorStop(1,'#a5bb96')
  ctx.fillStyle=mist
  ctx.fillRect(0,0,w,h)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.wrapS=RepeatWrapping
  const backdrop=new Mesh(new CylinderGeometry(23,23,TAU*23*h/w,72,1,true),
    new MeshBasicMaterial({map,side:BackSide,fog:false,toneMapped:false}))
  backdrop.name='Distant woodland'
  return backdrop
}

// Non-uniform sampling keeps the foot track dense without tessellating the
// entire 3 m test plot at submillimetre resolution.
function earth(ground, random) {
  const w = new SurfaceWriter(), shade = new Color(), p = new Vector3()
  const uv = []
  function coord(t, extent) {
    const k = 2 * t - 1
    return 0.165 * k + (extent - 0.165) * k ** 9
  }
  w.grid(210, 178, (s, t) => {
    const extent = ground.center ? 1.55 : 9
    const x = coord(s, extent), z = coord(t, extent)
    ground.point(x, z, 0, p)
    const edge = Math.hypot(x, z) + 0.025 * Math.sin(31 * x) * Math.sin(20 * z)
    const amount = smooth(0.061, 0.19, edge) * (0.78 + 0.12 * Math.cos(7 * x + 19 * z) * Math.sin(14*x-11*z))
    shade.copy(warm).lerp(light, 0.17 + random() * 0.19).lerp(green, amount)
    w.vertex(p.x, p.y, p.z, shade, 0.78 + 0.25 * random())
    uv.push(x * 13, z * 13)
  })
  const map = soilTexture(random)
  const mesh = w.mesh('Riverbank', { map, bumpMap: map, bumpScale: 0.00055, roughness: 0.96 })
  mesh.geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  mesh.castShadow = false
  return mesh
}

function grains(ground, random) {
  const w = new SurfaceWriter(), shade = new Color(), p = new Vector3()
  for (let i = 0; i < 1450; i++) {
    const x = (random() - 0.5) * 0.245, z = (random() - 0.5) * 0.203
    const track = Math.abs(Math.hypot(x / 0.067, z / 0.05) - 1) < 0.45
    const r = 0.00017 + random() ** 3 * (track ? 0.00038 : 0.0021)
    ground.point(x, z, 0, p)
    shade.copy(loam).lerp(light, random() ** 1.6)
    w.lobe(p.x, p.y, p.z, r, 0.55 * r, 0.76 * r, shade, 5, 3)
  }
  return w.mesh('Soil grains')
}

// Centimetre-scale ripples. The same three phase functions are used by the
// water contact provider and by the six sine/cosine morph bases on the GPU.
const waves = [
  [0.00128, 8.3, (x, z) => 11 * x + 36 * z + 1.7 * Math.sin(9 * x - 5 * z)],
  [0.00087, 6.5, (x, z) => 24 * x - 15 * z + 0.78 * Math.sin(12 * z)],
  [0.00054, 9.6, (x, z) => 31 * x + 51 * z + 1.1 * Math.sin(22 * x)],
]
function waveHeight(x, z, t) {
  let h = 0
  for (const [a, speed, phase] of waves) h += a * Math.sin(phase(x, z) - speed * t)
  return h
}

export function shallows(base, random, field) {
  const w = new SurfaceWriter(), shade = new Color(), site = makeFrame()
  const uv = [], axes = [], basis = waves.flatMap(() => [
    { p: [], n: [], fn: Math.sin }, { p: [], n: [], fn: Math.cos },
  ])
  const extent = base.center ? 2.25 : field ? 2.32 : 11
  const span = field ? Math.max(.69,field.spread) : 1
  const waterLatitude = -Math.atan2(0.507,base.radius)
  // Spend the same vertex budget on a tighter grid around the skaters.
  const sample = u => u * 0.49 + u ** 3 * 0.73 + u ** 13 * (extent - 1.22)
  const across = new Vector3()
  w.grid(base.center ? 232 : field?128:178, base.center ? 188 : field?98:126, (s, t) => {
    let x = sample(2 * s - 1), z = sample(2 * t - 1) - (field?.underwater?0:0.50)
    let front = true
    if (base.center) {
      // The same mesh wraps around the entire planet. Concentrate meridians
      // over the habitat, and map the front back to its tangent chart.
      const u = s * 2 - 1, v = t * 2 - 1
      const lon = u * 0.65 + u ** 3 * 0.34 + u ** 7 * (Math.PI - 0.99)
      const raw = v * 0.91 + v ** 5 * (Math.PI / 2 - 0.91), delta = raw-waterLatitude
      const lat = raw - 0.52 * delta * (1-smooth(0.17,0.77,Math.abs(delta)))
      const f = Math.sin(lon) * Math.cos(lat), b = Math.sin(lat), y = Math.cos(lon) * Math.cos(lat)
      site.up.copy(base.frame.up).multiplyScalar(y).addScaledVector(base.frame.forward, f).addScaledVector(base.frame.across, b)
      site.position.copy(base.center).addScaledVector(site.up, base.radius)
      across.copy(base.frame.forward).multiplyScalar(Math.cos(lon)).addScaledVector(base.frame.up, -Math.sin(lon))
      site.forward.copy(across)
      site.across.crossVectors(site.forward, site.up)
      front = y > 0.26
      x = base.radius * f / Math.max(0.26, y)
      z = base.radius * b / Math.max(0.26, y)
    } else base.sample(x*span, z*span, 0, site)
    const p = site.position, normal = site.up
    const mix = 0.19 + 0.12 * Math.sin(z * 4.1 + 1.6 * Math.sin(3 * x)) + 0.07 * Math.cos(8 * x + 6 * z)
    shade.copy(deep).lerp(pale, mix + 0.26 * smooth(-0.49, -0.18, z))
    w.vertex(p.x, p.y, p.z, shade, 0.94 + 0.06 * random())
    axes.push(normal.x, normal.y, normal.z)
    uv.push(x * 1.7, z * 1.7)
    // Narrow waves are faded before the sparse outer grid can under-sample.
    const fade = front ? 1 - smooth(0.8, 1.25, Math.max(Math.abs(x), Math.abs(z + 0.4))) : 0
    for (let i = 0; i < waves.length; i++) {
      const [a, , phase] = waves[i]
      const q = phase(x, z), dx = (phase(x + 0.0001, z) - q) * 10000, dz = (phase(x, z + 0.0001) - q) * 10000
      for (let j = 0; j < 2; j++) {
        const band = basis[2 * i + j]
        const h = a * fade * band.fn(q)*span, d = a * fade * band.fn(q + Math.PI / 2)
        const f = site.forward, b = site.across
        band.p.push(normal.x * h, normal.y * h, normal.z * h)
        band.n.push(-d * (dx * f.x + dz * b.x), -d * (dx * f.y + dz * b.y), -d * (dx * f.z + dz * b.z))
      }
    }
  })
  const map = mapTexture(512, (ctx, n) => {
    ctx.fillStyle = '#728d82'
    ctx.fillRect(0, 0, n, n)
    for (let i = 0; i < 2300; i++) {
      const x = random() * n, y = random() * n
      ctx.fillStyle = random() > 0.39 ? '#d0ede2' : '#0c373b'
      ctx.globalAlpha = 0.14 + 0.43 * random()
      ctx.beginPath()
      ctx.ellipse(x, y, 3 + random() ** 2 * 32, 0.65 + 1.65 * random(), -0.1 + 0.21 * random(), 0, TAU)
      ctx.fill()
    }
  })
  map.wrapS = map.wrapT = RepeatWrapping
  const mesh = w.mesh('Shallows', { map, bumpMap: map, bumpScale: 0.0012, roughness: 0.435, metalness: 0.025 })
  const g = mesh.geometry
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setAttribute('normal', new Float32BufferAttribute(axes, 3))
  g.morphTargetsRelative = true
  g.morphAttributes.position = basis.map(v => new Float32BufferAttribute(v.p, 3))
  g.morphAttributes.normal = basis.map(v => new Float32BufferAttribute(v.n, 3))
  mesh.updateMorphTargets()
  mesh.userData.animate = t => {
    for (const [i, [, speed]] of waves.entries()) {
      mesh.morphTargetInfluences[2 * i] = Math.cos(speed * t)
      mesh.morphTargetInfluences[2 * i + 1] = -Math.sin(speed * t)
    }
  }
  mesh.castShadow = false
  return mesh
}

function grass(ground, random, meadow=false) {
  const clearing=meadow==='clearing'&&!ground.center
  const w = new SurfaceWriter(), p = new Vector3(), site = makeFrame()
  const tint = new Color(), shade = new Color()
  for (let k = 0; k < (meadow?3400:2600); k++) {
    const spread=meadow&&k>(clearing?813:1279)
    const x = (random() - 0.5) * (ground.center ? 2.1 : clearing&&spread?7:spread?5.86:2.94)
    const z = clearing?(random()-.5)*(spread?7:2.75):
      meadow?(random()-0.704)*(spread?5.4:1.75):-0.232+(ground.center?1.18:1.58)*random()
    const radius=clearing?Math.hypot(x,z):0
    if(clearing&&(radius<.52||radius>3.64))continue
    if (ground.center && Math.hypot(x, z - 0.15) > 0.97) continue
    if (Math.hypot(x, z) < 0.122 || Math.hypot(x - 0.221, z + 0.112) < 0.095) continue
    if(meadow&&Math.abs(z+0.026)<0.082&&Math.abs(x)<0.266) continue
    const reed = !meadow && z < -0.169
    if (reed && x > -0.46 && x < 0.67) continue
    ground.sample(x, z, 0, site)
    const grove=smooth(1.02,2.77,radius)*(.77+.21*Math.cos(x*6+z*2.35))
    const h = (reed ? 0.115 : 0.015) + random() ** 1.55 *
      (clearing?.049+.52*grove:reed?.33:spread&&z< -.51?.31:.089)
    tint.copy(green).lerp(lime, random() ** 2)
    for (let j = 0; j < (reed ? 9 : 6); j++) {
      const a = random() * TAU, c = Math.cos(a), s = Math.sin(a)
      const length = h * (0.59 + random() * 0.65), bend = 0.16 + random() * (reed ? 0.45 : 0.92)
      const width = (reed ? 0.0084 : 0.0025+.012*grove) * (0.7 + 0.8 * random())
      const bx = (random() - 0.5) * 0.022, bz = (random() - 0.5) * 0.022
      w.grid(1, 4, (u, t) => {
        const side = (u - 0.5) * width * (1.13 - 1.09 * t ** 2)
        const reach = length * t ** 1.85 * bend
        offset(p, site, bx + c * reach - s * side, length * (t - 0.32 * bend * t * t) - 0.002, bz + s * reach + c * side)
        shade.copy(tint).lerp(light, 0.19 * t ** 3)
        w.vertex(p.x, p.y, p.z, shade, 0.31 + 0.84 * t)
      })
    }
  }
  return w.mesh('Reed bed')
}

// A single static draw around the walking track. The low central clearing
// keeps the lens clear as a frog jumps or the observer orbits a small animal.
function fieldMargin(ground,random,snakes=false) {
  const w=new SurfaceWriter(),site=makeFrame(),leafSite=makeFrame(),p=new Vector3()
  const tint=new Color(),shade=new Color(),base=new Color(0x263e19)
  const greens=[0x86a234,0x617d22,0x507025,0x425c17,0x92a42e,0x98a34e]
  const dry=[0xb88642,0x935529,0x6a4523,0xba9b52,0xac6630]
  for(let i=0;i<678;i++){
    const a=TAU*random(), r=snakes?.652+.67*random()**1.25:.132+.717*random()**1.26
    const x=r*Math.cos(a),z=r*Math.sin(a)
    const track=Math.abs(Math.hypot(x,z-0.166)-0.165)
    const litter=i%6===0, rosette=i%3===0
    const height=(snakes?1.54:1)*(0.008+0.108*random()**1.34)
    const near=1-smooth(0.055,0.154,track)
    if(near>(litter?0.46:0.72)) continue
    const h=litter?0.008:height*(1-0.92*near)*smooth(0.119,0.299,r)
    if(h<0.003&&!litter) continue
    ground.sample(x,z,0,site)
    const colors=litter?dry:greens
    tint.setHex(colors[Math.floor(random()*colors.length)])
    const count=litter?1:rosette?4:6
    for(let k=0;k<count;k++){
      const b=a+2.4*k+0.74*random(),c=Math.cos(b),s=Math.sin(b)
      const reach=litter?0.023+0.017*random():h*(rosette?0.91:0.23+random()*0.79)
      const width=litter?reach*0.398:rosette?h*0.337:0.0033
      const rise=h*(0.6+0.63*random())
      w.grid(litter?4:rosette?2:1,litter?8:5,(u,t)=>{
        const side=(u-0.5)*width*(litter||rosette?0.051+Math.sin(Math.PI*t)**0.78:1-0.98*t**2)
        const d=reach*(litter?t:t**1.43)
        const dx=d*c-side*s,dz=d*s+side*c
        if(litter) {
          ground.sample(x+dx,z+dz,0,leafSite)
          const arch=(0.00071+Math.abs(side)*0.103)*Math.sin(Math.PI*t)
          const curl=t**5*(0.00068+0.00056*Math.cos(b))
          offset(p,leafSite,0,0.00021+arch+curl+(u===0.5?0.00013:0),0)
        } else {
          const y=rise*(t-(rosette?0.57:0.34)*t*t)-0.002
          offset(p,site,dx,y+(u===0.5?0.069*width:0),dz)
        }
        shade.copy(litter?loam:base).lerp(tint,0.27+t*0.698)
        w.vertex(...p,shade,(u===0.5?1.26:0.84)+0.151*Math.sin(13*t+b))
      })
    }
  }
  return w.mesh('Wood sorrel and leaf litter')
}

function shift(surface, dx, dz) {
  return {
    point: (x, z, t, out) => surface.point(x + dx, z + dz, t, out),
    sample: (x, z, t, out) => surface.sample(x + dx, z + dz, t, out),
  }
}

// Rotate the same chart, contact frames and meshes together. Dragging the
// latitude slider must never re-bake the shore, the water or the plants.
function rotateFrame(out, local, rotation) {
  for (const key of ['position', 'up', 'forward', 'across']) out[key].copy(local[key]).applyQuaternion(rotation)
  return out
}
function rotateChart(chart, rotation) {
  return {
    point: (x, z, t, out) => chart.point(x, z, t, out).applyQuaternion(rotation),
    sample(x, z, t, out = makeFrame()) {
      return rotateFrame(out, chart.sample(x, z, t, out), rotation)
    },
  }
}

// On a globe each vertex sees past the local horizon by acos(R / r).
// Bound the entire mesh once in its original chart. This also skips the
// land's shadow passes when looking at the sea on the opposite hemisphere.
function horizonAngle(mesh, up, radius) {
  const p = mesh.geometry.attributes.position, v = new Vector3()
  let bound = 0
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const r = v.length()
    const theta = Math.acos(Math.min(1, v.dot(up) / r))
    bound = Math.max(bound, theta + Math.acos(Math.min(1, radius / r)))
  }
  return bound + 0.002
}

export function makePlot({ kind = 'plane', seed = 1982, latitude = -38, meadow=false }) {
  const random = randomSeed(seed)
  const curved = kind === 'globe', radius = curved ? 1.06 : Infinity
  const up = new Vector3(0, 1, 0)
  if (curved) {
    const a = -38 * Math.PI / 180
    up.set(Math.sin(0.41) * Math.cos(a), Math.sin(a), Math.cos(0.41) * Math.cos(a))
  }
  const origin = curved ? up.clone().multiplyScalar(radius) : new Vector3()
  const root = new Group(), context = new Group(), bank = new Group()
  root.add(context, bank)
  const pond = makeSurface({ origin, up, radius, height: waveHeight })
  const ground = makeSurface({ origin, up, radius, height: (x, z) => {
    const shore = meadow?1:smooth(-0.355, -0.123, z + 0.043 * Math.sin(5.2 * x))
    const micro = 0.0010 * Math.sin(95 * x + 26 * z) + 0.00082 * Math.sin(121 * z - 31 * x)
      + 0.00027 * Math.cos(202 * x + 38 * z) + 0.00026 * Math.sin(166 * z)
    const rim = curved ? 1 - smooth(0.94, 1.36, Math.hypot(x, z - 0.15)
      + 0.06 * Math.sin(9 * x + 3 * z) + 0.035 * Math.cos(18 * z)) : 1
    const hills=meadow?0.084*Math.sin(2.56*x-0.18)*Math.sin(4.08*z)*smooth(0.39,1.42,Math.abs(z)):0
    return -0.051 + shore * rim * (0.082 + micro + 0.004 * Math.cos(14 * x + z * 9)+hills)
  } })
  // Flyers orient to the mean water surface. Using every ripple normal
  // as a vertical at flight altitude turns millimetres of chop into rolls.
  const mean = makeSurface({ origin, up, radius })
  const air = shift(mean, 0.05, -0.507), water = shift(pond, 0.05, -0.507)
  const lake = shallows(mean, random), soil = earth(ground, random)
  if(meadow==='clearing'&&!curved)fadeEdge(soil,2.19)
  root.add(lake)
  const grasses = grass(ground, random,meadow)
  let margin,outer,horizon
  context.add(grasses)
  bank.add(soil, grains(ground, random))
  const flower = makeFlower(ground.sample(0.221, -0.112, 0), seed)
  const reed = makeReed(ground.sample(-0.32, -0.162, 0))
  root.add(flower.root, reed.root)
  const others = []
  for (const [i, [x, z]] of [[-0.296, 0.1], [0.35, 0.12], [0.435, -0.112], [-0.39, -0.09], [0.322, 0.061]].entries()) {
    const extra = makeFlower(ground.sample(x, z, 0), seed + i + 2, 0.09 + 0.105 * random(), true)
    context.add(extra.root)
    others.push(extra)
  }
  const home = makeFrame(), base = makeFrame(), rotation = root.quaternion
  const axis = new Vector3(Math.cos(0.41), 0, -Math.sin(0.41)), inverse = new Quaternion()
  const localFrame = { seconds: 0, wind: new Vector3() }
  const bloom = makeFrame(), blade = makeFrame()
  function tilt(degrees) {
    if (!curved) return
    rotation.setFromAxisAngle(axis, -(degrees + 38) * Math.PI / 180)
    inverse.copy(rotation).invert()
    rotateFrame(home, base, rotation)
  }
  function update(frame, present) {
    localFrame.seconds = frame.seconds
    localFrame.wind.copy(frame.wind).applyQuaternion(inverse)
    flower.update(localFrame, present)
    rotateFrame(bloom, flower.socket, rotation)
    if (context.visible) for (const other of others) if(other.root.visible) other.update(localFrame, true)
    if (reed.root.visible) {
      reed.update(localFrame)
      rotateFrame(blade, reed.socket, rotation)
    }
    if (lake.visible) lake.userData.animate(frame.seconds)
  }
  update({ seconds: 0, wind: new Vector3() }, true)
  rotateFrame(base, flower.socket, rotation)
  rotateFrame(home, base, rotation)
  tilt(latitude)
  const planet = curved ? { center: pond.center, radius: radius - 0.004 } : null
  const localEye = new Vector3()
  const shoreLimit = curved && Math.max(...bank.children.map(m => horizonAngle(m, up, planet.radius)))
  const grassLimit = curved && horizonAngle(grasses, up, planet.radius)
  function cullLand(eye) {
    if (!curved) return
    localEye.subVectors(eye, planet.center).applyQuaternion(inverse)
    const beyond = localEye.angleTo(up) - Math.acos(Math.min(1, planet.radius / localEye.length()))
    if (beyond > shoreLimit) bank.visible = false
    grasses.visible = beyond <= grassLimit
    // The full height and swing of every flower and the reed fit within
    // the near hemisphere's horizon envelope in this one-metre fixture.
    const plants = beyond <= Math.PI / 2
    for (const other of others) other.root.visible &&= plants
    if (!plants) flower.root.visible = reed.root.visible = false
  }
  return {
    root, home, planet, update, lake, tilt, cullLand,
    air: curved ? rotateChart(air, rotation) : air,
    water: curved ? rotateChart(water, rotation) : water,
    ground: curved ? rotateChart(ground, rotation) : ground,
    flower: { ...flower, socket: bloom },
    reed: { ...reed, socket: blade, surface: curved ? rotateChart(reed.surface, rotation) : reed.surface },
    focus(key, macro, model) {
      const mode = model?.motion
      if(mode==='hunt'&&!curved&&!horizon) {
        horizon=skyline(seed)
        root.add(horizon)
      }
      if(horizon) horizon.visible=mode==='hunt'
      const field=mode==='hunt'||['scuttle','slither','stride','bound','amble','glide','hop','crawl','dig','creep','glimmer','burrow'].includes(mode)
      const verge=field&&macro&&mode!=='hunt'&&mode!=='stride'
      if(verge&&mode==='slither'&&!outer) {
        outer=fieldMargin(ground,randomSeed(seed+473),true)
        bank.add(outer)
      }
      if(verge&&mode!=='slither'&&!margin){
        margin=fieldMargin(ground,randomSeed(seed+473))
        bank.add(margin)
      }
      if(margin) margin.visible=verge&&mode!=='slither'
      if(outer) outer.visible=verge&&mode==='slither'
      context.visible = !macro||mode==='hunt'||mode==='stride'||mode==='bound'||mode==='amble'
      for (const other of others) other.root.visible=!macro
      lake.visible = !macro || key === 'dragonfly' || key === 'whirligig-beetle' || ['skate','dive'].includes(mode)
      if(mode==='school'&&macro) lake.visible=false
      const splitEyes = key === 'whirligig-beetle' || mode === 'dive'
      if (lake.material.transparent !== splitEyes) {
        lake.material.transparent = splitEyes
        lake.material.depthWrite = !splitEyes
        lake.material.side = splitEyes && curved ? FrontSide : DoubleSide
        lake.material.forceSinglePass = true
        lake.material.opacity = splitEyes ? 0.63 : 1
        lake.material.needsUpdate = true
      }
      if (splitEyes) lake.material.opacity = mode === 'dive' ? 0.39 : 0.63
      bank.visible = !macro || field || key === 'ground-beetle' || ['scurry','walk','trail','leap','jump','spring','tucked','glow','dive'].includes(mode)
      const submerged = mode === 'dive' && macro
      soil.material.color.setHex(submerged ? 0x9fe5ee : field?0xa9ac91:0xffffff)
      soil.material.emissive.setHex(submerged ? 0x113539 : 0)
      flower.root.visible = !macro || key === 'bumblebee' || key === 'hawk-moth' || key === 'hoverfly' ||
        ['flutter','forage'].includes(mode)
      reed.root.visible = key === 'damselfly' || key === 'caddisfly' ||
        ['leaf','sway','roost','stalk','sally','lace','silk','drift','dart','search','patrol'].includes(mode)
      const span = mode ? model.span : 0
      let width = model?.feet?.length ? 0 : span
      // A turning beetle can put its front and hind feet farther across
      // the blade than the widest pair in its straight-ahead stance.
      if (model?.feet) for (const [x,,z] of model.feet) {
        const reach=mode==='leaf' && model.joints?2.3*Math.hypot(x,z):2.65*Math.abs(z)
        width=Math.max(width,reach)
      }
      reed.root.scale.set(Math.max(1, span / 0.047), 1, Math.max(1, width / 0.013))
    },
  }
}

export function freePlot(root) {
  const resources = new Set()
  root.traverse(m => {
    if (!m.isMesh) return
    resources.add(m.geometry)
    resources.add(m.material)
    for (const value of Object.values(m.material)) if (value?.isTexture) resources.add(value)
  })
  for (const r of resources) r.dispose()
  root.removeFromParent()
}
