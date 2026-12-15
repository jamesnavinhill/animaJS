import * as T from 'three'
import { butterfly } from './butterflies.mjs'

// Original geometry for the two regional packs. Measurements describe
// stylised adults in cm. All objects are converted to metres at export.
const dark = 0x211c14, brown = 0x462717
const V = a => new T.Vector3(...a)
const mat = (color, opacity = 1) => new T.MeshStandardMaterial({
  color, opacity, transparent: opacity < 1, side: T.DoubleSide,
})
// Sample the dorsal pattern on the shell itself. It cannot separate from
// the surface in side views, at a distance or under the shadow camera.
export function paintedShell(mesh, scale, pattern) {
  const tone = new T.Color(), pos = mesh.geometry.attributes.position
  const vertex = new T.Vector3(), rgb = []
  for (let i = 0; i < pos.count; i++) {
    vertex.fromBufferAttribute(pos, i).multiply(mesh.scale).add(mesh.position).divideScalar(scale)
    tone.setHex(pattern(vertex.x, vertex.y, Math.abs(vertex.z)))
    rgb.push(...tone)
  }
  mesh.geometry.setAttribute('color', new T.Float32BufferAttribute(rgb,3))
  mesh.material.vertexColors = true
  mesh.material.color.setHex(0xffffff)
  mesh.name = 'painted-shell'
}

// Two crossed, tapered slivers per hair. Bake them into the near body with
// the shell normal so neither the material nor the draw count changes.
export function coat(group,center,radii,tone,count,length) {
  const pos=[],rgb=[],normals=[],c=new T.Color(tone),n=new T.Vector3(),v=new T.Vector3()
  const right=new T.Vector3(),tip=new T.Vector3(),root=new T.Vector3(),unit=new T.Vector3()
  const origin=V(center),dims=V(radii)
  const vertex=(p,f)=>{
    pos.push(p.x,p.y,p.z)
    normals.push(n.x,n.y,n.z)
    rgb.push(c.r*f,c.g*f,c.b*f)
  }
  for(let i=0;i<count;i++) {
    const y=1-1.42*(i+0.5)/count, r=Math.sqrt(1-y*y), a=i*2.39996323
    unit.set(r*Math.cos(a),y,r*Math.sin(a))
    n.copy(unit).divide(dims).normalize()
    root.copy(unit).multiply(dims).add(origin).addScaledVector(n,-length*0.12)
    const l=length*(0.78+0.25*Math.sin(i*28.43)+0.13*Math.cos(i*0.65))
    tip.copy(root).addScaledVector(n,l)
    tip.x-=0.5*l
    const f=0.73+0.31*Math.sin(i*17.61)+0.21*y
    right.set(0,Math.cos(a),Math.sin(a)).projectOnPlane(n).setLength(length*0.104)
    for(let j=0;j<2;j++) {
      vertex(v.copy(root).sub(right),0.49*f)
      vertex(v.copy(root).add(right),0.69*f)
      vertex(tip,1.58*f)
      right.cross(n)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  const fur=new T.Mesh(geo,mat(0xffffff))
  fur.name='fine-fur'
  fur.material.vertexColors=true
  group.add(fur)
}

// Keep the stripes and shallow intersegment grooves on a continuous skin.
// The denser rings are only used during baking, before mesh simplification.
export function stripedAbdomen(group, honey) {
  const shape = new T.SphereGeometry(1, 44, 156).rotateZ(-Math.PI / 2)
  const mesh = new T.Mesh(shape, mat(0xffffff))
  const length = honey ? 0.687 : 1.36
  const start = honey ? 0.041 : 0.103
  const radius = honey ? 0.154 : 0.337
  const pos = shape.attributes.position
  for (let i=0; i<pos.count; i++) {
    const t=(1-pos.getX(i))*0.5
    const groove = 1 - 0.036 * Math.pow(0.5 + 0.5 * Math.cos(12*Math.PI*t), 5)
    const r = radius * groove * (honey ? 1.13-0.33*t : 1.1-0.18*t)
    pos.setXYZ(i, start-length*t, (honey ? -0.003-0.047*t : 0.044-0.093*t*t)+pos.getY(i)*r, pos.getZ(i)*r*1.04)
  }
  shape.computeVertexNormals()
  paintedShell(mesh, 1, (x,y,z) => {
    const t = (start-x)/length
    const u = z/radius
    const band = (6*t+0.07*u)%1
    if (honey) {
      if (t>0.865) return 0x301f16
      if (band>0.83) return t<0.44?0xd4a263:0xb78a58
      if (band<0.42 || t>0.63) return 0x392215
      return t<0.4?0xbb6820:0x905023
    }
    if (t<0.21) return 0x632019
    const point = y>0.018?0.34*Math.exp(-32*(u-0.42)**2)+0.085*Math.cos(8*u):0
    return band < 0.24+point || t>0.982 ? 0x401b14 : 0xf3b91e
  })
  group.add(mesh)
}
function bodyKit(key) {
  const group = new T.Group(), rig = { legs: [], wings: [] }
  const support = { feet: [], hips: [], plane: 0 }
  const anchors = {}
  function oval(center, dims, color, parent = group, detail = 0) {
    const m = new T.Mesh(new T.SphereGeometry(1, detail ? 96 : 17, detail ? 64 : 11), mat(color))
    m.position.fromArray(center)
    m.scale.fromArray(dims)
    parent.add(m)
    return m
  }
  function stem(points, radius, color, parent = group, taper = 0.48) {
    const curve = new T.CatmullRomCurve3(points.map(V))
    const steps = points.length === 2 ? 3 : (points.length - 1) * 4
    const geo = new T.TubeGeometry(curve, steps, radius, 7, false)
    const v = new T.Vector3(), middle = new T.Vector3(), a = geo.attributes.position
    for (let i = 0; i <= steps; i++) {
      curve.getPointAt(i / steps, middle)
      for (let j = 0; j < 8; j++) {
        const k = 8 * i + j
        v.fromBufferAttribute(a, k).lerp(middle, taper * i / steps)
        a.setXYZ(k, ...v)
      }
    }
    const m = new T.Mesh(geo, mat(color))
    parent.add(m)
    return m
  }
  function wing(pivot, role) {
    const node = new T.Group()
    node.position.fromArray(pivot)
    group.add(node)
    rig.wings.push({ pivot: node, side: 1, role })
    return node
  }
  function leg(hip, knee, ankle, toe, r, color, fat = 1) {
    const coxa = new T.Group(), h = V(hip)
    coxa.position.copy(h)
    group.add(coxa)
    const local = a => V(a).sub(h).toArray()
    const joint = local(knee), base = local(ankle)
    const tip = local(toe)
    tip[1] += r * 0.34
    stem([[0,0,0],joint], r * fat, color, coxa, 0.22)
    oval(joint, [r,r,r],color,coxa)
    stem([joint,base],r*0.81,color,coxa,0.42)
    oval(base,[r*0.55,r*0.55,r*0.55],color,coxa)
    stem([base,tip],r*0.5,color,coxa,0.36)
    oval(tip,[r*0.43,r*0.34,r*0.45],color,coxa)
    rig.legs.push({ coxa, knee:V(knee), ankle:V(ankle), radius:r, color, girth:fat })
    support.hips.push(h)
    support.feet.push(V(toe))
    support.plane = toe[1]
  }
  function legs(hips, z, width, drop, r, color, y = -drop * 0.23, first = 0) {
    const reach = [0.73,1,0.84]
    for (let row = first; row < 3; row++) for (const sign of [-1,1]) {
      const x = hips[row], lateral = sign * width * reach[row]
      const dx = (1 - row) * width * (row === 0 ? 0.58 : 0.68)
      stem([[x,y+drop*0.115,z*sign*0.52],[x,y,z*sign]],r*1.22,color,group,0.09)
      leg([x,y,z*sign], [x+0.57*dx,y+drop*0.21,lateral*0.71],
        [x+0.87*dx,-drop+0.14*drop,lateral*0.86],[x+dx,-drop,lateral],r,color)
    }
  }
  function eyes(x, y, z, r, color = 0x191513) {
    for (const sign of [-1,1]) {
      oval([x,y,z*sign],[r,r*1.22,r*0.67],color)
      oval([x+r*0.35,y+r*0.54,(z+0.49*r)*sign],[r*0.088,r*0.081,r*0.069],0xb0a786)
    }
    anchors.eye = V([x,y,z])
  }
  function antenna(x,y,z,length,spread,r,color,branch=0) {
    for (const sign of [-1,1]) {
      const p1=[x+length*0.43,y+0.19*length,(z+spread*0.27)*sign]
      const p2=[x+length*(branch?0.76:1),y+length*(branch?0.165:0.11),(z+spread)*sign]
      stem([[x,y,z*sign],p1,p2],r,color)
      if (branch) for (let j = 0; j < 3; j++) {
        stem([[p2[0]-length*j*0.047,p2[1],p2[2]-sign*j*spread*0.11],
          [p2[0]+length*0.13,p2[1]-j*0.045,p2[2]+sign*(0.053-j*0.105)]],r*1.8,color)
      }
      if (sign > 0) anchors.antenna = V(p2)
    }
  }
  return { key, group, rig, anchors, support, oval, stem, legs, leg, wing, eyes, antenna }
}

function beetle(kit, stag) {
  const {oval,stem,legs,eyes,antenna}=kit
  const k = stag ? 2.45 : 1
  const color = stag ? 0x4c2016 : 0x187852, core = stag ? 0x261d17 : 0x14523b
  const shape = (x,y,z,w,h,d,c) => oval([k*x,k*y,k*z],[k*w,k*h,k*d],c)
  shape(-0.177,0,0,0.842,0.323,0.466,stag?0x261a14:0x544327)
  shape(0.372,0.104,0,0.37,0.32,0.469,core)
  shape(0.698,0.064,0,stag?0.347:0.236,0.224,stag?0.476:0.302,core)
  for(const s of [-1,1]){
    const cover=oval([-0.352*k,0.138*k,s*0.195*k],[0.709*k,0.326*k,0.326*k],color,undefined,!stag)
    for(let i=0;i<5;i++){
      const dz=0.088+i*0.071
      const ridge=[]
      for(let j=0;j<=8;j++){
        const a=-0.875+j*0.171, u=0.68*a
        const rise=0.326*Math.sqrt(Math.max(0,1-a*a-((dz-0.195)/0.326)**2))
        ridge.push([k*(-0.352+u),k*(0.137+rise),k*dz*s])
      }
      stem(ridge,0.0065*k,stag?0x361a14:0x257254).name='fine-ridge'
    }
    if(!stag){
      const spots=[[-0.71,0.29,0.055],[-0.63,0.19,0.033],[-0.29,0.342,0.039],[-0.27,0.409,0.053],[-0.04,0.366,0.03]]
      paintedShell(cover,k,(x,y,z)=> y>0.14 && spots.some(([cx,cz,r])=>
        ((x-cx-0.18*(z-cz))/0.019)**2+((z-cz)/r)**2<1) ? 0xf2e5b7 : color)
    } else {
      const line=(coords,r)=>stem(coords.map(([x,y,z])=>[x*k,y*k,s*z*k]),r*k,0x632818)
      line([[0.896,0.08,0.237],[1.21,0.086,0.423],[1.59,0.156,0.34],[1.83,0.232,0.061]],0.095)
      line([[1.27,0.097,0.401],[1.357,0.114,0.148]],0.071)
      line([[1.695,0.174,0.245],[1.876,0.239,0.183]],0.051)
      for(let i=0;i<3;i++)line([[1.42+i*0.085,0.12+i*0.02,0.392-i*0.045],
        [1.459+i*0.085,0.139+i*0.02,0.31-i*0.045]],0.027)
    }
  }
  stem([[-1.028*k,0.216*k,0],[-0.62*k,0.396*k,0],[-0.37*k,0.407*k,0],[0.12*k,0.312*k,0]],
    0.013*k,0x131912)
  eyes(0.81*k,0.105*k,(stag?0.382:0.236)*k,0.071*k)
  antenna(0.805*k,0.064*k,(stag?0.374:0.227)*k,(stag?0.55:0.17)*k,(stag?0.438:0.15)*k,0.019*k,dark,1)
  legs([0.561*k,0.072*k,-0.419*k],0.306*k,0.863*k,0.441*k,0.046*k,stag?0x281b12:0x413b1d,-0.151*k)
}

function firebug({oval,legs,eyes,antenna}) {
  oval([-0.087,0,0],[0.453,0.112,0.179],dark)
  const pronotum = oval([0.225,0.05,0],[0.165,0.106,0.168],0xe03c1f,undefined,true)
  paintedShell(pronotum,1,(x,y,z)=> y>0.055 && ((x-0.233)/0.117)**4+(z/0.115)**4<1 ? 0x151719 : 0xe03c1f)
  oval([0.387,0.041,0],[0.118,0.085,0.114],0x181919)
  for(const s of [-1,1]){
    const cover=oval([-0.101,0.051,0.072*s],[0.34,0.082,0.114],0xe8351b,undefined,true)
    paintedShell(cover,1,(x,y,z)=>{
      if (y<0.043) return 0x29211b
      if ((x+0.136)**2+(z-0.089)**2<0.057**2 ||
        (x-0.063)**2+(z-0.124)**2<0.023**2 ||
        x<-0.267-2.45*z*z || z<(x+0.066)*0.46) return 0x161717
      return 0xe8351b
    })
  }
  eyes(0.401,0.054,0.1,0.027)
  antenna(0.455,0.042,0.052,0.321,0.21,0.013,dark)
  legs([0.237,0.076,-0.131],0.077,0.339,0.175,0.016,dark)
}

function ant({oval,stem,legs,eyes}) {
  const shell=0x2b221d
  oval([-0.137,0.027,0],[0.12,0.077,0.074],0x231e1a)
  oval([-0.017,0.001,0],[0.036,0.047,0.028],shell)
  oval([0.056,0.011,0],[0.069,0.054,0.052],0x39251a)
  oval([0.121,0.012,0],[0.043,0.04,0.039],shell)
  oval([0.191,0.017,0],[0.073,0.062,0.071],shell)
  for(const s of [-1,1]){
    stem([[0.239,0.05,0.021*s],[0.337,0.087,0.072*s],[0.351,0.078,0.087*s],[0.36,0.018,0.201*s]],0.0058,shell)
    stem([[0.231,-0.002,0.034*s],[0.282,-0.012,0.027*s],[0.284,-0.012,0.004*s]],0.014,brown)
  }
  eyes(0.204,0.027,0.061,0.017)
  legs([0.119,0.072,0.019],0.031,0.202,0.121,0.0085,0x3c2417)
}

function wasp({group,oval,stem,legs,eyes,antenna,wing,anchors}, bee) {
  const k=bee?0.57:1
  const body=(x,y,z,w,h,d,c)=>oval([x*k,y*k,z*k],[w*k,h*k,d*k],c)
  const cuticle=bee?0x30271b:0x51231b
  if (bee) {
    body(-0.455,0.005,0,0.748,0.29,0.307,cuticle)
    for(let i=0;i<6;i++) {
      const r=0.362*Math.sqrt(1-((i-2.4)/3.3)**2)
      body(-1.047+i*0.209,0.028,0,0.196,r,r*1.03,i<2?0x342820:0xb45d22)
    }
  } else {
    stripedAbdomen(group,false)
    body(0.076,0.029,0,0.203,0.139,0.133,0x57251b)
  }
  body(bee?0.293:0.339,0.068,0,bee?0.437:0.348,0.341,0.311,bee?0x8e552b:0x632619)
  body(0.779,0.06,0,0.295,0.272,0.29,bee?0x2d1f15:0xb64518)
  if(bee){
    anchors.mouth=V([0.935*k,-0.146*k,0])
    // Collecting hairs on the underside of the abdomen.
    for (let i=0;i<36;i++) {
      const z=0.135*Math.sin(i*2.39), x=-0.77+0.013*i
      stem([[k*x,-0.254*k,z*k],[k*(x-0.058),-0.378*k,z*k*1.14]],k*0.017,i%3?0xb75c19:0xe79529)
    }
    coat(group,[0.293*k,0.068*k,0],[0.437*k,0.341*k,0.311*k],0xde904d,695,0.092*k)
    for(const s of [-1,1])stem([[k*1.01,k*0.046,s*k*0.069],[k*1.113,k*0.083,s*k*0.072]],k*0.027,dark)
  } else {
    body(0.962,0.042,0,0.14,0.198,0.168,0xe39c24)
    for(const s of [-1,1])body(0.338,0.299,0.144*s,0.251,0.08,0.072,0x2d1810)
  }
  eyes(0.875*k,0.113*k,0.226*k,0.125*k)
  antenna(0.922*k,0.191*k,0.076*k,0.39*k,0.205*k,0.021*k,cuticle)
  legs([0.478*k,0.261*k,0.069*k],0.16*k,0.605*k,0.429*k,0.032*k,cuticle,-0.086*k)
  for(const fore of [true,false]){
    const length=(fore?1.69:1.04)*k
    const pivot=wing([(fore?0.429:0.166)*k,0.28*k,0.199*k],fore?'fore':'hind')
    const geo=new T.SphereGeometry(1,25,11)
    const plate=new T.Mesh(geo,mat(bee?0xe0d5bd:0xc38d52,bee?0.28:0.46))
    plate.scale.set(0.176*length,0.011*length,0.508*length)
    plate.position.set(-0.14*length,0,0.47*length)
    plate.rotation.y=-0.298
    pivot.add(plate)
    for(const dx of [-0.28,-0.16,-0.045]) {
      stem([[0,0,0],[dx*0.79*length,0.011*length,0.465*length],[-0.265*length,0,0.91*length]],
        0.0046*length,0x55391c,pivot).name='vein'
    }
  }
}

function skater({oval,stem,leg,eyes,antenna}){
  oval([-0.171,0,0],[0.562,0.073,0.091],0x392e24)
  oval([0.294,0.021,0],[0.263,0.111,0.125],0x362a1a)
  oval([0.54,0.021,0],[0.107,0.083,0.094],0x211b13)
  for(const s of [-1,1]){
    stem([[-0.57,0.059,0.046*s],[0.08,0.074,0.052*s],[0.432,0.093,0.079*s]],0.012,0xb0a477)
    for(const [x,kx,kz,tx,tz] of [[0.426,0.628,0.326,0.81,0.29],[0.238,0.436,1.228,-0.512,2.38],[-0.03,-0.648,0.889,-1.81,1.32]]){
      leg([x,0.01,0.081*s],[kx,0.026,kz*s],[tx*0.88,-0.152,0.925*tz*s],[tx,-0.175,tz*s],0.019,dark)
    }
  }
  eyes(0.56,0.048,0.092,0.039)
  antenna(0.59,0.041,0.033,0.371,0.163,0.011,brown)
}
function cricket({oval,stem,leg,eyes,antenna}) {
  const grass=0x668d24
  oval([-0.312,0,0],[1.41,0.306,0.267],grass)
  oval([0.868,0.129,0],[0.591,0.42,0.361],0x7ca62e)
  oval([1.37,0.021,0],[0.357,0.424,0.389],0x8fb536)
  for(const s of [-1,1]){
    const wing=oval([-0.992,0.165,0.17*s],[1.984,0.247,0.125],0x759724)
    wing.rotation.z=0.122
    stem([[0.722,0.487,0.19*s],[-0.692,0.395,0.227*s],[-2.847,-0.014,0.179*s]],0.012,0xb1bb48)
    leg([0.977,0.052,s*0.21],[1.572,0.027,s*0.572],[1.738,-0.635,s*0.723],[1.886,-0.699,s*0.782],0.049,grass)
    leg([0.517,0.026,s*0.23],[0.426,0.112,s*0.72],[0.395,-0.647,s*0.97],[0.563,-0.699,s*1.058],0.052,grass)
    leg([0.152,-0.026,s*0.18],[-1.305,1.205,s*0.812],[-1.552,-0.591,s*0.93],[-1.093,-0.699,s*0.88],0.066,grass,2.39)
  }
  eyes(1.507,0.153,0.284,0.106,0x735327)
  antenna(1.638,0.234,0.112,3.54,0.81,0.013,0x795725)
}
function earwig({oval,stem,legs,eyes,antenna}) {
  oval([-0.118,0,0],[0.614,0.113,0.143],0x402215)
  for(let i=0;i<8;i++){
    const width=0.163-0.004*Math.abs(4-i)
    oval([-0.623+i*0.099,0.014,0],[0.092,0.101,width],i%2?0x68351b:0x4c2312)
  }
  oval([0.212,0.04,0],[0.211,0.11,0.161],0x281a11)
  oval([0.488,0.054,0],[0.134,0.113,0.131],0x582a14)
  for(const s of [-1,1]){
    stem([[-0.656,0.023,0.059*s],[-0.951,0.09,0.193*s],[-1.181,0.111,0.157*s],[-1.302,0.096,0.025*s]],0.051,0x6a3316)
    oval([0.138,0.135,s*0.071],[0.141,0.027,0.059],0x694826)
  }
  eyes(0.526,0.071,0.116,0.041)
  antenna(0.569,0.064,0.041,0.614,0.34,0.013,0x67452b)
  legs([0.351,0.17,-0.027],0.112,0.421,0.244,0.021,0x9d6028)
}

export function buildTemperate(entry) {
  const kit = bodyKit(entry.key)
  if (entry.pack === 'butterflies') butterfly(entry.key, kit, coat)
  else switch (entry.key) {
    case 'rose-chafer': beetle(kit, false); break
    case 'european-stag': beetle(kit, true); break
    case 'firebug': firebug(kit); break
    case 'garden-ant': ant(kit); break
    case 'red-mason-bee': wasp(kit, true); break
    case 'european-hornet': wasp(kit, false); break
    case 'pond-skater': skater(kit); break
    case 'great-green': cricket(kit); break
    case 'common-earwig': earwig(kit); break
    default: throw new Error(entry.key)
  }
  kit.group.updateMatrixWorld(true)
  return kit
}
