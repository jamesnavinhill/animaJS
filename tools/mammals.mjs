import * as T from 'three'
import {faceSurface,socket} from './sockets.mjs'
import {weightedGeometry} from './skin-field.mjs'
import { ease, fur, grid, loft, metres, mix, oval, part, pi, rgb, sat, sweep, tau } from './sculpt.mjs'

// Body and skull profiles are transverse sections [x, centre y, height
// radius, width radius]. Measurements in mm refer to these specimens.
const shapes={
  'wood-mouse':{
    floor:-21.22,span:191,fit:157,focus:[-23,2,0],pivot:[16.5,2.4,0],
    coat:[0x775134,0xac7744,0xe6cc9f,0xfff3d9],
    torso:[[-52,-3.9,0,0],[-50,-1.7,8.5,8],[-44,0.12,15,12.9],[-32,2.35,18.75,16.3],
      [-18,3.54,17.33,16.1],[-5,1.3,16.4,14.61],[12,0.15,15.2,14.18],[23,1.32,14.4,12.13],
      [31,0,7.4,8.1],[33.5,-1,0,0]],
    skull:[[6,2,0,0],[12,1.6,10.6,11.4],[19,3.23,14.52,14.2],[26,3.57,14.49,14.5],
      [32,2.4,13.07,12.66],[38,0.69,9.78,10.11],[44,-1.82,6.32,7.62],
      [48.5,-2.62,4.21,4.9],[51.8,-2.99,2.41,2.14],[52.4,-3.13,0,0]],
    eye:[35.44,6.14,11.37,3.64],ear:[19.13,14.23,12.51,9.93],nose:[51.9,-2.96,1.87],
    leg:[16.1,-31.44,9.36,4.27,12.6],tail:[[-47,-5,0,1.95],[-58,-10,0.51,1.85],
      [-69,-16.3,-1,1.62],[-80,-19,-4.33,1.43],[-93,-19.58,-5.7,1.21],[-109,-19.91,0.4,1.05],
      [-124,-19.95,6.2,0.81],[-137,-18.68,5.3,0.32],[-140,-18.21,4.4,0.04]],
  },
  'common-vole':{
    floor:-22.3,span:141,fit:135,focus:[-13,1,0],pivot:[17,0,0],
    coat:[0x71533d,0x997756,0xcebb95,0xe3d3b6],
    torso:[[-55,-4,0,0],[-53,-3.3,8.5,8],[-48,-1,15,13.8],[-36,1.3,19.5,18.3],
      [-18,1.7,21.1,19],[-5,1.3,20.2,18.1],[12,0.2,18.8,16.9],[23,-0.6,16.5,15.2],
      [31,-2,11.4,11.1],[35,-3,0,0]],
    skull:[[6,0,0,0],[12,0,13,13.4],[19,0.72,17.1,16.2],[26,1,16.95,15.5],
      [32,0.7,15.36,14],[39,-0.8,12.41,12],[44,-2.86,9.3,9.6],
      [48.5,-4,6.21,6.9],[51.6,-4.13,3.8,4.14],[52.4,-4.21,0,0]],
    eye:[35.71,4.28,12.27,2.52],ear:[21.1,9.96,12.6,5.75],nose:[51.9,-4.06,2.16],
    leg:[16.67,-32,10.01,5.2,11.18],tail:[[-50,-6,0,2.77],[-58,-10,1,2.36],
      [-65,-16,-2,1.98],[-74,-19,-6,1.46],[-82,-19.8,-7,0.74],[-87,-20.4,-4,0.03]],
  },
  'edible-dormouse':{
    floor:-32.7,span:296,fit:266,focus:[-54,18,0],pivot:[36,3.6,0],
    coat:[0x5c5d64,0x828085,0xdedbcf,0xf5ebda],
    torso:[[-78,0,0,0],[-75,0,15,14],[-68,1,22,20],[-52,4.3,29,25.9],
      [-32,4,30.7,25.7],[-13,2.8,29.3,25.55],[7,2.1,26.5,23.1],
      [29,1.5,24.3,20.63],[44,2,20.12,18.78],[54,2.1,0.14,0.09]],
    skull:[[16,2,0,0],[25,3,18.52,17.13],[37,4.5,23.38,21.63],[46,5.9,22.58,20.4],
      [54,5.88,20.43,18.82],[61,4.06,17.8,16.8],[68,1.2,13.13,13.92],[75,-0.98,9.12,11.23],
      [81.6,-2.71,6.85,7.44],[84.9,-2.8,4.41,5.12],[86.6,-2.86,0,0]],
    eye:[62,8.2,15.46,5.72],ear:[39,16.9,17.29,11.83],nose:[85.72,-2.53,3.65],
    leg:[33.1,-48,14.4,8.7,18.24],tail:[[-63,-1,0,6.5],[-83,3,1,8.42],[-97,16,1.4,11],
      [-111,38,3,14.63],[-128,58,8,18.14],[-151,68,15,20.3],[-174,63,18,19.09],
      [-190,49,21,15.56],[-201,34,21,8.4],[-207,24,17,0.12]],
  },
  'common-shrew':{
    floor:-13.55,span:125,fit:119,focus:[-21,0,0],pivot:[12,0,0],
    coat:[0x39251f,0x56372c,0x9c7450,0xc0ad92],
    torso:[[-40,-2,0,0],[-38,-1.7,5.3,6.3],[-34,-0.9,9.2,9.4],[-26,0.5,11.93,11.1],
      [-14,0.9,12.6,11.72],[-2,0.68,12.2,11.4],[8,0.08,11.45,10.2],[17,-0.7,9.47,8.7],
      [24,-1.19,7,6.1],[27,-1.86,0,0]],
    skull:[[3,0,0,0],[9,0,9.3,8.9],[15,0,10.42,9.12],[20,-0.84,8.8,8.21],
      [26,-2.05,6.62,6.31],[32,-3.99,4.21,4.02],[37,-5.01,2.69,2.43],
      [41.38,-5.48,1.76,1.411],[43.42,-6.27,0.18,0.22]],
    eye:[23.65,1.36,6.53,1.34],ear:[13.6,2.43,8.68,2.37],nose:[43.12,-6.08,1.02],
    leg:[11,-23,6.8,3.3,8.3],tail:[[-36,-2,0,1.95],[-43,-5,1,1.69],[-50,-9.6,3,1.26],
      [-62,-11.68,5,0.97],[-73,-11.79,4,0.85],[-82,-12.16,-2,0.42],[-84,-11.37,-3,0.06]],
  },
  'european-mole':{
    floor:-25.46,span:176,fit:166,focus:[-4,2,0],pivot:[39,0,0],
    coat:[0x302b2c,0x241f21,0x463937,0x5b4741],
    torso:[[-71,-3,0,0],[-67,-2,13,13],[-58,-0.5,20,19.2],[-38,1.26,23.74,22.85],
      [-14,2.38,25,24.8],[13,1.17,24.85,23.6],[31,0,23.67,22.2],[45,-0.06,18.72,18.92],
      [58,-2.44,11.2,13.2],[62,-2.71,0,0]],
    skull:[[19,0,0,0],[30,0,20.72,19.3],[40,0,21.33,20.73],[48,-1.98,19.4,19.1],
      [55,-3.75,16.51,16.81],[62,-6.1,12.82,13.2],[70,-8.13,8.8,9.6],
      [77,-9.07,5.44,6.1],[82.4,-9.57,3.84,4.22],[84,-9.84,0,0]],
    eye:[55,0.47,16.27,1.44],ear:null,nose:[82.63,-9.68,4.35],leg:[28,-45,15,8.2,16.8],
    tail:[[-62,-4,0,4],[-72,-3,0,3.51],[-79.42,-2.5,1,3.08],[-86,1.34,2,2.08],[-91,4,1,0.23]],
  },
}

function coat(g,path,head=false){
  const {far,spec,mole,shrew,dormouse}=g
  const p=head?g.head:g.body
  const [back,side,buff,cream]=spec.coat.map(rgb)
  const [ex,ey,,r]=spec.eye
  const tone=rgb(0),shadow=rgb(dormouse?0x292127:0x503329),nose=rgb(mole?0xb27666:0x965c4c)
  const mesh=loft(p,path,far?(head?10:14):head?41:55,far?11:head?38:44,(x,y,z,ny,nz,u,v)=>{
    const grain=Math.sin(x*5.79+7*nz)*Math.cos(217.2*v-0.246*x)
    const line=ny+0.07*grain+0.055*Math.cos(x*0.163)
    tone.copy(back).lerp(side,ease(1,0.29,line))
      .lerp(buff,ease(shrew?0.34:-0.056,shrew?0.04:-0.51,line))
      .lerp(cream,ease(shrew?-0.43:-0.27,shrew?-0.71:-0.68,line))
    if(head) {
      const d=Math.hypot((x-ex)/(r*1.52),(y-ey)/(r*1.07))
      tone.lerp(shadow,(1-ease(0.82,1.78,d))*(dormouse?0.94:0.64))
      if(!mole) tone.lerp(buff,ease(0.63,0.91,u)*0.74)
      if(mole||shrew) tone.lerp(nose,ease(0.74,0.965,u))
    }
    const velvet=Math.sin(23*v+0.043*x)*Math.cos(x*0.329+17*v)
    return tone.multiplyScalar((far?1:0.91+0.179*grain+0.082*velvet)*(1-0.116*Math.abs(nz)))
  },(p,ny,nz,u,v)=>{
    const rough=far?0:Math.sin(112*v+61*u)*Math.cos(455*u-53*v)*.09
    p[1]+=rough*ny
    p[2]+=rough*nz
    if(head) {
      const d=Math.hypot((p[0]-ex)/(r*1.47),(p[1]-ey)/(r*1.19))
      // Seat the eye in the cheek and leave a rounded orbital ridge.
      const recess=.068*r*Math.exp(-1.28*d*d)
      p[2]-=Math.sign(nz)*recess
      p[1]+=head&&p[1]>ey?.081*r*Math.exp(-1.98*(d-1)**2):0
    }
  })
  if(head) {
    g.surface=faceSurface(mesh.mesh.geometry,spec.pivot[0])
    mesh.mesh.userData.bind=bindPair(3,4,x=>ease(spec.skull[0][0],spec.pivot[0],x))
  }
  if(!far) {
    const f=shrew?0.62:dormouse?1.26:1
    fur(mesh,head?2050:4150,(head?1.77:mole?1.87:3.51)*f,(head?0.329:0.462)*f,-1,head?104:789)
  }
}

function ear(g,s){
  const [x,y,z,r]=g.spec.ear
  const rim=rgb(g.dormouse?0x857669:0x967161),skin=rgb(0xd59d8a),deep=rgb(0x653f33)
  const c=rgb(0)
  // Curl the rim of the pinna back towards the crown. The inside is
  // recessed, with the opening directed forward as well as laterally.
  const before=g.head.children.length
  grid(g.head,g.far?5:12,g.far?8:24,(u,v,put)=>{
    const a=tau*v,b=pi*u
    const radius=Math.sin(b),w=radius*Math.cos(a),h=radius*Math.sin(a)
    const lip=Math.exp(-150*(u-0.568)**2)
    const depth=-0.267*Math.cos(b)-0.301*ease(0.61,1,u)+0.124*lip
    const tilt=g.shrew?0.31:0.19
    c.copy(rim).lerp(skin,ease(0.46,0.683,u)).lerp(deep,ease(0.615,0.896,u))
    put(x+r*(0.891*w+0.48*depth-tilt*h),y+r*h,s*(z+r*(depth-0.371*w+0.164*h)),c,
      0.81+0.145*Math.sin(5.3*a)+0.18*lip)
  },s===1)
  if(!g.far) {
    sweep(g.head,[[x+r*0.42,y-r*0.39,s*z,r*0.081],[x+r*0.02,y-r*0.28,s*(z+r*0.181),r*0.116],
      [x-r*0.37,y+r*0.033,s*(z+r*0.32),r*0.08],[x-r*0.42,y+0.42*r,s*(z+0.381*r),0.032]],8,5,0xb78270)
  }
  for(const detail of g.head.children.slice(before))detail.userData.bone=s<0?5:6
}
function face(g) {
  const {head,spec,mole,shrew,dormouse,far}=g
  const [nx,ny,n]=spec.nose
  const pink=mole?0xcc8b78:shrew?0x9a6756:0xb26d67
  oval(head,[nx,ny,0],[n*0.667,n*0.669,n],pink,far?7:13).userData.bone=9
  for(const s of [-1,1]) {
    const [ex,ey,,r]=spec.eye
    if(spec.ear) ear(g,s)
    socket(head,{x:ex,y:ey,r:r*(mole?.733:dormouse?.814:.928),sign:s,id:s<0?7:8,
      far,surface:g.surface,iris:dormouse?0x302728:0x402c23,fur:spec.coat[0],round:.946,slant:-.137})
    if(far)continue
    oval(head,[nx+0.529*n,ny+0.101*n,s*0.503*n],[n*0.129,n*0.173,n*0.261],0x472627,9).userData.bone=9
    const jaw=shrew?0.7:mole?1.32:dormouse?1.61:1
    const lip=[]
    for(let i=0;i<9;i++){
      const u=i/8,x=nx-n*(.38+2.49*u),y=ny-n*(.687+.741*Math.sin(1.58*u))
      const z=g.surface(x,y)
      if(z>.01)lip.push([x,y,s*z,.072*n*(.26+.74*Math.sin(pi*u))])
    }
    if(lip.length>2)sweep(head,lip,9,4,0x51332d)
    // Different lengths and directions prevent the whiskers forming a fan of parallel wires.
    for(let i=0;i<9;i++){
      const d=Math.sin(i*84.4),dy=(i-4.1)*0.406,reach=(0.784+0.28*Math.cos(i*2.7))*jaw
      const x=nx-(4.21+1.23*d)*jaw,y=ny+(0.21+dy)*jaw
      const p=[[x,y,s*2.78*jaw,0.081*jaw],[x+2.7*d*reach,y+dy*reach,s*9.5*reach,0.078*jaw],
        [x+(3.23*d-1.11)*reach,y+(dy*2.2+0.69)*reach,s*17*reach,0.044*jaw],
        [x+(6.9*d-5.8)*reach,y+(dy*3.8-0.32)*reach,s*26*reach,0.012]]
      for(const row of p) row[1]=Math.max(row[1],spec.floor*(mole?.586:shrew?.534:.611))
      sweep(head,p,7,3,i%3===0?0xc1b8a7:0x705349)
    }
  }
}

function influence(a,b,t,ids,weights){
  const n=Math.round(255*sat(t))
  if(n<128){ids.push(a,b,0,0);weights.push(255-n,n,0,0)}
  else{ids.push(b,a,0,0);weights.push(n,255-n,0,0)}
}
function bindPair(a,b,amount){
  return (p,i,ids,weights)=>influence(a,b,amount(1000*p.x,1000*p.y,1000*p.z,i),ids,weights)
}

function paw(g,s,fore) {
  const {spec,root,far,mole,shrew,dormouse,anchors}=g
  const [front,rear,offset,r,paw]=spec.leg
  const x=fore?front:rear, y=-0.136*r,z=offset*s,floor=spec.floor
  const id=(fore?'fore':'hind')+(s>0?'Right':'Left')
  const space=part(root,id,[x,y,z])
  const dig=mole&&fore
  const slot=(fore?0:2)+(s>0?1:0),bone=18+slot*4
  const wristX=x+(dig?.81:fore?-.22:-1.43)*r,wristZ=z+s*(dig?2.45:fore?.59:.887)*r
  const palmX=wristX+paw*(dig?.39:fore?.174:.563),palmZ=wristZ+s*paw*(dig?.301:.023)
  const A=[x,y,z*.81],B=[x+(dig?-.61:fore?-1.27:1.61)*r,floor*(fore?.45:.354),z+s*r*(dig?1.68:fore?.423:.861)]
  const C=[wristX,floor+r*(dig?.84:fore?1.187:1.948),wristZ]
  const D=[palmX,floor+(dig?.533:.348)*r,palmZ]
  space.userData.bone=bone+3
  const pale=mole?0x966455:shrew?0x8c614f:dormouse?0xc69384:0xb0836d
  const footDark=mole?0x986553:0x835a4a
  const skin=rgb(pale),body=rgb(spec.coat[1]).lerp(rgb(spec.coat[2]),mole?.09:shrew?.206:.365),tone=rgb(0)
  const between=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t))
  const path=[
    [...A,r*1.04],[...between(A,B,.52),r*(fore?1.122:1.492)],
    [...B,r*(fore?1.02:1.077)],[...between(B,C,.48),r*(fore?.782:.854)],
    [...C,r*(dig?.748:.574)],[...between(C,D,.55),r*(fore?.401:.361)],
    [...D,r*(dig?.446:.288)]
  ]
  const elbow=sweep(space,path,far?7:18,far?6:14,(u,v)=>tone.copy(body)
    .lerp(skin,ease(dig?.386:fore?.58:.608,.844,u)).multiplyScalar(.912+.116*Math.sin(183*u+42*v)))
  // Blend by arc station. Weighting purely by height would join the two
  // sides of a folded hock, pinching the shin when the ankle lifts.
  elbow.mesh.userData.bind=(_p,i,ids,w)=>{
    const u=Math.floor(i/elbow.cols)/elbow.rows*3
    const j=Math.min(2,Math.max(0,Math.floor(u-.5)))
    influence(bone+j,bone+j+1,ease(j+.603,j+1.385,u),ids,w)
  }
  if(!far){
    fur(elbow,396,.284*r,.044*r,1,fore?125:343,.618)
    const thigh=oval(space,[x+(fore?-.273:.38)*r,-r*.63,z+s*r*.324],
      [r*(fore?1.192:1.673),r*(fore?1.311:1.756),r*.934],spec.coat[1],13,[0,0,fore?-.44:.352])
    thigh.userData.bind=bindPair(fore?2:0,bone,(_x,y)=>ease(.52*r,-1.13*r,y))
  }
  oval(space,D,[paw*(dig?.56:.399),r*(dig?.425:.301),paw*(dig?.687:.197)],pale,far?6:13,
    [dig?s*.193:0,dig?.172*s:0,0])
  const digits=dig||!fore?5:4
  let contact
  for(let j=0;j<digits;j++){
    const a=2*j/(digits-1)-1
    const dx=paw*(dig?1.09:fore?.642:.662)*(1-(dig?0.124:0.29)*a*a)
    const dz=s*paw*(dig?.433+a*.98:.031+.358*a)
    const width=dig?1.58:0.076*paw
    const tx=palmX+dx,tz=palmZ+dz
    const centre=j===Math.floor(digits/2)
    if(centre) contact=[tx,floor,dig?tz:palmZ]
    if(far&&!centre&&!dig) continue
    const a0=palmX+0.153*paw, z0=palmZ+s*paw*a*(dig?0.496:0.156)
    if(dig&&!far) {
      const rootX=mix(a0,tx,0.31), rootZ=mix(z0,tz,0.37)
      sweep(space,[[palmX-6,floor+5.9,z0,0.27],[palmX-1,floor+7.61,z0,0.788],
        [rootX-2,floor+6.46,rootZ,0.963],[rootX+1.1,floor+3.26,rootZ,0.669]],7,5,0xb47c65)
    }
    sweep(space,[[a0,floor+(dig?3.9:width*1.53),z0,width*1.17],
      [mix(a0,tx,0.42),floor+width*(dig?2:1.28),mix(z0,tz,0.47),width*(dig?1.34:1)],
      [mix(a0,tx,0.796),floor+width*(dig?1.39:0.72),mix(z0,tz,0.831),width*(dig?0.71:0.571)],
      [tx,floor+0.018,tz,0.015]],far?3:7,far?3:5,u=>u<0.44?footDark:u<0.71?pale:dig?0xe0c594:0xeac9a5)
  }
  anchors[id+'Toe']=metres(contact)
  anchors.legs[slot]=[A,B,C,D,contact].map(metres)
}

function plume(g){
  const {spec,root,far,dormouse,mole}=g
  const path=spec.tail
  const tail=part(root,'tail',path[0].slice(0,3))
  const top=rgb(dormouse?0x57545a:mole?0x413230:0x705048)
  const base=rgb(dormouse?0xb0aeb3:mole?0x735049:0xc7957b),c=rgb(0)
  const surface=sweep(tail,path,far?13:dormouse?42:25,far?6:dormouse?31:10,(u,v,p)=>{
    const shade=0.36+0.261*Math.cos(v*tau)+0.089*Math.sin(252*u+16*v)
    return c.copy(top).lerp(base,sat(shade)).multiplyScalar(0.94+0.14*Math.sin(71*v-8.5*u))
  })
  if(!far&&dormouse) fur(surface,3930,12.41,1.08,1,71)
  if(!far&&!mole&&!dormouse) fur(surface,403,1.762,0.154,1,62)
  const spline=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)),false,'centripetal')
  const spans=spline.getPoints(8)
  g.anchors.brush=spans.map(p=>metres(p.toArray()))
  const weights=(p,i,ids,w)=>{
    let best=Infinity,at=0
    const q=p.clone().multiplyScalar(1000)
    for(let j=0;j<8;j++){
      const a=spans[j],d=spans[j+1].clone().sub(a)
      const u=sat(q.clone().sub(a).dot(d)/d.lengthSq())
      const d2=q.distanceToSquared(d.multiplyScalar(u).add(a))
      if(d2<best){best=d2;at=j+u}
    }
    const k=Math.min(6,Math.max(0,Math.floor(at-.5)))
    influence(10+k,11+k,ease(k+.594,k+1.419,at),ids,w)
  }
  for(const o of tail.children)o.userData.bind=weights
}

export function buildMammal(key,far=false){
  const spec=shapes[key]
  if(!spec) throw new RangeError('Unknown mammal '+key)
  const root=new T.Group()
  const anchors={legs:[],skin:34,nose:metres([spec.nose[0],spec.nose[1],0]),tailTip:metres(spec.tail.at(-1).slice(0,3))}
  const g={spec,root,far,body:part(root,'body'),head:part(root,'head',spec.pivot),anchors,
    mole:key==='european-mole',shrew:key==='common-shrew',dormouse:key==='edible-dormouse'}
  const [chest,hip]=spec.leg
  const pivot=spec.pivot
  anchors.chest=metres([chest,0,0])
  anchors.hips=metres([hip,0,0])
  anchors.head=metres(pivot)
  anchors.neck=metres([.67*chest+.33*pivot[0],pivot[1]*.6,0])
  anchors.scale=-spec.floor/21.22
  anchors.eyes=[]
  anchors.ears=[]
  anchors.tail=metres(spec.tail[0].slice(0,3))
  g.head.userData.bone=4
  coat(g,spec.torso)
  const mid=(chest+hip)/2
  for(const o of g.body.children)o.userData.bind=(p,i,ids,w)=>{
    const x=p.x*1000
    if(x<mid)influence(0,1,ease(hip,mid,x),ids,w)
    else if(x<chest)influence(1,2,ease(mid,chest,x),ids,w)
    else influence(2,3,ease(chest,spec.torso.at(-1)[0],x),ids,w)
  }
  coat(g,spec.skull,true)
  for(const sign of [-1,1]) {
    const [x,y]=spec.eye
    anchors.eyes.push(metres([x,y,sign*spec.eye[2]]))
    const [a,b,z]=spec.ear??spec.pivot
    anchors.ears.push(metres([a,b,sign*z]))
  }
  face(g)
  plume(g)
  for(const s of [-1,1]) for(const fore of [true,false]) paw(g,s,fore)
  anchors.feet=['foreLeftToe','foreRightToe','hindLeftToe','hindRightToe'].map(k=>anchors[k])
  return {geometry:weightedGeometry(root,1),span:spec.span*0.001,fit:spec.fit*0.001,foot:spec.floor*0.001,focus:metres(spec.focus),anchors}
}
