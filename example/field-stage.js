import * as T from 'three'
import {makeSurface,clamp,smooth,TAU} from '../src/frame.js'
import {canopy,freePlot,shallows,fadeEdge} from './habitat.js'
import {makeWake,makeReflection} from './wake.js'
import {forest,flora} from './glade.js'
import {SurfaceWriter,randomSeed} from './botany.js'

const {sin,cos,min,max,hypot,sqrt}=Math
const black=new T.Color(0x211e19)
const olive=new T.Color(0x364422),green=new T.Color(0x87a83e)
const petal=new T.Color(0xfff1de),ochre=new T.Color(0xf4b434)

function microtexture(random) {
  const size=512,canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#babcb3'
  ctx.fillRect(0,0,size,size)
  for(let i=0;i<32000;i++) {
    const x=random()*size,z=random()*size,r=0.36+random()**3*3.1
    ctx.beginPath()
    ctx.fillStyle=random()>0.46?'#fbf7c066':'#28251d5e'
    ctx.ellipse(x,z,r,r*(0.2+random()*0.7),random()*TAU,0,TAU)
    ctx.fill()
  }
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  return map
}


function meadow(field,random) {
  const {spread:r,height,underwater,water}=field
  const width=max(1.96,r*2.35),w=new SurfaceWriter(),uv=[]
  const shade=new T.Color(),soil=new T.Color(underwater?0x847350:0x684d34),greenery=new T.Color(underwater?0x57623e:0x777436)
  const n=92
  w.grid(n,n,(u,v)=>{
    const x=width*(u*2-1),z=width*(v*2-1)
    const gap=hypot(x/r,z/r*2.7)
    const g=clamp(0.35+0.18*sin(8.17*z+sin(12.13*x))+0.148*cos(14.4*x+z*2.342)+0.4*smooth(0.45,1.421,gap))
    shade.copy(soil).lerp(greenery,g)
    if(field.wide){
      shade.lerp(olive,.43+.147*sin(x*.93+z*2.441))
      if(field.season==='autumn')shade.lerp(ochre,.093)
    }
    if(water) shade.lerp(black,0.64*(1-smooth(-0.177,0.032,z/r)))
    const dapples=0.85+0.088*sin(9.1*x+1.6*cos(9.8*z))+0.055*sin(28.7*z+4*cos(16.1*x))
    w.vertex(x,height(x,z),z,shade,dapples)
    const repeat=field.wide?.529:1.13
    uv.push(x*repeat,z*repeat)
  })
  const mesh=w.mesh('Vegetated soil',{map:microtexture(random),roughness:0.937})
  mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mesh.castShadow=false
  fadeEdge(mesh,r,underwater)
  return mesh
}

function blade(w,x,y,z,h,thickness,reach,a,shade,lean=0) {
  const c=cos(a),s=sin(a)
  w.grid(1,3,(u,v)=>{
    const side=thickness*(u-0.5)*(1-0.994*v**1.5)
    const d=reach*v**1.75+lean*v
    w.vertex(x+c*d-side*s,y+h*(1.79*v-0.79*v*v),z+s*d+c*side,shade,0.29+0.91*v+u*0.095)
  })
}
function leaf(w,x,y,z,length,width,lift,a,shade) {
  const c=cos(a),s=sin(a)
  w.grid(2,5,(u,v)=>{
    const edge=(u-0.5)*2
    const l=v*length,b=edge*width*(0.025+sin(Math.PI*v)**0.78)
    const h=lift*v+width*0.73*sin(Math.PI*v)+absValue(edge)*width*0.26
    w.vertex(x+l*c-s*b,y+h,z+l*s+c*b,shade,0.62+0.54*v+0.19*(1-absValue(edge)))
  })
}
const absValue=Math.abs

function undergrowth(field,random) {
  const {spread:r,height,underwater,water}=field
  const w=new SurfaceWriter(),bladeTint=new T.Color(),broad=new T.Color()
  const base=new T.Color(underwater?0x1e4b40:0x395522),tip=new T.Color(underwater?0x4e8962:0xb1bd4c)
  const edge=max(0.94,r*1.47)
  for(let i=0;i<3840;i++) {
    const x=(random()-0.5)*edge*2,z=(random()-0.59)*edge*1.67
    if(water&&z< -0.273*r||hypot(x,z)>max(r*1.49,0.96)) continue
    const open=1-smooth(0.15,0.436,Math.abs(z/r)+0.044*sin(x*9.1))
    const across=0.53+0.22*sin(17.2*x+8.68*z)+0.17*cos(28.5*z+2.49*sin(11.3*x))
    const mask=clamp((1-0.966*open)*(0.47+across))
    const h=(0.026+random()**1.34*min(0.24,r*0.119))*mask
    if(h<0.004&&(open<0.67||random()<0.75)) continue
    if(z>0&&z<r*0.64&&h>0.042) continue
    const y=height(x,z)-0.002
    for(let j=0;j<(i%3===0?3:2);j++) {
      const a=i*0.812+j*2.46+random(),b=h*(0.71+0.43*random())
      bladeTint.copy(base).lerp(tip,clamp(0.67*random()+0.26*across+0.053*sin(i)))
      if(i%18===0) bladeTint.lerp(ochre,random()*0.54)
      blade(w,x,y,z,b,0.0023+min(0.007,b*0.031),b*(0.075+0.59*random()),a,bladeTint,0.035*b)
    }
    if(i%17===0&&h>0.033) for(let j=0;j<4;j++) {
      broad.copy(base).lerp(tip,random()*0.66)
      leaf(w,x,y,z,h*0.58,h*0.149,h*0.33,2.4*j+i,broad)
    }
  }
  const mesh=w.mesh('Blades and basal rosettes')
  mesh.castShadow=false
  return mesh
}

function clover(field,random) {
  const {height,spread:r,water,underwater}=field
  const w=new SurfaceWriter(),tint=new T.Color()
  for(let i=0;i<1114;i++) {
    const x=(random()-0.5)*r*2.7,z=(random()-0.53)*r*1.347
    if(water&&z< -0.263*r) continue
    const y=height(x,z)
    const edge=smooth(0.117,0.407,Math.abs(z/r))
    if(random()<0.59||edge<0.051||underwater) {
      const rad=0.0007+random()**2*min(0.006,r*0.0059)
      tint.setHex([0x84684b,0x563e28,0xb99c6b,0x5e572d,0xc3b27e][i%5])
      w.lobe(x,y+0.09*rad,z,rad,rad*0.53,rad*0.81,tint,5,3)
      continue
    }
    const size=min(0.026,r*0.023)*(0.42+random()*0.8)*edge
    tint.copy(olive).lerp(green,random())
    const h=size*(0.27+0.43*random())
    for(let j=0;j<3;j++) leaf(w,x,y+h,z,size,size*0.49,size*0.167,i+j*TAU/3,tint)
    blade(w,x,y,z,h,0.001,0,0,olive)
    if(i%13===0&&size>0.011&&z<0) bloom(w,x,y+size*2.27,z,size*0.718,i)
  }
  return w.mesh('Clover and seed litter')
}

function bloom(w,x,y,z,r,seed) {
  const shade=new T.Color(),pink=new T.Color(0xee758f)
  for(let j=0;j<16;j++) {
    const a=seed+j*TAU/16,c=cos(a),s=sin(a),h=0.243+0.148*sin(seed+j*1.69)
    w.grid(2,5,(u,v)=>{
      const reach=r*(0.2+v*(0.74+0.162*sin(1.97*j)))
      const width=r*(u-0.5)*0.382*(0.1+sin(Math.PI*v*0.91)**0.74)
      shade.copy(petal).lerp(pink,seed%2===0?0.537*(1-v)+0.13:0.054)
      w.vertex(x+c*reach-s*width,y-r*(0.041+v*h)+r*0.088*sin(v*Math.PI)+Math.abs(width)*0.21,z+s*reach+c*width,shade)
    })
  }
  w.lobe(x,y,z,r*0.377,r*0.148,r*0.377,ochre,12,5)
  for(let j=0;j<27;j++){
    const a=j*2.399,d=r*0.304*Math.sqrt(j/27)
    w.lobe(x+d*cos(a),y+r*(0.143-0.058*j/27),z+d*sin(a),r*0.059,r*0.062,r*0.047,
      shade.copy(ochre).lerp(petal,0.4*sin(27*j)**2),4,3)
  }
}

function siteArt(p,index,field,random) {
  const {x,z,kind}=p
  const w=new SurfaceWriter(),shade=new T.Color(),y=field.height(x,z),top=y+p.y
  if(kind==='branch') {
    // The highest bark ridge at the socket is exactly at the perch height.
    const r=0.024+0.012*Math.min(1,p.y)
    const s=x>0?1:-1
    const bark=new T.Color(0x58412b),sunlit=new T.Color(0xb19360)
    const length=2.2+field.spread*0.49
    w.grid(32,98,(u,v)=>{
      const a=TAU*u,t=v*length-0.151
      const thickness=r*(1+0.095*sin(7*a+4*t)+0.031*sin(13*a-8*t)+0.76*t)*smooth(-0.175,-0.063,t)
      const ridge=sin(17*a+5.1*t)*0.108+random()*0.17
      shade.copy(bark).lerp(sunlit,clamp(0.103+ridge+0.25*cos(a)))
      if(sin(53*t+3.79*cos(a))>0.71&&cos(a)>0.36) shade.lerp(olive,0.69)
      w.vertex(x+s*t,top-r+thickness*cos(a)-0.115*t+0.031*sin(6.7*t)*smooth(0,0.31,Math.abs(t)),z+thickness*sin(a)-0.306*t,shade)
    })
    for(let i=0;i<34;i++) {
      const t=0.438+random()*1.97,a=random()*TAU
      const px=x+s*t,pz=z-0.306*t,py=top-r-0.115*t+0.031*sin(6.7*t)
      const reach=0.029+random()*0.031
      for(let j=0;j<3;j++) {
        const angle=a+1.7*j
        leaf(w,px,py,pz,reach+0.058,0.02,0.049+0.064*random(),angle,shade.copy(olive).lerp(green,random()))
      }
    }
  } else if(kind==='flower') {
    const stem=0.0021
    w.grid(6,5,(u,v)=>w.vertex(x+stem*cos(u*TAU),y+v*p.y,z+stem*sin(u*TAU),olive,0.74+0.28*v))
    for(let i=0;i<5;i++) leaf(w,x,y+p.y*(0.1+0.114*i),z,0.048,0.012,0.017,i*2.39+index,green)
    bloom(w,x,top,z,0.026,index)
  } else if(['burrow','cavity'].includes(kind)) {
    const span=0.054
    w.lobe(x,top+0.001,z,span,0.006,span*0.77,new T.Color(0x15120e),16,5)
    for(let i=0;i<40;i++) {
      const a=i*2.399,r=span*(1+random()*0.53)
      w.lobe(x+cos(a)*r,top+0.004,z+sin(a)*r*0.78,0.018,0.003+0.013*random(),0.012,
        shade.setHex(0x735236).multiplyScalar(0.63+0.48*random()),6,3)
    }
  } else if(kind==='grass'||kind==='hedge'||kind==='reed'||kind==='wood') {
    const h=kind==='hedge'?0.326:kind==='reed'?0.287:kind==='wood'?0.076:0.067
    const r=kind==='hedge'?0.38:min(0.129,p.radius)
    for(let i=0;i<85;i++) {
      const a=i*2.399,s=cos(a),c=sin(a),d=r*random(),px=x+s*d,pz=z+c*d,py=field.height(px,pz)
      const rise=h*(0.43+0.67*random())
      shade.copy(olive).lerp(green,random())
      if(kind==='wood') shade.lerp(ochre,0.47)
      if(i%3===0) leaf(w,px,py,pz,rise*0.594,rise*0.143,rise*0.581,a,shade)
      else blade(w,px,py,pz,rise,0.012,rise*0.42,a,shade)
    }
  } else if(kind==='bowl'){
    const clay=new T.Color(0x9d462d),cream=new T.Color(0xe4caa2)
    w.grid(36,9,(u,v)=>{
      const r=.067+.014*sin(4.093*v)
      w.vertex(x+r*cos(TAU*u),y+.041*(1-cos(1.44*Math.PI*v))*.5,z+r*sin(TAU*u),v>.4?cream:clay)
    })
    for(let i=0;i<56;i++){
      const d=.058*random()**.5
      w.lobe(x+d*cos(i*2.39),y+.032+.011*random(),z+d*sin(i*2.39),.008,.005,.006,
        shade.setHex(0x874329).multiplyScalar(.64+.93*random()),6,4)
    }
  } else if(kind==='hay'||kind==='shoot'){
    const r=kind==='hay'?.351:.148
    for(let i=0;i<122;i++){
      const a=i*2.399,d=r*sqrt(random()),px=x+d*sin(a),pz=z+d*cos(a)
      const rise=r*(1-d/r*.81)*(.231+.545*random())
      shade.setHex(kind==='hay'?0xa59140:0x84a344).multiplyScalar(.54+.83*random())
      blade(w,px,field.height(px,pz),pz,rise,.016,r*.467,a,shade)
    }
  } else if(kind==='acorn'){
    for(let i=0;i<7;i++){
      const dx=x+random()*.23-.115,dz=z+random()*.11-.055
      w.lobe(dx,y+.009,dz,.016,.009,.009,shade.setHex(0x97552e),8,5)
      w.lobe(dx+.009,y+.011,dz,.008,.01,.01,shade.setHex(0x533928),8,5)
    }
  } else if(kind==='seed'||kind==='grain'||kind==='fruit') {
    shade.setHex(kind==='fruit'?0x892c1d:0xcaab74)
    const r=kind==='fruit'?.0131:.0037
    for(let i=0;i<4;i++) w.lobe(x+0.022*sin(i*1.63),y+r*0.53,z+0.023*cos(i*1.46),r,r*0.762,r,shade,8,4)
  } else return null
  return w.mesh(kind)
}

function droplets(r,random) {
  const p=new Float32Array(2*3*361),velocity=[]
  for(let i=0;i<p.length;i+=6) velocity.push([random()*2-1,random()*2-1,random()*2,0.452+random()*0.57])
  const g=new T.BufferGeometry(),a=new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',a)
  const lines=new T.LineSegments(g,new T.LineBasicMaterial({color:0xc2e0d9,transparent:true,opacity:0.226,depthWrite:false}))
  lines.frustumCulled=false
  lines.name='Drizzle'
  lines.visible=false
  return {lines,update(t,wet){
    lines.visible=wet
    if(!wet)return
    for(let i=0;i<velocity.length;i++){
      const [x,z,u,v]=velocity[i],h=2-((t*v*2.926+u)%2)
      a.setXYZ(2*i,(x-h*0.046)*r,h*r,z*r)
      a.setXYZ(2*i+1,(x-h*0.046-0.0022)*r,(h+0.048)*r,z*r)
    }
    a.needsUpdate=true
  }}
}
export function makeFieldStage(scene,d,world) {
  const root=new T.Group(),r=d.spread,random=randomSeed(381635)
  const wide=d.spread>3.32||d.focus==='badger'||d.focus==='hen'||d.focus==='domestic-cat'&&d.biome==='farmland'
  const height=(x,z)=>{
    const ripples=0.0012*sin(8.33*x+1.79*z)*cos(16.67*z)+0.0029*sin(x*3.43+3.94*z)
    const hill=0.079*smooth(0.54*r,3.1*r,-z)*sin(x*1.62+0.24*z)
    const shore=-z/r-0.023*sin(14*x/r)-0.018*cos(7.43*x/r)
    const beach=d.water?(wide?.417:.158)*smooth(0.112,0.306,shore):0
    const rise=wide?smooth(.44,1.43,hypot(x/r,z/r))*(.068+.029*cos(1.569*z+1.31*x)+.023*sin(3.21*x-.943*z))*r:0
    const ridge=d.biome==='alpine'?r*(.031*sin(.91*x-.77*z)+.013*sin(1.524*z+.31*x)):0
    return ripples+hill-beach+rise+ridge-(d.underwater?0.388:0)
  }
  const flight=d.focus==='barn-swallow'||d.focus==='common-pipistrelle'
  const ground=makeSurface({height:flight?(x,z)=>max(height(x,z),-.021):height})
  const water=makeSurface({origin:new T.Vector3(0,d.underwater?0:-0.021,0)})
  const context={...d,height,wide}
  const land=meadow(context,random)
  const herbs=wide?flora(ground,random,r*.296,d.water,false,d):undergrowth(context,random)
  root.add(land,herbs,clover(context,random))
  const rings=wide?forest(root,randomSeed(139821),r*.47,d.biome):[]
  // Blended grass edges and the waterline must sit over both tree layers.
  for(const ring of rings)ring.renderOrder-=12
  const art=new Map()
  for(let i=0;i<world.patches.length;i++) {
    const p=world.patches[i],mesh=siteArt(p,i,context,random)
    if(mesh){root.add(mesh);art.set(p.id,mesh)}
  }
  let pond
  if(d.water||d.underwater) {
    pond=shallows(water,randomSeed(11315),d)
    pond.material.roughness=.235
    pond.material.depthWrite=false
    pond.material.opacity=d.underwater?.39:.806
    pond.material.emissive.setHex(0x143439)
    fadeEdge(pond,r,true)
    pond.castShadow=false
    root.add(pond)
  }
  const rain=droplets(r,random)
  root.add(rain.lines)
  const marker=new T.Mesh(new T.RingGeometry(0.93,1,80),new T.MeshBasicMaterial({color:0xffdd85,transparent:true,opacity:0.87,side:T.DoubleSide,depthWrite:false}))
  marker.rotation.x=-Math.PI*0.5
  marker.visible=false
  root.add(marker)
  const light=new T.HemisphereLight(0xfff8ea,0x829065,1.66)
  const sun=new T.DirectionalLight(0xffe6c6,3.18),rim=new T.DirectionalLight(0xe4f6df,1.499)
  sun.castShadow=true
  sun.shadow.mapSize.set(1536,1536)
  const c=sun.shadow.camera,extent=max(0.66,r*0.92)
  c.left=c.bottom=-extent;c.right=c.top=extent;c.near=0.012;c.far=extent*10
  c.updateProjectionMatrix()
  sun.shadow.bias=-0.000196
  sun.shadow.normalBias=extent*0.00056
  sun.shadow.radius=1.62
  root.add(light,sun,sun.target,rim,rim.target)
  const sky=canopy(139821,d.water||d.underwater),twilight=canopy(74261,true,true)
  const skyTint=new T.Color()
  scene.fog=new T.Fog(0x92a67f,1.82*r,4.14*r)
  scene.add(root)
  let last=''
  function update(seconds,actor,observer) {
    const {hour,weather}=world.site
    const dim=hour>=19||hour<6,wet=weather==='rain',cloud=weather!=='sun'
    const id=[dim,cloud,wet,hour].join('/')
    if(last!==id) {
      last=id
      scene.background=dim?twilight:sky
      for(const ring of rings)ring.material.color.setHex(dim?0x2d4669:wet?0x88a1aa:hour>18?0xffdaae:0xffffff)
      herbs.material.color.setHex(dim?0x678090:wet?0x97ad91:0xffffff)
      const evening=smooth(14,19,hour)
      skyTint.setHex(dim?0x183044:d.underwater?0x26554a:d.water?0x43695a:wet?0x42573d:0x6a8044)
      scene.fog.color.copy(skyTint)
      sun.color.setHex(dim?0xabbffe:evening>0.66?0xffba70:0xffe7c2)
      sun.intensity=dim?2.16:cloud?1.238:3.26
      rim.intensity=dim?3.68:cloud?1.67:2.144
      rim.color.setHex(dim?0x74a8ff:0xffedc1)
      light.color.setHex(dim?0x92b9e8:d.underwater?0x9fe5db:0xe6f0ff)
      light.intensity=dim?1.95:cloud?2.36:1.75
      land.material.roughness=wet?0.842:0.949
      land.material.color.setHex(dim?0x687d8d:wet?0x879879:0xffffff)
    }
    const x=actor?.x??0,z=actor?.z??0
    sun.target.position.set(x,0,z)
    sun.position.set(x+extent*1.5,extent*2.636,z+extent*1.164)
    rim.target.position.copy(sun.target.position)
    rim.position.set(x-extent*1.36,extent*1.89,z-extent*1.921)
    rain.update(seconds,wet&&!d.underwater)
    pond?.userData.animate(seconds)
    if(!art.has('tall-grass')&&world.getPatch('tall-grass')) {
      const clump=siteArt({...world.getPatch('tall-grass'),kind:'hedge'},36,context,random)
      art.set('tall-grass',clump);root.add(clump)
    }
    for(const [id,m] of art) m.visible=!!world.getPatch(id)
    marker.visible=!!observer
    if(observer){
      const size=min(0.28,r*0.167)*(1+0.039*sin(seconds*5.237))
      marker.scale.setScalar(size)
      marker.position.set(observer.x,height(observer.x,observer.z)+0.008,observer.z)
    }
  }
  let wake,reflection
  const trail={elevation:.006}
  function surfaceActivity(t,actor,model,pose,eye,wideView){
    if(!pose?.afloat||wideView||!model?.distant){
      if(wake)wake.mesh.visible=false
      if(reflection)reflection.mesh.visible=false
      return
    }
    const length=model.span*.786*actor.scale
    if(!wake) {wake=makeWake(null,water);root.add(wake.mesh)}
    trail.uv=pose.uv;trail.heading=actor.heading;trail.up=pose.up
    trail.drive=clamp(hypot(actor.vx,actor.vz)/world.profiles[actor.key].speed)
    wake.update(t,true,null,trail,length)
    if(reflection?.model!==model){
      reflection?.dispose()
      reflection=makeReflection(model,water,water)
      root.add(reflection.mesh)
    }
    reflection.update(pose,eye,t,length,world.site.hour)
  }
  function dispose() {
    reflection?.dispose();wake?.dispose()
    sun.shadow.dispose()
    rain.lines.geometry.dispose();rain.lines.material.dispose()
    sky.dispose();twilight.dispose();freePlot(root)
    scene.background=scene.fog=null
  }
  return {root,ground,water,land,update,surfaceActivity,dispose}
}
