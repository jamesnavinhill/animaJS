import * as T from 'three'
import {grid,oval,profile,sweep,metres,rgb,ease,sat,mix,tau} from './sculpt.mjs'
import {weightedGeometry} from './skin-field.mjs'

const {cos,sin,abs,min,max,sqrt}=Math
const stations=15
// [anterior position, height at the ridge, half width] in millimetres.
const paths={
  'roman-snail':[[-43,0.68,0.39],[-40,3.8,2.4],[-34,7.36,5.1],[-28,9.3,7.3],[-19,14.7,9.24],
    [-12,17.1,10.36],[-5,18.3,10.98],[2,19.28,12.28],[9,18.48,12.54],[16,16.3,10.15],
    [23,15.1,9.55],[30,16.61,9.86],[35,17.47,9.03],[39,16.3,7.21],[42,14.4,5.51],[44,12.58,3.83],[45.7,9.5,2.17],[46.3,6.82,.33]],
  'red-slug':[[-62,0.78,0.43],[-59,3.3,2.45],[-53,8.7,6.51],[-47,12.7,9.41],[-36,16.48,11.1],
    [-26,17.87,11.84],[-12,19.51,12.38],[-1,20.2,12.89],[6,22.87,13.7],[11,24.3,14.41],
    [20,24.74,14.53],[28,24.37,14.32],[36,21.82,13.71],[41,17.34,11.58],[45,16.7,10.32],
    [50,16.29,9.82],[55,14.6,7.38],[58,11.2,4.8],[60,8.74,2.89],[60.8,7.7,0.22]]
}

function cell(x,y) {
  const lx=Math.floor(x),ly=Math.floor(y)
  let first=8,second=8
  for(let u=lx-1;u<=lx+1;u++)for(let v=ly-1;v<=ly+1;v++){
    const dx=u+0.5+0.361*sin(31.3*u+83.4*v)-x
    const dy=v+0.5+0.34*sin(97.1*u-44.8*v)-y
    const r=dx*dx+dy*dy
    if(r<first) {second=first;first=r}
    else if(r<second)second=r
  }
  return sat((sqrt(second)-sqrt(first))*2.76)
}

function creature(root,path,slug,far,bind) {
  const back=rgb(slug?0xa73d17:0x827361),deep=rgb(slug?0x702716:0x514333)
  const flank=rgb(slug?0xcd5720:0xbfad91),margin=rgb(slug?0xe7833e:0xd9cdae)
  const foot=rgb(slug?0xeca565:0xc9bb9a),tint=rgb(0)
  const mat=grid(root,far?slug?30:22:slug?169:151,far?slug?17:14:slug?64:52,(u,v,put)=>{
    const [x,h,w]=profile(path,u)
    const a=cos(tau*v),b=sin(tau*v)
    const side=abs(b),cosine=0.5+0.5*a
    const hood=slug?ease(1.7,9,x)*(1-ease(36,41,x))*ease(-0.49,-0.23,a):0
    const scale=slug?1.77:1
    const grain=far?0.63:cell(x/(2.14*scale)+0.26*sin(11*v+x*0.287),(slug?side*8.46+4.91*a:Math.acos(a)*4.74)+0.18*sin(x*0.037+8*v))
    const ribs=sin(40*v*tau+x*0.18+0.26*sin(x*1.16))
    const grooves=(0.44+0.56*grain)*(1-hood)+hood*(0.937+0.044*sin(7*h*cosine+x))
    const bulge=(slug?0.034:.054)*(grain-0.44)*(1-hood)+0.005*ribs+0.013*cos(3.92*x+11.8*a)
    const hem=ease(-0.9,-0.71,a)*(1-ease(-0.67,-0.393,a))
    const nose=ease(slug?49:33,slug?60:44,x)
    // The compressed cross-section has a broad flat contact, a low
    // fluted rim and a soft mantle continuous with the neck and tail.
    const z=b*w*(1-0.349*a+0.114*hem+bulge)
    const y=max(0,h*cosine**1.49+(a> -0.5?((slug?.27:.295)*grain+0.101*ribs)*cosine:0)+0.16*hem*sin(x*2.7))+
      nose*nose*(slug?5.4:5.7)*(1-cosine)
    tint.copy(back).lerp(flank,0.82*ease(0.92,-0.52,a))
    tint.lerp(deep,0.67*(1-grooves)+0.54*ease(slug?39:28,slug?61:45,x))
    tint.lerp(back,hood*0.86)
    if(!slug)tint.lerp(deep,.314*(1-grain)+.238*ease(3,10,y)*ease(19,5,x)*ease(-29,-16,x))
    if(slug) tint.lerp(deep,0.33*ease(0.877,1,a)*(1-hood)*ease(4,-13,x))
    tint.lerp(margin,0.965*hem).lerp(foot,ease(-0.647,-0.885,a))
    const stripe=0.21*hem*sin(3.11*x+0.73*a)
    put(x,y,z,tint,max(0.37,0.91+stripe+0.116*grooves-0.29*(1-grooves)))
  })
  mat.mesh.userData.bind=bind
}

function shell(root,far) {
  // Dextral Helix pomatia. Grow the whorls towards the neck around an
  // oblique columella. The last part rolls under to meet a soft mantle.
  const g=new T.Group()
  g.userData.bone=stations
  root.add(g)
  const turns=5.28,axis=new T.Vector3(-.386,.484,.859).normalize()
  const e1=new T.Vector3(1,0,0).projectOnPlane(axis).normalize()
  const e2=new T.Vector3().crossVectors(axis,e1)
  const radial=new T.Vector3(),p=new T.Vector3()
  const chalk=rgb(0xd8b988),honey=rgb(0xa3673b),chestnut=rgb(0x5b301f)
  const edge=rgb(0xe3c7a6),light=rgb(0xe9d5b9),shade=rgb(0)
  const rows=far?46:243,cols=far?10:32
  // Higher density on the broad, exposed terminal turn.
  const age=s=>.641*(1-s)+(turns-.641)*(1-s)**3.57
  function section(n,v) {
    const a=tau*n-.153,scale=Math.exp(-.696*n)
    radial.copy(e1).multiplyScalar(cos(a)).addScaledVector(e2,sin(a))
    const turn=1-ease(0,.154,n),lip=1-ease(0,.015,n)
    const furrow=sin(187.21*n-.435*cos(v-.64)+.96*sin(37.12*n))+.36*cos(339*n-1.3*sin(v))
    const width=scale*(14.59-1.74*turn+.192*lip+.063*furrow)
    const x=10.72*scale+width*cos(v)
    const y=24.11*(1-scale)+1.129*width*sin(v)
    p.copy(radial).multiplyScalar(x).addScaledVector(axis,y)
    // The aperture is oval and almost horizontal. Keep its back edge
    // inside the preceding whorl and lower the leading lip onto the neck.
    p.z*=1.092
    p.x+=2.387*Math.exp(-(((n-.131)/.097)**2))*(.5+.5*cos(v))
    p.x-=turn*(3.28+.122*(p.x-10))
    const bottom=-6.71+.102*(p.x-8)+.037*p.z-.234*cos(v-.24)
    p.y=1.098*mix(p.y,bottom,turn)
    return p
  }
  grid(g,rows,cols,(s,t,put)=>{
    const v=tau*t,k=s*rows,nominal=age(s)
    const n=nominal+(far?0:ease(.026,.068,nominal)*(1-ease(1.11,4,nominal))*(.0047*cos(v-.19)+.00164*sin(3*v+k*.144)))
    const q=section(n,v)
    const u=v+.059*sin(6.7*n)+.031*sin(13.48*n+v)+.007*cos(53.6*n)
    const band=Math.exp(-((sin(u*.5-.05)*6.7)**2))+.84*Math.exp(-((sin(u*.5+.249)*6.8)**2))+
      .69*Math.exp(-((sin(u*.5-.39)*7.8)**2))
    const ribs=sin(1.607*k+.87*sin(k*2.39))+.67*cos(2.799*k-.48*sin(v)+sin(.78*k))
    const grain=.049*sin(91.16*k+v*7-.63*cos(v*5))+.064*cos(37.74*k+v*6)
    const gap=Math.hypot(5.374+14.59*cos(v),14.59*sin(v)-10.684)-7.276
    const seam=(1-ease(-.32,1.37,gap))*ease(.012,.17,n)
    const underside=1-ease(-2.21,1.61,Math.hypot(-10.77+14.59*cos(v),14.59*sin(v)+21.47)-29.27)
    const wear=sin(47.2*n+2.03*cos(v))+cos(26.77*n+v)+.61*sin(8*v+31.71*n)
    shade.copy(chalk).lerp(honey,sat(.71-.081*wear-.379*ease(.62,2.4,n)))
      .lerp(chestnut,.716*band).lerp(chestnut,.63*seam+.29*underside*ease(.764,.97,n))
    if(!far)shade.lerp(light,.232*ease(.95,1.47,ribs)*ease(.065,.204,n))
    shade.lerp(light,ease(.018,0,n))
    put(...q,shade,.941+(far?0:.095*ribs+grain))
  },true)
  // Fit both levels on one fixed reference grid. The rim, the apex and
  // the mantle contact therefore keep their positions across a LOD swap.
  const bounds=new T.Box3()
  for(let i=0;i<=243;i++)for(let j=0;j<32;j++)bounds.expandByPoint(section(age(i/243),tau*j/32))
  const gain=46.82/(bounds.max.x-bounds.min.x)
  g.scale.setScalar(gain)
  g.position.set(-7.3-.5*gain*(bounds.min.x+bounds.max.x),7.97-gain*bounds.min.y,
    -.5*gain*(bounds.min.z+bounds.max.z))
  const centre=section(0,0).clone().lerp(section(0,Math.PI),.5)
  const mount=new T.Vector3(4.3,9.3,.52).sub(g.position).divideScalar(gain)
  const mantle=rgb(0xbaa886)
  function foldAt(u,v) {
    const q=section(0,tau*v)
    const spread=1-.233*u+.059*sin(Math.PI*u)
    const y=mix(q.y,mount.y-.91,u)
    q.sub(centre).multiplyScalar(spread).add(centre).lerp(mount,.18*u)
    q.y=y
    return q
  }
  grid(g,far?3:12,cols,(u,v,put)=>{
    const q=foldAt(u,v),fold=sin(u*14+cos(tau*v))
    shade.copy(edge).lerp(mantle,ease(0,.22,u))
    put(...q,shade,.809+.117*fold-.34*ease(.32,1,u))
  },true)
  const pore=foldAt(.388,.116).clone()
  if(!far) {
    // The breathing pore belongs on the right mantle fold just under
    // the rolled rim. Use the actual tangents of the mantle to seat it.
    const dv=foldAt(.388,.115).clone().sub(foldAt(.388,.117)).normalize()
    const du=foldAt(.387,.116).clone().sub(foldAt(.389,.116)).normalize()
    const outward=new T.Vector3().crossVectors(dv,du).normalize()
    if(outward.z<0)outward.negate()
    const lipPoint=new T.Vector3()
    grid(g,16,6,(s,t,put)=>{
      const r=.862+.214*cos(t*tau)
      lipPoint.copy(pore).addScaledVector(outward,.167+.211*sin(t*tau))
        .addScaledVector(dv,r*cos(s*tau)).addScaledVector(du,.809*r*sin(s*tau))
      put(...lipPoint,0xc3ac8b)
    })
    const well=oval(g,pore.clone().addScaledVector(outward,.131).toArray(),[.809,.652,.216],0x473527,10)
    well.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),outward)
    const rim=[]
    for(let i=0;i<=50;i++)rim.push([...section(0,tau*i/50),.271+.061*sin(tau*i/50)])
    sweep(g,rim,70,6,0xdabe9d)
  }
  const apex=section(turns,0).clone()
  oval(g,apex.toArray(),[.84,.77,.82],0x976d4f,far?5:9)
  const local=v=>v.clone().multiplyScalar(gain).add(g.position).multiplyScalar(.001).toArray()
  return {shellApex:local(apex),shellAperture:local(centre),pneumostome:local(pore)}
}
export function buildGastropod(key,far=false) {
  const path=paths[key],slug=key==='red-slug'
  if(!path) throw new RangeError('Unknown gastropod')
  const root=new T.Group(),lo=path[0][0],hi=path.at(-1)[0]
  const spine=Array.from({length:stations},(_,i)=>mix(lo,hi,i/(stations-1))*0.001)
  const bind=(p,i,joints,weights)=>{
    const u=sat((p.x-lo)/(hi-lo))*(stations-1)
    const n=min(stations-2,Math.floor(u)),w=Math.round(255*(u-n))
    joints.push(n,n+1,0,0);weights.push(255-w,w,0,0)
  }
  creature(root,path,slug,far,bind)
  const anchors={skin:stations+5,spine,tentacles:[],eyes:[],nose:metres([hi,8,0])}
  if(!slug) Object.assign(anchors,shell(root,far))
  else {
    // The breathing pore is on the right, ahead of the mantle centre.
    const pore=metres([30.5,10.65,14.01])
    anchors.pneumostome=pore
    const ring=grid(root,far?8:21,far?4:9,(u,v,put)=>{
      const r=1.69+0.531*cos(tau*v)
      put(30.5+1.23*r*cos(tau*u),10.65+r*sin(tau*u),14.11+0.52*sin(tau*v)-0.02*r,0xcb7148)
    })
    ring.mesh.userData.bind=bind
    const well=oval(root,[30.5,10.65,14.194],[1.97,1.58,0.279],0x3d211b,far?6:15)
    well.userData.bind=bind
  }
  const dark=rgb(slug?0x513527:0x44332b),light=rgb(slug?0x9a4222:0xb29672),c=rgb(0)
  for(let i=0;i<4;i++) {
    const s=i%2?1:-1,eye=i<2
    const x=(slug?52:36)+(eye?0:3),y=eye?13.35:8.51,z=s*(eye?4.5:5.09)
    const base=[x,y,z]
    const end=[x+(eye?10.16:8.71),y+(eye?16.64:1.55),z+(eye?8.41:4.7)*s]
    const g=new T.Group()
    g.userData.bone=stations+1+i;root.add(g)
    const w=eye?1:0.72
    sweep(g,[[x-2.27,y-2.27,z*.73,2.43*w],[...base,1.956*w],[(x+end[0])*0.5-0.42,(y+end[1])*0.5,(z+end[2])*0.5,0.88*w],
      [...end,0.699*w]],far?5:17,far?4:9,(u,v)=>c.copy(light).lerp(dark,u*0.92).multiplyScalar(0.9+0.1*sin(v*tau*2)))
    anchors.tentacles.push(metres(base))
    if(!eye&&!far)oval(g,end,[.671,.612,.631],slug?0x66442b:0x544634,7)
    if(eye) {
      anchors.eyes.push(metres(end))
      oval(g,end,[1.34,1.49,1.38],slug?0x674035:0x665342,far?5:12)
      oval(g,[end[0]+0.72,end[1]+0.49,end[2]+s*0.56],[0.647,0.662,0.731],0x161717,far?5:11)
      if(!far) oval(g,[end[0]+1.08,end[1]+0.941,end[2]+s*0.911],[0.171,0.161,0.157],0xfef1de,6)
    }
  }
  const geometry=weightedGeometry(root,0.001)
  return {geometry,anchors,span:slug?0.129:0.095,foot:0,fit:slug?0.106:0.084,
    focus:slug?[0.001,0.014,0]:[0.002,0.023,0]}
}
