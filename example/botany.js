import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group,
  Matrix4, Mesh, MeshStandardMaterial, Vector3,
} from 'three'
import { makeFrame } from '../src/index.js'
import { orient, TAU, smooth } from '../src/frame.js'

export function randomSeed(seed) {
  let k = seed | 0
  return () => {
    k = (Math.imul(1664525, k) + 1013904223) >>> 0
    return k / 4294967296
  }
}

// Single vertex-coloured mesh per botanical layer. Positions are in metres.
export class SurfaceWriter {
  p = []
  c = []
  i = []
  vertex(x, y, z, color, intensity = 1) {
    this.p.push(x, y, z)
    this.c.push(color.r * intensity, color.g * intensity, color.b * intensity)
  }
  grid(nx, ny, emit) {
    const start = this.p.length / 3
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      emit(i / nx, j / ny, i, j)
      const a = start + j * (nx + 1) + i, b = a + nx + 1
      if (j < ny && i < nx) this.i.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  // Lobes have true poles, avoiding zero-area triangles at both caps.
  lobe(x, y, z, w, h, d, color, n = 7, rings = 4) {
    const start = this.p.length / 3
    this.vertex(x, y - h, z, color, 0.52)
    for (let j = 1; j < rings; j++) {
      const t = Math.PI * (j / rings - 0.5)
      for (let k = 0; k < n; k++) {
        const a = TAU * k / n, p = start + 1 + (j - 1) * n + k
        const q = start + 1 + (j - 1) * n + (k + 1) % n
        this.vertex(x + Math.cos(a) * Math.cos(t) * w, y + Math.sin(t) * h,
          z + Math.sin(a) * Math.cos(t) * d, color, 0.64 + 0.36 * (j / rings))
        if (j === 1) this.i.push(start, p, q)
        if (j > 1) this.i.push(p - n, p, q, p - n, q, q - n)
        if (j === rings - 1) this.i.push(p, start + 1 + (rings - 1) * n, q)
      }
    }
    this.vertex(x, y + h, z, color, 1.04)
  }
  mesh(name, options = {}) {
    const geo = new BufferGeometry()
    geo.setIndex(this.i)
    geo.setAttribute('position', new Float32BufferAttribute(this.p, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.c, 3))
    geo.computeVertexNormals()
    const m = new Mesh(geo, new MeshStandardMaterial({
      side: DoubleSide, vertexColors: true, roughness: 0.76, ...options,
    }))
    m.name = name
    m.castShadow = m.receiveShadow = true
    return m
  }
}

const color = value => new Color(value)
const leafBase = color(0x335025), leafTip = color(0x91ab3e)

function stemAndLeaves(height, random) {
  const w = new SurfaceWriter(), shade = new Color()
  w.grid(14, 14, (s, t) => {
    const a = TAU * s, r = (0.00155 - 0.0007 * t) * (1 + 0.6 * t ** 32)
    w.vertex(Math.cos(a) * r, height * t, Math.sin(a) * r,
      shade.copy(leafBase).lerp(leafTip, t * 0.56), 0.8 + 0.16 * Math.cos(a * 7))
  })
  for (let k = 0; k < 10; k++) {
    const a = 2.4 * k + random() * 0.5, root = height * (0.08 + 0.076 * k)
    const length = (0.088 - 0.0058 * k) * (0.94 + 0.2 * random())
    const c = Math.cos(a), s = Math.sin(a)
    w.grid(8, 24, (u, t) => {
      const v = 2 * u - 1
      const r = length * t * (0.84 + 0.16 * t)
      const width = v * length * (0.018 + 0.111 * Math.sin(Math.PI * t) ** 0.7)
      const y = root + length * (0.42 * Math.sin(2.2 * t) - 0.18 * t * t)
        + Math.abs(width) * 0.31 + 0.0022 * v * Math.sin(t * 4)
      w.vertex(r * c - width * s, y, r * s + width * c,
        shade.copy(leafBase).lerp(leafTip, 0.2 + 0.54 * t), v === 0 ? 1.32 : 0.83 + 0.14 * Math.cos(t * 55 + Math.abs(v) * 4))
    })
  }
  return w.mesh('Leaves')
}

function flowerHead(random, small) {
  const w = new SurfaceWriter(), shade = new Color()
  const petalBase = color(0x902451), mid = color(0xd6528c), tip = color(0xffc7d7)
  // Two ranks of pleated ray florets, individually curved and rolled.
  for (let k = 0; k < 40; k++) {
    const lower = k < 22
    const a = TAU * (lower ? k / 22 : (k + 0.27) / 18) + random() * 0.044
    const c = Math.cos(a), s = Math.sin(a), twist = random() - 0.5
    const length = (lower ? 0.0303 : 0.0252) * (0.91 + 0.15 * random())
    const curl = 0.0017 + 0.0044 * random(), droop = (lower ? 0.015 : 0.009) + 0.004 * random()
    const half = 0.0039 + 0.0014 * random(), tint = 0.81 + 0.32 * random()
    w.grid(small ? 4 : 16, small ? 6 : 17, (u, t) => {
      const v = u * 2 - 1
      const width = (0.23 + 0.77 * Math.sin(Math.PI * (0.06 + t * 0.81)) ** 0.67)
        * (1 - 0.56 * t ** 12) * v * half
      const rib = Math.cos(v * 12.57 + 0.37 * Math.sin(t * 5))
      const r = 0.0072 + length * t - t ** 8 * (0.0019 * v ** 2 + 0.00042 * rib)
      const bow = width + twist * 0.007 * t ** 2
      const y = (lower ? -0.0038 : -0.0029) + Math.sin(t * 2.6) * curl
        - droop * t ** 1.78 + (0.00084 + t * 0.0006) * v * v + 0.00023 * rib + twist * t * width
      shade.copy(petalBase).lerp(mid, smooth(0, 0.49, t)).lerp(tip, smooth(0.35, 1, t) * (0.63 + 0.32 * v * v))
      w.vertex(r * c - bow * s, y, r * s + bow * c, shade,
        tint * (0.90 + 0.10 * rib) * (lower ? 0.76 : 1))
    })
  }
  // Pollen covers the contact plane, then drops away close to the rim.
  w.lobe(0, -0.00365, 0, 0.0113, 0.0034, 0.0113, color(0x973b09), 32, 10)
  const amber = color(0xe28a10), lemon = color(0xffdd52), red = color(0xa7430f)
  const count = small ? 130 : 608
  for (let k = 0; k < count; k++) {
    const a = 2.39996323 * k, u = Math.sqrt((k + 0.5) / count), r = 0.01135 * u
    const x = r * Math.cos(a), z = r * Math.sin(a)
    const top = 0.000045 + 0.00013 * random() - 0.0025 * smooth(0.69, 1.02, u)
    const width = (small ? 0.00103 : 0.00049) * (0.83 + 0.22 * random())
    shade.copy(amber).lerp(red, 0.46 * random() + 0.22 * (1 - u))
    w.lobe(x, top - 0.00085, z, width, 0.00077, width, shade, 5, 3)
    if (!small) {
      for (let j = 0; j < 3; j++) {
        const angle = j * TAU / 3 + a
        shade.copy(amber).lerp(lemon, 0.18 + 0.72 * random())
        w.lobe(x + 0.00019 * Math.cos(angle), top - 0.00018 * random(), z + 0.00019 * Math.sin(angle),
          0.00019, 0.00018, 0.00018, shade, 4, 2)
      }
    }
  }
  for (let i = 0; i < 13; i++) {
    const a = i * TAU / 13
    w.lobe(0.0059 * Math.sin(a), -0.0058, 0.0059 * Math.cos(a), 0.0025, 0.0028, 0.0025, leafBase, 6, 4)
  }
  return w.mesh('Flower head', { roughness: 0.68 })
}

export function makeFlower(site, seed, height = 0.155, small = false) {
  const random = randomSeed(seed)
  const root = new Group(), stem = stemAndLeaves(height, random), head = flowerHead(random, small)
  const socket = makeFrame(), base = makeFrame(), normal = new Vector3(), matrix = new Matrix4()
  root.name = 'Flower'
  head.position.y = height
  root.add(stem, head)
  function update(frame, present) {
    const t = frame.seconds
    const wave = 0.036 + 0.024 * Math.sin(2.8 * t + seed) + 0.009 * Math.sin(5.3 * t + 0.3)
    normal.copy(site.up).addScaledVector(site.forward, -0.084)
      .addScaledVector(site.across, 0.048).addScaledVector(frame.wind, wave)
    orient(base, normal, site.forward)
    root.position.copy(site.position)
    root.quaternion.setFromRotationMatrix(matrix.makeBasis(base.forward, base.up, base.across))
    // Both consumer and mesh use the *same* transformed local point.
    socket.position.copy(root.position).addScaledVector(base.up, height)
    orient(socket, base.up, base.forward)
    head.visible = present
    return socket
  }
  return { root, head, socket, update }
}

// A reed blade has a shallow, nearly planar contact zone above the stem.
export function makeReed(site) {
  const w = new SurfaceWriter(), tint = new Color(), h = 0.172
  w.grid(10, 12, (u, t) => {
    const r = 0.0014 * (1 - 0.63 * t)
    w.vertex(-0.055 + r * Math.cos(u * TAU), h * t - 0.01,
      r * Math.sin(u * TAU), tint.copy(leafBase).lerp(leafTip, t * 0.69))
  })
  const first = w.p.length/3
  w.grid(12, 31, (s, t) => {
    const x = t * 0.12 - 0.056, u = 2 * s - 1
    const z = u * 0.0071 * (0.12 + 0.88 * Math.sin(Math.PI * t) ** 0.56)
    const curve = 0.011 * Math.pow(Math.abs(x / 0.056), 3.2)
    const y = h - curve - 0.00018 * u * u + 0.000075 * Math.cos(5 * Math.PI * u)
    w.vertex(x, y, z, tint.copy(leafBase).lerp(leafTip, 0.32 + 0.55 * t), s === 0.5 ? 1.28 : 0.96 + 0.09 * Math.cos(5 * Math.PI * u))
  })
  const root = w.mesh('Reed perch'), socket = makeFrame(), matrix = new Matrix4(), normal = new Vector3()
  function update(frame) {
    normal.copy(site.up).addScaledVector(frame.wind, 0.05 * Math.sin(2.42 * frame.seconds))
    orient(socket, normal, site.forward)
    root.position.copy(site.position)
    root.quaternion.setFromRotationMatrix(matrix.makeBasis(socket.forward, socket.up, socket.across))
    socket.position.copy(root.position).addScaledVector(socket.up, h)
  }
  // Sample the blade triangles. Rows have different widths, so interpolate
  // in metres before selecting the triangle diagonal.
  const p = root.geometry.attributes.position, probe=makeFrame()
  const surface = {
    sample(x,z,t,out=makeFrame()) {
      const rx=root.scale.x, rz=root.scale.z
      const row=Math.max(0,Math.min(31,(x/rx+0.056)*31/0.12))
      const j=Math.min(30,Math.floor(row)), s=row-j
      const left=first+j*13
      const wa=p.getZ(left+12), wb=p.getZ(left+25), width=wa*(1-s)+wb*s
      const u=Math.max(0,Math.min(12,6*(1+z/rz/width)))
      const i=Math.min(11,Math.floor(u)), a=left+i, b=a+13
      const gap=(u-i)*width, edge=Number(gap>(1-s)*wa)
      const cell=edge?b:a
      const slope=(p.getY(cell+1)-p.getY(cell))*6/((edge?wb:wa)*rz)
      const along=(p.getY(b+edge)-p.getY(a+edge)-slope*(p.getZ(b+edge)-p.getZ(a+edge))*rz)/
        ((p.getX(b)-p.getX(a))*rx)
      const y=p.getY(a+edge)*(1-s)+p.getY(b+edge)*s+(gap-edge*width)*slope*rz/6
      out.position.copy(socket.position).addScaledVector(socket.forward,x)
        .addScaledVector(socket.up,y-h).addScaledVector(socket.across,z)
      normal.copy(socket.up).addScaledVector(socket.forward,-along).addScaledVector(socket.across,-slope)
      return orient(out,normal,socket.forward)
    },
    point(x,z,t,out) { return out.copy(this.sample(x,z,t,probe).position) },
  }
  return { root, socket, surface, update }
}
