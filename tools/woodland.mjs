import * as T from 'three'
import {makeField,weightedGeometry,relaxWeights,blendSocketNormals} from './skin-field.mjs'
import {socket,faceSurface} from './sockets.mjs'
import {grid,oval,sweep,fur,mix,ease,sat,rgb,tau} from './sculpt.mjs'

const {sin,cos,abs,min,max}=Math
const designs={
  'brown-hare':{scale:1.381,span:461,fit:451,focus:[2,35,0],heel:-129,
    nose:[216,42,0],eye:[164,81,44,12.6],ear:[113,107,21,132,22],
    head:[142,69,0],hip:[-102,4,0],rib:[46,12,0],nape:[94,55,0],tail:[-182,-17,0],
    form:{rump:[91,86,71],body:[118,69,61],chest:[74,77,58],neck:[57,43],skull:[58,51,48],muzzle:[51,41,44],leg:23,paw:22},
    coat:[0x533e2e,0x9a6c45,0xf0dfc4,0x251d1b]},
  'wild-rabbit':{scale:0.937,span:431,fit:422,focus:[-4,33,0],heel:-109,
    nose:[196,36,0],eye:[151,75,43,11.86],ear:[106,98,23,93,22],
    head:[129,63,0],hip:[-92,1,0],rib:[44,11,0],nape:[85,43,0],tail:[-165,-7,0],
    form:{rump:[88,79,73],body:[109,66,64],chest:[69,71,61],neck:[54,48],skull:[59,53,49],muzzle:[48,43,43],leg:22,paw:21},
    coat:[0x615143,0x9c8065,0xf0ddbe,0x493729]},
  leveret:{scale:1,span:300,fit:294,focus:[0,22,0],heel:-82,
    nose:[151,23,0],eye:[109,54,32,9.31],ear:[76,84,18,59,19],
    head:[91,46,0],hip:[-57,1,0],rib:[29,4,0],nape:[56,31,0],tail:[-100,0,0],
    form:{rump:[58,56,52],body:[75,56,54],chest:[52,52,48],neck:[39,33],skull:[42,42,37],muzzle:[34,28,30],leg:14,paw:16},
    legSet:'leveret',juvenile:true,hare:true,
    coat:[0x725136,0x9e7950,0xe9d8bd,0x483529]},
  'rabbit-kit':{scale:1,span:282,fit:276,focus:[0,22,0],heel:-78,
    nose:[141,21,0],eye:[104,52,31,9.22],ear:[72,76,17,50,20],
    head:[86,41,0],hip:[-53,1,0],rib:[29,4,0],nape:[52,29,0],tail:[-93,0,0],
    form:{rump:[59,55,55],body:[72,55,55],chest:[51,51,48],neck:[38,33],skull:[42,40,37],muzzle:[34,27,30],leg:13,paw:14},
    legSet:'kit',juvenile:true,
    coat:[0x67513a,0x9a8061,0xecdcbf,0x47372b]},
  'mountain-hare':{scale:1.13,span:424,fit:410,focus:[-2,33,0],heel:-122,
    nose:[207,34,0],eye:[154,67,38,10.57],ear:[112,92,21,91,21],
    head:[132,56,0],hip:[-92,2,0],rib:[42,8,0],nape:[84,48,0],tail:[-147,0,0],
    form:{rump:[84,75,69],body:[102,64,61],chest:[67,66,57],neck:[49,41],skull:[53,51,43],muzzle:[43,35,39],leg:20,paw:22},
    legSet:'mountain',hare:true,mountain:true,tailWhite:true,
    coat:[0xaaa79f,0xd5d2cb,0xf3f0e9,0x49443e]},
  'domestic-rabbit':{scale:1,span:360,fit:345,focus:[-2,29,0],heel:-98,
    nose:[173,25,0],eye:[129,61,37,10.21],ear:[89,82,22,86,23],
    head:[105,49,0],hip:[-77,2,0],rib:[41,7,0],nape:[73,35,0],tail:[-131,0,0],
    form:{rump:[80,71,68],body:[97,61,60],chest:[62,61,57],neck:[47,39],skull:[52,49,43],muzzle:[43,34,38],leg:17,paw:18},
    legSet:'domestic',domestic:true,
    coat:[0x8c5c37,0xc49663,0xf1e6d3,0x4d392b]},
  'lop-rabbit':{scale:1,span:382,fit:367,focus:[0,30,0],heel:-103,
    nose:[176,27,0],eye:[132,61,39,9.826],ear:[96,84,21,94,27],
    head:[108,50,0],hip:[-86,3,0],rib:[43,8,0],nape:[75,36,0],tail:[-139,0,0],
    form:{rump:[85,77,73],body:[101,66,65],chest:[67,66,61],neck:[51,43],skull:[56,54,49],muzzle:[44,35,40],leg:18,paw:20},
    legSet:'lop',domestic:true,lop:true,
    coat:[0x60402e,0xb18a66,0xf1e3cc,0x382a23]},
  'red-squirrel':{scale:0.566,span:748,fit:524,focus:[-34,52,0],heel:-102,
    nose:[195,43,0],eye:[155,72.5,39.1,10.14],ear:[118,97,26,49,19.6],
    head:[131,62,0],hip:[-91,6,0],rib:[45,11,0],nape:[87,47,0],tail:[-154,12,0],
    coat:[0x76361e,0xab5325,0xf4dfc3,0x40241d]},
  hedgehog:{scale:0.581,span:475,fit:499,focus:[-3,13,0],heel:-96,
    nose:[226,-34,0],eye:[163,2,38,9.04],ear:[122,27,51,36,17],
    head:[136,-4,0],hip:[-103,7,0],rib:[54,12,0],nape:[102,7,0],tail:[-195,-26,0],
    coat:[0x46342b,0x76513a,0xd7bda0,0x2a211e]}
}

const legLayouts={
  leveret:{radius:15,hindBulge:0.58,
    fore:[[43,-1,23],[31,-34,28],[49,-65,29],[63,-80,29],[87,-78,29]],
    hind:[[-56,0,24],[-40,-37,29],[-110,-66,32],[-72,-81,31],[-47,-79,31]]},
  kit:{radius:13,hindBulge:0.58,
    fore:[[39,-1,22],[28,-33,27],[46,-62,29],[59,-76,29],[82,-74,29]],
    hind:[[-52,0,24],[-38,-35,29],[-101,-63,31],[-67,-77,30],[-44,-75,30]]},
  mountain:{radius:20,hindBulge:0.68,
    fore:[[56,0,34],[41,-50,39],[71,-104,41],[85,-119,40],[111,-117,40]],
    hind:[[-94,0,39],[-57,-53,45],[-158,-107,47],[-72,-122,46],[-40,-120,46]]},
  domestic:{radius:17,hindBulge:0.68,
    fore:[[52,0,30],[39,-42,35],[62,-78,37],[77,-94,36],[101,-92,36]],
    hind:[[-80,1,34],[-53,-47,39],[-131,-82,42],[-71,-97,41],[-41,-95,41]]},
  lop:{radius:18,hindBulge:0.72,
    fore:[[54,1,32],[41,-43,37],[66,-83,39],[81,-99,38],[108,-97,38]],
    hind:[[-87,1,38],[-58,-48,44],[-142,-88,47],[-77,-103,46],[-44,-101,46]]},
}

function coat(g,spec,{squirrel,hog,hare,juvenile,mountain,domestic,lop,far},thigh=false) {
  const pos=g.attributes.position,col=[]
  const [back,side,buff,deep]=spec.coat.map(rgb)
  const [ex,ey,,r]=spec.eye
  const shade=rgb(0),white=rgb(0xfff1d7)
  const coatCopper=rgb(0x944f2b)
  const [nx,ny]=spec.nose
  const paw=rgb(hog?0x402724:squirrel?0x8e4829:mountain?0xeaded2:hare?0xc29a74:0xceae8d)
  const hip=spec.hip
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i),z=abs(pos.getZ(i)),leg=ease(thigh?-71:-41,spec.heel+(thigh?10:23),y)
    const head=ease(spec.nape[0],spec.head[0]+5,x)
    const face=y-spec.head[1]
    const blaze=ease(-6,-46,face)*head
    const belly=ease(-0.15,-0.72,y/83+0.12*cos(x*0.024)+0.016*sin(z*0.6))
    const cheek=ease(16,54,z)*head
    const flank=ease(69,-49,y+12*sin(x*0.029))
    shade.copy(back).lerp(side,flank)
    if(hog) {
      shade.lerp(deep,0.72*ease(106,202,x))
      shade.lerp(buff,.81*head*ease(115,142,x)*ease(214,171,x)*ease(-19,25,y))
      shade.lerp(deep,.694*ease(23,8,Math.hypot((x-164)*.78,y-.48)))
      shade.lerp(back,0.55*ease(197,218,x))
    } else {
      shade.lerp(buff,belly*(thigh?0.31:1)*(1-leg)*ease(74,49,z)*ease(hip[0]-34,hip[0]+37,x))
      shade.lerp(side,head*0.42)
      shade.lerp(buff,0.71*blaze+0.17*cheek)
      shade.lerp(white,head*ease(0,81,x-105)*ease(-18,-31,face))
      shade.lerp(deep,ease(13,0,z)*ease(22,70,y)*0.46)
      if(hare) shade.lerp(deep,ease(32,70,y)*ease(65,-21,x)*0.21)
    }
    if(mountain) {
      // The mountain hare's pale winter coat and charcoal ear tips separate
      // it from the warmer lowland hare, including at a distant camera.
      const winter=ease(-41,24,y)*0.72+0.12*ease(0,68,y)
      shade.lerp(white,winter)
      shade.lerp(deep,ease(32,70,y)*ease(138,190,x)*0.19)
    }
    if(juvenile&&!hog) {
      let fleck=0
      for(let j=0;j<14;j++) {
        const sx=-63+j*10.1+(j%2)*3.1,sy=37+5*sin(j*2.7),sz=spec.form.body[2]*0.78
        const rx=3.2+(j%3)*0.65
        const d=((x-sx)/rx)**2+((y-sy)/(rx*0.73))**2+((z-sz)/(rx*0.72))**2
        fleck=max(fleck,1-ease(0.58,1.22,d))
      }
      shade.lerp(white,fleck*0.18)
    }
    if(domestic&&!hog) {
      const ax=x+46+.31*y+8*cos(y*.074+z*.138)+11*sin(z*.198+x*.024)
      const sideSpot=1-ease(.743,1.132,(ax/64)**2+((y-10)/86)**2+((z-62)/51)**2)
      const faceBlaze=Math.exp(-(((x-spec.head[0]+4)/24)**2)-(((y-spec.head[1]+3)/38)**2)-(((z-20)/25)**2))
      shade.lerp(white,lop?.083*sideSpot:Math.max(sideSpot*.953,ease(13,2,z)*head*.934))
      shade.lerp(white,faceBlaze*(lop?.167:.703))
    }
    const eye=sat(1-abs(Math.hypot((x-ex)*0.91,y-ey)-r*1.14)/(r*0.75))
    const brow=ease(ey,ey+8,y)
    shade.lerp(hog?deep:buff,eye*head*(hog?0.98:0.62+0.24*brow))
    if(!hog) shade.lerp(deep,head*ease(9,2,abs(y-ey+(x-ex)*0.44))*ease(15,-13,x-ex)*ease(51,30,ex-x)*0.56)
    if(squirrel){
      const mantle=ease(-23,47,y)*ease(136,63,x)
      const streak=sin(.31*x+.419*z+.323*y)*cos(.19*z-.35*y)
      shade.lerp(deep,mantle*(.137+.108*streak))
      shade.lerp(buff,.81*ease(-21,-47,y+.15*x)*ease(48,22,z)*ease(-94,-23,x)*(1-leg))
      shade.lerp(side,.41*ease(24,7,abs(face+11))*head*ease(23,39,z))
      const bridge=ease(145,198,x)*ease(20,5,z)*ease(29,53,y)
      shade.lerp(coatCopper,.64*head*ease(26,42,y)*ease(146,176,x))
      shade.lerp(deep,.52*bridge)
      shade.lerp(buff,.67*head*ease(39,29,y)*ease(124,175,x))
      shade.lerp(deep,.53*ease(163,183,x)*ease(19,5,z)*ease(28,38,y)*ease(41,36,y))
      shade.lerp(deep,.24*head*ease(42,21,y)*ease(159,133,x))
      shade.lerp(paw,.87*leg)
    }
    if(!hog&&!squirrel){
      const eyeMask=Math.hypot((x-ex)*.923,y-ey)
      shade.lerp(deep,ease(r*1.127,r*.753,eyeMask)*.92)
      const noseBand=ease(.31,.77,(x-spec.head[0])/(spec.nose[0]-spec.head[0]))
      shade.lerp(deep,.41*noseBand*ease(12,1,z))
      shade.lerp(buff,.543*head*ease(spec.nose[1]+4,spec.nose[1]-10,y)*ease(12,35,z))
      if(!mountain&&!domestic) {
        const d=sin(x*.367+y*.313+3.516*cos(z*.083+x*.169))*.631+
          cos(z*.423+.648*y+sin(x*.41))*.477
        const base=ease(-17,41,y+.112*z)*(1-head*.713)
        shade.lerp(deep,sat(.549*base*ease(-.27,.766,d)))
        shade.lerp(buff,.059*base*ease(-.542,-.978,d))
      }
    }
    if(!hog&&x>ex-r*2.35){
      // Shade under the infraorbital rim, below the cheek and along
      // the cleft. The latter is a shallow fur crease, not a drawn lip.
      const lower=ease(ey,ey-r*1.3,y)*ease(ey-r*3.2,ey-r*1.8,y)
      const track=abs(x-ex-.49*(ey-y))
      const bridge=ease(ex,nx,x)
      const mask=ease(ny+1,ny-8,y)*ease(ny-22,ny-11,y)
      const groove=ease(9,1,abs(y-ny+(squirrel?8.2:11.2)+z*.14))*ease(19,5,z)
      const breakUp=.5+.24*sin(.41*x+.35*z+.33*y)+.26*cos(.79*z+.63*y)
      shade.lerp(deep,.38*lower*ease(13,1,track)*ease(10,31,z))
      shade.lerp(side,(.12+.17*breakUp)*mask*bridge)
      shade.lerp(deep,bridge*(groove*.47+mask*.21*ease(6,1,z)))
      shade.lerp(deep,.23*head*ease(ny-13,ny-21,y)*ease(37,13,z))
    }
    const cuff=ease(.751,.96,y/spec.heel)
    shade.lerp(paw,cuff*(thigh?.916:.657))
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
  } else if(spec.form) {
    const f=spec.form
    ball(0,hip,f.rump,17,0.12)
    ball(1,[-22,10,0],f.body,28,-0.055)
    ball(2,rib,f.chest,23,0.15)
    link(3,[rib[0]+23,rib[1]+13,0],nape,f.neck[0],f.neck[1],15)
    ball(3,nape,[f.neck[0]*0.76,f.neck[0]*0.78,f.neck[1]*0.85],13,0.42)
    const [sx,sy,sz]=f.skull,[nx,ny]=spec.nose
    const l=nx-head[0]
    ball(4,head,[sx*.913,sy*.948,sz*.971],9,-.31)
    ball(4,[head[0]+.279*sx,head[1]-.12*sy,0],[sx*.795,sy*.883,sz*.878],11,-.31)
    // Convex Roman bridge, full cheeks and two rabbit muzzle pads.
    link(4,[head[0]+sx*.471,head[1]+sy*.119,0],[nx-8,ny+3,0],sz*.648,sz*.309,5)
    ball(4,[head[0]+l*.691,ny+sy*.27,0],[sx*.529,sy*.452,sz*.561],6,-.481)
    for(const sign of [-1,1]){
      ball(4,[head[0]+sx*.236,head[1]-sy*.223,sz*.582*sign],
        [sx*.55,sy*.493,sz*.45],6,-.301)
      ball(4,[nx-sx*.249,ny-4.1,sz*.244*sign],
        [sx*.333,sy*.382,sz*.387],4.3,-.08)
    }
    ball(4,[nx-sx*.463,ny-sy*.249,0],[sx*.447,sy*.331,sz*.516],6,-.117)
  } else {
    ball(0,hip,[76,67,61],24,0.26)
    ball(1,[-22,10,0],[95,58,51],32,-0.065)
    ball(2,rib,[75,59,49],26,0.2)
    link(3,[55,24,0],nape,49,42,22)
    ball(3,nape,[47,45,40],14,0.56)
    // The brow narrows into a long nasal bridge. Keep the two pads
    // distinct from the cheeks and tuck the lower jaw under them.
    const [nx,ny]=spec.nose
    ball(4,head,[49,45,42],10,-.17)
    ball(4,[146,59,0],[31,33,36],9,-.31)
    link(4,[145,69,0],[nx-8,ny+2,0],24,10.9,6)
    ball(4,[166,33,0],[23,11,20],6,-.148)
    for(const s of [-1,1]){
      ball(4,[143,53,s*23],[29,27,19.8],7,-.35)
      ball(4,[nx-14,ny-6,s*8],[14,11,10.8],3.7,-.19)
    }
  }
  const legs=[],shanks=[]
  const layout=legLayouts[spec.legSet]
  for(let i=0;i<4;i++) {
    const fore=i<2,side=i%2?1:-1,id=18+i*4
    const z=side*(hog?54:fore?squirrel?34:37:squirrel?45:54)
    let row
    if(layout) row=(fore?layout.fore:layout.hind).map(([x,y,d])=>[x,y,d*side])
    else if(hog) row=[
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
    const paw=spec.form?.paw??(hog?17:squirrel?20:25)
    if(!hog){
      d[1]=heel+paw*.514
      e[1]=heel+paw*.412
      c[1]=max(c[1],heel+paw*.694)
    }
    if(!fore&&layout){
      // A kit's pelvis is farther outboard than the fixed adult offset
      // would put it. Leave room for both folded hind legs beside the ribs.
      const offset=spec.form.rump[2]
      a[2]=side*.68*offset
      b[2]=side*.779*offset
      c[2]=side*.749*offset
      d[2]=e[2]=side*.674*offset
    }
    legs.push(row)
    // Keep the folded hind foot independent of the belly. A union across
    // adjacent folds pulls a web of skin between them as the animal jumps.
    const extra=!hog?makeField():null
    const legRadius=layout?.radius??spec.form?.leg??(hog?20:squirrel?22:29)
    const {link:shaft,ball:pad}=extra??solid
    if(extra&&fore) {
      const chest=spec.form?.chest[2]??49
      const top=[a[0],a[1]+.114*-heel,side*chest*.66]
      pad(id,top,[legRadius*1.17,legRadius*1.49,legRadius*.88],8)
      shaft(id,top,b,legRadius*1.027,legRadius*.68,9)
      shaft(id+1,b,c,legRadius*.63,legRadius*.417,7)
    }else if(extra) {
      // The hind quarter is an ovoid folded over the long metatarsal.
      const bulge=layout?.hindBulge??.941
      pad(id,[hip[0]+9*bulge,-19*bulge,a[2]*(layout?.991:.868)],
        squirrel?[46,47,30]:[60*bulge,68*bulge,38*bulge],9,.617)
      shaft(id,a,b,squirrel?34:legRadius*1.42,squirrel?23:legRadius*1.08,12)
      shaft(id+1,b,c,squirrel?22:legRadius*0.96,squirrel?11:legRadius*0.55,10)
    } else {
      link(id,a,b,hog?26:squirrel?21:legRadius*0.98,hog?15:squirrel?15:legRadius*0.68,17)
      link(id+1,b,c,hog?13:squirrel?13:legRadius*0.63,hog?9:squirrel?8.3:legRadius*0.43,10)
    }
    const shoe=extra&&!fore?makeField():extra??solid
    shoe.link(id+2,c,d,hog?9:fore?max(7,paw*0.46):max(8,paw*0.58),
      hog?9:fore?max(7,paw*0.43):max(8,paw*0.51),6)
    shoe.link(id+3,d,e,hog?8.6:max(7,paw*0.44),hog?7.8:max(6,paw*0.39),4)
    const digits=squirrel&&!far
    shoe.ball(id+3,[e[0]-6,e[1]+0.88,e[2]],
      digits?[12.8,7.6,10.6]:[paw*.842,hog?8:max(5,paw*.427),hog?12:max(7,paw*.619)],5)
    if(extra&&fore){
      const limb=extra.mesh(far?5.4:2.99,far?91:1238)
      if(!far)blendSocketNormals(limb,-heel,solid.distance,-heel*.142)
      coat(limb,spec,flags,true)
      shanks.push(limb)
    }else if(extra) {
      const limb=extra.mesh(far?6.3:3.6,far?144:2260)
      const foot=shoe.mesh(far?5.7:2.5,far?77:882)
      coat(limb,spec,flags,false)
      coat(foot,spec,flags,true)
      shanks.push(limb,foot)
    }
  }
  const geo=solid.mesh(far?5.914:2.271,far?hog?982:684:hog?12800:14390,mesh=>coat(mesh,spec,flags))
  if(!far)relaxWeights(geo,34,(x,y)=>.618*ease(spec.head[0]-24,spec.nape[0]-18,x)*ease(heel*.724,heel*.41,y),4)
  coat(geo,spec,flags)
  return {geo,legs,shanks}
}

function group(parent,bone) {
  const part=new T.Group()
  part.userData.bone=bone
  parent.add(part)
  return part
}
function facialFeatures(root,spec,{squirrel,hare,hog,juvenile,mountain,domestic,lop,far},g) {
  const {nose:[x,y],eye:[ex,ey,ez,r],ear:[ox,oy,oz,h,w]}=spec
  const head=group(root,4),jaw=group(root,9)
  const angle=hog?.504:squirrel?.574:lop?.489:.392
  const sx=ex*cos(angle)-ez*sin(angle)
  const projected=faceSurface(g,sx-r*2.7,angle),side=faceSurface(g,x-67)
  const front=faceSurface(g,-4*r,Math.PI*.5)
  const [back,coat,buff,dark]=spec.coat.map(rgb)
  const rim=hog?rgb(0x664a36):squirrel?rgb(0xb75322):mountain?buff:back
  const pink=rgb(hog?0x57392e:squirrel?0x883b27:0x9c675b)
  const black=rgb(0x241d1b),lip=rgb(squirrel?0x70422b:0x735240)
  const ears=[],eyes=[]
  const width=hog?13:squirrel?6.35:r*.718
  const n=hog?x+1:front(0,y)+width*(squirrel?.11:.056)
  // The split upper lip follows the convex muzzle instead of sitting on
  // a flat plane. Only the small lower pad travels with the mandible.
  const pad=(z,v,advance=.097)=>[front(-z,v)+advance,v,z]
  const bridge=hog?rgb(0x211c1c):squirrel?rgb(0x7d4636):domestic?rgb(0x996256):rgb(0x704132)
  grid(head,far?4:13,far?8:21,(u,v,put)=>{
    const a=cos(tau*v),b=sin(tau*v)
    const size=.013+sin(Math.PI*u)**.553
    const z=width*b*size*(1+.269*a)
    const tone=bridge.clone().lerp(black,.667*ease(-.18,-.831,a)+.283*abs(b))
    put(n+width*(u-.5)*(hog?1.77:1.04),y+.817+size*a*width*(hog?.759:.568),z,tone,.83+.17*a)
  },true)
  if(!far)for(const sign of [-1,1]){
    oval(head,[n+width*(hog?.53:.292),y+width*.111,sign*width*.687],
      [width*.216,width*.149,width*.218],0x151010,8,[sign*.311,sign*.316,.229])
  }
  const chin=hog?9.47:squirrel?14.1:spec.form.skull[1]*.476
  oval(jaw,[x-(hog?18:squirrel?22:21),y-chin*.829,0],
    [hog?16.1:squirrel?13.4:17.61,chin*.322,hog?11.2:squirrel?13.8:17.41],
    hog?0x4c3126:domestic?0xe0d0b9:0xccb8a2,far?6:14,[0,0,.097])
  if(!far&&!hog){
    const seam=[]
    for(let i=0;i<9;i++)seam.push([...pad(0,y-mix(1,chin*.569,i/8),.016),width*(.025+.016*(i/8)**2)])
    sweep(head,seam,9,4,lip)
  }
  for(const s of [-1,1]) {
    const eye=new T.Group()
    eye.rotation.y=angle*s
    root.add(eye)
    eyes.push([ex,ey,s*ez])
    socket(eye,{x:sx,y:ey,r,sign:s,id:s<0?7:8,far,surface:projected,
      iris:hog?0x33231d:squirrel?0x51311e:hare?0xb3722d:0x6a4327,
      fur:hog?dark:coat,round:hog?.741:hare?.789:squirrel?.845:.683,
      slant:hare?-.088:squirrel?-.086:-.194,blendRim:!hog})
    const pinna=group(root,s<0?5:6),origin=[ox,oy,s*oz]
    ears.push(origin)
    function ear(u,v){
      const a=cos(tau*v),b=sin(tau*v)
      const width=.028+max(0,sin(Math.PI*(.083+.917*u)))**(lop?.487:squirrel?.641:.582)
      const fold=abs(b),lip=ease(.662,.961,fold),cupped=ease(.01,.463,a)
      const main=w*width
      const dx=lop?-13*u+8*sin(Math.PI*u):-(hog?7:squirrel?5:hare?29:19)*u+4*sin(Math.PI*u)
      // The folded pinna starts inside the crown, arcs out along the
      // skull and hangs beside the cheek as the ear swivels.
      const dz=lop?45*ease(-.087,.415,u)+8*u:(hog?9:squirrel?10:17)*u
      const dy=lop?13*sin(Math.PI*1.49*u)-.928*h*u:height(u)*h
      const hue=rim.clone().lerp(pink,cupped*(lop?.113:hog?.413:.944)).lerp(buff,lip*(hog?.219:lop?.213:.643))
      if(!hog&&!squirrel&&!domestic) {
        const hood=.819-.039*b-.046*sin(b*4)
        hue.lerp(black,ease(hood-.084,hood+.063,u)*(hare?1:.494))
        hue.lerp(black,.83*ease(.119,.59,u)*ease(.719,.918,fold))
      }
      if(squirrel)hue.lerp(black,ease(.671,.966,u)*.651)
      const shell=main*(a*.481-cupped*(1-lip)*.532)
      const tw=lop?-1.203:.639+.186*sin(Math.PI*u)
      return [ox+dx-b*main*sin(tw)+shell*cos(tw),oy-(lop?1:11)+dy,
        s*(oz+dz+b*main*cos(tw)+shell*sin(tw)),hue]
    }
    function height(u){return u+.024*sin(Math.PI*u)}
    grid(pinna,far?6:22,far?7:21,(u,v,put)=>{
      put(...ear(u,v),.871+.079*cos(77.39*v+u*5)+.086*ease(.1,.57,u))
    },lop?s<0:s>0)
    if(!far&&!hog){
      for(let j=0;j<28;j++){
        const u=.052+.664*((j*.638882)%1),v=(j%2?.159:-.159)+.017*cos(j*2.431)
        const start=ear(u,v),end=ear(min(.964,u+(lop?.47:1)*(.083+.136*sin(j*3.743)**2)),v*.722)
        const shade=start[3].clone().lerp(buff,.421+.36*sin(j*4.043))
        grid(pinna,1,3,(u,v,put)=>{
          const w=(1-u)*.567
          put(mix(start[0],end[0],u)+w*sin(tau*v)+u*2.981,mix(start[1],end[1],u)+w*cos(tau*v),
            mix(start[2],end[2],u)+s*2.79*u,shade)
        })
      }
    }
    if(!far&&squirrel) for(let j=0;j<42;j++) {
      // Root the guard hairs in the cupped pinna. Taper both the
      // individual hairs and the silhouette of the whole tuft.
      const v=(j*.61803399)%1,t=sin(tau*v)
      const [x0,y0,z0]=ear(.62+.26*sin(j*4.71+s)**2,v)
      const height=oy+46+12*sin(j*3.81+s)-6*abs(t)
      const tip=ox-12-5*t+4*cos(j*2.7),outer=s*(oz+11+6*t)
      const hue=rgb(0x48251e).lerp(coat,.6*sin(j*3.4)**2)
      grid(pinna,2,3,(u,v,put)=>{
        const radius=.861*(1-u)+.032
        put(mix(x0,tip,u)+radius*sin(tau*v)+1.2*sin(Math.PI*u),
          mix(y0,height,u),mix(z0,outer,u)+radius*cos(tau*v),hue,.97-.43*u)
      })
    }
    if(far)continue
    if(!hog){
      const fold=[]
      for(let j=0;j<=10;j++){
        const u=j/10
        const z=width*(squirrel?1.2:1.55)*u
        const drop=.569+.095*u+.047*sin(u*Math.PI)
        fold.push([...pad(s*z,y-chin*drop,.034-.11*u*u),width*(.054-.05*u)])
      }
      sweep(head,fold,13,4,lip)
    }
    for(let j=0;j<(hog?8:15);j++) {
      const X=x-width*(.547+.646*(j%3)),Y=y+width*(-.751+.317*Math.floor(j/3)+.168*cos(j*1.5767))
      const q=[X,Y,s*side(X,Y)]
      const length=(squirrel?33:hog?24:juvenile?31:46)*(.811+.282*cos(j*2.463))
      const curve=.661*(j-7)+4.29*sin(j)
      sweep(head,[[...q,.184],[q[0]+1.5,q[1]+curve*.35,q[2]+s*.31*length,.142],
        [q[0]-.12*length,q[1]+curve*.75-.7,q[2]+s*.72*length,.091],
        [q[0]-.34*length,q[1]+curve-3,q[2]+s*length,.021]],8,3,j%3?buff:dark)
    }
  }
  return {ears,eyes}
}

function rabbitPaws(root,spec,legs,flags,far) {
  if(far||flags.hog) return
  if(flags.squirrel){
    const pad=rgb(0x783c25),nail=rgb(0x34221c)
    for(let i=0;i<4;i++){
      const paw=group(root,21+4*i),[x,y,z]=legs[i][4],count=i<2?4:5
      for(let j=0;j<count;j++){
        const offset=j-(count-1)*.5,reach=14.9-1.42*offset**2
        sweep(paw,[[x-5,y+.3,z+offset*3.9,3.8],
          [x+3,y-.82,z+offset*4.6,2.78],[x+.79*reach,y-1.41,z+offset*5.7,2.08],
          [x+reach,y-3.1,z+offset*6.2,1.06],[x+reach+.72,y-6.1,z+offset*6.27,.1]],
          6,4,u=>pad.clone().lerp(nail,ease(.56,.84,u)))
      }
    }
    return
  }
  const size=spec.form?.paw??24
  const color=spec.domestic?0x987653:spec.mountain?0x918b82:0x9b7856
  for(let i=0;i<4;i++) {
    const row=legs[i],fore=i<2,side=i%2?1:-1,id=18+i*4+3
    const paw=group(root,id),[x,y,z]=row[4]
    const count=fore?4:5
    oval(paw,[x-4,y+1,z],[size*0.52,size*0.27,size*0.52],color,7)
    for(let toe=0;toe<count;toe++) {
      const spread=(toe-(count-1)*0.5)*size*0.20
      const tx=x+size*(0.15+0.025*(count-abs(toe-(count-1)*0.5)))
      const tz=z+spread
      oval(paw,[tx,y+1.4,tz],[size*0.23,size*0.16,size*0.11],color,6)
      if(toe===0||toe===count-1) continue
      sweep(paw,[[tx+size*0.12,y+0.8,tz,0.88],[tx+size*0.31,y+0.1,tz+side*0.3,0.55],
        [tx+size*0.38,y-0.8,tz+side*0.6,0.08]],4,4,0x443329)
    }
  }
}

function brush(root,spec,{squirrel,hare,hog,far}) {
  const base=spec.tail
  if(!squirrel) {
    const t=group(root,10),[x,y]=base
    if(hog) oval(t,[x,y,0],[11,8,7],0x614135,far?5:9)
    else {
      const length=hare?43:spec.domestic?40:spec.juvenile?27:38
      const radius=hare?18:spec.domestic?17:spec.juvenile?13:15
      const col=rgb(0),upper=rgb(spec.tailWhite?spec.coat[2]:hare?0x362a20:0x806848),lower=rgb(0xffefdc)
      const mesh=sweep(t,[[x+radius*0.52,y+2,0,radius*0.58],[x+2,y,0,radius],
        [x-length*0.40,y+length*0.15,0,radius*0.88],
        [x-length*0.75,y+length*0.28,0,radius*0.58],
        [x-length,y+length*0.38,0,0.07]],far?7:18,far?7:17,
        (u,b,p)=>col.copy(lower).lerp(upper,ease(4,26,p.y)))
      oval(t,[x-length*0.70,y+length*0.27,0],
        [radius*0.66,radius*0.72,radius*0.74],spec.tailWhite?0xece9e2:0xe6d7c5,far?6:13)
      if(!far) fur(mesh,241,hare?4.7:3.4,0.66,1,77)
    }
    return []
  }
  const rings=[[...base,28,21],[-186,22,0,39,33],[-219,58,0,49,39],[-230,114,0,58,46],
    [-213,159,0,63,45],[-180,196,0,62,47],[-131,217,0,51,43],[-78,216,0,39,36],
    [-31,197,0,25,24],[-4,172,0,0.24,0.16]]
  const low=rgb(0x632d1b),high=rgb(0xc07238),tone=rgb(0)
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
  const cols=2,count=far?166:2880
  for(let j=0,attempt=0;j<count&&attempt<60000;attempt++) {
    const k=3*Math.floor(random()*idx.length/3),i=idx[k]
    const b=random(),f=random()*(1-b)
    p.fromBufferAttribute(a.position,i).multiplyScalar(1-b-f)
    p.addScaledVector(v.fromBufferAttribute(a.position,idx[k+1]),b)
    p.addScaledVector(v.fromBufferAttribute(a.position,idx[k+2]),f)
    n.fromBufferAttribute(a.normal,i).normalize()
    const margin=108-p.x+0.29*p.y-0.182*abs(p.z)
    if(p.y< -46+6*random()||n.y< -.693||margin< -16) continue
    const length=(22+random()*19)*mix(0.5,1,ease(-9,33,margin))*mix(0.41,1,ease(-22,21,p.y))
    dir.copy(n).multiplyScalar(0.86)
    dir.x-=(.69+.41*random())*ease(-13,82,margin)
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
  const flags={squirrel:key==='red-squirrel',hog:key==='hedgehog',
    hare:['brown-hare','leveret','mountain-hare'].includes(key),
    rabbit:['wild-rabbit','rabbit-kit','domestic-rabbit','lop-rabbit'].includes(key),
    juvenile:!!spec.juvenile,mountain:!!spec.mountain,domestic:!!spec.domestic,lop:!!spec.lop,far}
  const root=new T.Group(),scale=0.001*spec.scale
  const {geo,legs,shanks}=trunk(spec,flags)
  for(const g of [geo,...shanks]) root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true})))
  const {ears,eyes}=facialFeatures(root,spec,flags,geo)
  rabbitPaws(root,spec,legs,flags,far)
  if(flags.hog) quills(root,geo,far)
  const rings=brush(root,spec,flags)
  const m=p=>p.map(x=>x*scale)
  const geometry=weightedGeometry(root,scale)
  const anchors={skin:34,hips:m(spec.hip),chest:m(spec.rib),neck:m(spec.nape),head:m(spec.head),
    ears:ears.map(m),eyes:eyes.map(m),nose:m(spec.nose),tail:m(spec.tail),brush:rings.map(m),scale:spec.scale,
    legs:legs.map(l=>l.map(m)),feet:legs.map(l=>m([l[3][0],spec.heel,l[3][2]]))}
  return {geometry,anchors,span:scale*spec.span,fit:scale*spec.fit,foot:scale*spec.heel,focus:m(spec.focus)}
}
