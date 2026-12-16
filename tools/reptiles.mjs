import * as T from 'three'
import {weightedGeometry} from './skin-field.mjs'
import {grid,metres,oval,profile,rgb,sweep,ease,mix,sat,tau} from './sculpt.mjs'

const {sin,cos,abs,min,max,sqrt,floor,hypot}=Math
// Profiles run from tail to snout. Each station gives its x, centre
// height, vertical and lateral radii in millimetres. Sharper changes in
// section around the jaw, nape and hind limbs are intentional.
const forms={
  'sand-lizard':{
    foot:-11.6,shoulder:65,hips:9,neck:74,eye:[93.27,8.49,2.447],ear:[81.32,4.24],
    pigments:[0x835530,0x679236,0xc3ce79,0x2d251c,0xeddfb7,0xb67c2e],
    path:[[-104,-11.18,.06,.07],[-98,-10.98,.52,.56],[-79,-10.46,.98,1.08],[-58,-9.6,1.79,1.92],
      [-38,-8.23,2.71,2.84],[-17,-5.27,4.2,4.37],[-2,-2.36,5.61,6.12],[8,-.81,6.72,7.77],
      [15,-.38,7.28,8.62],[26,-.38,8.48,10.22],[39,-.56,8.74,10.98],[52,-.18,7.86,9.23],
      [63,.65,6.68,7.93],[71,1.36,5.94,6.96],[76,2.17,5.67,6.49],[81,3.54,6.8,8.81],
      [86,4.98,7.42,9.12],[90,5.66,6.97,7.86],[94,5.71,6.04,6.97],[98,5.45,4.71,5.53],
      [101,5.29,3.42,4.01],[103,5.43,2.3,2.86],[103.86,5.65,1.13,1.85],[104.2,5.78,.05,.05]]
  },
  'wall-lizard':{
    foot:-8.5,shoulder:60,hips:19,neck:67,eye:[82.57,6.73,2.21],ear:[72.09,3.58],
    pigments:[0x927547,0x775935,0xc6bf93,0x231e14,0xe3cc97,0xe3ad62],
    path:[[-93,-8.28,.05,.06],[-85,-7.91,.54,.6],[-66,-7.6,.89,.97],[-46,-7.13,1.35,1.55],
      [-25,-6.33,1.99,2.28],[-4,-4.75,2.93,3.02],[11,-1.47,4.78,4.83],[19,-.52,5.35,6.61],
      [28,-.45,5.7,7.78],[39,-.66,6.19,7.99],[51,-.22,5.4,6.67],[59,.28,4.58,5.56],
      [66,1.38,4.09,4.71],[70,2.64,4.3,5.86],[74,3.18,5.14,6.94],[79,4.01,5.54,6.34],
      [83,4.24,4.78,5.16],[87,4.13,3.24,3.91],[90,4.14,2.12,3.01],[92,4.27,1.34,2.17],[93,4.45,.03,.05]]
  },
  'slow-worm':{
    foot:-6.9,neck:140,eye:[151.2,2.24,1.18],
    pigments:[0xa88258,0x754836,0x987651,0x31251b,0xc8aa75,0x966226],
    path:[[-157,-6.38,.1,.1],[-153,-6.01,.8,.82],[-140,-4.8,2.12,2.21],[-111,-3.18,3.68,3.87],
      [-82,-1.37,5.46,5.82],[-47,-.6,6.28,6.63],[8,-.2,6.68,7.04],[60,-.1,6.81,7.29],
      [104,-.87,6.04,6.28],[128,-1.81,5.12,5.51],[139,-1.87,4.97,5.36],
      [145,-.97,4.84,5.32],[150,.13,4.27,4.94],[154,.52,3.02,3.61],
      [156,.68,2.01,2.25],[157.35,.61,.09,.16]]
  },
  'grass-snake':{
    foot:-11.8,neck:364,eye:[384.3,6.31,2.65],
    pigments:[0x556856,0x69785f,0xdbd6b7,0x151d1a,0xffdb72,0xd3a051],
    path:[[-395,-11.38,.13,.14],[-384,-10.96,.81,.94],[-345,-9.61,2.12,2.24],[-306,-7.78,4.1,4.28],
      [-276,-5.08,6.78,7.27],[-245,-4.25,7.49,8.55],[-195,-1.7,10.08,10.77],[-115,-.48,11.31,12.57],
      [-40,0,11.83,13.07],[45,0,11.78,13.24],[150,-.41,11.39,12.57],[236,-1.82,10.01,11.26],
      [298,-3.18,8.64,9.47],[343,-3.69,8.09,8.62],[357,-3.22,7.53,7.98],[364,-1.73,6.95,8.44],
      [370,.28,7.54,10.95],[377,1.33,8.24,11.86],[383,1.98,7.65,10.27],[388,2.21,6.36,8.36],
      [392.89,2.04,4.05,5.61],[394.3,2.02,2.34,4],[395,2.05,.07,.07]]
  },
  'smooth-snake':{
    foot:-9.67,neck:257,eye:[273.55,4.32,2.24],
    pigments:[0xa18464,0x886f59,0xba8768,0x37201c,0xd1ad7b,0xad6c27],
    path:[[-282,-9.41,.2,.26],[-256,-8.04,1.66,1.73],[-229,-6.39,3.27,3.73],
      [-193,-3.36,6.29,6.61],[-144,-1.04,8.64,9.33],[-74,-.08,9.61,10.39],
      [0,-.08,9.6,10.42],[76,-.21,9.42,10.16],[157,-1.32,8.39,8.91],[216,-2.67,7.05,7.86],
      [245,-3.04,6.62,7.47],[255,-2.09,6.51,7.22],[262,-.11,6.71,8.53],
      [269,1.04,6.18,8.48],[275,1.13,5.34,6.76],[279,1.06,3.73,4.72],[281.2,1.08,2.12,3.31],
      [282.32,1.19,.07,.06]]
  },
  adder:{
    foot:-13.43,neck:266,eye:[289.57,6.58,2.61],
    pigments:[0x89887f,0x877b72,0x665c55,0x242122,0xc1beb1,0xc5421b],
    path:[[-300,-13,.06,.08],[-281,-11.72,1.77,1.81],[-260,-9.9,3.47,3.81],
      [-241,-6.16,7.4,7.89],[-218,-3.52,9.97,11.08],[-175,-1.66,11.77,13.41],
      [-93,-.33,13.14,14.61],[0,.03,13.48,15.26],[98,-.28,13.14,14.73],[171,-1.67,11.8,13.17],
      [221,-3.62,9.91,11.67],[248,-4.81,8.59,9.44],[262,-4.38,7.91,8.13],
      [269,-2.02,8.33,10.87],[276,1.62,9.13,13.83],[281,2.79,9.18,13.69],[287,3.11,8.38,11.56],
      [293,2.94,7.15,8.88],[297,3.21,5.82,6.57],[299.1,3.13,3.21,4.46],[300,3.26,.05,.1]]
  }
}

function section({path},x) {
  let lo=0,hi=1
  for(let i=0;i<17;i++) {
    const u=(lo+hi)/2
    if(profile(path,u)[0]<x)lo=u
    else hi=u
  }
  return profile(path,(lo+hi)/2)
}

function wrap(spec,x,y) {
  const [,cy,ry,rz]=section(spec,x)
  return rz*sqrt(max(.001,1-((y-cy)/ry)**2))
}

function spineBlend(g,x,out,weights) {
  const {rear,span,spine,neck}=g
  if(x>=neck) {
    out.push(spine-1,0,0,0);weights.push(255,0,0,0)
    return
  }
  const i=sat((x-rear)/span)*(spine-1)
  const k=min(floor(i),spine-2)
  const w=Math.round(255*(i-k))
  out.push(k,k+1,0,0);weights.push(255-w,w,0,0)
}

const cycle=x=>x-floor(x+.5)
const band=(x,w,f)=>ease(w+f,w-f,abs(x))
const tri=x=>4*abs(cycle(x))-1
function marks(g,x,a,b) {
  const {key,palette:[back,side,belly,dark,pale],front,neck,span,lizard,eye,slow}=g
  const head=ease(neck-2,neck+4,x)
  const {tint:c}=g
  const k=sin(x*1.12+b*31.09)+.53*cos(x*.72+a*18.77)
  const fuzz=.026*k
  const flank=ease(.779,.31,a)
  const v=(front-x)/(front-neck)
  const cheek=band(a-.329,.189,.119)
  c.copy(back).lerp(side,flank)
  if(lizard) {
    const green=key==='sand-lizard',u=x/(green?8.21:6.62)
    const rump=ease(g.hips-17,g.hips+5,x)
    const stripe=abs(b)+fuzz+.025*sin(x*.93)
    c.lerp(back,(1-rump)*.87)
    if(green) {
      // Paired pale lines, chestnut dorsal blotches and cream-centred
      // ocelli along the green flanks of the adult male.
      const spot=ease(.54,.22,hypot(cycle(u*.88+.064*sin(3*u)),(stripe-.223)*2.02))
      c.lerp(dark,spot*ease(.62,.85,a)*.91)
      c.lerp(pale,.91*band(stripe-.541,.074,.042)*ease(.31,.583,a))
      c.lerp(pale,.46*band(stripe,.077,.032)*ease(.748,.94,a))
      const q=cycle(u+.05*sin(18.71*floor(u+.5)))
      const r=hypot(q*2.83,(a-.299-.087*sin(floor(u+.5)*7.91))*3.46)
      c.lerp(dark,ease(.94,.56,r)).lerp(pale,ease(.48,.174,r))
      c.lerp(dark,.71*ease(.287,.112,hypot(cycle(u*1.17+.28),a+.23+fuzz)))
    } else {
      const row=sin(5.77*u+6.78*b+1.93*sin(11*a)+fuzz)
      const net=abs(sin(3.21*u+7*b)+sin(7.43*u-11.71*b+sin(28*a)))
      c.lerp(dark,.91*ease(1.05,.34,net))
      c.lerp(dark,.83*band(a-.187,.227,.098))
      c.lerp(pale,.92*band(a-.529+.038*row,.065,.037))
      c.lerp(pale,.89*band(a+.193+.047*row,.089,.056))
      if(a<0)c.lerp(g.blue,rump*ease(.39,.17,hypot(cycle(u*.71),a+.397)))
    }
    c.lerp(back,head*.918)
    if(green)c.lerp(side,.63*flank*head)
    c.lerp(pale,head*band(a-.554,.061,.041)*.61)
    c.lerp(dark,head*band(a-.212,.132,.107)*.73*ease(eye[0]+3,eye[0]-1,x))
  } else if(slow) {
    c.lerp(dark,.77*band(a+.111+fuzz,.29,.118))
    c.lerp(dark,.819*band(b,.074,.054)*ease(.73,.97,a))
    c.lerp(pale,.71*band(a-.325,.125,.061))
  } else if(key==='adder') {
    // Scale the continuous dark zigzag by body girth. Its broken lateral
    // spots and forked crown remain recognisable from ground level.
    const u=(neck-x)/30.42,zig=.428*tri(u)
    const over=ease(.12,.48,a)
    c.lerp(pale,.43*band(b-zig,.462,.072)*over)
    c.lerp(dark,.992*band(b-zig+fuzz,.338,.055)*over)
    c.lerp(dark,ease(.44,.16,hypot(cycle(u+(b>0?.5:0))*1.36,a-.029))*ease(.58,.14,a))
    if(head) {
      c.lerp(back,head)
      c.lerp(dark,head*band(abs(b)-abs(v-.537)*1.727,.18,.084)*ease(.26,.64,a))
      c.lerp(dark,head*band(a-.126+.324*(v-.5),.221,.067)*ease(.14,.37,v))
    }
  } else if(key==='grass-snake') {
    const q=(x+.74*sin(.213*x))/31.92
    const bars=band(cycle(q+.147*a),.067,.056)*band(a-.03,.336,.143)
    const check=ease(.116,.059,hypot(cycle(q*1.41),.57*(abs(b)-.445)))*ease(.45,.86,a)
    c.lerp(dark,max(bars,check)*.967*(1-head))
    c.lerp(back,head*.81)
    const crescent=x-neck+.42-6.46*abs(b)+.93*sin(b*14.64)
    const collar=band(a-.37,.518,.145)
    c.lerp(dark,.977*band(crescent+6.16,7.44,1.28)*collar)
    c.lerp(pale,.998*band(crescent,4.87,1.13)*collar)
  } else {
    const u=x/23.61
    const pairs=ease(.39,.143,hypot(cycle(u+.104*b),abs(b)-.398))
    const row=ease(.364,.133,hypot(cycle(u+.47),a-.109))
    c.lerp(dark,.862*(1-head)*max(pairs*ease(.35,.76,a),row))
    c.lerp(dark,head*band(a-.24,.132,.078))
    c.lerp(dark,.908*ease(.87,.41,hypot(v-.882,b*.89))*ease(.22,.69,a))
  }
  const labial=head*ease(.069,-.259,a)
  c.lerp(belly,ease(-.336,-.74,a)).lerp(g.ivory,.878*labial)
  if(head&&!slow)c.lerp(dark,band(cycle(8.67*v+.357*a),.089,.057)*labial*.749)
  return c
}

function trunk(g) {
  const {root,far,lizard,slow,path,front,neck,rear,span,spine}=g
  const rows=far?(lizard?39:62):lizard?167:slow?222:268
  const cols=far?(lizard?9:12):lizard?48:52
  const start=(neck-rear)/span
  // Use a denser grid around the cheek but keep scale rows regular over
  // the rest of the back. The two sides share one smooth belly seam.
  const stations=Array.from({length:rows+1},(_,i)=>{
    const u=i/rows,limit=lizard?.818:.89
    const t=u<limit?start*u/limit:start+(1-start)*(u-limit)/(1-limit)
    return section(g,mix(rear,front,t))
  })
  const mat=grid(root,rows,cols,(u,v,put)=>{
    const [x,y,ry,rz]=stations[Math.round(rows*u)],a=cos(tau*v),b=sin(tau*v)
    const head=ease(neck-2,neck+2,x)
    const colour=marks(g,x,a,b)
    const diamond=cos(tau*v*18)*cos(x*(lizard?3.77:1.591))
    const edge=sin(a*23.87+x*.714+2.286*cos(b*15.61-x*.251))
    const grain=(1-.614*head)*(.42*diamond+.58*edge)
    const relief=far?0:min(ry,rz)*.016*grain*ease(-.79,-.56,a)
    const belly= a<-.6?-.6+(a+.6)*(.931+.069*head):a
    const z=b*(rz+relief)
    const gain=far?1:1+.193*grain+.049*sin(91.23*x+cos(23.93*a))
    put(x,y+ry*belly+a*relief,z,colour,gain)
  })
  mat.mesh.userData.bind=(p,i,out,w)=>{
    if(p.x>neck+1.61&&p.y<g.mouth(p.x)-.09) {
      const a=Math.round(255*ease(neck+1.61,neck+6,p.x))
      out.push(spine,spine-1,0,0);w.push(a,255-a,0,0)
    } else spineBlend(g,p.x,out,w)
  }
}

function face(g,s) {
  const {root,far,key,lizard,slow,palette:[back,side,,dark,,iris],eye:[x,y,r],neck,front,spine}=g
  const head=new T.Group(),lid=new T.Group(),pivot=new T.Vector3(x,y,s*wrap(g,x,y))
  head.userData.bone=spine-1
  root.add(head);root.add(lid)
  const tangent=(xx,yy)=>{
    const d=.24*r
    return new T.Vector3(wrap(g,xx-d,yy)-wrap(g,xx+d,yy),
      wrap(g,xx,yy-d)-wrap(g,xx,yy+d),2*d*s).normalize()
  }
  const n=tangent(x,y)
  pivot.addScaledVector(n,-r*.17)
  head.position.copy(pivot)
  head.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n)
  lid.position.copy(pivot);lid.quaternion.copy(head.quaternion)
  lid.userData.bone=(lizard||slow)?spine+(s<0?2:3):spine-1
  const lens=(obj,xx,yy,zz,dx,dy,dz,hue,lod)=>
    oval(obj,[s*r*xx,r*yy,r*zz],[r*dx,r*dy,r*dz],hue,far?5:lod)
  const adder=key==='adder'
  if(!far)lens(head,-.05,-.03,-.08,1.321,1.249,.577,g.palette[0],14)
  lens(lid,0,0,.079,1.08,1.009,.533,dark,15)
  lens(lid,0,.01,.234,.942,.843,.498,iris,15)
  if(!far)lens(lid,.043,-.021,.312,adder?.699:.757,.719,.452,adder?0xf27c24:0xd9b75d,13)
  lens(lid,.077,.009,.591,adder?.191:.581,adder?.775:.587,.282,0x0b0908,15)
  if(!far) {
    lens(lid,.326,.288,.802,.145,.116,.067,0xfef5d0,8)
    lens(lid,-.129,-.291,.824,.061,.071,.044,0xb7d3de,6)
    // An upper orbital ridge. Snakes have a clear spectacle rather than a
    // mobile eyelid. Only lizards and the slow worm blink in the sampler.
    const ridge=[[-1.3,0,.25,.031],[-.7,.74,.53,.215],[0,.91,.517,.246],
      [.65,.772,.473,.231],[1.39,0,.16,.03]].map(t=>t.map((v,i)=>v*r*(i===0?s:1)))
    sweep(head,ridge,11,6,key==='sand-lizard'?0xa08c45:back)
  }
  const group=new T.Group()
  group.userData.bone=spine-1;root.add(group)
  const surface=(x,y)=>[x,y,s*wrap(g,x,y)]
  const line=(begin,end,yAt,radius,hue,bias=0)=>{
    const points=[]
    for(let i=0;i<15;i++) {
      const t=i/14,xx=mix(begin,end,t),yy=yAt(xx)+bias
      points.push([...surface(xx,yy),radius*(.29+.79*sin(t*Math.PI)**.49)])
    }
    sweep(group,points,far?6:23,far?3:5,hue)
  }
  line(neck+1.18,front-.14,g.mouth,r*.114,0x39211b)
  if(!far) {
    line(neck+2.3,front-.32,g.mouth,r*.123,g.ivory,-.164*r)
    const dot=(xx,yy,rr,hue,ang)=>{
      const hole=new T.Group();hole.userData.bone=spine-1
      hole.position.fromArray(surface(xx,yy))
      hole.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),tangent(xx,yy));root.add(hole)
      oval(hole,[0,0,0],[rr*.93,rr*1.14,rr*.26],back,9,[0,0,ang])
      oval(hole,[0,0,rr*.134],[rr*.71,rr*.74,rr*.25],hue,9,[0,0,ang])
    }
    const nostril=front-r*1.48,[,cy,ry]=section(g,nostril)
    dot(nostril,cy+ry*.264,r*.247,0x1e1b14,s*.76)
    if(lizard)dot(...g.ear,r*.587,0x3f3321,s*.282)
    const cheek=(x)=>{
      const [,cy,ry]=section(g,x)
      return cy+ry*.47
    }
    line(neck+2,x-r*1.09,cheek,r*.052,side)
  }
  return metres(pivot.toArray())
}

function tongue(g) {
  const {root,spine,front,far,lizard,eye:[,,r]}=g,origin=g.mouth(front)
  const fork=new T.Group(),len=r*(lizard?4.7:8.58)
  fork.userData.bone=spine+1;root.add(fork)
  const tint=lizard?0xae605e:0x38212b
  const x=front-.98
  sweep(fork,[[x,origin,0,r*.194],[x+.34*len,origin-r*.185,0,r*.131],
    [x+.66*len,origin-r*.15,0,r*.118]],far?3:7,far?3:6,tint)
  for(const s of [-1,1]) {
    const z=s*r*(lizard?.542:1.425)
    sweep(fork,[[x+.627*len,origin-r*.15,0,r*.121],[x+.826*len,origin-.083*r,z*.43,r*.082],
      [x+len,origin+r*.185,z,.026]],far?3:8,far?3:5,tint)
  }
  return metres([x,origin,0])
}

function leg(g,s,fore,i) {
  const {root,far,key,spine,shoulder,hips,foot,palette:[back,side,,dark,pale]}=g
  const wall=key==='wall-lizard',k=wall?.768:1
  const x=fore?shoulder:hips,[,cy,,w]=section(g,x)
  const hip=[x,cy-1.11*k,s*w*.714]
  const knee=[x+(fore?-8.19:10.22)*k,foot+(fore?8.21:9.06)*k,s*(w+9.92*k)]
  const ankle=[x+(fore?1.77:-3.67)*k,foot+1.804*k,s*(w+15.36*k)]
  const palm=[ankle[0]+(fore?3.16:-1.22)*k,foot+1.16*k,ankle[2]+s*(fore?2.54:4.26)*k]
  const upper=spine+4+i*3,lower=upper+1,pad=upper+2
  const midpoint=(p,q,t)=>p.map((v,j)=>mix(v,q[j],t))
  const c=rgb(0),upperTone=wall?back:side
  const segment=(a,b,id,h,rr)=>{
    const path=[[...a,h],[...midpoint(a,b,.392),h*1.047],[...midpoint(a,b,.8),rr*1.023],[...b,rr]]
    const band=sweep(root,path,far?4:14,far?4:10,(u,v)=>{
      const mark=cos(tau*v*4+.42*sin(u*7.9))*cos(17.16*u)
      c.copy(upperTone).lerp(back,u*.521)
      c.lerp(dark,.648*ease(.24,.51,mark)).lerp(pale,.82*ease(.549,.841,mark))
      return c
    })
    band.mesh.userData.bone=id
  }
  segment(hip,knee,upper,(fore?2.97:3.98)*k,(fore?1.985:2.387)*k)
  segment(knee,ankle,lower,(fore?2.22:2.688)*k,1.218*k)
  const joint=(at,r,id)=>oval(root,at,[r,r,r],upperTone,far?4:9).userData.bone=id
  if(!far) {joint(knee,(fore?2.217:2.68)*k,lower);joint(ankle,1.315*k,pad)}
  segment(ankle,palm,pad,1.147*k,.957*k)
  const toes=[],group=new T.Group()
  group.userData.bone=pad;root.add(group)
  if(!far)oval(group,palm,[2.008*k,.891*k,2.139*k],back,9)
  const lengths=fore?[4.84,7.56,9.37,8.58,5.63]:[5.98,8.81,11.38,14.7,8.23]
  // Fingers fan out from the palm. The fourth hind digit trails the
  // longest, and each taper ends at a separate ground contact.
  for(let toe=0;toe<5;toe++) {
    const a=fore?-.703+.632*toe:-.167+.711*toe
    const l=lengths[toe]*k
    const base=[palm[0]+cos(a)*1.17*k,foot+1.02*k,palm[2]+s*sin(a)*1.6*k]
    const end=[base[0]+l*cos(a),foot+.19*k,base[2]+s*l*sin(a)]
    toes.push(metres(end))
    if(far)continue
    const b=midpoint(base,end,.42),d=midpoint(base,end,.836)
    b[1]=foot+.47*k;d[1]=foot+.435*k
    b[2]+=s*.293*k
    const claw=[end[0]+cos(a)*k,foot+.043*k,end[2]+s*sin(a)*k]
    sweep(group,[[...base,.726*k],[...b,.481*k],[...d,.407*k],[...end,.247*k],[...claw,.024]],
      11,5,u=>u>.826?dark:c.copy(back).lerp(pale,.287+.181*cos(25*u)))
  }
  if(far) {
    const fan=[...palm,...toes[0].map(t=>t*1000),...toes[2].map(t=>t*1000),...toes[4].map(t=>t*1000)]
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(fan,3))
    geo.setIndex([0,1,2,0,2,3])
    group.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:back})))
  }
  const rest=[hip,knee,ankle,palm].map(metres)
  return {name:(fore?'fore':'hind')+(s<0?'Left':'Right'),front:fore,side:s,
    hip:rest[0],knee:rest[1],ankle:rest[2],palm:rest[3],toe:toes[2],toes,rest,
    bones:[upper,lower,pad],phase:(i===0||i===3)?0:.5}
}

export function buildReptile(key,far=false) {
  const shape=forms[key]
  if(!shape) throw new RangeError('Unknown reptile '+key)
  const {neck,foot,path}=shape,front=path.at(-1)[0],rear=path[0][0],span=front-rear
  const root=new T.Group(),lizard=shape.shoulder!=null,slow=key==='slow-worm'
  const spine=lizard?40:slow?48:52,points=[]
  const g={...shape,key,front,rear,root,lizard,slow,span,spine,far,
    palette:shape.pigments.map(rgb),tint:rgb(0),blue:rgb(0x50869b),ivory:rgb(0xdac99b)}
  const base=section(g,neck),lip=path.at(-1)[1]
  g.mouth=x=>mix(base[1]-base[2]*.217,lip,sat((x-neck)/(front-neck)))-
    g.eye[2]*.421*sin(Math.PI*sat((x-neck)/(front-neck)))
  for(let i=0;i<spine;i++) {
    const x=mix(rear,front,i/(spine-1))
    points.push(metres([x,section(g,x)[1],0]))
  }
  trunk(g)
  const eyeLeft=face(g,-1),eyeRight=face(g,1),fork=tongue(g)
  const head=metres([neck,base[1],0]),jaw=metres([neck+1.4,g.mouth(neck+1.4),0])
  points.push(jaw,fork,eyeLeft,eyeRight)
  const limbs=[]
  if(lizard)for(const s of [-1,1]) for(const front of [true,false]) {
    const l=leg(g,s,front,limbs.length)
    limbs.push(l)
    points.push(l.hip,l.knee,l.ankle)
  }
  const geometry=weightedGeometry(root,.001)
  const anchors={skin:points.length,skinPoints:points,spine:points.slice(0,spine),spineCount:spine,
    headBone:spine-1,jawBone:spine,tongueBone:spine+1,lidBones:[spine+2,spine+3],limbs,
    snout:metres([front,lip,0]),head,eyeLeft,eyeRight,headX:front*.001,tailTip:points[0],
    tailBase:metres([lizard?shape.hips:rear+.205*span,0,0]),restLength:span*.001}
  return {root,geometry,anchors,span:span*.001,foot:foot*.001,fit:span*.001*(lizard?.726:.67),
    focus:[lizard?.011:0,.002,0],motion:lizard?'scuttle':'slither'}
}
