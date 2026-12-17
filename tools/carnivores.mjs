import * as T from 'three'
import {makeField,weightedGeometry,relaxWeights,blendSocketNormals} from './skin-field.mjs'
import {grid,oval,sweep,fur,tau,mix,ease,sat,rgb} from './sculpt.mjs'
import {facialVolume,features,mask} from './carnivore-heads.mjs'

const {sin,cos,abs,min,max,sqrt,hypot}=Math
const black=rgb(0x1c191a),white=rgb(0xf6ecd5),rust=rgb(0xbc6334),buff=rgb(0xe4c89e)
const charcoal=rgb(0x302a28),fawn=rgb(0xbb9a6e)
// Metres per 1,000 design units, sole, back length, girth, leg build,
// cranial volume, nose reach, ear length, tail length/girth, gait rate.
// The shared joint layout does not imply shared proportions.
const animals={
  'persian-cat':[0.939,181,0.925,1.243,1.179,1.048,51,35,227,35,1.048, 0x45495a,0x8992a4,0xcacdd3,0x282e40],
  'persian-kitten':[0.596,165,0.863,1.169,1.063,1.243,51,36,176,26,0.819, 0x62697c,0xa7acbc,0xd1d2d6,0x474758],
  'norwegian-forest-cat':[1.117,219,1.115,1.171,1.079,1.052,66,54,314,35,1.046, 0x49362a,0x957556,0xf2e5cf,0x201c1c],
  'norwegian-forest-kitten':[0.661,197,0.931,1.103,0.998,1.216,61,51,231,25,0.771, 0x664a36,0xb08e67,0xefe3cb,0x2d2320],
  'siamese-cat':[0.971,238,1.114,0.889,0.865,0.957,68,61,346,11,1.025, 0xbb9a7f,0xe3c7a6,0xf4e4cb,0x322225],
  'siamese-kitten':[0.593,209,0.937,0.89,0.836,1.151,62,54,232,11,0.74, 0xe2cbae,0xf2e2c6,0xffefd7,0x5b3931],
  'domestic-cat':[1,231,1,1,1,1,61.5,50,311,15,1, 0x5d4939,0xa27e56,0xefdfc8,0x231e1f],
  'red-fox':[1.55,245,1,.969,.914,.967,93,61,298,34,1.07, 0x853724,0xdb6227,0xf5dfb9,0x281e1b],
  wolf:[2.721,226,1.106,1.203,1.183,1.225,97,46,211,37,1.284, 0x382f2a,0x796e63,0xe4d8c6,0x241d1c],
  lynx:[2.134,241,1.06,1.128,1.236,1.21,64,48,92,21,1.095, 0x775237,0xb77d47,0xf4dfb9,0x3a241c],
  wildcat:[1.23,219,1.064,1.148,1.119,1.093,61,45,246,24,1.09, 0x5a4a3b,0x94816a,0xd2c3a2,0x312922],
  'brown-bear':[3.897,194,1.208,1.647,1.794,1.366,94,34,35,16,1.816, 0x443020,0x654733,0xb58962,0x2c211c],
  raccoon:[1.278,164,1.02,1.197,1.016,1.062,77,39,231,28,1.143, 0x46413d,0x81796a,0xd2c4ac,0x211c1a],
  'raccoon-dog':[1.404,171,1.102,1.276,1.168,1.115,83,38,151,35,1.112, 0x483a32,0x907353,0xdec89e,0x251d1c],
  'golden-jackal':[1.893,216,1.09,1.038,.947,.976,95,58,172,26,1.161, 0x664a2f,0xb78a52,0xedc898,0x3c3126],
  'border-collie':[1.891,212,1.067,1.133,1.009,1.097,94,58,223,31,1.108, 0x19191b,0x323133,0xf7f0e2,0x141418],
  'shepherd-dog':[2.254,217,1.109,1.196,1.128,1.176,104,68,222,28,1.23, 0x292522,0xb37038,0xedbd82,0x211a1b],
  dachshund:[1.259,116,1.232,.979,.861,1.069,97,74,189,10,1.046, 0x211916,0x40291e,0xbc6934,0x181416],
  kitten:[.622,195,.911,.985,.922,1.227,59,46,208,14,.752, 0x9f4e24,0xd48441,0xfceecf,0x904120]
}
function anatomy(key,far){
  if(!Object.hasOwn(animals,key))throw new RangeError('Unknown carnivore '+key)
  const [scale,leg,body,girth,limb,skull,reach,ear,length,brush,tempo,...colors]=animals[key]
  const fox=key==='red-fox',lynx=key==='lynx',kit=key.endsWith('kitten'),wild=key==='wildcat'
  const siam=key.startsWith('siamese-'),forest=key.startsWith('norwegian-'),persian=key.startsWith('persian-')
  const longhair=persian||forest
  const cat=key==='domestic-cat'||lynx||kit||wild||siam||longhair
  const bear=key==='brown-bear',bandit=key==='raccoon',maskDog=key==='raccoon-dog'
  const collie=key==='border-collie',shepherd=key==='shepherd-dog',short=key==='dachshund'
  const dog=collie||shepherd||short
  const round=bear||bandit,low=round||maskDog||short
  const heavy=bear||maskDog||lynx||key==='wolf'||wild||shepherd||collie||longhair
  const hips=[-120*body,bear?0:shepherd?-16:forest?7:siam?5:-3,0],chest=[96*body,-7,0]
  const head=[chest[0]+(bear?105:bandit?86:short?96:persian?67:siam?93:forest?85:cat?80:87),bear?17:maskDog?32:bandit?23:dog?57:siam?52:forest?48:persian?34:cat?39:45,0]
  const neck=[mix(chest[0],head[0],.428),mix(chest[1],head[1],.428)-3,0]
  const nose=[head[0]+reach*skull,head[1]-(persian?3.96:siam?kit?14.68:17.745:cat?kit?12.36:14.2:bear?24:bandit?21:fox?18:short?13:16)*skull,0]
  const tail=[hips[0]-(bear?57:short?39:44),hips[1]+(bear?18:cat?17:24),0]
  const legs=[]
  for(let i=0;i<4;i++){
    const s=i%2?1:-1,z=(siam?35.6:longhair?34.7:cat?38:fox?36:bear?42:38)*girth*s,front=i<2
    const a=front?chest[0]+9:hips[0]
    const b=leg/215,m=limb,heel=-leg
    const sole=(bear?12:11)*m
    if(cat&&!front){
      // A cat stands with the stifle only a little ahead of the hip
      // and the hock behind it. Use the actual pad and pelvis heights
      // when scaling the three measured segment proportions.
      const centre=hips[1]+5*m,k=(leg+centre-sole)/222
      legs.push([[a,centre,z],[a+25.28*k,centre-92.61*k,z*1.092],
        [a-38.7*k,heel+sole+54.81*k,z*1.067],[a-9*k,heel+sole,z*.923],
        [a-9*k+16*m,heel+.8*sole,z*.923]])
      continue
    }
    legs.push(front?[[a,-22,z],[a-41*b,-leg*.486,z],
      [a-2,heel+40*m,z*.883],[a+6,heel+sole,z*.827],[a+22*m,heel+.8*sole,z*.827]]:
      [[a,hips[1],z],[a+56*b,-leg*.397,z*1.066],[a-27*b,heel+(round?51:72)*b,z*1.079],
        [a+(round?-11:2),heel+sole,z*.923],[a+18*m,heel+.8*sole,z*.923]])
  }
  return {key,far,scale,leg,body,girth,limb,skull,reach,ear,length,brush,tempo,colors:colors.map(rgb),
    siam,forest,persian,longhair,fox,lynx,kit,wild,cat,bear,bandit,maskDog,collie,shepherd,short,dog,round,low,heavy,hips,chest,neck,head,nose,tail,legs}
}

function paint(geo,s,base) {
  const {leg,body:b,girth:g,fox,lynx,cat,kit,wild,bear,bandit,maskDog,collie,shepherd,short}=s
  const {position:p,normal:n}=geo.attributes,colors=new Float32Array(p.count*3)
  const [back,side,bib,dark]=s.colors,out=rgb(0),rufous=rgb(0x935839)
  for(let i=0;i<p.count;i++){
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),x=X/b,y=Y/g,z=abs(Z)/g
    const noise=sin(.586*X+.661*Y+1.737*Z)*cos(.212*X+.351*Z+1.935*Y)
    const edge=sin(.061*x+.084*y)*3.16+.983*cos(.451*x-.209*z)+noise
    const top=ease(-26,51,y)*(.547+.453*ease(44,8,z))
    const legMix=ease(-leg*.324,-leg*.709,Y)
    const underside=ease(-39,-74,y)*ease(leg*-.709,leg*-.281,Y)
    const throat=ease(85,139,x)*ease(31,1,y)
    const ruff=ease(74,133,x)*ease(193,151,x)
    out.copy(side).lerp(back,.087+.793*top).lerp(bib,underside*(bear?.09:.417))
    if(cat){
      const rib=x+.21*y+7.61*sin(.081*y+.024*z)+4.11*sin(.129*x+.09*y)
      const stripe=cos(rib*.182+.367*sin(y*.147+x*.021))
      const streak=ease(.091,.887,stripe)*ease(-64,16,y+11*sin(.137*x))*(1-legMix)
      const ring=legMix*ease(.37,.931,cos(.247*Y+.043*X+Z*.048))
      if(s.siam){
        const point=ease(-leg*.403,-leg*.974,Y+edge*1.562+(x>0?6:-9))
        out.lerp(bib,.482*throat+.187*underside).lerp(back,.38*point)
        out.lerp(dark,sat(1.07*point+.069*top))
      }else if(s.persian){
        const wool=ease(-27,-72,y+4.17*sin(x*.106+z*.224))
        const collar=ease(46,125,x)*ease(28,-18,y)
        out.lerp(bib,sat(.269*wool+.523*collar)).lerp(side,.376*legMix)
        out.lerp(back,.16*ease(.62,1,cos(.204*x+.093*y+.093*z)))
      }else if(s.forest){
        const bibZone=ease(48,116,x+.481*z-.587*y+edge*1.34)*ease(44,13,y)
        const chest=max(.936*bibZone,.819*underside,ease(-leg+73,-leg+48,Y+edge))
        const ink=sat(.844*streak+.311*top+.722*ring)
        out.lerp(dark,ink).lerp(buff,.387*ruff)
        out.lerp(bib,chest).lerp(white,chest**3)
      }else if(lynx){
        const y0=y+2.748*cos(x*.138+.044*z),j=floorBand(y0,19)
        const x0=x+7.947*j-3*cos(y*.074+z*.168)
        const d=hypot(wrap(x0,22),wrap(y0,19))
        const size=2.718+1.428*cos(j*817.913+floorBand(x0,22)*5.194)
        out.lerp(dark,ease(size+1.66,size-.87,d)*(.536+.396*legMix)*ease(3,34,z))
        out.lerp(bib,throat*.774+underside*.127)
      }else{
        out.lerp(dark,sat(streak*(wild?.482:.881)+.869*ease(11,2,z)*top+.704*ring))
        out.lerp(bib,throat*.898)
        if(!wild)out.lerp(white,ease(-leg+51,-leg+33,Y+.148*z+edge))
      }
    }else if(bear) {
      const cloak=ease(-41,102,x)*ease(-16,71,y)
      out.lerp(bib,.257*cloak).lerp(dark,.775*legMix+.156*underside)
      out.lerp(rufous,ease(93,169,x)*.183)
    }else if(collie){
      const collar=ease(29,13,abs(x-82-.427*y+edge))
      out.lerp(white,max(collar,ease(8,-6,y-.516*(x-104)+edge)*ease(61,101,x),ease(-leg*.452,-leg*.639,Y+edge)))
    }else if(shepherd||short){
      const saddle=ease(-22,12,y+16*cos(.051*x)+edge-13*ease(104,136,x))*ease(147,114,x)
      out.lerp(dark,short?.324+.376*top:saddle*.972)
      out.lerp(bib,short?sat(legMix*.73+throat*.216):.375*legMix)
    }else if(bandit||maskDog) {
      const cloak=ease(-84,7,y)*(.773+.204*cos(x*.071))
      out.lerp(bib,.276*cloak).lerp(dark,legMix*.942)
      out.lerp(dark,.581*ease(22,4,z)*top)
      out.lerp(bib,ruff*.31)
    }else if(fox){
      out.lerp(white,sat(throat+.87*underside+.196*ease(-98,-152,x)))
      out.lerp(dark,ease(-leg*.324,-leg*.644,Y+edge))
      out.lerp(back,.264*ruff*ease(43,11,z))
    }else{
      const agouti=.177+.175*cos(.169*x-.247*y+.095*z)
      const saddle=top*(.786+.173*cos(.03*x))
      out.lerp(dark,sat(.683*saddle+(.169+agouti)*top*ease(.23,.94,sin(.456*y+.872*x))))
      out.lerp(bib,sat(.549*legMix+.425*throat+.389*underside+.211*ruff))
      out.lerp(fawn,.206*ease(47,22,z)*ruff)
    }
    const shade=mask(s,out,X,Y,Z)
    const grain=base||s.far?1:1+.104*noise+.051*sin(.187*X+.21*Y+.283*Z)
    const occlusion=1-.146*ease(.017,-.816,n.getY(i))-.148*legMix*ease(35,12,z)
    shade.multiplyScalar(grain*occlusion).toArray(colors,i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(colors,3))
}
const floorBand=(x,w)=>Math.floor(x/w+.5)
const wrap=(x,w)=>x-w*floorBand(x,w)

function body(root,s) {
  const {leg,body:b,girth:g,limb:c,far,bear,bandit,low,cat,short,fox,heavy,chest,neck,head,legs}=s
  const field=makeField(max(1,g*.907)),{link,ball}=field
  const dip=short?-4:s.persian?-18:s.siam?-4:cat?-11:bear?-4:-12
  const rear=(bear?69:bandit?78:short?57:68)*g
  const waist=(bear?69:bandit?66:short?51:s.persian?66:s.forest?58:s.siam?49:cat?52:47)*g
  const depth=(bear?76:bandit?63:short?56:cat?64:68)*g
  const rumpX=s.hips[0]+8*b
  ball(0,[rumpX,dip+(s.forest?9:s.siam?7:0),0],[(bear?73:69)*b,rear,54*g],14*g,-.038)
  ball(1,[-24*b,dip,0],[104*b,waist,45*g],21*g,-.059)
  ball(2,[54*b,short?-11:bear?-9:-19,0],[88*b,depth,51*g],17*g,-.099)
  ball(2,[100*b,short?-13:bear?0:-14,0],[49*b,depth*.839,43*g],15*g,.214)
  link(1,[-101*b,34*g,0],[67*b,(short?31:35)*g,0],15*g,16*g,13*g)
  if(bear) {
    ball(2,[89*b,27*g,0],[66*b,58*g,43*g],16,-.046)
    ball(1,[-5*b,26*g,0],[115*b,42*g,45*g],22,.081)
    link(3,[115*b,25*g,0],[head[0]-27,head[1]+24,0],36*g,25*g,19)
    ball(1,[-41*b,-39*g,0],[79*b,41*g,41*g],18,.157)
  }
  if(bandit||s.maskDog)ball(1,[-76*b,21*g,0],[87*b,51*g,44*g],14,-.098)
  if(s.shepherd)link(1,[s.hips[0],26*g,0],[46*b,46*g,0],15*g,12*g,14)
  if(s.longhair){
    // Chest frill and a loose lower skirt. Keep the legs separate so a
    // drawn-up wrist can clear the long guard hair during the swing.
    ball(2,[111*b,-38*g,0],[53*b,57*g,48*g],18,.429)
    ball(1,[-31*b,-33*g,0],[99*b,(s.persian?46:37)*g,47*g],19,.012)
    ball(3,[neck[0]-7,neck[1]-14,0],[47*b,62*g,53*g],19,.226)
    ball(0,[-102*b,-34*g,0],[49*b,52*g,49*g],14,-.121)
  }
  const throat=short?36:fox?43:bear?47:s.siam?32:s.longhair?47:cat?39:45
  link(3,chest,neck,(heavy?49:46)*g,throat*g,18*g)
  link(3,neck,head,throat*g,(cat?31:bear?36:33)*g,16*g)
  ball(3,[neck[0]-3,neck[1]+6,0],[(low?49:43)*b,throat*g,39*g],14*g,.313)
  facialVolume(field,s)
  for(const [i,row] of legs.entries()){
    const [a,k,h,d,e]=row,id=18+i*4,front=i<2
    // A real axilla is a fold, not a membrane. Fielding the free limb
    // separately leaves both sides of that fold in the bind pose. The
    // upper cap blends into a sliding shoulder blade or pelvic muscle.
    const limb=makeField(c)
    const radius=(front?25:34)*c
    const cap=34+i
    const apex=[a[0]-(front?4:2)*c,-leg*(front?.031:.039),a[2]*(front?.609:.612)]
    const shoulder=[a[0]+(front?-11:s.cat?4:13)*c,-leg*(front?.192:.195),a[2]*(front?.797:.812)]
    const girth=(front?24:31)*c
    limb.ball(cap,apex,[(front?34:43)*c,min((front?64:58)*c,.351*leg),girth*.983],
      9*c,front?-.26:.343)
    limb.ball(id,shoulder,[(front?28:41)*c,min((front?49:55)*c,.32*leg),girth],
      9*c,front?-.387:s.cat?.323:.663)
    if(!front&&!short)limb.link(id,[a[0]-21,-22,a[2]*.864],[k[0]-(s.cat?21:31),-.347*leg,k[2]*.911],22*c,(s.cat?18:21)*c,10*c)
    limb.link(id,a,k,radius,(front?17.1:24)*c,8*c)
    limb.link(id+1,k,h,(front?16.51:19.2)*c,(front?10.3:11.2)*c,5.6*c)
    limb.ball(id+1,h,[12.13*c,12.41*c,10.06*c],3*c)
    limb.link(id+2,h,d,(front?10.31:10.73)*c,(front?9.3:9.6)*c,4*c)
    limb.link(id+3,d,e,9.3*c,8.52*c,4*c)
    limb.ball(id+3,[e[0]-6*c,e[1]+3*c,e[2]],[(bear?19:15.4)*c,(bear?12:10.6)*c,(bear?18:14)*c],4*c)
    const g=limb.mesh(far?4.65*c:1.946*c,far?164:3068,mesh=>paint(mesh,s,true))
    if(!far)relaxWeights(g,38,(x,y)=>.657*ease(-leg*.925,-leg*.641,y),3)
    blendSocketNormals(g,leg,field.distance,19*c)
    paint(g,s,false)
    const {position:p,_bones:bone,_blend:w}=g.attributes
    for(let j=0;j<p.count;j++){
      const y=p.getY(j)
      // A soft ramp, including the shoulder contribution below its
      // lower edge. Keep any bend into the elbow intact.
      const k=j*4
      let total=0
      for(let o=k;o<k+4;o++){
        const joint=bone.array[o]
        if(joint===id||joint===cap)total+=w.array[o]
      }
      if(!total)continue
      const u=ease(-leg*.418,-leg*.073,y)
      const t=ease(-leg*.137,leg*.096,y)
      if(!u) {
        for(let o=k;o<k+4;o++)if(bone.array[o]===cap)bone.array[o]=id
        continue
      }
      const first=Math.round(total*(1-u)),last=Math.round(total*t*u)
      // A low-slung shoulder can overlap the forearm in bind space.
      // Taper that residual lower-limb influence into the muscle cap.
      const lower=Math.round((255-total)*(1-ease(-leg*.226,-leg*.137,y)))
      bone.setXYZW(j,id,cap,front?2:0,id+1)
      w.setXYZW(j,first/255,(255-first-last-lower)/255,last/255,lower/255)
    }
    root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true})))
  }
  const geo=field.mesh(far?4.89:2.156,far?681:15152,mesh=>paint(mesh,s,true))
  if(!far)relaxWeights(geo,38,(x,y)=>.577*ease(neck[0]+3,neck[0]-39,x),3)
  paint(geo,s,false)
  root.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true})))
  return geo
}

function paws(root,s) {
  const {far,cat,legs,bear,bandit,fox,leg,limb:c,colors:[back,side,bib,dark]}=s
  for(const [i,row] of legs.entries()){
    const bone=21+i*4,[x,,z]=row[4]
    const depth=(bear?1.08:bandit?.85:cat?.915:1)*c
    const front=i<2
    const toes=bear||bandit?5:4
    const color=(s.siam?dark:s.persian?side:fox||bandit?black:bear?dark:s.collie||cat&&!s.lynx&&!s.wild?white:
      s.short||s.shepherd?bib:side.clone().lerp(bib,.417))
    if(far)continue
    for(let j=0;j<toes;j++) {
      const t=j-(toes-1)*.5
      const dx=x+(10.63-2.418*t*t)*c
      const dz=z+t*depth*(front?7.617:6.917)
      const h=depth*(bear?8.36:cat?6.734:6.11)
      const length=(bandit?13.27:cat?8.728:10.73)*c
      oval(root,[dx,-leg+h,dz],[length,h,4.826*depth],color.clone().multiplyScalar(.737+.152*sin(j*4)),
        9,[0,-.139*t,-.076]).userData.bone=bone
      if(!cat){
        const len=bear?8:bandit?5:3.47
        sweep(root,[[dx+length*.46,-leg+h*1.092,dz,2.067*depth],
          [dx+length*.912,-leg+h*.937,dz+t*.218,1.732*depth],
          [dx+length+len*c*.442,-leg+h*.633,dz+t*.482,1.041*depth],
          [dx+length+len*c*.79,-leg+1.226,dz+t*.786,.061]],6,4,bear?0x92745f:0x49382c).mesh.userData.bone=bone
      }
    }
  }
}

function tail(root,s) {
  const {far,tail:start,length,brush,cat,fox,bear,bandit,kit,wild,lynx,collie,short,colors:[back,side,bib,dark]}=s
  const rows=far?12:48
  const mesh=grid(root,rows,far?6:15,(u,v,put)=>{
    const tip=sqrt(max(.00001,1-ease(fox?.693:wild||lynx?.879:cat?.916:.769,1,u)))
    const bush=s.longhair?(.647+.542*sin(2.897*u)+.076*sin(7*tau*v+5.66*u)):
      short||s.siam?1.113-u*(short?.671:.473):cat&&!lynx?.943+.119*cos(3*u):.511+.587*sin(3.017*u)
    const width=brush*tip*bush
    const col=side.clone().lerp(back,ease(-.78,.61,cos(tau*v))*.691)
    if(s.siam)col.lerp(dark,.894+.094*ease(0,.29,u))
    else if(s.persian)col.lerp(bib,.247*ease(.691,-.783,cos(tau*v)))
    else if(fox||collie)col.lerp(white,ease(.727,.831,u+.039*sin(tau*v*4)))
    else if(lynx)col.lerp(black,ease(.527,.646,u))
    else if(bandit||cat){
      const wave=cos(u*(bandit?35.782:wild?32.997:51.063)+.483*sin(tau*v))
      const weight=max(ease(.846,.919,u),ease(-.253,.51,wave)*(wild?ease(.244,.544,u):1))
      col.lerp(kit?dark:bandit?black:charcoal,weight*(s.forest?.763:1))
      if(s.forest)col.lerp(bib,.31*ease(.1,-.79,cos(tau*v)))
      if(bandit)col.lerp(bib,(1-weight)*.741)
    }else col.lerp(dark,(bear?.2:.84)*ease(.672,.926,u))
    put(start[0]-length*u,start[1]+width*cos(tau*v),width*sin(tau*v),col,.854+.124*sin(53*u+tau*v*8))
  },true)
  const assign=o=>{
    o.userData.bind=(p,i,bones,weights)=>{
      const u=T.MathUtils.clamp((start[0]-p.x)/length*8-.5,0,7)
      const n=Math.floor(u),w=Math.round(255*(u-n))
      bones.push(10+n,min(17,11+n),0,0)
      weights.push(255-w,w,0,0)
    }
  }
  assign(mesh.mesh)
  if(!far){
    fur(mesh,bear?176:brush>=26?1670:697,min(17,brush*.536),min(1.71,brush*.059),1,83)
    assign(root.children.at(-1))
  }
}

export function buildCarnivore(key,far=false) {
  const s=anatomy(key,far),root=new T.Group()
  const geo=body(root,s)
  const face=features(root,s,geo)
  tail(root,s)
  paws(root,s)
  const unit=s.scale*.001
  const geometry=weightedGeometry(root,unit)
  const m=a=>a.map(v=>v*unit)
  const anchors={skin:38,hips:m(s.hips),chest:m(s.chest),neck:m(s.neck),head:m(s.head),
    ears:face.ears.map(m),eyes:face.eyes.map(m),jaw:m(face.jaw),nose:m(s.nose),
    tail:m(s.tail),tailLength:s.length*unit,brush:s.brush*unit,
    legs:s.legs.map(row=>row.map(m)),scale:s.scale,tempo:s.tempo}
  const tip=s.nose[0]+s.skull*9,end=s.tail[0]-s.length
  const span=(tip-end)*unit
  const fit=max((s.leg+s.head[1]+s.ear+46)*.957,(tip-end)*.771)*unit
  const focus=m([(tip+s.tail[0]-s.length*.584)*.5,(s.head[1]+s.ear+52-s.leg)*.5,0])
  return {geometry,anchors,span,foot:-s.leg*unit,fit,focus}
}
