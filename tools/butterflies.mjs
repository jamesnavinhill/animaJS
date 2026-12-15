import * as T from 'three'
import { blueWing } from './blue-wing.mjs'

// Hand-drawn planforms in span/chord space. These colours, markings and
// outlines are generated locally. No picture or downloaded texture is used.
const species = {
  'small-white': [4.6, 0.81, 0.26, 0.14, 0.85, 0.006, 0xf3efe0],
  brimstone: [5.8, 1, 0.45, 0.055, 0.94, 0.008, 0xe9e23c],
  'orange-tip': [4.4, 0.76, 0.21, 0.22, 0.9, 0.006, 0xf7f3e7],
  peacock: [5.9, 0.93, 0.29, 0.11, 0.96, 0.033, 0xaf3120],
  'small-tortoiseshell': [4.9, 0.96, 0.32, 0.125, 0.94, 0.026, 0xe77422],
  'red-admiral': [5.8, 0.97, 0.34, 0.10, 0.94, 0.024, 0x241e1b],
  'common-blue': [3.1, 0.78, 0.20, 0.24, 0.89, 0.012, 0x426dd8],
  'meadow-brown': [4.6, 0.89, 0.29, 0.18, 0.95, 0.013, 0x57412a],
  'old-world-swallowtail': [7.6, 0.99, 0.38, 0.08, 1, 0.028, 0xf8dd78],
  'marbled-white': [5.1, 0.82, 0.24, 0.20, 0.89, 0.016, 0xf0edde],
  comma: [4.7, 0.93, 0.31, 0.09, 0.96, 0.059, 0xe37e20],
  'speckled-wood': [4.4, 0.81, 0.26, 0.175, 0.92, 0.014, 0x55391d],
}
const dark = 0x211c1b, ivory = 0xfbf0d0, black = 0x100f14
const sq = x => x * x
const ring = (u, v, cx, cy, a, b) => sq((u - cx) / a) + sq((v - cy) / b)
const rows = (x, count, offset = 0) => Math.abs((x * count + offset + 10) % 1 - 0.5)

function scales(key, fore, u, v, edge, base) {
  const spot = (x, y, a, b) => ring(u, v, x, y, a, b)
  const margin = 1 - u + 0.018 * Math.sin(24 * v)
  const vein = rows(v + 0.075 * Math.sin(3 * u + 4 * v), fore ? 8 : 10, 0.12)
  if (key === 'small-white') {
    if (fore && (u > 0.81 + 0.28 * v - 0.065 * Math.sin(v * 7) ||
      spot(0.684,0.42,0.059,0.072) < 1 || spot(0.63,0.79,0.05,0.074) < 1)) return 0x332e2e
    if (!fore && spot(0.75,0.14,0.06,0.07) < 1) return dark
    return u < 0.19 ? 0xb5b18c : vein < 0.014 ? 0xc3bca0 : base
  }
  if (key === 'orange-tip') {
    if (fore && (spot(0.576,0.39,0.043,0.082) < 1 || margin < 0.065 + 0.028 * Math.cos(13 * v))) return dark
    if (fore && u > 0.56 + 0.09 * v + 0.02 * Math.sin(v * 13)) return 0xfe7911
    if (!fore && (Math.cos(u * 56 + v * 13) + Math.sin(v * 45 - 11 * u) > 1.15 || u < 0.25)) return 0xbdbe91
    return base
  }
  if (key === 'brimstone') {
    if (spot(0.54,0.52,0.041,0.058) < 1) return 0xdc8328
    if (edge < 0.013 || vein < 0.012) return 0x988242
    return fore ? base : 0xe1d961
  }
  if (key === 'peacock') {
    const d = fore ? spot(0.762,0.47,0.171,0.284) : spot(0.66,0.68,0.217,0.213)
    if (d < 1.13) {
      if (d > 0.96) return dark
      if (d > 0.76) return fore ? 0xf5c963 : 0x97683f
      if (d > 0.48) return fore ? 0x673b3f : 0x315194
      if (spot(fore?0.813:0.72,fore?0.46:0.69,0.033,0.043) < 1) return 0xe3f4fd
      if (d < 0.18) return black
      return v > 0.48 ? 0x5790c4 : 0x242139
    }
    if (fore && v < 0.21 && u > 0.31 && u < 0.68) return rows(u,8) < 0.26 ? ivory : 0x201c1a
    if (edge < 0.051) return 0x5d4938
    return u < 0.3 ? 0x5f3023 : base
  }
  if (key === 'small-tortoiseshell' || key === 'comma') {
    const tail = key === 'small-tortoiseshell'
    if (edge < 0.08 && v > 0.14 && u > 0.37) {
      const dash = rows(0.81 * u + 0.55 * v,10)
      if (tail && edge > 0.03 && edge < 0.063 && dash < 0.29) return 0x498bc8
      return edge < 0.012 ? 0xc5a971 : 0x3c271c
    }
    if (!fore && u < 0.53 + 0.12 * Math.cos(4 * v)) return tail ? 0x462e20 : 0x794319
    if (fore && v < 0.29 && u > 0.24) {
      if (rows(u,4.6,0.17) < 0.22 + 0.1 * Math.cos(v * 9)) return black
      return u > 0.73 && tail ? ivory : 0xf3b22a
    }
    if (spot(0.49,0.69,0.084,0.169) < 1 || spot(0.68,0.44,0.05,0.086) < 1 ||
      spot(0.71,0.71,0.042,0.081) < 1 || (!tail && rows(u+v*0.19,7)<0.12 && v>0.67)) return dark
    return base
  }
  if (key === 'red-admiral') {
    if (fore) {
      if (Math.abs(u - 0.49 - 0.24 * v) < 0.084 + 0.02 * Math.sin(v * 7)) return 0xe44222
      if (spot(0.687,0.16,0.078,0.108) < 1 || spot(0.828,0.25,0.035,0.056) < 1 ||
        (margin > 0.068 && margin < 0.135 && rows(v,6,0.36) < 0.21)) return ivory
    } else {
      const band = 0.84 - 0.25 * u ** 4 - v
      if (band > -0.109 && band < 0.076) return rows(u,8) < 0.12 && Math.abs(band)<0.027 ? dark : 0xe84923
    }
    if (edge < 0.024 && vein < 0.21) return 0xd8d4c3
    return base
  }
  if (key === 'meadow-brown' || key === 'speckled-wood') {
    const speckle = key === 'speckled-wood'
    const eye = spot(0.787,0.289,0.084,0.139)
    if (fore && eye < 1) return eye < 0.096 ? ivory : black
    if (speckle) {
      if (fore && (eye < 1.96 || (rows(u + 0.16 * v,5)<0.24 && rows(v,3)<0.245 && u>0.28))) return 0xebcc84
      if (!fore && (u > 0.61 && u < 0.931)) {
        const d = sq((u-0.77)/0.104) + sq(rows(v,4,0.09)/0.395)
        if (d < 0.038) return ivory
        if (d < 0.43) return black
        if (d < 0.99) return 0xd1a561
      }
    } else if (fore && (eye < 2.45 || spot(0.641,0.555,0.203,0.312) < 1)) return 0xbf792d
    return edge < 0.017 ? 0xe3c68d : base
  }
  if (key === 'old-world-swallowtail') {
    if (!fore) {
      const eye = spot(0.445,0.856,0.091,0.081)
      if (eye < 1) return eye < 0.61 ? 0xe44c23 : black
      if (v > 0.76 && Math.abs(u-0.755) < 0.056) return dark
      if (edge < 0.14 && v > 0.2 && u > 0.44) return edge > 0.046 && edge < 0.112 && vein > 0.16 ? 0x447897 : dark
    }
    if (fore && ((u > 0.73 && edge > 0.026 && rows(v,7) < 0.19) || (v < 0.31 && rows(u,5) < 0.24))) return dark
    if (u < 0.224 || edge < 0.022 || vein < 0.041 || (u > 0.82 && u < 0.901)) return 0x171c22
    return base
  }
  if (edge < 0.028 || vein < 0.038 || u < 0.19 || (v < 0.32 && u > 0.45 && rows(u,5)<0.21) ||
    (v > 0.19 && Math.abs(u - 0.66 - 0.072 * Math.sin(v * 10)) < 0.071) ||
    (u > 0.80 && rows(v,7)<0.28)) return 0x29272b
  return base
}

function underside(key,fore,u,v,edge,base) {
  const fleck=Math.sin(35*u+Math.sin(v*27)*2)+Math.cos(29*v-11*u)+0.75*Math.cos(95*u+43*v)
  const vein=rows(v+0.05*Math.sin(5*u+6*v),fore?8:10,0.13)
  const eye=(x,y,a,b)=>ring(u,v,x,y,a,b)
  if (key==='brimstone') {
    if (eye(0.54,0.52,0.038,0.052)<1) return 0xbc7c35
    return edge<0.019 || vein<0.035 ? 0x929749 : fleck>1.3 ? 0xc3ca6c : 0xd4d97f
  }
  if (key==='small-white') {
    if (fore && (eye(0.67,0.43,0.055,0.064)<1 || eye(0.63,0.79,0.045,0.065)<1)) return 0x837d5c
    return fore && u<0.83?0xedead8:fleck>1.35?0xaca96a:0xd9d498
  }
  if (key==='orange-tip') {
    if (fore && u<0.85) return u>0.63?0xf8a046:0xf8f2d8
    return fleck>0.08 && u>0.05?0x778036:0xeae6c6
  }
  if (key==='old-world-swallowtail') {
    const top=scales(key,fore,u,v,edge,base)
    return top===base?0xfce7a8:top===0x171c22?0x52462e:top
  }
  if (key==='marbled-white'||key==='speckled-wood') {
    const eye=sq((u-0.772)/0.081)+sq(rows(v,4,0.12)/0.389)
    if (eye<1) return eye<0.18?ivory:eye<0.76?0x392f21:0xb89356
    if (key==='marbled-white') return vein<0.063||edge<0.057?0x7d6953:0xf2e5bf
    return fleck>0.92?0xab8554:fleck<-1.03?0x5b4127:0x806039
  }
  if (key==='meadow-brown') {
    const d=eye(0.77,0.33,0.084,0.145)
    if (fore && d<1) return d<0.16?ivory:dark
    return fore?0xb37436:u>0.53+0.04*fleck?0xb39c70:0x866b48
  }
  if (key==='red-admiral' && fore) {
    const top=scales(key,fore,u,v,edge,base)
    if(top!==base) return top
  }
  if (key==='comma' && !fore) {
    const d=eye(0.53,0.60,0.076,0.106)
    if (d<1.38 && d>0.39 && u<0.564) return 0xeee8cf
  }
  const shadow=key==='peacock'||key==='small-tortoiseshell'
  if (u<0.53+0.072*fleck) return shadow?0x302828:0x573e2c
  if (fleck>0.86) return shadow?0x564744:0x92755d
  return shadow?0x403332:0x735743
}

function blade(key, fore, spec, material, ventral) {
  const [width, sweep, leading, rounding, broad, fringe, base] = spec
  const side = width / 2
  if (key==='common-blue') return blueWing(fore,side,material,ventral)
  const n = 112, m = 76
  const geo = new T.BufferGeometry(), rgb = [], pos = [], faces = []
  const tint = new T.Color(), scallops = key === 'comma' ? 6 : 9
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const s = i / n, t = j / m, a = s * Math.PI / 2
    const u = Math.sin(a * 0.996) ** 1.42
    // The costa curves forward. The outer edge rolls back into a round
    // apex, while each hindwing expands into its own broad anal lobe.
    const tip = (1 - u ** 3.6) ** (0.27 + rounding)
    const point = key === 'brimstone' ? 0.128 * u ** 7 : key === 'comma' ? 0.036 * Math.sin(15*u)*u : 0
    const x0 = fore ? (leading + 0.16) * u + 0.099 * Math.sin(u * Math.PI)
      - 0.18 * (rounding + 0.14) * u ** 11 + point : 0.027 - 0.168 * u ** 1.6
    const depth = fore ? (0.069 + 1.045 * u ** sweep) * tip * (1 - 0.173 * u)
      : (0.102 * (1 - u) + 0.726 * (4 * u * (1 - u)) ** (0.31 + rounding)) * broad
    const ripple = fringe * (Math.sin(t * scallops * 2 * Math.PI + 4 * u) * u ** 5 * tip +
      Math.sin(42 * u + 9) * u ** 0.5 * t ** 5)
    let cut = 0
    if (key === 'old-world-swallowtail' && !fore) cut = 0.265 * Math.exp(-sq((u - 0.755) / 0.039)) * t ** 4
    if (key === 'brimstone' && !fore) cut = 0.107 * Math.exp(-sq((u-0.55)/0.13)) * t ** 3
    const x = (x0 - depth * t - cut + ripple * 0.51) * side
    const z = (u * (fore ? 0.967 : 0.759 + 0.17 * (broad - 0.93)) + ripple * 0.31) * side
    const y = side * (0.029 * Math.sin(t * Math.PI) * Math.sin(Math.PI * u) + 0.018 * u ** 2
      + ripple * 0.226 + (fore ? 0.015 : -0.02) * u)
    pos.push(x,y,z)
    const edge = Math.min(1 - u, t * 0.55, (1 - t) * 0.62)
    const shade = (ventral?underside:scales)(key,fore,u,t,edge,base)
    const rib = Math.cos(2 * Math.PI * (fore ? 8 : 10) * (t + 0.075 * Math.sin(3*u + 4*t)))
    tint.setHex(shade).multiplyScalar((0.58 + 0.42 * Math.sqrt(u)) *
      (0.976 + 0.024 * Math.sin(i * 9283 + j * 2917)) * (0.94 + 0.06 * rib))
    rgb.push(...tint)
    const k = j * (n + 1) + i, l = k + n + 1
    if (i<n && j<m) {
      if (ventral) faces.push(k,k+1,l,l,k+1,l+1)
      else faces.push(k,l,k+1,l,l+1,k+1)
    }
  }
  geo.setIndex(faces)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo,material)
  mesh.name = ventral?'ventral-scales':'patterned-scales'
  return mesh
}

export function butterfly(key, kit, coat) {
  const spec = species[key], span = spec[0], k = span / 5
  const { oval, stem, wing, legs } = kit
  const mat = new T.MeshStandardMaterial({vertexColors:true,side:T.FrontSide,roughness:0.88})
  const blue=key==='common-blue'
  const body = ['small-white','orange-tip','marbled-white'].includes(key) ? 0x72715b :
    key === 'brimstone' ? 0x8e9031 : blue ? 0x7592a6 : 0x37291b
  oval([-0.363*k,0,0],[0.61*k,0.109*k,0.091*k],body)
  for (let i=0;i<6;i++) {
    const r = 0.108 * k * (1 - 0.28 * (i/5) ** 2)
    oval([(-0.129-0.126*i)*k,0.005*k,0],[0.098*k,r,r*0.923],i%2 ? body : blue?0x65819a:0x47372b)
  }
  oval([0.196*k,0,0],[0.292*k,0.178*k,0.145*k],body)
  oval([0.49*k,-0.01*k,0],[0.145*k,0.142*k,0.141*k],body)
  if (blue) {
    coat(kit.group,[0.196*k,0,0],[0.294*k,0.18*k,0.15*k],0x83bde1,460,0.097*k)
    coat(kit.group,[-0.341*k,0,0],[0.607*k,0.109*k,0.094*k],0x78a9cc,230,0.064*k)
  }
  for (const sign of [-1,1]) {
    const point = (x,y,z) => [k*x,k*y,k*z*sign]
    oval(point(0.534,0.019,0.098),[0.093*k,0.097*k,0.075*k],0x191714)
    stem([point(0.544,0.078,0.041),point(0.845,0.19,0.115),point(1.191,0.27,0.268)],0.009*k,0x211e15)
    oval(point(1.191,0.27,0.268),[0.063*k,0.024*k,0.027*k],0x3e2b1d)
    if (blue) {
      oval(point(0.584,0.053,0.15),[0.014*k,0.016*k,0.013*k],0xdde8e8)
      for (let i=0;i<8;i++) {
        const t=0.1+0.107*i
        oval(point(0.544+0.647*t,0.078+0.192*t,0.041+0.227*t),[0.019*k,0.011*k,0.01*k],0xe9ebd9).name='fine-band'
      }
    }
  }
  kit.anchors.mouth=new T.Vector3(0.552*k,-0.111*k,0)
  for (const fore of [true,false]) {
    const pivot=wing([k*(fore?0.285:0.122),k*(fore?0.081:0.032),0.081*k],fore?'fore':'hind')
    pivot.add(blade(key,fore,spec,mat,false),blade(key,fore,spec,mat,true))
  }
  const brushFooted=['peacock','small-tortoiseshell','red-admiral','meadow-brown',
    'marbled-white','comma','speckled-wood'].includes(key)
  if (brushFooted) for (const sign of [-1,1]) {
    stem([[0.343*k,-0.049*k,0.078*k*sign],[0.431*k,-0.125*k,0.146*k*sign],
      [0.382*k,-0.184*k,0.079*k*sign]],0.017*k,0x453123)
  }
  legs([0.35*k,0.22*k,0.065*k],0.078*k,0.404*k,0.344*k,0.015*k,0x34281a,undefined,Number(brushFooted))
}
