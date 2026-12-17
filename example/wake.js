import { BufferGeometry, DataTexture, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, LinearFilter,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Matrix4, RepeatWrapping, Vector3 } from 'three'
import { makeWhirligig } from '../src/index.js'
import { makeFrame, orient, smooth, TAU } from '../src/frame.js'

// Each old paddle stroke leaves a small travelling crest. Evaluate it at
// the current wave height, so seeking and rotating the globe stay coherent.
export function makeWake(model, water) {
  const bird=model==null
  const skim = bird?null:makeWhirligig({ model, water })
  const count = bird?5:6, segments = bird?64:46, rows = 5, n = count * (segments + 1) * rows
  const geometry = new BufferGeometry()
  const positions = new Float32BufferAttribute(new Float32Array(3 * n), 3).setUsage(DynamicDrawUsage)
  const colors = new Float32BufferAttribute(new Float32Array(4 * n), 4).setUsage(DynamicDrawUsage)
  const indices = [], x = [], z = []
  for (let i = 0; i <= segments; i++) {
    x.push(Math.cos(TAU * i / segments))
    z.push(Math.sin(TAU * i / segments))
  }
  for (let k = 0; k < count; k++) for (let i = 0; i < segments; i++) {
    for (let j = 0; j < rows - 1; j++) {
      const a = ((segments + 1) * k + i) * rows + j, b = a + rows
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  const mesh = new Mesh(geometry, new MeshStandardMaterial({
    side: DoubleSide, transparent: true, depthWrite: false, roughness: 0.25, metalness: 0.05,
    vertexColors: true, forceSinglePass: true,
  }))
  mesh.name = bird?'Swimming wake':'Paddle ripples'
  mesh.visible = mesh.frustumCulled = false
  mesh.renderOrder = 2
  const sample = new Vector3(), clock = { seconds: 0 }
  const crest = [0, -0.000045, 0.000099, 0.000014, 0]
  const tint = [0.09, 0.022, 0.42, 0.19, 0.08], alpha = [0, 0.65, 0.52, 0.23, 0]
  function update(t, show, feet,swimmer,length=1) {
    mesh.visible = show
    if (!show) return
    let a = 0
    const frequency=bird?2.27:24
    const instant = t * frequency
    for (let k = 0; k < count; k++) {
      clock.seconds = (Math.floor(instant) - k) / frequency
      const age = t - clock.seconds
      // Skaters deform the surface at each sampled foot. The beetle
      // instead leaves six successive strokes behind its moving body.
      const { uv, up } = bird?swimmer:feet ? feet[k] : skim(clock)
      const fade = feet ? 0.91 : smooth(0, bird?0.158:0.021, age) * (1 - smooth(0.026, count / frequency, age))
      const r = bird?length*(0.154+0.332*age):feet ? 0.00132 + 0.00017 * Math.sin(15*t + k) : 0.00155 + 0.061 * age
      const dir=bird?swimmer.heading??Math.atan2(0.49*Math.sin(0.61*t),Math.cos(0.61*t)):0
      const dx=Math.cos(dir),dz=Math.sin(dir)
      for (let i = 0; i <= segments; i++) {
        const angle = TAU * i / segments
        const radius = r * (1 + 0.036 * x[i] * Math.sin(2 * angle) + 0.012 * Math.sin(3 * angle))
        const light = 0.55 + 0.33 * Math.sin(2 * angle + 1.8) + 0.09 * Math.cos(5 * angle)
        for (let j = 0; j < rows; j++) {
          const d = radius + (j - 2) * (bird?length*0.014:feet ? 0.00038 : 0.00015)
          if(bird){
            const drift=0.019*length*Math.sin(t*2.35+z[i]*6+age)
            const speed=swimmer.drive??1
            const forward=x[i]*(d+0.137*length)-age*length*.413*speed+drift
            const side=z[i]*d*(1.053-0.177*x[i])+drift*0.49*x[i]
            water.point(uv.x+dx*forward-dz*side,uv.y+dz*forward+dx*side,t,sample)
            sample.addScaledVector(up,(swimmer.elevation??.0011)+crest[j]*length*79*fade)
          } else {
            water.point(uv.x + x[i] * d * (feet ? 1.38 : 1), uv.y + z[i] * d, t, sample)
            sample.addScaledVector(up, crest[j] * fade + (feet ? 0.000071 : 0))
          }
          positions.setXYZ(a, sample.x, sample.y, sample.z)
          const bow=bird?(0.84+0.19*Math.sin(5.1*angle+t*2))*(0.39+0.61*smooth(0,0.87,1.02-Math.abs(x[i]))):1
          colors.setXYZW(a++, tint[j] * 0.65, tint[j], tint[j] * 0.86, alpha[j] * fade * light * bow * (bird?.327+.673*(swimmer.drive??1):1))
        }
      }
    }
    positions.needsUpdate = colors.needsUpdate = true
    geometry.computeVertexNormals()
  }
  function dispose() { mesh.removeFromParent(); geometry.dispose(); mesh.material.dispose() }
  return { mesh, update, dispose }
}

// A close-up effect for the lab. Project the live low-detail silhouette
// through the local water tangent. This adds one draw without rendering a
// second scene or requiring a reflection pass in the library.
export function makeReflection(model,water,mean) {
  const parts=model.distant.parts.filter(p=>p.geo.attributes.skinIndex||['body','head','neck','mantle','tail'].includes(p.part))
  let count=0
  const indices=[]
  for(const p of parts){
    const g=p.geo
    for(let i=0;i<3*p.triangles;i++) indices.push(count+(g.index?g.index.getX(i):i))
    count+=g.attributes.position.count
  }
  const geo=new BufferGeometry(),pos=new Float32BufferAttribute(new Float32Array(count*3),3)
  const rgb=new Float32BufferAttribute(new Float32Array(count*4),4)
  const uv=new Float32BufferAttribute(new Float32Array(count*2),2)
  geo.setAttribute('position',pos.setUsage(DynamicDrawUsage))
  geo.setAttribute('color',rgb.setUsage(DynamicDrawUsage))
  geo.setAttribute('uv',uv.setUsage(DynamicDrawUsage))
  geo.setIndex(indices)
  const n=256, data=new Uint8Array(4*n*n)
  for(let i=0;i<n;i++) for(let j=0;j<n;j++) {
    const x=TAU*i/n,y=TAU*j/n
    const a=0.61*Math.sin(19*y+1.6*Math.cos(3*x+4*y))+0.49*Math.sin(23*y+1.8*Math.sin(x-5*y))+
      0.39*Math.sin(45*y+1.1*Math.cos(8*x+7*y))
    const at=4*(j*n+i)
    data[at]=data[at+1]=data[at+2]=data[at+3]=255*smooth(-0.88,0.56,a)
  }
  const mask=new DataTexture(data,n,n)
  mask.wrapS=mask.wrapT=RepeatWrapping
  mask.minFilter=mask.magFilter=LinearFilter
  mask.needsUpdate=true
  const mat=new MeshBasicMaterial({side:DoubleSide,alphaMap:mask,vertexColors:true,transparent:true,forceSinglePass:true,
    depthWrite:false,toneMapped:false})
  const mesh=new Mesh(geo,mat)
  mesh.frustumCulled=mesh.visible=false
  mesh.name='Water reflection'
  mesh.renderOrder=1
  const plane=makeFrame(),frame=makeFrame(),d=new Vector3(),p=new Vector3()
  const basis=new Matrix4(),world=new Matrix4()
  const at=new Vector3(),joint=new Vector3()
  function update(pose,eye,t,L,hour) {
    const u=pose.uv.x,v=pose.uv.y
    mean.sample(u,v,t,plane)
    d.subVectors(eye,plane.position)
    const height=d.dot(plane.up)
    mesh.visible=height>L*0.061
    if(!mesh.visible)return
    const ex=d.dot(plane.forward),ez=d.dot(plane.across)
    const inv=1/Math.max(0.001,Math.hypot(ex,ez)),fx=ex*inv,fz=ez*inv
    orient(frame,pose.up,pose.forward,pose.bank,pose.pitch)
    basis.makeBasis(frame.forward,frame.up,frame.across).setPosition(pose.position)
    const dusk=hour>=20||hour<6?.21:hour>=18?.63:1
    let i=0
    for(const part of parts) {
      const {position,color,skinIndex,skinWeight}=part.geo.attributes
      if(!skinIndex)world.multiplyMatrices(basis,pose.transforms[part.part])
      for(let j=0;j<position.count;j++,i++){
        if(skinIndex) {
          // Project only the far mesh, using the same joint matrices as
          // the visible coat. The mirror needs no extra skeleton or pass.
          at.fromBufferAttribute(position,j)
          p.set(0,0,0)
          for(let k=0;k<4;k++){
            const weight=skinWeight.getComponent(j,k)
            if(weight>0)p.addScaledVector(joint.copy(at).applyMatrix4(pose.skin[skinIndex.getComponent(j,k)]),weight)
          }
          p.multiplyScalar(pose.scale??1).applyMatrix4(basis)
        }else p.fromBufferAttribute(position,j).applyMatrix4(world)
        p.sub(plane.position)
        const above=p.dot(plane.up),h=Math.max(0,above)
        const s=height/(height+h)
        let a=ex+(p.dot(plane.forward)-ex)*s,b=ez+(p.dot(plane.across)-ez)*s
        const stripe=75*(a*fx+b*fz)/L,phase=(fx*b-fz*a)*5/L
        const ripple=Math.sin(stripe-4.1*t+phase)+0.4*Math.cos(stripe*2.7+6*t)
        const skew=0.012*h*ripple
        a-=fz*skew
        b+=fx*skew
        water.point(u+a,v+b,t,p).addScaledVector(plane.up,skinIndex?.0024*L+.0017:.0011)
        pos.setXYZ(i,p.x,p.y,p.z)
        uv.setXY(i,(fx*b-fz*a)*0.81/L-0.008*t,(a*fx+b*fz)/L-0.029*t)
        const alpha=smooth(-0.016,0.021,above/L)*((skinIndex?.311:.152)+0.024*ripple)*(1-0.68*smooth(0.15,0.57,h/L))
        rgb.setXYZW(i,color.getX(j)*0.63*dusk,color.getY(j)*0.81*dusk,color.getZ(j)*0.86*dusk,alpha)
      }
    }
    pos.needsUpdate=rgb.needsUpdate=uv.needsUpdate=true
  }
  return {mesh,model,update,dispose(){mesh.removeFromParent();geo.dispose();mask.dispose();mat.dispose()}}
}
