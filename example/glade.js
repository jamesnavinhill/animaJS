import * as T from 'three'
import {makeSurface,makeFrame,offset,clamp,smooth,TAU} from '../src/frame.js'
import {randomSeed,SurfaceWriter} from './botany.js'

const {cos,sin,sqrt,min,max,abs,hypot}=Math
const paint=hex=>new T.Color(hex)
const moss=paint(0x667033),shade=paint(0x343e1e),straw=paint(0xc9a359),leaf=paint(0x829444)
const ochre=paint(0xd49b3f),white=paint(0xefe3bc),dark=paint(0x212a22)
const axis=new T.Vector3(1,0,0)
function texture(width,height,draw) {
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  draw(c.getContext('2d'),width,height)
  const map=new T.CanvasTexture(c)
  map.wrapS=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  return map
}

// Two parallax layers beyond the walking area. Generate the distant
// crowns once, with soft edges so that the subject stays in focus.
function margin(random,close,biome) {
  const high=biome==='alpine',open=biome==='farmland'||high
  return texture(3072,768,(c,w,h)=>{
    const y=h*.677
    if(!close){
      const sky=c.createLinearGradient(0,0,0,y)
      sky.addColorStop(0,'#7297a3');sky.addColorStop(.58,'#cfcea3')
      sky.addColorStop(.89,open?'#dce4d9':'#a5b88a');sky.addColorStop(1,'#768454')
      c.fillStyle=sky;c.fillRect(0,0,w,h)
      if(open){
        // A seamless skyline well behind the grazers. These bands are
        // painted once, independently of the navigable terrain.
        const bands=high?['#a7bdc5','#839da7','#66878d','#526c64']:['#9da98e','#809573','#708552','#526743']
        bands.forEach((base,i)=>{
          const ridge=x=>{
            const u=TAU*x/w
            const crags=high?.38*sin(11*u+1.6*i)+.176*cos(23*u)+.068*cos(48*u+4*i)+.034*sin(87*u):0
            return y-(high?174-39*i:67-16*i)*(1+.29*sin(5*u+i*3.1)+.22*cos(3*u+i*1.7)+crags)
          }
          c.fillStyle=base
          c.beginPath();c.moveTo(0,h)
          for(let x=0;x<=w;x+=2)c.lineTo(x,ridge(x))
          c.lineTo(w,h);c.fill()
          for(let x=0;x<w;x+=3){
            const top=ridge(x),bright=top<ridge(x-3)
            const snow=high?clamp((y-top-139)/64):0
            c.fillStyle=snow>.36?(bright?'#ecf2e7':'#bcccd4'):bright?'#f0e2b321':'#12232816'
            c.beginPath();c.moveTo(x,top);c.lineTo(x+4,ridge(x+4))
            c.lineTo(x-16-(high?32:8)*random(),top+12+snow*36*random());c.fill()
          }
        })
      }
    }
    const marks=high?0:open?close?8:54:close?68:290
    function oval(x,y,rx,ry,angle) {
      c.beginPath()
      c.ellipse(x,y,rx,ry,angle,0,TAU);c.fill()
    }
    for(let i=0;i<marks;i++){
      const origin=random()*w
      const light=.5+.3*sin(7*TAU*origin/w)+.19*cos(2*TAU*origin/w)
      const length=open?(close?87:49)+random()*(close?124:91):(close?305:134)+random()*(close?354:300)
      const base=y+random()*54-18,lean=(random()-.5)*95
      const breadth=(close?3.5:2)+random()**2*(close?15:8)
      const crown=length*.274*(.6+random()*.72),x=origin+lean,top=base-length
      const buried=random()
      // The seam reuses the exact same trunk and crown at each edge.
      const marks=[]
      for(let j=0;j<(close?164:41);j++){
        const a=random()*TAU,d=sqrt(random())
        marks.push([cos(a)*d,sin(a)*d,random(),random(),random()])
      }
      for(const shift of [0,...(origin<354?[w]:origin>w-354?[-w]:[])]){
        const root=origin+shift
        const hue=34+light*25
        const bark=close?17+light*14:34+light*15
        const barkLight=c.createLinearGradient(root-breadth,base,root+breadth,base-3)
        barkLight.addColorStop(0,`hsl(${hue} 23% ${bark-4}%)`)
        barkLight.addColorStop(.6,`hsl(${hue} 14% ${bark}%)`)
        barkLight.addColorStop(1,`hsl(${hue} 26% ${bark+10}%)`)
        c.fillStyle=barkLight
        c.beginPath()
        c.moveTo(root-breadth,base)
        c.quadraticCurveTo(root+lean*.19-breadth*.53,base-.456*length,x+shift,top-12)
        c.lineTo(x+shift+breadth*.4,top)
        c.quadraticCurveTo(root+lean*.16+breadth*.97,base-.488*length,root+breadth,base)
        c.closePath();c.fill()
        for(let j=0;j<4;j++) {
          const side=j%2?1:-1
          const a=.27+j*.069
          c.beginPath()
          c.moveTo(root+lean*a*a,base-length*a)
          c.quadraticCurveTo(root+lean*.535+side*51,base-.634*length,root+lean*.68+side*crown*.83,top+crown*(.32+j*.123))
          c.lineTo(root+lean*.628+side*crown*.44,base-length*(a+.281))
          c.lineTo(root+lean*a*a,base-length*(a+.068))
          c.fill()
        }
        for(const [u,v,r,g,q] of marks){
          const meadow=close?21:40
          const l=meadow+light*19-9*v+g*9-6*r
          c.fillStyle=`hsl(${73+26*r} ${21+20*q}% ${l}%)`
          oval(x+shift+u*crown,top+v*crown*1.168,crown*(.039+r*.23),crown*(.077+.271*q),r*3)
        }
        for(const [u,v,r,g,q] of marks.slice(0,32)){
          c.fillStyle=`hsl(${67+40*q} ${23+17*g}% ${(close?20:37)+12*light+7*r}%)`
          const width=67+89*buried
          oval(root+width*u,base+v*width*.273,width*(.072+.228*r),width*(.03+.179*q),g)
        }
      }
    }
    // Uneven hanging sprays break up the tree line. Warm discs are
    // shafts of light through gaps in the canopy at a greater distance.
    for(let i=0;i<460;i++){
      const x=random()*w
      const sun=clamp(.321+.36*sin(7*TAU*x/w)+.211*cos(3*TAU*x/w))
      const brush=open||i<236
      if(open&&i>172)break
      const height=open?y+4-random()**1.87*47:brush?y-24-random()**2*105:y-119-random()**.614*296
      const r=brush?29:61
      const light=(close?14:33)+sun*(close?18:32)+random()*9
      c.fillStyle=`hsla(${81+random()*34},${12+random()*26}%,${light}%,${brush?.4:.258})`
      for(let j=0;j<53;j++){
        const a=random()*TAU,d=r*sqrt(random())
        oval(x+d*1.613*cos(a),height+d*sin(a),1.39+7*random(),.85+4.4*random(),a)
      }
    }
    c.globalCompositeOperation='screen'
    for(let i=0;i<(open?0:close?182:644);i++) {
      const x=random()*w,d=random(),z=random()
      const light=clamp(.41+.52*cos(7*TAU*x/w+.718)+.156*sin(4*TAU*x/w))
      const b=2+15*z**2
      c.fillStyle=`rgba(255,244,183,${light*d*(close?.086:.291)})`
      oval(x,y-48-373*d,b,b,0)
    }
    c.globalCompositeOperation='source-over'
    const haze=c.createLinearGradient(0,y-224,0,h)
    haze.addColorStop(0,'#d7c47300')
    haze.addColorStop(.62,close?'#46583b30':'#8ca27b62')
    haze.addColorStop(1,close?'#223c2ab1':'#45533d')
    c.fillStyle=haze;c.fillRect(0,0,w,h)
    const temp=document.createElement('canvas')
    temp.width=w;temp.height=h
    temp.getContext('2d').drawImage(c.canvas,0,0)
    c.clearRect(0,0,w,h)
    c.filter=close?'blur(3px)':'blur(4.6px)'
    for(const x of [-w,0,w])c.drawImage(temp,x,0)
    c.filter='none'
  })
}

export function forest(root,random,scale,biome) {
  const rings=[]
  for(const near of [false,true]) {
    const radius=scale*(near?6.24:9.33),height=radius*1.526
    const map=margin(random,near,biome)
    const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,height,96,1,true),
      new T.MeshBasicMaterial({map,side:T.BackSide,transparent:near,depthWrite:false,fog:false}))
    mesh.position.y=height*.19
    mesh.renderOrder=near?-1:-2
    mesh.name=near?'Beech fringe':'Distant canopy'
    root.add(mesh);rings.push(mesh)
  }
  return rings
}

// Only the low meadow is three-dimensional. Each larger clump is a fan
// of bent blades, with a second layer of isolated broad leaves and flowers.
export function flora(surface,random,scale,water,curved,field) {
  const w=new SurfaceWriter(),site=makeFrame(),p=new T.Vector3(),col=new T.Color()
  function put(x,y,z,color,amount) {
    offset(p,site,x,y,z)
    w.vertex(p.x,p.y,p.z,color,amount)
  }
  for(let i=0;i<12400;i++){
    const a=TAU*random(),r=i<2910?random()**.59*1.55:sqrt(random())*5.88
    const x=r*cos(a),z=r*sin(a),d=sin(x*6.37+1.068*sin(z*9))+cos(z*10.91+x*2)
    if(water&&(field?z<-.72-.08*cos(x*2.35):r<1.92+.19*cos(a*3.1)))continue
    if(d<-.792&&random()>.289)continue
    const bank=smooth(3.43,5.55,r)
    const clump=(.734+.13*d+random()*.55)
    const h=scale*(.011+.061*random()**2+.134*bank)*clump*(water?1.438:1)*
      (field?.focus==='hen'||field?.focus==='domestic-cat'?.63:1)
    surface.sample(x*scale,z*scale,0,site)
    col.copy(shade).lerp(leaf,clamp(.454+random()*.381+d*.16)).lerp(straw,.77*random()**5)
    if(field?.season==='autumn')col.lerp(straw,.51)
    const spread=h*(.277+random()*.31)
    const spokes=i%5===0?7:4
    for(let j=0;j<spokes;j++){
      const az=j*2.3999+a,dx=cos(az),dz=sin(az),width=(.021+random()*.031)*h
      const rise=h*(.42+random()*.772),run=spread*(.518+random()*.968)
      const id=w.p.length/3,lean=.046*rise,b=run*.316
      put(-dz*width,-.002*scale,dx*width,col,.32)
      put(dz*width,-.002*scale,-dx*width,col,.4)
      put(dx*b+lean-dz*width*.716,.627*rise,dz*b+dx*width*.716,col,.789)
      put(dx*b+lean+dz*width*.716,.627*rise,dz*b-dx*width*.716,col,1)
      put(dx*run+lean*3,rise,dz*run,col,1.49)
      w.i.push(id,id+1,id+2,id+1,id+3,id+2,id+2,id+3,id+4)
    }
    if(i%11===0&&d>-.133){
      for(let j=0;j<5;j++){
        const az=a+j*2.399,dx=cos(az),dz=sin(az),len=(.38+.838*random())*h
        const id=w.p.length/3
        put(0,.01*len,0,col,.538)
        put((.634*dx-.136*dz)*len,.383*len,(.634*dz+.136*dx)*len,col,.895)
        put((.583*dx+.194*dz)*len,.325*len,(.583*dz-.194*dx)*len,col,.684)
        put(dx*len,.296*len,dz*len,col,1.171)
        w.i.push(id,id+1,id+2,id+1,id+3,id+2)
      }
    }
    if(!water&&i%27===0&&d>.036&&r<4) {
      const hue=i%4?white:ochre
      for(let j=0;j<4;j++){
        const dx=h*.31*cos(j*2.399),dz=h*.31*sin(j*2.399)
        const height=h*(1.12+.54*random()),width=h*.13
        const id=w.p.length/3
        put(-.019*h,0,0,moss,.62);put(.019*h,0,0,moss,.62)
        put(dx,height,dz,moss,1.13)
        w.i.push(id,id+1,id+2)
        for(let k=0;k<6;k++){
          const a=k*TAU/5
          put(dx+width*cos(a),height+h*(k%2?.052:.021),dz+width*sin(a),hue,.926+.237*random())
          if(k)w.i.push(id+2,id+2+k,id+3+k)
        }
      }
    }
  }
  const mesh=w.mesh(curved?'Globe meadow':'Standing grass',{roughness:.962})
  mesh.castShadow=false
  return mesh
}

function duff(random) {
  const map=texture(512,512,(c,w,h)=>{
    c.fillStyle='#aaa486'
    c.fillRect(0,0,w,h)
    for(let i=0;i<23400;i++) {
      const r=random()**5*6+.5
      const palette=['#4b432688','#19231178','#dadca58c','#e3cdabbb','#d7cd6295']
      c.fillStyle=palette[Math.floor(random()*palette.length)]
      c.beginPath()
      c.ellipse(random()*w,random()*h,r,.14*r+.47,TAU*random(),0,TAU)
      c.fill()
    }
  })
  map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  return map
}
function clearing(surface,random,scale,water,curved) {
  const w=new SurfaceWriter(),uv=[],p=new T.Vector3(),c=new T.Color()
  const soil=paint(water?0x624f32:0x9a794f)
  const n=152
  w.grid(n,n,(u,v)=>{
    const x=(u-.5)*13.2,z=(v-.5)*13.2,r=hypot(x,z)
    surface.point(x*scale,z*scale,0,p)
    const broad=.519+.18*sin(2.42*x+1.16*cos(z*5.218))+.177*cos(z*8.81+x*2)
    const small=sin(x*14.37+3*sin(7.43*z))
    const path=abs(z+.39*sin(2.47*x))-.109*cos(x*9.3+z*2.7)
    const trail=1-smooth(.039,.416,path)
    const pool=1-smooth(1.944,3.664,r)
    c.copy(leaf).lerp(moss,clamp(broad+.155*small))
    c.lerp(soil,water?pool:.17+.69*trail)
    c.lerp(dark,smooth(2.891,6.53,r)*.528)
    const sun=clamp(.24+.278*cos(4.128*x+1.436*z)+.273*cos(3.21*z-1.339*x)
      +.117*sin(x*11.863+z*5.636+sin(z*16.456)))
    const light=water?.697:.541+.137*small+1.069*sun+.131*random()
    w.vertex(p.x,p.y,p.z,c,light)
    uv.push(x*1.39,z*1.39)
  })
  const mesh=w.mesh(curved?'Globe clearing':'Oak litter',{map:duff(random),roughness:.963})
  mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mesh.castShadow=false
  return mesh
}

// Narrow specular bands vary at different frequencies along and across
// the bank. Scrolling the material leaves the CPU surface chart untouched.
function ripples(){
  const size=256,texels=new Uint8Array(size*size*4)
  for(let i=0;i<size;i++)for(let j=0;j<size;j++){
    const u=i/size*TAU,v=j/size*TAU
    const a=12*v+2*u+1.037*sin(3*u+2*v)+.768*cos(2*u-6*v)
    const b=31*v-4*u+1.262*cos(6*u+3*v)+sin(u+11*v)
    const x=.071*cos(a)-.039*cos(b)+.083*sin(4*u+2*v)
    const y=.251*cos(a)+.11*cos(b)+.081*sin(7*v+u)
    const k=4*(j*size+i)
    texels[k]=128+127*x;texels[k+1]=128+127*y
    texels[k+2]=128+127*sqrt(1-x*x-y*y)
    texels[k+3]=255
  }
  const map=new T.DataTexture(texels,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  return map
}
function pool(surface,scale) {
  const w=new SurfaceWriter(),p=new T.Vector3(),light=paint(0x608986),deep=paint(0x215251)
  const color=new T.Color(),uv=[]
  w.grid(79,79,(u,v)=>{
    const x=(u-.5)*5.5,z=(v-.5)*5.5
    surface.point(x*scale,z*scale,0,p)
    const a=sin(10.43*z+cos(x*2.87))+sin(19.72*z+3.922*x)
    const bank=smooth(1.09,2.218,hypot(x,z)+.11*sin(z*9.3+2*x))
    w.vertex(p.x,p.y,p.z,color.copy(deep).lerp(light,.352+.087*a).lerp(moss,bank*.55))
    uv.push(x*.79,z*.83)
  })
  const mesh=w.mesh('Slow water',{transparent:true,opacity:.847,roughness:.263,depthWrite:false,
    normalMap:ripples(),normalScale:new T.Vector2(.561,.477),metalness:.033,forceSinglePass:true})
  mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mesh.castShadow=false
  return mesh
}

// A metre-space chart shared by the feet and the rendered terrain, including
// the moving tangent basis on the globe. Views may be switched while paused.
export function makeGlade({kind='plane',seed=1982,latitude=-38,span=1,swim=false}) {
  const curved=kind==='globe',scale=max(.48,span),radius=curved?scale*8.21:Infinity
  const root=new T.Group(),patch=new T.Group(),random=randomSeed(seed)
  root.add(patch)
  const origin=new T.Vector3(0,curved?radius:0,0)
  const height=(x,z)=>{
    x/=scale;z/=scale
    const r=hypot(x,z)
    const coast=smooth(1.687,2.38,r+.118*cos(5.4*x+z*2.283))
    const lift=smooth(2.872,5.74,r)
    const undulation=.011*sin(2.41*x-z*.28)*cos(3.196*z)+.003*sin(5.238*x+z*9.147)
    const verge=lift*(.11+.095*sin(z*1.37+x*.59)+.056*cos(4.41*x-.682*z))
    return scale*(undulation+verge+(swim?-.12+.209*coast:.016))
  }
  const base=makeSurface({origin,radius,height}),stream=makeSurface({origin,radius})
  const land=clearing(base,random,scale,swim,curved)
  const grass=flora(base,random,scale,swim,curved)
  patch.add(land,grass)
  const lake=swim?pool(stream,scale):null
  if(lake)patch.add(lake)
  const planet=curved?{center:base.center,radius:radius-.22*scale}:null
  const rings=curved?[]:forest(patch,random,scale)
  if(curved){
    const ball=new T.Mesh(new T.SphereGeometry(planet.radius,80,56),
      new T.MeshStandardMaterial({color:0x42625a,roughness:.91}))
    root.add(ball)
  }
  const rotation=root.quaternion,home=makeFrame()
  let ratio=1
  function rotated(chart) {
    return {
      point(x,z,t,out) {return chart.point(x/ratio,z/ratio,t,out).multiplyScalar(ratio).applyQuaternion(rotation)},
      sample(x,z,t,out=makeFrame()) {
        chart.sample(x/ratio,z/ratio,t,out)
        out.position.multiplyScalar(ratio).applyQuaternion(rotation)
        out.forward.applyQuaternion(rotation)
        out.up.applyQuaternion(rotation)
        out.across.applyQuaternion(rotation)
        return out
      },
    }
  }
  const ground=rotated(base),water=rotated(stream)
  let tiltAngle
  function tilt(degrees) {
    if(degrees===tiltAngle)return
    tiltAngle=degrees
    if(curved)rotation.setFromAxisAngle(axis,(90-degrees)*Math.PI/180)
    ground.sample(0,0,0,home)
  }
  tilt(latitude)
  // Geometry, textures and shaders survive a quick switch. Rescale the
  // surface queries as well, so each new set of feet still meets the turf.
  function fit(span){
    const value=max(.48,span)/scale
    if(ratio===value)return
    ratio=value
    root.scale.setScalar(ratio)
    if(planet)planet.radius=(radius-.22*scale)*ratio
    ground.sample(0,0,0,home)
  }
  const eyeDirection=new T.Vector3(),tint=new T.Color(),haze=new T.Fog(0xb6bd85)
  let look
  function update(frame) {
    const {hour,weather,season}=frame
    if(lake)lake.material.normalMap.offset.set((frame.seconds??0)*.021,(frame.seconds??0)*.039)
    const id=hour+'-'+weather+'-'+season
    if(look===id)return
    look=id
    const night=hour===23,warm=hour===19
    tint.setHex(night?0x4d607e:weather==='rain'?0xb3c8ce:warm?0xffcd94:0xffffff)
    if(season==='autumn')tint.multiply(paint(0xffc694))
    if(season==='winter')tint.multiply(paint(0xdce9fb))
    for(const ring of rings)ring.material.color.copy(tint)
    haze.color.setHex(night?0x243b50:warm?0xd4ac76:weather==='rain'?0x9bb7b1:0x788e63)
    const foliage=season==='autumn'?0xffae6d:season==='winter'?0xbec5ba:0xffffff
    grass.material.color.setHex(foliage)
    land.material.color.setHex(foliage)
  }
  function cullLand(eye) {
    if(curved){
      const theta=eyeDirection.copy(eye).angleTo(home.up)
      patch.visible=theta<1.064+Math.acos(min(1,planet.radius/eye.length()))
    }
  }
  function environment(scene,distance,settings) {
    const macro=settings.camera==='macro'
    if(!settings.studio&&!curved){
      haze.near=distance+.59*scale*ratio
      haze.far=distance+(settings.weather==='rain'?4.37:7.94)*scale*ratio
      scene.fog=haze
      scene.background=haze.color
    }
    for(const ring of rings)ring.visible=macro||distance<scale*ratio*5.5
  }
  const track={uv:new T.Vector2(),up:new T.Vector3(),heading:0}
  const inverse=new T.Quaternion(),direction=new T.Vector3()
  function swimmer(pose) {
    inverse.copy(rotation).invert()
    track.up.copy(pose.up)
    direction.copy(pose.position).applyQuaternion(inverse)
    track.uv.set(direction.x,direction.z)
    if(curved)track.uv.multiplyScalar(radius*ratio/direction.y)
    direction.copy(pose.forward).applyQuaternion(inverse)
    track.heading=Math.atan2(direction.z,direction.x)
    return track
  }
  return {root,glade:true,planet,ground,water,air:ground,home,get scale(){return scale*ratio},fit,tilt,update,cullLand,environment,swim,swimmer}
}
