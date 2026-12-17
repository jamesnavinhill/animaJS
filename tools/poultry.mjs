import * as T from 'three'
import { animalSpecies } from '../src/animals.js'
import {poultryWings,poultryHead} from './birds.mjs'

export const poultryKeys=Object.freeze([
  'rooster','hen','chick','turkey','guinea-fowl','domestic-duck','domestic-goose',
])

const colors={
  rooster:{body:0x28232b,breast:0x37252c,back:0x84311d,head:0x8c3220,neck:0xd1902f,
    wing:0x762e24,tail:0x0f242b,comb:0xc3262d,wattle:0xb51f28,skin:0xb63230,
    bill:0xc49b61,leg:0xb27b43,eye:0x8c431e,iris:0xd1a33f,light:0xd8ac5c,dark:0x312523},
  hen:{body:0x994a2c,breast:0xa95532,back:0x713723,head:0x9b4c2b,neck:0xc18245,
    wing:0x75452e,tail:0x65402a,comb:0xa92a2c,wattle:0x9d2629,skin:0xae3833,
    bill:0xc89c60,leg:0x90704c,eye:0x61371d,iris:0x9e7134,light:0xd6a761,dark:0x392722},
  chick:{body:0xe9bd45,breast:0xf2d469,back:0xc99c34,head:0xf2d15d,neck:0xe7be50,
    wing:0xd6ad49,tail:0xd8b24b,comb:0xd67b55,wattle:0xc66c4e,skin:0xe49758,
    bill:0xe6a751,leg:0xe1a45a,eye:0x231d18,iris:0x3b241b,light:0xf5df91,dark:0x72502a},
  turkey:{body:0x49332b,breast:0x46342e,back:0x352a27,head:0x343b4f,neck:0x424256,
    wing:0x594036,tail:0x50392f,comb:0xc12d32,wattle:0x9f2530,skin:0xa72b35,
    bill:0xd2c29d,leg:0x9c6e43,eye:0x171719,iris:0x915a37,light:0xb28856,dark:0x211d1e,
    bronze:0x956b42,band:0xc0a67b},
  'guinea-fowl':{body:0x454947,breast:0x484c49,back:0x353a38,head:0x566879,neck:0x596a7a,
    wing:0x3d4241,tail:0x343a39,comb:0x9d773e,wattle:0xc64343,skin:0x607a8d,
    bill:0xd5c4a0,leg:0x82745b,eye:0x141719,iris:0xb3803c,light:0xe6e1d2,dark:0x1c2020,
    helmet:0x9e824f,blue:0x4b718d},
  'domestic-duck':{body:0xf1eee4,breast:0xf5f2e9,back:0xe2dfd5,head:0xf3f0e8,neck:0xf0ede5,
    wing:0xe8e5dc,tail:0xe6e3db,comb:0xf0ede5,wattle:0xf0ede5,skin:0xf0ede5,
    bill:0xf18a23,leg:0xe68222,eye:0x21242a,iris:0x263244,light:0xffffff,dark:0xaaa79f,
    web:0xf08720},
  'domestic-goose':{body:0xf2f0e7,breast:0xf7f5ee,back:0xe5e2d9,head:0xf1eee6,neck:0xf2efe6,
    wing:0xe8e5dc,tail:0xe8e5de,comb:0xf1eee6,wattle:0xf1eee6,skin:0xf1eee6,
    bill:0xe89432,leg:0xde842d,eye:0x24282d,iris:0x36404b,light:0xffffff,dark:0xa8a49b,
    web:0xe58a34},
}

const forms={
  rooster:{ax:.272,ay:.157,az:.138,head:.055,headX:.258,headY:.325,neckX:.131,neckY:.038,
    bill:.038,tail:.347,tailUp:.161,leg:.227,wing:.247,hipX:-.056,hipY:-.115,fan:.245},
  hen:{ax:.278,ay:.168,az:.154,head:.061,headX:.298,headY:.26,neckX:.137,neckY:.041,
    bill:.041,tail:.271,tailUp:.101,leg:.207,wing:.238,hipX:-.055,hipY:-.133,fan:.192},
  chick:{ax:.33,ay:.203,az:.205,head:.146,headX:.253,headY:.231,neckX:.13,neckY:.045,
    bill:.078,tail:.1,tailUp:.02,leg:.14,wing:.18,hipX:-.03,hipY:-.17,fan:.11},
  turkey:{ax:.303,ay:.189,az:.188,head:.046,headX:.316,headY:.353,neckX:.143,neckY:.057,
    bill:.033,tail:.36,tailUp:.157,leg:.243,wing:.299,hipX:-.064,hipY:-.141,fan:.46},
  'guinea-fowl':{ax:.285,ay:.19,az:.178,head:.068,headX:.27,headY:.243,neckX:.145,neckY:.048,
    bill:.045,tail:.21,tailUp:-.04,leg:.22,wing:.238,hipX:-.066,hipY:-.16,fan:.19},
  'domestic-duck':{ax:.304,ay:.166,az:.185,head:.074,headX:.326,headY:.236,neckX:.147,neckY:.039,
    bill:.09,tail:.12,tailUp:.03,leg:.18,wing:.225,hipX:-.11,hipY:-.15,fan:.14},
  'domestic-goose':{ax:.315,ay:.183,az:.171,head:.061,headX:.282,headY:.478,neckX:.174,neckY:.043,
    bill:.078,tail:.145,tailUp:.035,leg:.19,wing:.24,hipX:-.073,hipY:-.15,fan:.16},
}

const bodyProfiles={
  chicken:[[-1.221,.133,.119,.019],[-1.08,.46,-.261,.438],[-.817,.679,-.627,.712],
    [-.56,.811,-.904,.872],[-.21,.86,-1.16,.986],[.117,.932,-1.14,1],
    [.414,1.044,-1.031,.936],[.694,1.147,-.812,.816],[.966,1.061,-.438,.609],
    [1.124,.783,-.044,.374],[1.16,.359,.291,.031]],
  chick:[[-1.08,-.04,-.08,.008],[-.84,.43,-.52,.62],[-.52,.79,-.82,.91],[-.13,.97,-.98,1],
    [.28,.94,-.96,.98],[.65,.73,-.79,.82],[.94,.4,-.44,.51],[1.08,.06,-.06,.008]],
  turkey:[[-1.241,.131,.09,.019],[-1.049,.417,-.394,.47],[-.823,.794,-.822,.817],
    [-.528,.993,-.987,.954],[-.128,1.032,-1.024,1],[.284,1.034,-1.039,.98],
    [.627,.93,-.951,.888],[.92,.799,-.64,.736],[1.07,.611,-.28,.541],[1.162,.274,.14,.123]],
  guinea:[[-1.2,-.12,-.2,.01],[-.98,.35,-.65,.52],[-.6,.76,-.92,.86],[-.1,.98,-1.02,1],
    [.38,.88,-.94,.97],[.78,.53,-.64,.72],[1.04,.13,-.18,.16]],
  water:[[-1.296,.539,.387,.019],[-1.071,.716,-.184,.471],[-.799,.812,-.714,.862],
    [-.379,.833,-1.035,.989],[.065,.954,-1.119,1],[.446,1.001,-1.083,.912],
    [.784,.835,-.881,.754],[.96,.622,-.607,.567],[1.096,.389,-.274,.338],[1.146,.115,.029,.045]],
}

const matVertex=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.8})
const material=hex=>new T.MeshStandardMaterial({color:hex,side:T.DoubleSide,roughness:.78})
const hexColor=h=>new T.Color(h)
const mix=(a,b,t)=>a.clone().lerp(b,T.MathUtils.clamp(t,0,1))
const sat=x=>T.MathUtils.clamp(x,0,1)
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const TAU=Math.PI*2
const featherShaft=new T.Color(0xe4d2a0)

function addGrid(group,rows,cols,point,tone,far=false) {
  const positions=[],colours=[],indices=[],c=new T.Color()
  for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++) {
    const u=i/rows,v=j/cols
    const [x,y,z]=point(u,v)
    positions.push(x,y,z)
    c.set(typeof tone==='function'?tone(u,v):tone)
    colours.push(c.r,c.g,c.b)
    if(i===rows||j===cols)continue
    const a=i*(cols+1)+j,b=a+cols+1
    indices.push(a,b,a+1,a+1,b,b+1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  group.add(new T.Mesh(geometry,matVertex))
  return geometry
}

function addLoft(group,path,tone,far=false,sides=8) {
  const rows=far?Math.max(2,path.length-1):Math.max(6,(path.length-1)*3),columns=far?4:sides
  const pos=[],rgb=[],idx=[],c=new T.Color(),center=V(),tangent=V(),side=V(),up=V(),p0=V(),p1=V()
  const at=u=>{
    const z=u*(path.length-1),i=Math.min(path.length-2,Math.floor(z)),t=z-i,a=path[i],b=path[i+1]
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,
      a[3]+(b[3]-a[3])*t,a[4]+(b[4]-a[4])*t]
  }
  for(let i=0;i<=rows;i++) {
    const u=i/rows,r=at(u),before=at(Math.max(0,u-.002)),after=at(Math.min(1,u+.002))
    center.set(r[0],r[1],r[2]);tangent.set(after[0]-before[0],after[1]-before[1],after[2]-before[2]).normalize()
    side.set(0,0,1).addScaledVector(tangent,-tangent.z).normalize()
    if(side.lengthSq()<.5)side.set(1,0,0)
    up.crossVectors(tangent,side).normalize()
    for(let j=0;j<=columns;j++) {
      const v=j/columns,a=TAU*v
      p0.copy(center).addScaledVector(up,r[3]*Math.cos(a)).addScaledVector(side,r[4]*Math.sin(a))
      pos.push(p0.x,p0.y,p0.z)
      c.set(typeof tone==='function'?tone(u,Math.cos(a),v):tone)
      rgb.push(c.r,c.g,c.b)
      if(i===rows||j===columns)continue
      const q=i*(columns+1)+j,w=q+columns+1
      idx.push(q,w,q+1,q+1,w,w+1)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(idx);geometry.computeVertexNormals()
  group.add(new T.Mesh(geometry,matVertex))
  return geometry
}

function addFeather(group,base,control,tip,width,tone,far=false,{thickness=.002,plane=[0,1,0],detail=1,shaft=.12}={}) {
  const rows=far?3:detail===0?5:detail===2?13:9,cols=far?2:detail===0?2:4
  const origin=V(...base),bend=V(...control),end=V(...tip),normal=V(...plane).normalize()
  const positions=[],rgb=[],indices=[],c=new T.Color(),center=V(),before=V(),after=V(),tangent=V(),side=V(),n=V()
  for(let face=0;face<2;face++) for(let i=0;i<=rows;i++) {
    const u=i/rows,one=1-u
    center.copy(origin).multiplyScalar(one*one).addScaledVector(bend,2*one*u).addScaledVector(end,u*u)
    const u0=Math.max(0,u-.002),u1=Math.min(1,u+.002)
    before.copy(origin).multiplyScalar((1-u0)**2).addScaledVector(bend,2*(1-u0)*u0).addScaledVector(end,u0*u0)
    after.copy(origin).multiplyScalar((1-u1)**2).addScaledVector(bend,2*(1-u1)*u1).addScaledVector(end,u1*u1)
    tangent.subVectors(after,before).normalize()
    n.copy(normal).addScaledVector(tangent,-normal.dot(tangent)).normalize()
    if(n.lengthSq()<.5)n.set(0,1,0)
    side.crossVectors(n,tangent).normalize()
    for(let j=0;j<=cols;j++) {
      const v=j/cols,q=v*2-1,bulge=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.72)
      const across=width*(Math.abs(plane[1])>.8?bulge**.326:bulge)*(.946+.054*Math.sqrt(Math.max(0,1-q*q)))
      const dome=thickness*bulge*Math.sqrt(Math.max(0,1-q*q))*(face?-1:1)
      const point=center.clone().addScaledVector(side,q*across).addScaledVector(n,dome)
      positions.push(point.x,point.y,point.z)
      let value=typeof tone==='function'?tone(u,q,face):tone
      c.set(value)
      if(Math.abs(q)<.075&&u>.12&&u<.93)c.lerp(featherShaft,shaft)
      rgb.push(c.r,c.g,c.b)
      if(i===rows||j===cols)continue
      const offset=face*(rows+1)*(cols+1),a=offset+i*(cols+1)+j,b=a+cols+1
      if(face)indices.push(a,a+1,b,a+1,b+1,b)
      else indices.push(a,b,a+1,a+1,b,b+1)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  group.add(new T.Mesh(geometry,matVertex))
  return geometry
}

function solidSphere(group,center,radii,color,far=false,detail=1) {
  const geometry=new T.SphereGeometry(1,far?4:detail===0?7:detail===2?14:10,far?3:detail===0?5:detail===2?9:7)
  const mesh=new T.Mesh(geometry,material(color))
  mesh.position.set(...center);mesh.scale.set(...radii);group.add(mesh)
  return mesh
}

// A narrow fleshy blade following the crown, with lobes that lean
// backwards. The lower edge stays inside the skull at both ends.
function combShape(head,r,c,cock,far){
  const n=cock?5:3
  const crest=hexColor(c.comb),root=hexColor(0x701220)
  addGrid(head,far?n*4:n*11,far?4:10,(u,v)=>{
    const x=-1.173+2.227*u,t=TAU*v
    const lobe=1-Math.abs(2*((n*u)%1)-1)
    const saw=.38+.548*(lobe**1.144)+.054*Math.sin(29*u)
    const swell=(cock?.224:.122)*Math.max(.017,Math.sin(Math.PI*u))**.486
    const floor=.514-.426*x*x
    const roof=.608+.423*Math.sin(Math.PI*u)+(cock?.989:.461)*saw
    const p=(1+Math.cos(t))*.5
    return [r*(x-.236*p*p*(1-u)),r*T.MathUtils.lerp(floor,roof,p),
      r*(.062*Math.sin(7*u)*p+swell*Math.sin(t)*(1.177-.446*p))]
  },(u,v)=>mix(root,crest,.741+.233*Math.cos(TAU*v)+.095*Math.sin(123*u-16*v)),far)
}

function addChickenComb(head,key,form,c,far=false) {
  combShape(head,form.headRadius,c,key==='rooster',far)
  const wattle=key==='rooster'?.029:.018
  for(const side of [-1,1]) {
    const r=form.headRadius,z=side*form.headWidth*.6,scale=wattle*form.L/r
    const length=key==='rooster'?2.276:1.453
    addLoft(head,[[r*.744,-r*.424,z,r*scale*.33,r*scale*.51],
      [r*.683,-r*.746,z*.974,r*scale*.733,r*scale*.445],
      [r*.593,-r*length*.77,z*.719,r*scale*.899,r*scale*.373],
      [r*.542,-r*length*.956,z*.688,r*scale*.62,r*scale*.227],
      [r*.534,-r*length,z*.686,r*scale*.163,r*scale*.103]],c.wattle,far,far?3:8)
    solidSphere(head,[-form.headRadius*.27,-form.headRadius*.12,side*form.headWidth*.9],
      [form.headRadius*.23,form.headRadius*.18,form.headRadius*.075],c.skin,far,0)
  }
}

function addTurkeyFace(head,form,c,far=false) {
  const L=form.L,r=form.headRadius
  // The loose snood crosses the front of the beak; caruncles bead down both cheeks and throat.
  addLoft(head,[[r*.43,r*.42,0,r*.16,r*.14],[r*.78,r*.3,0,r*.13,r*.115],
    [form.beakBaseX+.002*L,.006*L,0,r*.085,r*.075],[form.beakBaseX+.025*L,-.025*L,0,.001*L,.001*L]],
    c.wattle,far,far?5:8)
  solidSphere(head,[form.beakBaseX*.72,-r*.49,0],[r*.46,r*.39,r*.42],c.skin,far,0)
  const n=far?2:11
  for(const side of [-1,1]) for(let i=0;i<n;i++) {
    const u=i/(n-1),x=-r*.64+u*r*1.12,y=r*.28-r*.76*u
    const red=u<.56?c.wattle:c.skin
    solidSphere(head,[x,y,side*r*(.61+.03*Math.sin(i*2.7))],
      [r*(.09+.025*Math.sin(i*1.9)),r*.10,r*.075],red,far,0)
  }
}

function addGuineaFace(head,form,c,far=false) {
  const r=form.headRadius,L=form.L
  // Bare cobalt face, narrow red wattles, and the species' horn-like yellow helmet.
  solidSphere(head,[-r*.06,-r*.1,0],[r*.78,r*.78,r*.88],c.skin,far,1)
  addLoft(head,[[-r*.18,r*.42,0,r*.34,r*.32],[r*.02,r*.77,0,r*.29,r*.25],
    [r*.19,r*1.19,0,r*.18,r*.15],[r*.29,r*1.49,0,.002*L,.002*L]],c.helmet,far,far?5:9)
  for(const side of [-1,1]) {
    solidSphere(head,[r*.43,-r*.35,side*r*.72],[r*.26,r*.37,r*.24],c.wattle,far,0)
    solidSphere(head,[r*.13,-r*.12,side*r*.9],[r*.3,r*.31,r*.11],c.blue,far,0)
  }
}

function addTurkeyTail(tail,form,c,far=false) {
  const n=far?7:19,L=form.L
  // Curved overlapping rectrices share a low root under the tail coverts.
  // The alert pose fans them about that root, the flight pose trails them.
  for(let i=0;i<n;i++){
    const f=i/(n-1)*2-1,a=Math.abs(f),z=f*form.fan*L*.554
    const base=[.074*L,-.018*L,z*.144]
    const control=[-.127*L,(.122-.059*f*f)*L,.621*z]
    const tip=[-(.352-.201*f*f)*L,(.198-.161*f*f)*L,z]
    addFeather(tail,base,control,tip,(far?.088:.043)*L,
      (u,v)=>u>.984?c.band:u>.787?c.dark:u>.669?0x9a765c:
        Math.cos(41*u+.6*v)>.23?0x4e3e38:0x735547,
      far,{thickness:.0031*L,plane:[-.384,.924,0],detail:1,shaft:.093})
  }
  for(let i=0;i<(far?3:9);i++){
    const f=i/(far?2:8)*2-1
    addFeather(tail,[.061*L,.042*L,f*.04*L],[-.016*L,.141*L,f*.089*L],
      [-(.136-.03*f*f)*L,.146*L,f*.141*L],.054*L,c.body,far,
      {thickness:.006*L,plane:[0,1,0],detail:0,shaft:.067})
  }
}

function addChickenTail(tail,key,form,c,far=false) {
  const L=form.L,cock=key==='rooster',n=far?6:10,len=form.tail*L
  for(let i=0;i<n;i++) {
    const f=i/(n-1)*2-1,a=Math.abs(f),s=Math.sign(f)||1
    const base=[.127*L,.047*L,f*.061*L]
    const tip=[-len*(.866-.461*a),L*(cock?.194-.15*a:.229-.178*a),f*.112*L]
    const control=[-.036*L,(cock?.293:.181)*L,f*.102*L]
    const shade=cock?(i%2===0?0x152332:0x152c29):(i%2===0?c.wing:c.back)
    addFeather(tail,base,control,tip,L*(far?.078:.059),shade,
      far,{thickness:.006*L,plane:[.15,.608,s],detail:1,shaft:.057})
  }
  if(cock)for(const side of [-1,1]) for(let i=0;i<(far?2:5);i++){
    const u=i/(far?2:5),z=side*(.021+.075*u)*L
    const control=[-(.072+.063*u)*L,(.592-.429*u)*L,z*2.162]
    const tip=[-len*(1.237-.716*u),(-.097+.248*u-.089*Math.sin(11*u))*L,z*1.324]
    addFeather(tail,[.15*L,.036*L,z],control,tip,(.022+.004*u)*L,
      (a,b)=>mix(hexColor(0x0d1523),hexColor(i%2?0x215154:0x1b3946),
        (.799-.441*Math.abs(b))*(.513+.445*Math.sin(6.6*a+i))),
      far,{thickness:.0019*L,plane:[0,.37,side],detail:2,shaft:.032})
  }
}

function addGuineaTail(tail,form,c,far=false) {
  const n=far?5:9,L=form.L,len=form.tail*L,w=form.fan*L
  for(let i=0;i<n;i++) {
    const f=i/(n-1)*2-1
    addFeather(tail,[0,0,f*w*.11],[-len*.43,-.022*L,f*w*.28],[-len,-.04*L,f*w*.49],
      w/(far?7:18),c.tail,far,{thickness:.007*L,plane:[1,0,0],detail:0})
  }
}

function addWaterTail(tail,key,form,c,far=false) {
  const n=far?5:8,L=form.L,len=form.tail*L,w=form.fan*L
  for(let i=0;i<n;i++) {
    const f=i/(n-1)*2-1
    const curl=key==='domestic-duck'&&i>=n-2?.025*L:0
    addFeather(tail,[0,0,f*w*.12],[-len*.48,form.tailUp*L*.32+curl*.7,f*w*.32],
      [-len,form.tailUp*L+curl,f*w*.47],w/(far?7:19),c.tail,far,
      {thickness:.008*L,plane:[1,0,0],detail:0})
  }
}

function foldedWingTone(key,u,v,layer=0,index=0,across=0) {
  const c=colors[key],base=hexColor(key==='turkey'?c.wing:key==='guinea-fowl'?c.wing:c.back)
  if(key==='rooster') {
    if(v<.24)return mix(hexColor(c.neck),hexColor(c.back),.28+.18*layer)
    if(v>.77)return mix(hexColor(c.tail),hexColor(c.wing),.16+.1*layer)
    if(layer===1)return mix(hexColor(c.wing),hexColor(c.neck),.24)
    return mix(hexColor(c.back),hexColor(c.wing),.3+.11*layer)
  }
  if(key==='hen') {
    const edge=across>.67?.33:0
    const tan=mix(hexColor(c.light),hexColor(c.body),.27+.11*(layer%2))
    const deep=mix(hexColor(c.wing),hexColor(c.dark),.13+edge)
    return mix(tan,deep,v>.55?.72:.34)
  }
  if(key==='turkey') {
    const bronze=mix(hexColor(c.bronze),hexColor(c.body),.25+.12*(index%2))
    return mix(base,bronze,.26+.1*Math.sin(index*2.3+layer))
  }
  if(key==='guinea-fowl')return mix(base,hexColor(c.light),across>.83?.4:.035)
  if(key==='domestic-duck'||key==='domestic-goose')
    return mix(hexColor(c.wing),hexColor(c.light),.28+.1*(layer%2))
  if(key==='chick')return mix(hexColor(c.wing),hexColor(c.light),.26+.1*(index%2))
  return base
}
function capturedWingLight(key) { return colors[key].light }

function addFoldedWing(mantle,key,form,side,far=false) {
  const L=form.L,tip=key==='rooster' ? .78 : key==='hen' ? .8 : key==='chick' ? .62 :
    key==='turkey' ? .78 : key==='guinea-fowl' ? .76 : .84
  const fold=(u,v,depth=0)=>{
    const radius=Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(u,.74))),.63)*(1-.18*u)
    const x=.56-(.56+tip)*u+(.56-v)*.23*Math.sin(Math.PI*u)
    const y=.49-.88*u+(.5-v)*1.2*radius
    return bodySurface(form,key,x,y,side,L*(.004+depth))
  }
  const baseTone=(u,v)=>foldedWingTone(key,u,v)
  addGrid(mantle,far?12:32,far?6:16,(u,v)=>fold(u,v),baseTone,far)
  if(far)return
  const layers=[[6,.285,.998,.145],[7,.145,.711,.154],[9,.046,.484,.15],[9,.018,.299,.137]]
  for(let layer=0;layer<layers.length;layer++) {
    const [count,start,stop,width]=layers[layer]
    for(let i=0;i<count;i++) {
      const n=(i+.46)/count,seed=3.37*i+6.858*layer
      const from=start+.081*(1-n)+.014*Math.sin(seed)
      const taper=key==='rooster'?.12*n*n:key==='hen'?.1*n*n:.13*n*n
      const to=Math.min(1,stop-taper+.017*Math.cos(seed*.863))
      const dir=.1+.051*Math.cos(Math.PI*n)
      addGrid(mantle,8,5,(a,b)=>{
        const cross=2*b-1
        const reach=.975-.113*(cross-.13)**2*a**5+.019*Math.cos(seed)
        const u=sat(T.MathUtils.lerp(from,to,a*reach))
        const v=sat(.056+.814*n+dir*(a-.764)+.029*Math.sin(Math.PI*a+seed*.14)+
          cross*width*(1-.84*a**9)*Math.min(1,.512+1.7*a)*.627)
        const arch=Math.sin(Math.PI*a)
        return fold(u,v,.002+.0048*layer+.0031*n+.0032*arch+.0013*b)
      },(a,b)=>{
        const feather=foldedWingTone(key,a,b,layer,i,b)
        const spine=Math.abs(b-.5)<.055
        return spine?mix(hexColor(feather),hexColor(capturedWingLight(key)),.06):feather
      },false)
    }
  }
}

function legAndFoot(feet,key,form,c,far=false) {
  const L=form.L,leg=form.leg*L,web=key==='domestic-duck'||key==='domestic-goose'
  const rad=(key==='turkey'?.014:key==='guinea-fowl'?.013:key==='chick'?.015:.012)*L
  const skin=c.leg
  const scaly=(u,v)=>u<.27||Math.sin(u*48)>0.88?mix(hexColor(skin),hexColor(c.dark),.19):skin
  addLoft(feet,[[0,0,0,rad*2.7,rad*1.671],[-.026*L,-leg*.251,0,rad*1.5,rad],
    [-.037*L,-leg*.382,0,rad*1.09,rad],[-.03*L,-leg*.451,0,rad*.923,rad*.9],
    [.013*L,-leg*.77,0,rad*.68,rad*.63],[.038*L,-leg*.86,0,rad*.79,rad*.78]],scaly,far,far?5:8)
  for(let i=0;i<3;i++) {
    const spread=(i-1)*.43,baseX=.034*L,tipX=web?.13*L:.11*L
    const z0=spread*rad*.55,z1=spread*(web?L*.086:L*.048)
    addLoft(feet,[[baseX,-leg*.86,z0,rad*.56,rad*.45],
      [tipX*.4,-leg*.91,z1*.63,rad*.4,rad*.35],[tipX*.82,-leg*.92,z1,rad*.27,rad*.24],
      [tipX,-leg*.915,z1,rad*.07,rad*.08]],skin,far,far?5:7)
    if(!web&&i!==1) {
      addLoft(feet,[[tipX*.82,-leg*.92,z1,rad*.12,rad*.11],
        [tipX*.98,-leg*.928,z1*1.08,rad*.07,rad*.07],[tipX*1.06,-leg*.91,z1*1.12,.0005*L,.0005*L]],
        c.dark,far,far?4:6)
    }
  }
  if(web) {
    const pos=[],rgb=[],idx=[],y=-leg*.91,w=L*.09,x=.04*L
    const rows=far?3:8,cols=far?3:9,col=new T.Color(c.web)
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++) {
      const u=i/rows,v=j/cols
      const z=(2*v-1)*w*u
      const xx=x+u*.09*L
      pos.push(xx,y-.003*L*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),z)
      rgb.push(col.r,col.g,col.b)
      if(i===rows||j===cols)continue
      const a=i*(cols+1)+j,b=a+cols+1
      idx.push(a,b,a+1,a+1,b,b+1)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geometry.setIndex(idx);geometry.computeVertexNormals()
    feet.add(new T.Mesh(geometry,matVertex))
  }
  if(key==='rooster'||key==='turkey') {
    addLoft(feet,[[-.006*L,-leg*.44,rad*.7,rad*.42,rad*.4],
      [-.052*L,-leg*.39,rad*1.1,rad*.31,rad*.35],[-.083*L,-leg*.35,rad*1.5,.0006*L,.0006*L]],
      c.leg,far,far?4:7)
  }
  return -leg*.93
}

function bodyTone(key,c) {
  return (x,y,z,u=0,v=0)=>{
    let a=c.body,b=c.back
    if(key==='rooster') {
      if(y>.44)a=c.back
      else if(x>.2&&y>-.12)a=c.breast
      else if(y<-.39)a=c.dark
      const row=Math.floor(v*10),cell=(u*16+(row%2)*.5)%1
      let tone=mix(hexColor(a),hexColor(c.light),.025+.025*Math.sin(21*x+14*z)*Math.sin(17*y-7*z))
      const half=.32*Math.pow(Math.max(0,Math.sin(Math.PI*cell)),.62),edge=Math.abs(v*10-row-.5)-half
      if(edge<0)tone.lerp(hexColor(c.light),.025)
      if(Math.abs(edge)<.055)tone.lerp(hexColor(c.dark),.045)
      return tone
    }
    if(key==='hen') {
      if(y>.52)a=c.back
      else if(x>.1&&y<-.22)a=c.breast
      const around=v*12,row=Math.floor(around),aroundCell=around-row
      const axial=u*21+(row%2)*.5,cell=axial-Math.floor(axial)
      const half=.31*Math.pow(Math.max(0,Math.sin(Math.PI*cell)),.62)
      const edge=Math.abs(aroundCell-.5)-half
      let tone=hexColor(a)
      if(edge<0)tone.lerp(hexColor(c.light),.1+.05*Math.sin(Math.PI*cell))
      if(Math.abs(edge)<.075)tone.lerp(hexColor(c.dark),.13)
      return tone
    }
    if(key==='chick') {
      const down=Math.sin(19*x+9*Math.sin(7*Math.atan2(z,y)))*Math.cos(17*y-5*x)
      return mix(hexColor(c.body),hexColor(c.light),.13+.12*Math.max(0,down))
    }
    if(key==='turkey') {
      const bar=Math.sin(27*x+8*Math.sin(13*y)+10*z)*Math.cos(17*y-3*x)
      return mix(hexColor(c.body),hexColor(c.bronze),.07+.12*Math.max(0,bar))
    }
    if(key==='guinea-fowl') {
      const around=v*10,row=Math.floor(around),aroundCell=around-row
      const axial=u*14+(row%2)*.5,cell=axial-Math.floor(axial)
      const dx=Math.abs(cell-.5)/.16,dy=Math.abs(aroundCell-.5)/.085,d=dx*dx+dy*dy
      let tone=mix(hexColor(c.body),hexColor(c.back),.08+.05*Math.sin(19*x+9*y+7*z))
      if(d<1)tone.lerp(hexColor(c.light),.78*(1-.18*d))
      else if(d<1.13)tone.lerp(hexColor(c.dark),.14)
      return tone
    }
    if(key==='domestic-duck'||key==='domestic-goose') {
      const shade=y<-.15?.045:.012
      return mix(hexColor(c.body),hexColor(c.dark),shade)
    }
    return c.body
  }
}

const profileKey=key=>key==='chick'?'chick':key==='turkey'?'turkey':key==='guinea-fowl'?'guinea':
  key==='domestic-duck'||key==='domestic-goose'?'water':'chicken'
function profileCubic(a,b,c,d,t) {
  return b+0.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
function bodySection(key,u) {
  const rows=bodyProfiles[profileKey(key)],step=sat(u)*(rows.length-1)
  const i=Math.min(rows.length-2,Math.floor(step)),t=step-i
  return rows[0].map((_,j)=>profileCubic(rows[Math.max(0,i-1)][j],rows[i][j],rows[i+1][j],
    rows[Math.min(rows.length-1,i+2)][j],t))
}
function bodySectionAtX(key,x) {
  const rows=bodyProfiles[profileKey(key)]
  let i=0
  while(i<rows.length-2&&x>rows[i+1][0])i++
  const t=sat((x-rows[i][0])/(rows[i+1][0]-rows[i][0]))
  const values=rows[0].map((_,j)=>profileCubic(rows[Math.max(0,i-1)][j],rows[i][j],rows[i+1][j],
    rows[Math.min(rows.length-1,i+2)][j],t))
  values[0]=x
  return values
}
function bodySurface(form,key,x,y,side,offset=0) {
  const [,top,bottom,width]=bodySectionAtX(key,x)
  const yn=T.MathUtils.clamp(y,bottom+.0001,top-.0001)
  const around=2*T.MathUtils.clamp((yn-bottom)/(top-bottom),0,1)-1
  const z=width*Math.sqrt(Math.max(.004,1-around*around))
  return [x*form.ax,yn*form.ay,side*(z*form.az+offset)]
}
function addPoultryBody(body,key,form,c,far=false) {
  const rows=far?(key==='guinea-fowl'?22:14):(key==='guinea-fowl'?83:56)
  const cols=far?(key==='guinea-fowl'?14:10):(key==='guinea-fowl'?52:38)
  const positions=[],colours=[],indices=[],color=new T.Color()
  const tone=bodyTone(key,c)
  for(let i=0;i<=rows;i++) {
    const [x,top,bottom,width]=bodySection(key,i/rows)
    for(let j=0;j<=cols;j++) {
      const u=i/rows,v=j/cols
      const angle=TAU*j/cols,around=Math.cos(angle),side=Math.sin(angle)
      const y=bottom+(top-bottom)*(.5+.5*around),z=width*side
      positions.push(x*form.ax,y*form.ay,z*form.az)
      color.set(tone(x,y,z,u,v))
      const grain=far?1:0.984+.014*Math.sin(91*x+49*y)*Math.sin(73*z-29*y)
      colours.push(color.r*grain,color.g*grain,color.b*grain)
      if(i===rows||j===cols)continue
      const a=i*(cols+1)+j,b=a+cols+1
      indices.push(a,a+1,b,a+1,b+1,b)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  body.add(new T.Mesh(geometry,matVertex))
}

function addNeck(neck,key,form,c,far=false) {
  const L=form.L,headX=form.headX*L,headY=form.headY*L,baseX=form.neckX*L,baseY=form.neckY*L
  const deltaX=headX-baseX,deltaY=headY-baseY
  const cock=key==='rooster',hen=key==='hen',tom=key==='turkey'
  const fowl=cock||hen,duck=key==='domestic-duck',goose=key==='domestic-goose'
  const steps=far?6:16,path=[]
  const width=tom?.048:goose?.063:duck?.073:key==='guinea-fowl'?.064:fowl?.091:.109
  for(let i=0;i<=steps;i++) {
    const u=i/steps,x=deltaX*u,y=deltaY*u
    const r=width*L
    const root=fowl?1.591:tom?2.891:goose||duck?1.961:1.342
    const throat=goose?.644:cock?.473:hen?.517:tom?.674:.829
    const taper=throat+(root-throat)*(1-u)**(tom?3.77:goose?3.21:1.828)
    const curve=goose?.039*L*Math.sin(Math.PI*u)+.023*L*Math.sin(TAU*u):
      tom?-.044*L*Math.sin(Math.PI*u):-.033*L*Math.sin(Math.PI*u)
    const seat=1-.791*(1-sat(u*5.4))**2
    path.push([curve+x-.438*form.headRadius*u*u,y,0,r*taper*seat,r*taper*.936*seat])
  }
  let tone=(u,v)=>c.neck
  if(fowl) tone=(u,v)=>mix(hexColor(u<.23?c.body:c.back),hexColor(c.neck),
    (.732+.217*Math.sin(39*v+4*u))*sat(u*4.782)*(1-.796*sat((u-.621)*2.87)))
  if(tom) tone=(u,v)=>mix(hexColor(u<.216?c.body:c.skin),hexColor(0x879db1),sat((u-.527)/.361)*(.699+.199*Math.sin(48*v+u*3)))
  if(key==='guinea-fowl')tone=(u,v)=>mix(hexColor(c.neck),hexColor(c.skin),sat((u-.18)/.42))
  if(duck||goose)tone=(u,v)=>mix(hexColor(c.neck),hexColor(c.head),sat((u-.62)/.33))
  addLoft(neck,path,tone,far,far?7:18)
  if(fowl&&!far){
    // Long tapered hackles follow the collar into the back.
    const n=cock?30:26
    for(let i=0;i<n;i++) {
      const t=TAU*i/n,side=Math.sin(t),a=Math.cos(t)
      const point=(j,extra)=>{
        const [x,y,,r,w]=path[j]
        return [x-r*a*(.949+extra),y+.492*r*a,w*side*(1.041+extra)]
      }
      const bottom=3
      const end=point(bottom,.014)
      end[0]-=L*(.062+.048*a+.016*Math.sin(i*7.9));end[1]-=L*(.047+.017*Math.cos(i*5.61))
      addFeather(neck,point(12,-.029),point(8,.061),end,L*(cock?.023:.024),
        (u,q)=>mix(hexColor(c.back),hexColor(c.neck),.718-.55*u-.366*q*q+.109*Math.sin(i*6.53)),false,
        {thickness:L*.0019,plane:[-a,.418*a,side],detail:0,shaft:.095})
    }
  }
}

function addTurkeyExtras(head,form,c,far=false) {
  const r=form.headRadius
  // The snood drapes over one cheek and the upper mandible.
  addLoft(head,[[r*.483,r*.682,r*.11,r*.185,r*.154],
    [r*1.018,r*.47,r*.225,r*.184,r*.167],
    [r*1.297,r*.083,r*.436,r*.153,r*.152],
    [r*1.343,-r*.73,r*.497,r*.186,r*.151],
    [r*1.26,-r*1.447,r*.442,r*.138,r*.116],
    [r*1.28,-r*1.514,r*.435,r*.037,r*.035]],c.wattle,far,far?4:9)
}

export function buildPoultry(key,far=false) {
  if(!poultryKeys.includes(key)) throw new RangeError('Unsupported poultry species: '+key)
  const entry=animalSpecies[key]
  if(!entry) throw new RangeError('Missing poultry catalog entry: '+key)
  const L=entry.length,S=entry.span,spec=forms[key],c=colors[key]
  const form={...spec,L,S,ax:spec.ax*L,ay:spec.ay*L,az:spec.az*L,
    headRadius:spec.head*L,headX:spec.headX,headY:spec.headY,
    neckX:spec.neckX,neckY:spec.neckY,bill:spec.bill,tail:spec.tail,tailUp:spec.tailUp,
    leg:spec.leg,wing:spec.wing,fan:spec.fan,
    beakBaseX:spec.head*L*(key==='chick'?.84:.61),beakY:-spec.head*L*.08,
    headWidth:spec.head*L*.83}
  const root=new T.Group(),joints=new Map()
  const joint=(name,pivot=[0,0,0],copies=1)=>{
    const group=new T.Group();group.name=name;group.position.set(...pivot);group.userData.copies=copies
    root.add(group);joints.set(name,group);return group
  }
  const body=joint('body'),headCenter=[form.headX*L,form.headY*L,0]
  const head=joint('head',headCenter),neckBase=[form.neckX*L,form.neckY*L,0]
  const neck=joint('neck',neckBase),tailPos=[-.935*form.ax,(key==='rooster'||key==='hen'?.277:key==='turkey'?.221:-.12)*form.ay,0]
  const tail=joint('tail',tailPos),mantle=joint('mantle')
  joint('armL');joint('handL');joint('armR');joint('handR')
  const hip=[form.hipX*L,form.hipY*L,0],feet=joint('feet',hip,2)

  addPoultryBody(body,key,form,c,far)
  addNeck(neck,key,form,c,far)
  const beakTip=poultryHead(head,key,form,c,far)

  if(key==='rooster'||key==='hen') addChickenComb(head,key,form,c,far)
  if(key==='turkey') { addTurkeyFace(head,form,c,far);addTurkeyExtras(head,form,c,far) }
  if(key==='guinea-fowl') addGuineaFace(head,form,c,far)

  poultryWings(joints,key,form,c,far)
  for(const side of [-1,1]) addFoldedWing(mantle,key,form,side,far)
  if(key==='rooster'||key==='hen') addChickenTail(tail,key,form,c,far)
  else if(key==='turkey') addTurkeyTail(tail,form,c,far)
  else if(key==='guinea-fowl') addGuineaTail(tail,form,c,far)
  else addWaterTail(tail,key,form,c,far)
  legAndFoot(feet,key,form,c,far)
  let foot=new T.Box3().setFromObject(feet).min.y
  if(far) {
    const nearFeet=new T.Group()
    nearFeet.position.set(...hip)
    legAndFoot(nearFeet,key,form,c,false)
    foot=Math.min(foot,new T.Box3().setFromObject(nearFeet).min.y)
  }
  const front=headCenter[0]+beakTip[0]+form.headRadius*.42
  const rear=tailPos[0]-form.tail*L
  const top=Math.max(form.ay,headCenter[1]+form.headRadius*(key==='guinea-fowl'?2.9:key==='rooster'?1.9:key==='turkey'?1.65:1.55))
  const anchors={
    head:headCenter,neck:neckBase,beak:[headCenter[0]+beakTip[0],headCenter[1]+beakTip[1],beakTip[2]],
    tail:tailPos,feet:hip,stand:[hip[0],foot,0],width:[form.az,form.ay,form.ax],
  }
  if(key==='domestic-duck'||key==='domestic-goose') anchors.webbed=[1]
  const fit=Math.max(front-rear,top-foot)
  return {root,span:S,fit,foot,focus:[(front+rear)*.5,(top+foot)*.5,0],anchors}
}
