import * as T from 'three'

const TAU = Math.PI * 2
const color = hex => new T.Color(hex)

function material(hex, { roughness = 0.68, vertexColors = false } = {}) {
  return new T.MeshStandardMaterial({ color: vertexColors ? 0xffffff : hex, roughness, metalness: 0, vertexColors })
}

function makePart(root, name, pivot = [0, 0, 0], copies = 1) {
  const part = new T.Group()
  part.name = name
  part.position.fromArray(pivot)
  if (copies > 1) part.userData.copies = copies
  root.add(part)
  return part
}

function addMesh(parent, name, geometry, mat) {
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, mat)
  mesh.name = name
  parent.add(mesh)
  return mesh
}

// Each short section has overlapping lips. Its long axis points along the
// local trail. All ordinary sections share one instanced mesh.
function annuli(part, pitch, radius, far) {
  const pos=[],rgb=[],idx=[]
  const band=part==='clitellum',tip=part==='head',tail=part==='body'
  const ridges=band?2:5, rows=far?4:ridges*5, sides=far?6:14
  const back=color(tip?0x823939:band?0xb16a41:0x783c45)
  const flank=color(band?0xd89868:0xc57973),belly=color(band?0xc28762:0xd4978b)
  const seam=color(0x743c41), vein=color(0x652734), c=new T.Color()
  for(let i=0;i<=rows;i++){
    const u=i/rows, x=pitch*(u-0.5)*(far?1.26:1.168)
    const ring=(0.5+0.5*Math.cos(TAU*ridges*u))**2.88
    const cap=tip?Math.max(0.001,1-u**2.48)**0.57:tail?Math.max(0.001,1-(1-u)**1.92)**0.426:1
    const profile=cap*(band?1.14:1)*(1-(band?0.013:0.038)*ring)
    for(let j=0;j<sides;j++){
      const a=TAU*j/sides, ny=Math.cos(a), nz=Math.sin(a)
      const indent=band?0.91+0.09*T.MathUtils.smoothstep(ny,-0.83,0):1
      const r=radius*profile*indent*(far?1:1+0.008*Math.sin(71*u+a*2))
      pos.push(x,r*ny*(ny<0?0.859:1),r*nz)
      c.copy(back).lerp(flank,T.MathUtils.smoothstep(0.9-ny,0,1.3))
        .lerp(belly,T.MathUtils.smoothstep(-ny,0.12,0.87))
        .lerp(seam,ring*(band?0.087:0.36))
      if(!band&&j===0) c.lerp(vein,0.61)
      c.multiplyScalar(0.951+0.035*Math.sin(u*19+a*2)-0.07*ring)
      rgb.push(...c)
      const b=i*sides+j,d=i*sides+(j+1)%sides
      if(i<rows) idx.push(b,d,b+sides,d,d+sides,b+sides)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(idx)
  return geo
}

function ellipse(radius, radial, colorAt = null) {
  const geometry = new T.SphereGeometry(1, radial, Math.max(4, Math.floor(radial * 0.55)))
  const positions = geometry.attributes.position
  const colors = []
  const tone = new T.Color()
  for (let i = 0; i < positions.count; i++) {
    positions.setXYZ(i, positions.getX(i) * radius[0], positions.getY(i) * radius[1], positions.getZ(i) * radius[2])
    if (colorAt) {
      tone.setHex(colorAt(positions.getX(i) / radius[0], positions.getY(i) / radius[1], positions.getZ(i) / radius[2]))
      colors.push(tone.r, tone.g, tone.b)
    }
  }
  if (colorAt) geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function taperedLeg(far, length) {
  const shape=[[0,0,0,0.154],[0.12,0.087,0.46,0.202],[0.18,0.33,1.22,0.189],
    [0.286,0.314,1.4,0.145],[0.244,-0.23,1.71,0.132],[0.35,-0.94,1.95,0.104],
    [0.39,-1.183,2.1,0.086],[0.61,-1.265,2.37,0.06],[0.821,-1.268,2.51,0.021]]
  const points=shape.map(p=>new T.Vector3(...p).multiplyScalar(length))
  const radii=shape.map(v=>v[3]*length)
  const sides=far?3:7,positions=[],indices=[]
  const tangent=new T.Vector3(),axis=new T.Vector3(1,0,0),across=new T.Vector3(),normal=new T.Vector3()
  for(let i=0;i<points.length;i++){
    tangent.subVectors(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]).normalize()
    across.crossVectors(tangent,axis).normalize()
    normal.crossVectors(tangent,across).normalize()
    for(let j=0;j<sides;j++){
      const angle=TAU*j/sides
      const p=points[i].clone().addScaledVector(across,Math.cos(angle)*radii[i])
        .addScaledVector(normal,Math.sin(angle)*radii[i])
      positions.push(...p)
      const a=i*sides+j,b=i*sides+(j+1)%sides
      if(i+1<points.length) indices.push(a,b,a+sides,b,b+sides,a+sides)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(indices)
  return geo
}

function antennaGeometry(far) {
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(0.00048, 0.0002, 0),
    new T.Vector3(0.00105, 0.00033, 0.00004),
    new T.Vector3(0.00152, 0.0003, 0.00009),
  ])
  const geometry = new T.TubeGeometry(curve, far ? 4 : 9, far ? 0.00007 : 0.000085, far ? 3 : 5, false)
  geometry.computeVertexNormals()
  return geometry
}

function earthworm(far) {
  const length=0.142, count=24, pitch=length/count, radius=0.00356
  const root=new T.Group()
  root.name='earthworm'
  for(const [name,n,index] of [['body',1,0],['rings',count-5,1],['clitellum',3,16],['head',1,23]]){
    const part=makePart(root,name,[(index+0.5-count/2)*pitch,0,0],n)
    addMesh(part,name,annuli(name,pitch,radius,far),material(0xffffff,{vertexColors:true}))
  }
  return {root,span:length,fit:length,foot:-0.859*radius,focus:[0,0,0],
    anchors:{head:[0.5*length,0,0],tail:[-0.5*length,0,0],clitellum:[5.5*pitch,0,0]}}
}

function glowworm(far) {
  const length=0.026, root=new T.Group()
  root.name='glow-worm'
  const dark=0x291e1a
  function bulb(parent,name,radii,origin,pigment,high=16){
    const paint=typeof pigment==='function'
    const g=ellipse(radii,far?6:high,paint?pigment:null)
    const m=addMesh(parent,name,g,material(pigment,{vertexColors:paint}))
    m.position.fromArray(origin)
    return m
  }
  const body=makePart(root,'body')
  bulb(body,'thorax',[0.003,0.00123,0.00229],[0.00691,0.00006,0],
    (x,y,z)=>Math.abs(z)>0.88?0x8e532b:dark)
  const plates=makePart(root,'rings',[0,0,0],9)
  // Wide, overlapping tergites. Two ochre marks at the rear corners of
  // each plate, a darker middle and a lighter ventral margin.
  const plate=bulb(plates,'tergite',[0.001363,0.001304,0.00262],[0,0,0],
    (x,y,z)=>y< -0.5?0x5c3c28:x<-0.63&&y>0?0x714225:
      Math.abs(z)>0.87?0x925429:y>0.3?0x33231e:0x211616,20)
  const vertices=plate.geometry.attributes.position
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i)/0.001363,y=vertices.getY(i),z=vertices.getZ(i)/0.00262
    const box=n=>Math.sign(n)*Math.abs(n)**0.733
    vertices.setXYZ(i,0.001363*box(x)-0.00038*z*z,y,0.00262*box(z)*(1-0.09*x))
  }
  plate.geometry.computeVertexNormals()
  const head=makePart(root,'head',[0.01032,0.00009,0])
  bulb(head,'head capsule',[0.00212,0.00106,0.00177],[0.00052,-0.00017,0],0x21181a)
  bulb(head,'pronotum',[0.00211,0.00139,0.00248],[-0.00047,0.0002,0],
    (x,y,z)=>x*x+z*z>0.69&&y>-0.34?0x976138:x>0.24&&y>0.45?0x4c3021:dark,24)
  for(const s of [-1,1]){
    bulb(head,'eye',[0.000349,0.000316,0.000289],[0.00136,0.000001,0.00154*s],0x0d0a0c,10)
    if(!far){
      bulb(plates,'spot',[0.000534,0.00012,0.000454],[-0.000765,0.000835,s*0.00205],0xd18c46,9)
      bulb(head,'palp',[0.000633,0.000146,0.000212],[0.00245,-0.00054,0.00077*s],0x744e34,10)
    }
  }
  const legs=makePart(root,'legs',[0,0,0],6)
  addMesh(legs,'bent leg',taperedLeg(far,0.001),material(0x543629))
  const antennae=makePart(root,'antennae',[0,0,0],2)
  addMesh(antennae,'short antenna',antennaGeometry(far),material(0x35271c))
  const lanternAt=[-0.01032,-0.000712,0]
  const lantern=makePart(root,'lantern',lanternAt)
  for(const s of [-1,1]) {
    bulb(lantern,'ventral light organ',[0.00094,0.00051,0.00194],
      [s*0.000888,-0.000752,0],0xb8eb4b,18)
    bulb(lantern,'terminal patch',[0.000588,0.000414,0.000481],
      [-0.00176,-0.00032,s*0.00074],0xcaf573,10)
  }
  const anchors={head:[0.01296,0,0],tail:[-0.013,0,0],lantern:lanternAt,
    antenna0:[0.0121,-0.00017,-0.00076],antenna1:[0.0121,-0.00017,0.00076]}
  for(let i=0;i<6;i++) anchors['leg'+i]=[0.00936-0.0024*Math.floor(i/2),-0.00038,i%2?0.00159:-0.00159]
  return {root,span:length,fit:length,foot:-0.00167,focus:[0.001,0.00096,0],anchors}
}

export function buildLitter(key, far = false) {
  if (key === 'earthworm') return earthworm(!!far)
  if (key === 'glow-worm') return glowworm(!!far)
  throw new RangeError('Unknown litter species: ' + key)
}
