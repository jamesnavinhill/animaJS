import * as T from 'three'
import {makeField,weightedGeometry} from './skin-field.mjs'
import {grid,oval,sweep,fur,mix,ease,sat,rgb,tau} from './sculpt.mjs'

const {sin,cos,abs,min,max}=Math
const designs={
  'brown-hare':{scale:1.381,span:461,fit:451,focus:[2,35,0],heel:-129,
    nose:[223,54,0],eye:[155,87,40.5,11.3],ear:[108,112,23,108,21],
    head:[137,73,0],hip:[-102,4,0],rib:[46,12,0],nape:[92,61,0],tail:[-175,-1,0],
    coat:[0x735037,0xb58a5b,0xf5dfbd,0x44332a]},
  'wild-rabbit':{scale:0.937,span:431,fit:422,focus:[-4,33,0],heel:-109,
    nose:[202,52,0],eye:[149,78,39.6,11.5],ear:[106,99,23,87,19.5],
    head:[127,61,0],hip:[-92,1,0],rib:[44,11,0],nape:[85,43,0],tail:[-166,2,0],
    coat:[0x615143,0x9c8065,0xf0ddbe,0x493729]},
  'red-squirrel':{scale:0.566,span:748,fit:524,focus:[-34,52,0],heel:-102,
    nose:[202,52,0],eye:[153,78.4,36.1,11.6],ear:[119,99,28,47,19.6],
    head:[131,62,0],hip:[-91,6,0],rib:[45,11,0],nape:[87,47,0],tail:[-154,12,0],
    coat:[0x9b3c18,0xc45c22,0xffecd3,0x672710]},
  hedgehog:{scale:0.581,span:475,fit:499,focus:[-3,13,0],heel:-96,
    nose:[226,-34,0],eye:[159,0.5,36.5,8.4],ear:[113,27,51,37,18],
    head:[136,-4,0],hip:[-103,7,0],rib:[54,12,0],nape:[102,7,0],tail:[-195,-26,0],
    coat:[0x46342b,0x76513a,0xd7bda0,0x2a211e]}
}

function coat(g,spec,{squirrel,hog,hare,far},thigh=false) {
  const pos=g.attributes.position,col=[]
  const [back,side,buff,deep]=spec.coat.map(rgb)
  const [ex,ey,,r]=spec.eye
  const shade=rgb(0),white=rgb(0xfff1d7)
  const paw=rgb(hog?0x624633:squirrel?0x8e4829:0xe9cc9d)
  const hip=spec.hip
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i),z=abs(pos.getZ(i)),leg=ease(thigh?-71:-41,spec.heel+(thigh?10:23),y)
    const head=ease(84,131,x)
    const face=y-spec.head[1]
    const blaze=ease(-6,-46,face)*head
    const belly=ease(-0.15,-0.72,y/83+0.12*cos(x*0.024)+0.016*sin(z*0.6))
    const cheek=ease(16,54,z)*head
    const flank=ease(64,-21,y+12*sin(x*0.029))
    shade.copy(back).lerp(side,flank)
    if(hog) {
      shade.lerp(deep,0.72*ease(106,202,x))
      shade.lerp(buff,head*ease(131,156,x)*ease(203,171,x)*ease(-9,33,y))
      shade.lerp(back,0.55*ease(197,218,x))
    } else {
      shade.lerp(buff,belly*(thigh?0.31:1)*(1-leg)*ease(74,49,z)*ease(hip[0]-34,hip[0]+37,x))
      shade.lerp(side,head*0.53)
      shade.lerp(buff,0.71*blaze+0.17*cheek)
      shade.lerp(white,head*ease(0,81,x-105)*ease(-18,-31,face))
      shade.lerp(deep,ease(13,0,z)*ease(22,70,y)*0.46)
      if(hare) shade.lerp(deep,ease(32,70,y)*ease(65,-21,x)*0.27)
    }
    const eye=sat(1-abs(Math.hypot((x-ex)*0.91,y-ey)-r*1.14)/(r*0.75))
    const brow=ease(ey,ey+8,y)
    shade.lerp(hog?deep:buff,eye*head*(hog?0.98:0.62+0.24*brow))
    if(!hog) shade.lerp(deep,head*ease(9,2,abs(y-ey+(x-ex)*0.44))*ease(15,-13,x-ex)*ease(51,30,ex-x)*0.56)
    shade.lerp(paw,leg*0.86)
    const grain=(sin(x*0.728+y*0.226+z*0.071)+cos(x*0.205-y*0.443+z*0.462))*0.064
    shade.multiplyScalar((far?1:1+grain)*(0.895+0.11*ease(-70,24,y)))
    col.push(...shade)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
}

function trunk(spec,flags) {
  const {hog,hare,squirrel,far}=flags
  const {hip,rib,nape,head,heel}=spec
  const solid=makeField(),{link,ball}=solid
  if(hog) {
    ball(0,[-102,7,0],[103,81,91],19)
    ball(1,[-18,14,0],[141,86,97],36)
    ball(2,[55,6,0],[92,73,86],32)
    ball(3,[93,2,0],[59,59,68],23)
    ball(4,[130,-6,0],[58,52,52],18,-0.21)
    ball(4,[159,-18,0],[48,32,36],13,-0.34)
    link(4,[166,-20,0],[220,-35,0],24,12,10)
  } else {
    ball(0,hip,squirrel?[76,67,61]:[94,85,74],24,0.26)
    ball(1,[-22,10,0],squirrel?[95,58,51]:[113,67,66],32,-0.065)
    ball(2,rib,squirrel?[75,59,49]:[71,71,59],26,0.2)
    link(3,[55,24,0],nape,squirrel?49:56,squirrel?42:46,22)
    ball(3,nape,squirrel?[53,49,43]:[51,56,48],16,0.56)
    ball(4,head,squirrel?[52,51,43]:[59,56,47],16,-0.14)
    ball(4,[head[0]+17,head[1]-10,0],squirrel?[46,38,43]:[50,44,51],12,-0.27)
    ball(4,[spec.nose[0]-31,spec.nose[1]-4,0],[32,30,34],9,-0.24)
    link(4,[spec.nose[0]-33,spec.nose[1]+13,0],[spec.nose[0]-6,spec.nose[1]-3,0],23,13,9)
  }
  const legs=[],shanks=[]
  for(let i=0;i<4;i++) {
    const fore=i<2,side=i%2?1:-1,id=18+i*4
    const z=side*(hog?54:fore?squirrel?34:37:squirrel?45:53)
    let row
    if(hog) row=[
      [fore?77:-107,-18,z],[fore?51:-76,-53,z],[fore?92:-117,heel+21,z],
      [fore?106:-100,heel+9,z],[fore?123:-83,heel+8,z]]
    else if(fore) row=[
      [63,2,z],[42,-55,z],[squirrel?91:82,heel+22,z*0.89],
      [squirrel?99:94,heel+11,z*0.87],[squirrel?121:116,heel+10,z*0.861]]
    else row=[
      [hip[0],hip[1]-7,z*0.92],[squirrel?-59:-48,-59,z*1.16],
      [hare?-154:squirrel?-123:-138,heel+18,z*1.1],
      [hare?-65:squirrel?-69:-77,heel+12,z],[hare?-45:-54,heel+10,z]]
    const [a,b,c,d,e]=row
    legs.push(row)
    // Keep the folded hind foot independent of the belly. A union across
    // adjacent folds pulls a web of skin between them as the animal jumps.
    const extra=!hog&&!fore?makeField():null
    const {link:shaft,ball:pad}=extra??solid
    if(extra) {
      // The hind quarter is an ovoid folded over the long metatarsal.
      pad(id,[hip[0]+7,-14,z*0.955],squirrel?[48,57,32]:[61,73,37],9,0.33)
      shaft(id,a,b,squirrel?34:40,squirrel?23:31,12)
      shaft(id+1,b,c,squirrel?22:28,squirrel?11:15,10)
    } else {
      link(id,a,b,hog?26:squirrel?21:28,hog?15:squirrel?15:19,17)
      link(id+1,b,c,hog?13:squirrel?13:18,hog?9:squirrel?8.3:12.3,10)
    }
    const shoe=extra?makeField():solid
    shoe.link(id+2,c,d,hog?9:fore?11.2:14.3,hog?9:fore?10.3:12.6,6)
    shoe.link(id+3,d,e,hog?8.6:11.2,hog?7.8:9.72,4)
    shoe.ball(id+3,[e[0]-6,e[1]+0.88,e[2]],[17,hog?8:10.76,hog?12:14],5)
    if(extra) {
      const limb=extra.mesh(far?6.3:3.6,far?168:2370)
      const foot=shoe.mesh(far?5.7:2.5,far?86:964)
      coat(limb,spec,flags,true)
      coat(foot,spec,flags,true)
      shanks.push(limb,foot)
    }
  }
  const geo=solid.mesh(far?6.75:3.58,far?hog?982:728:hog?12500:15800)
  coat(geo,spec,flags)
  return {geo,legs,shanks}
}

function group(parent,bone) {
  const part=new T.Group()
  part.userData.bone=bone
  parent.add(part)
  return part
}
function facialFeatures(root,spec,{squirrel,hare,hog,far}) {
  const {nose:[x,y],eye:[ex,ey,ez,r],ear:[ox,oy,oz,h,w]}=spec
  const head=group(root,4)
  const nose=hog?0x1d1514:squirrel?0x4d2820:0x795048
  const dark=0x291e1a
  const rim=rgb(hog?0x665045:squirrel?0xb85725:0x967353)
  const pale=rgb(hog?0xab8b72:squirrel?0xe39859:0xe9c9ad)
  const concha=rgb(hog?0x67463b:squirrel?0x743c26:0xb98476)
  const black=rgb(0x302425)
  const tone=rgb(0)
  const ears=[],eyes=[]
  oval(head,[x+(hog?0:6.4),y,0],hog?[11,10,13]:[5,5.6,8.48],nose,far?6:14,[0,0,-0.23])
  if(!far) oval(head,[x+(hog?8:11.2),y+3,1],[0.84,1.26,hog?3.9:2.66],hog?0xb8a6a0:0xc1968c,7)
  const jaw=group(root,9)
  oval(jaw,[x-19,y-(hog?8:23),0],[17,7.96,15],hog?0x4e3123:0xe9ceae,far?5:12)
  for(const s of [-1,1]) {
    const eye=group(root,s<0?7:8)
    const at=[ex,ey,s*ez]
    eyes.push(at)
    const tilt=s*(hog?0.46:0.335)
    const lens=(u,v,z)=>{
      const a=s*(ez+z)-u*Math.sin(tilt)
      return [ex+u*Math.cos(tilt)+Math.abs(Math.sin(tilt))*z,ey+v,a]
    }
    const opt=(z,rx,ry,rz,t,detail=14)=>oval(eye,lens(0,0,z),[r*rx,r*ry,r*rz],t,far?6:detail,[0,tilt,0])
    opt(1,1.23,1.076,0.738,0x281c1a)
    opt(2.6,1.001,0.978,0.777,hog?0x211c1a:squirrel?0x341e11:hare?0x935027:0x543322)
    if(!far) {
      opt(5.62,0.759,0.741,0.571,0x121314)
      oval(eye,lens(r*0.273,r*0.344,r*0.93),[r*0.172,r*0.181,r*0.115],0xfffff1,9)
      oval(eye,lens(r*0.057,r*0.244,r*1.074),[r*0.091,r*0.084,r*0.057],0xd4e7ed,7)
      const brow=[]
      for(let j=0;j<=8;j++) {
        const a=j/8*Math.PI
        brow.push([ex+cos(a)*r*1.33,ey+r*(sin(a)*1.13+0.094),s*(ez+2.42-cos(a)*r*0.31),0.97+sin(a)*1.67])
      }
      sweep(head,brow,12,4,hog?0x917563:squirrel?0xf9cb9d:0xf5dfc2)
    }
    const pinna=group(root,s<0?5:6),origin=[ox,oy,s*oz]
    ears.push(origin)
    grid(pinna,far?6:24,far?7:22,(u,v,put)=>{
      const a=cos(tau*v),b=sin(tau*v)
      const width=0.045+max(0,sin(Math.PI*(0.104+0.896*u)))**(squirrel?0.643:0.577)
      const fold=abs(b),lip=ease(0.65,0.92,fold),cupped=ease(0.08,0.61,a)
      const main=w*width
      const x=ox-(hog?4:squirrel?5:hare?33:15)*u+7*sin(Math.PI*u)-b*s*main*0.59
      const z=oz*s+s*(hog?9:squirrel?10:17)*u+b*main*0.84
      tone.copy(rim).lerp(concha,cupped).lerp(pale,lip*0.88)
      if(!hog&&!squirrel) tone.lerp(black,ease(hare?0.765:0.889,0.995,u+0.041*fold)*(hare?1:0.5))
      if(squirrel) tone.lerp(black,ease(0.74,0.99,u)*0.43)
      const shell=a*main*0.47+main*cupped*(0.16*lip-0.16)
      put(x+shell,oy-11+h*u,z+s*shell*0.47,tone,0.93+0.084*cos(13.45*v+u*5))
    },true)
    if(!far&&squirrel) for(let j=0;j<21;j++) {
      const t=sin(j*3.47),z=s*(oz+8)+t*8,x=ox-1+cos(j*6.38)*6
      sweep(pinna,[[x,oy+20,z,2.52],[x-5,oy+34,z+t*1.7,1.61],[x-14-3*t,oy+48+10*sin(j),z+4*t,0.064]],4,3,j%3?0x7d351b:0xab5225)
    }
    if(!hog) oval(head,[x-13,y-10,s*13],[16.51,13.4,16.3],squirrel?0xe4ae78:0xe1c7a6,far?5:13,[0,0,0.11])
    if(far)continue
    oval(head,[x+(hog?9.1:10.63),y-0.5,s*(hog?6.3:4.32)],[1.22,1.7,1.8],dark,7)
    if(!hog) sweep(head,[[x+10,y-3,0,0.8],[x+2.2,y-14,0,0.86],[x-3.1,y-20,s*10,1.38],
      [x-7.92,y-19.96,s*19.17,0.32]],11,4,0x553832)
    else sweep(head,[[x-4,y-8,0,1.11],[x-7,y-14,s*7,1],[x-18,y-13,s*15,0.73],[x-39,y-8,s*26,0.083]],9,4,dark)
    for(let j=0;j<(hog?8:16);j++) {
      const off=j%4,p=[x-6-off*3.2,y-7+Math.floor(j/4)*3.2+(off-2)*1.4,s*(hog?9:23)]
      const length=(squirrel?50:hog?27:49)+10*cos(j*1.8)
      const curve=2.1*(j-7)+4*sin(j)
      oval(head,p,[0.84,0.78,0.91],0x594233,5)
      sweep(head,[[...p,0.46],[p[0]+5.2,p[1]+curve*0.42,p[2]+s*0.37*length,0.34],
        [p[0]-0.18*length,p[1]+curve*0.88-1,p[2]+s*0.78*length,0.25],
        [p[0]-0.46*length,p[1]+curve-6,p[2]+s*length,0.034]],6,3,j%3===0||hog?0x472e25:0xfff3d9)
    }
  }
  return {ears,eyes}
}

function brush(root,spec,{squirrel,hare,hog,far}) {
  const base=spec.tail
  if(!squirrel) {
    const t=group(root,10),[x,y]=base
    if(hog) oval(t,[x,y,0],[11,8,7],0x614135,far?5:9)
    else {
      const col=rgb(0),upper=rgb(hare?0x362a20:0x806848),lower=rgb(0xffefdc)
      const mesh=sweep(t,[[x+14,y+3,0,15],[x-4,y-3,0,27],[x-19,y+6,0,26],
        [x-28,y+15,0,21],[x-39,y+28,0,0.09]],far?7:18,far?7:17,(u,b,p)=>col.copy(lower).lerp(upper,ease(4,26,p.y)))
      if(!far) fur(mesh,361,6.92,1.14,1,77)
    }
    return []
  }
  const rings=[[...base,28,21],[-186,22,0,39,33],[-219,58,0,49,39],[-230,114,0,58,46],
    [-213,159,0,63,45],[-180,196,0,62,47],[-131,217,0,51,43],[-78,216,0,39,36],
    [-31,197,0,25,24],[-4,172,0,0.24,0.16]]
  const low=rgb(0x823118),high=rgb(0xea8b42),tone=rgb(0)
  const tuft=sweep(root,rings,far?14:38,far?9:24,(u,b,p)=>{
    const w=0.37+0.25*sin(tau*b-0.514)+0.27*sin(tau*b*5+u*3)+0.23*sin(113*b+u*4.86)
    return tone.copy(low).lerp(high,sat(w))
  })
  const bind=node=>{
    node.userData.bind=(p,i,ids,ws)=>{
      let best=Infinity,index=0
      for(let j=0;j<rings.length-1;j++){
        const [x,y]=rings[j],dx=rings[j+1][0]-x,dy=rings[j+1][1]-y
        const f=sat(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy))
        const dist=(x+f*dx-p.x)**2+(y+f*dy-p.y)**2
        if(dist<best){best=dist;index=j+f}
      }
      const u=Math.max(0,Math.min(7,index*8/9-0.44)),a=Math.floor(u),w=Math.round((u-a)*255)
      ids.push(10+a,Math.min(17,11+a),0,0);ws.push(255-w,w,0,0)
    }
  }
  bind(tuft.mesh)
  if(!far){fur(tuft,2670,24.21,1.83,1,294);bind(root.children.at(-1))}
  return rings.map(r=>r.slice(0,3))
}


// Grow quills directly from outward-facing coat triangles. The pale tip,
// dark band and root share the skin weights of the underlying surface.
function quills(root,surface,far) {
  const pos=[],rgbv=[],ids=[],ws=[],index=[]
  const a=surface.attributes,idx=surface.index.array
  const p=new T.Vector3(),n=p.clone(),side=p.clone(),dir=p.clone(),out=p.clone(),v=p.clone()
  const coal=rgb(0x36251f),cream=rgb(0xe4cda2),warm=rgb(0x917455),c=rgb(0)
  let seed=38172
  const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const cols=2,count=far?138:2280
  for(let j=0,attempt=0;j<count&&attempt<60000;attempt++) {
    const k=3*Math.floor(random()*idx.length/3),i=idx[k]
    const b=random(),f=random()*(1-b)
    p.fromBufferAttribute(a.position,i).multiplyScalar(1-b-f)
    p.addScaledVector(v.fromBufferAttribute(a.position,idx[k+1]),b)
    p.addScaledVector(v.fromBufferAttribute(a.position,idx[k+2]),f)
    n.fromBufferAttribute(a.normal,i).normalize()
    const margin=108-p.x+0.29*p.y-0.182*abs(p.z)
    if(p.y< -23+5*random()||n.y< -0.52||margin< -8) continue
    const length=(22+random()*19)*mix(0.5,1,ease(-9,33,margin))*mix(0.41,1,ease(-22,21,p.y))
    dir.copy(n).multiplyScalar(0.86)
    dir.x-=0.74+0.36*random()
    dir.y+=0.528+0.44*random()
    dir.z+=0.677*(random()-0.5)
    dir.normalize()
    p.addScaledVector(n,-2.14)
    side.set(0,0.82,0.26+random()).cross(dir).normalize()
    const at=pos.length/3,gain=0.76+random()*0.32,tune=random()
    for(let row=0;row<(far?2:4);row++) {
      const t=far?row:[0,0.47,0.78,1][row],width=far?(row?0.27:4.7):[1.82,2.13,1.58,0.076][row]
      c.copy(far?(row?cream:coal):row===0?warm:row===1?coal:row===2?cream:warm)
      c.lerp(coal,tune*0.49).multiplyScalar(gain)
      const twist=tau*tune
      for(let m=0;m<cols;m++) {
        out.copy(side).applyAxisAngle(dir,twist+tau*m/cols).multiplyScalar(width).addScaledVector(dir,t).add(p)
        out.addScaledVector(dir,t*(length-1))
        pos.push(...out);rgbv.push(...c)
        for(let l=0;l<4;l++) {ids.push(a._bones.array[4*i+l]);ws.push(a._blend.array[4*i+l])}
        if(row===0||m===1) continue
        const u=at+cols*row+m,v=at+cols*row+(m+1)%cols
        index.push(u-cols,v-cols,u,u,v-cols,v)
      }
    }
    j++
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgbv,3))
  geo.setAttribute('_bones',new T.Uint8BufferAttribute(ids,4))
  geo.setAttribute('_blend',new T.Uint8BufferAttribute(ws,4,true))
  geo.setIndex(index);geo.computeVertexNormals()
  root.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true})))
}

export function buildWoodland(key,far=false) {
  if(!Object.hasOwn(designs,key)) throw new RangeError('Unknown woodland species')
  const spec=designs[key]
  const flags={squirrel:key==='red-squirrel',hog:key==='hedgehog',hare:key==='brown-hare',far}
  const root=new T.Group(),scale=0.001*spec.scale
  const {geo,legs,shanks}=trunk(spec,flags)
  for(const g of [geo,...shanks]) root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true})))
  const {ears,eyes}=facialFeatures(root,spec,flags)
  if(flags.hog) quills(root,geo,far)
  const rings=brush(root,spec,flags)
  const m=p=>p.map(x=>x*scale)
  const geometry=weightedGeometry(root,scale)
  const anchors={skin:34,hips:m(spec.hip),chest:m(spec.rib),neck:m(spec.nape),head:m(spec.head),
    ears:ears.map(m),eyes:eyes.map(m),nose:m(spec.nose),tail:m(spec.tail),brush:rings.map(m),scale:spec.scale,
    legs:legs.map(l=>l.map(m)),feet:legs.map(l=>m([l[3][0],spec.heel,l[3][2]]))}
  return {geometry,anchors,span:scale*spec.span,fit:scale*spec.fit,foot:scale*spec.heel,focus:m(spec.focus)}
}
