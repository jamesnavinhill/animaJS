import * as T from 'three'
import {hoofMeasures} from '../src/wildlife-gaits.js'
import {makeField,weightedGeometry,relaxWeights,blendSocketNormals} from './skin-field.mjs'
import {oval,sweep,grid,profile,pi,tau,ease,mix,sat,rgb} from './sculpt.mjs'
import {crown} from './antlers.mjs'
import {portrait,portraitField} from './portraits.mjs'
import {breeds,conformation,stockTrunk,stockColor,farmExtras,fleece} from './livestock.mjs'

const {sin,cos,abs,min,max,sqrt,hypot}=Math
// Shoulder height (metres), limb length, body length/depth/width, neck
// length/girth, skull, ears and cannon thickness. The sculpt
// uses a shared anatomical coordinate system before conversion to metres.
const species={
  ...breeds,
  'red-deer':     [1.328,219,1.04,1.03,1.02,1.02,1.21,1.06,1.01,1.04,'stag',0x673f27,0xac6b39,0xe5c48d,0x443028],
  'red-hind':     [1.117,223,1.02,.97,.966,1.04,.89,.98,1.1,.94,'hind',0x82482a,0xc17c47,0xf1d697,0x56372b],
  'red-deer-calf':[.672,231,.928,.91,.856,.928,.921,1.091,1.17,.933,'calf',0x744522,0xb57b41,0xecc88e,0x593a29],
  'roe-deer':     [.739,230,.982,.918,.87,1.044,.891,.89,1.21,.88,'roe',0x823822,0xb85d2a,0xf4ddae,0x57352b],
  'roe-doe':      [.713,228,.96,.907,.86,1.02,.794,.89,1.27,.843,'doe',0x904724,0xbc6c36,0xf9dfab,0x583727],
  'roe-fawn':     [.438,232,.926,.851,.809,.887,.954,1.087,1.176,.862,'fawn',0x633f2c,0xa26b3e,0xead6b4,0x553727],
  'fallow-deer':  [1.006,216,1.016,1.024,.972,1.0,1.058,.984,1.16,.978,'fallow',0x71442b,0xc8844b,0xf8e6c6,0x543b29],
  'fallow-doe':   [.878,222,.983,.95,.951,1.006,.848,.95,1.17,.927,'dama',0x89512c,0xd18c52,0xffedcd,0x67452e],
  'sika-deer':    [.902,210,1.006,1.05,1.0,1.01,1.13,.955,1.02,1.01,'sika',0x512d1d,0x8c4a2a,0xedc898,0x362920],
  chamois:        [.78,201,.978,.966,.936,.947,1,.896,.921,1.043,'chamois',0x573725,0x9c6736,0xf2d7ac,0x2a211d],
  'alpine-ibex':  [.941,183,1.005,1.07,1.11,.88,1.154,1,.76,1.196,'ibex',0x5c5140,0x9e886e,0xd6c6aa,0x473e33],
  mouflon:        [.821,179,1.044,1.08,1.04,.876,1.19,.966,.748,1.066,'ram',0x532c20,0xa3592f,0xf0dec0,0x302320],
  'european-bison':[1.813,192,1.091,1.208,1.21,.92,1.441,1.177,.863,1.486,'bison',0x4e3728,0x654636,0xa77b50,0x291e1a],
  'eurasian-elk': [1.928,241,.985,.99,.96,.954,1.1,1.08,1.19,1.134,'elk',0x39271f,0x594033,0xc1aa90,0x291e1a],
  reindeer:       [1.14,194,1.04,1.06,1.08,1.053,1.246,.966,.95,1.184,'caribou',0x473a2e,0x796456,0xe7d5b9,0x32281f],
  'wild-boar':    [.936,151,1.056,1.087,1.106,1.014,1.202,1.045,1.048,1.181,'boar',0x302824,0x624f42,0x9d8b72,0x261e1d],
  'wild-sow':     [.791,158,1.034,1.019,1.024,1.008,1.114,.977,1.019,1.067,'sow',0x463b32,0x786457,0xafa08b,0x322520],
  'boar-piglet':  [.354,148,.924,.928,.916,.894,.964,1.046,1.101,.954,'piglet',0x723718,0xb46a32,0xf6d185,0x452b20],
}

function anatomy(key,far) {
  const [height,leg,body,depth,width,length,neck,skull,ear,calibre,type,...palette]=species[key]
  const [period,stride,run]=hoofMeasures[key]
  if(Object.hasOwn(breeds,key))
    return conformation({key,far,height,leg,body,depth,width,length,neck,skull,ear,calibre,type,period,stride,run,palette:palette.map(rgb)})
  const suid=['boar','sow','piglet'].includes(type),heavy=type==='bison',elk=type==='elk'
  const young=['fawn','calf','piglet'].includes(type)
  const goat=['ibex','chamois','ram'].includes(type)
  const roe=['roe','doe','fawn'].includes(type)
  const fallow=['fallow','dama'].includes(type)
  const shaggy=heavy||type==='stag'||type==='caribou'||suid&&!young
  const shoulder=(suid?86:heavy?93:goat?80:elk?84:74)*depth
  const unit=height/(leg+shoulder),tailX=-body*(suid?162:157)
  const front=body*(suid?100:heavy?108:99),back=-body*102
  const hips=[back,heavy?11:13,0],chest=[front,9,0]
  const poll=suid?[front+74*length,young?18:8,0]:heavy?[front+106,-14,0]:
    [front+length*(elk?110:young?93:106),length*(elk?83:goat?102:young?134:132),0]
  const throat=[front-12,suid||heavy?9:24,0]
  const nape=[mix(throat[0],poll[0],.49)-(suid?0:8),mix(throat[1],poll[1],.49)+8,0]
  const skullTilt=suid?(young?-.28:-.364):heavy?-.833:elk?-.498:goat?-.478:-.374
  // Facial coordinates run from the poll towards the muzzle.
  function face(x,y,z=0) {
    return [poll[0]+skull*(x*cos(skullTilt)-y*sin(skullTilt)),poll[1]+skull*(y*cos(skullTilt)+x*sin(skullTilt)),z*skull]
  }
  const muzzle=heavy?73:suid?young?79:101:elk?101:young?66:roe?72:goat?74:85
  const tail=[tailX+(suid?5:6),depth*(suid?37:heavy?29:41),0]
  return {key,far,height,leg,body,depth,width,length,neck,skull,ear,calibre,type,period,stride,run,suid,heavy,elk,young,goat,
    roe,fallow,shaggy,unit,hips,chest,poll,throat,nape,tail,face,skullTilt,muzzle,palette:palette.map(rgb)}
}

function legsFor(s) {
  const {leg,body,width,hips,chest,suid,heavy,calibre:c}=s
  const limbs=[]
  for(let i=0;i<4;i++) {
    const fore=i<2,side=i%2?1:-1,z=side*(fore?29:31)*width
    if(s.equine){
      // In a standing Warmblood the forearm reaches the knee at about
      // 27% of wither height. The rear cannon is longer, with a higher hock.
      const H=s.height/s.unit,flank=fore?s.chest[0]:s.hips[0]
      const rise=s.young?.027:s.type==='pony'?-.024:0
      const pos=(u,h,lateral)=>[flank+u*H,(h+rise)*H-leg,z*lateral]
      limbs.push(fore?[
        pos(.064,.668,.976),pos(-.071,.512,1.046),
        pos(-.083,.272,.847),pos(-.119,.104,.708)
      ]:[
        pos(-.024,.804,.946),pos(.039,.529,1.048),
        pos(-.065,.324,.947),pos(-.04,.099,.787)
      ])
      continue
    }
    if(s.ox){
      const H=s.height/s.unit,flank=fore?s.chest[0]:s.hips[0]
      const pos=(u,h,lateral)=>[flank+u*H,h*H-leg,z*lateral]
      limbs.push(fore?[
        pos(.039,.668,1.023),pos(-.095,.478,1.068),
        pos(-.042,.26,.943),pos(-.076,.086,.847)
      ]:[
        pos(-.04,.773,1.068),pos(.065,.542,1.134),
        pos(-.087,.298,1.121),pos(-.044,.089,1.048)
      ])
      continue
    }
    const x=fore?chest[0]:hips[0],k=leg/218
    const toe=fore?x-(suid?3:12):x-(s.equine||s.ox?14:7)
    limbs.push([
      [x,fore?4:11,z],
      [x+(fore?-1:1)*k*(fore?36:37),-leg*(fore?.341:.337),z*1.07],
      [x+(fore?-12:-25)*k,-leg*(fore?.642:.648),z],
      [toe-6.1*c,-leg+(suid||heavy?17.2:18.3)*c,z*.938]
    ])
  }
  return limbs
}

// A connected surface from the croup through the neck. Each pair of
// shoulder blades and haunches blends into the rib cage in bind space.
function trunk(root,s,legs) {
  const {far,body:b,depth:d,width:w,neck:r,skull:k,suid,heavy,elk,goat,young,roe,shaggy,face,muzzle,skullTilt,poll,throat,nape}=s
  const f=makeField()
  const ball=(id,p,a,soft,angle=0)=>f.ball(id,p,a,soft,angle)
  const deep=suid||heavy
  if(s.domestic)stockTrunk(f,s)
  else {
  ball(0,[-93*b,(heavy?16:13)*d,0],[(heavy?62:69)*b,(suid?53:heavy?57:49)*d,(heavy?42:47)*w],16,-.053)
  ball(1,[-9*b,(heavy?8:suid?3:8)*d,0],[111*b,(heavy?66:suid?65:54)*d,49*w],16,-.129)
  ball(2,[66*b,(heavy?11:3)*d,0],[77*b,(deep?72:64)*d,48*w],16,-.023)
  f.link(1,[-104*b,50*d,0],[71*b,53*d,0],13*d,(deep?19:14)*d,11)
  ball(2,[75*b,47*d,0],[50*b,(suid?33:heavy?45:elk?34:24)*d,29*w],14,.09)
  if(heavy) {
    ball(2,[109*b,11*d,0],[61*b,80*d,56*w],16,-.17)
    f.link(2,[74*b,66*d,0],[127*b,47*d,0],34*d,38*d,11)
    ball(3,[127*b,-24*d,0],[53*b,57*d,46*w],13,-.31)
    ball(11,[157*b,25*d,0],[63*b,43*d,41*w],12,-.783)
  }
  if(suid) ball(0,[-105*b,8*d,0],[53*b,56*d,51*w],13,.18)
  f.link(3,throat,nape,(deep?45:39)*r,(deep?40:32)*r,17)
  f.link(11,nape,[poll[0]-(suid?13:9),poll[1]-(deep?0:4),0],
    (deep?40:32)*r,(suid?22:heavy?22:young?22.1:18.9)*r,11)
  if(shaggy&&!suid) f.link(3,[throat[0]+12,throat[1]-31,0],[nape[0]+13,nape[1]-22,0],(heavy?33:19)*r,20*r,12)
  if(suid) f.link(3,[86*b,57*d,0],face(4,21),18*r,11*r,10)
  }
  const head=portraitField(f,s)
  for(const [i,[a]] of legs.entries()){
    const fore=i<2,mass=suid?1.12:heavy?1.173:1
    const cap=14+i,x=a[0]-(fore?13:7)*b,z=a[2]
    if(s.equine||s.ox){
      // A scapula sits flat against the side of the ribs. It runs from
      // beneath the withers down and forwards to the point of shoulder.
      const dairy=s.ox,sign=i%2?1:-1
      if(fore){
        f.link(cap,[70*b,51*d,sign*31*w],[112*b,1*d,z*1.151],13.41*w,15.14*w,11.44)
        f.ball(cap,[95*b,1.3*d,z*1.29],[26*b,52*d,12*w],11,-.49)
        f.ball(cap,[107*b,-26*d,z*.984],[26*b,32*d,14*w],13,-.157)
      }else{
        f.ball(cap,[-113*b,3*d,z*1.112],[(dairy?34:37)*b,52*d,21*w],13,-.247)
        f.link(cap,[-139*b,22*d,z*.972],[-119*b,-23*d,z*.96],18*w,22*w,12)
        f.ball(cap,[-95*b,-12*d,z*.907],[32*b,37*d,19*w],15,-.29)
      }
      continue
    }
    // Model the moving shoulder blade in the continuous trunk. Only
    // the free portion of the limb needs to pass under the armpit.
    f.ball(cap,[x,(fore?-8:-7)*d,z*(fore?.731:.739)],
      [(fore?33:41)*b*mass,min((fore?57:55)*d,s.leg*.356),(fore?24:26)*w],18,fore?.303:-.356)
  }
  for(let i=0;i<4;i++)limb(root,s,head,legs[i],i,f.distance)
  const patterned=s.fallow||s.young||s.type==='sika'||s.type==='ram'
  const budget=s.equine?14700:s.elk?14700:s.domestic?16800:s.shaggy?17800:18500
  const g=f.mesh(far?3.77:patterned?1.52:1.757,far?(suid?684:s.elk?521:s.fallow?551:654):budget,
    geo=>paint(geo,s,head,true,true))
  if(!far)relaxWeights(g,34,(x,y)=>.768*ease(-s.leg*.602,-s.leg*.417,y)*ease(43,10,y)*ease(178,114,abs(x/s.body)),4)
  head.bind(g)
  paint(g,s,head,false,true)
  if(s.wool||s.camel)fleece(g,s)
  root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true})))
  if(!far&&shaggy&&!s.wool) guardHairs(root,g,s)
  return {g,head:head.s}
}

// The axilla and the inside of a thigh are separate surfaces. Keep the
// back continuous and slide a proximal cap underneath it. No belly vertex
// is allowed to follow the wrist, even in a fully collected canter.
function limb(root,s,head,row,i,distance) {
  const {leg,body:b,depth:d,width:w,calibre:c,suid,heavy,far,equine,ox}=s
  const fore=i<2,[a,k,h,j]=row,id=18+i*4,cap=14+i
  const f=makeField(max(.78,c*.887))
  const top=(fore?equine?14.1:16.8:23.1)*w
  const mass=suid?1.071:heavy?1.107:equine||ox?1.033:.973
  const hip=fore?2:0
  const side=a[2]
  f.ball(cap,[a[0]-(fore?13:7)*b,(fore?3:2)*d,side*.616],
    [(fore?equine?27:33:39)*b*mass,min((fore?49:56)*d,leg*.391),(fore?18:21)*w],14,fore?.417:-.302)
  if(fore) {
    if(heavy)f.ball(cap,[a[0]-6,-33,side*.831],[41,64,28],16,-.095)
    f.link(cap,[a[0]-14,13*d,side*.768],[k[0]+15,k[1]+13,k[2]*.94],23*w,15*c,9)
    f.ball(id,[a[0]-(equine?24:ox?16:10),-leg*(ox?.124:.148),side*.946],[(equine?20:ox?24:29)*b*mass,min((equine?32:ox?36:43)*d,leg*.277),(equine?14.6:16.7)*w],9,-.263)
    if(equine||ox){
      f.link(id,[a[0]-12,4*d,side],[k[0]+5,k[1]+4,k[2]],(equine?16.7:20)*w,(equine?11.2:14)*c,11)
      f.link(id+1,[k[0]+8,k[1]+10,k[2]],[h[0],h[1]+6,h[2]],13*c,7*c,6)
    }
  }else{
    const low=[k[0]-21,k[1]+9,side*.964]
    if(equine||ox) {
      // The semitendinosus tapers down the back of the thigh. Leave
      // room ahead of it for the stifle to rise below the flank.
      f.ball(id,[a[0]-5*b,-9*d,side*.841],[(equine?34:32)*b,44*d,20.54*w],11,-.236)
      f.link(cap,[a[0]-14*b,8*d,side*.928],[a[0]-8*b,k[1]+9*d,side*.956],22*w,16*w,13)
      f.link(id,[a[0]-12*b,k[1]+22*d,side*.93],[h[0]+7,h[1]+18*d,h[2]],23*w,8*c,8)
      f.link(id+1,[k[0]-9,k[1]+3,side],[h[0]+9,h[1]+16,h[2]],18*c,9.3*c,8)
    }else{
      f.ball(id,[a[0]-8*b,-leg*.152,side*.844],[37*b,min((suid?48:49)*d,leg*.316),22*w],13,-.292)
      f.link(id,[a[0]-17*b,-23*d,side*.918],low,25*w,16*c,11)
    }
  }
  f.link(id,a,k,top*mass,(fore?14:18)*c,11)
  f.link(id+1,k,h,(fore?12:16)*c,(fore?8.21:8.98)*c,6)
  f.link(id+2,h,j,(fore?6.6:7.1)*c,5.04*c,4)
  f.ball(id+1,h,[(equine?9.35:9.21)*c,(equine?12.14:10.86)*c,8.52*c],3)
  if(equine&&!fore)f.ball(id+1,[h[0]-7.4*c,h[1]+5.96*c,h[2]],[5.46*c,9.37*c,5.985*c],3,-.332)
  f.ball(id+2,j,[7.03*c,8.21*c,6.86*c],2.7)
  f.link(id+3,j,[j[0]+4.46*c,equine||ox?-leg+9.66*c:j[1]-10.11*c,j[2]],6.12*c,5.76*c,2)
  const g=f.mesh(far?4.7*c:1.886*c,far?144:suid?2014:2482,geo=>paint(geo,s,head,true))
  if(!far)relaxWeights(g,34,(x,y)=>.694*ease(-leg*.927,-leg*.612,y),4)
  const {position:p,_bones:ids,_blend:massByte}=g.attributes
  if(equine||ox){
    // Project the whole proximal sleeve onto the joint, including the
    // inside of the gaskin. Distance-field ownership alone changes too
    // abruptly where a thick thigh overlaps a narrow lower leg.
    for(let n=0;n<p.count;n++){
      const x=p.getX(n),y=p.getY(n)
      if(y<h[1]+13*c)continue
      const rear=fore?0:ease(-7,43,(a[0]-x)/b)
      const leading=fore?ease(10,48,(x-k[0])/b):0
      const level=y+.18*(k[0]-x)*(fore?-.48:1)
      const lower=ease(k[1]+(fore?14:22)*c,max(h[1]+13*c,k[1]-(fore?22:31)*c),level)
      const weight=ease(a[1]+(fore?27:4)*d,k[1]+(fore?13:8)*d,y)
      const free=(1-lower)*weight*(1-(fore?.337*leading:.582*rear))
      const fixed=(1-free-lower)*ease(-.083*leg,.172*leg,y)
      const lo=Math.round(255*lower),up=Math.round(255*free)
      const base=min(255-lo-up,Math.round(255*fixed))
      ids.setXYZW(n,id,cap,hip,id+1)
      massByte.setXYZW(n,up/255,(255-lo-up-base)/255,base/255,lo/255)
    }
  }else for(let n=0;n<p.count;n++){
    const y=p.getY(n)
    if(y<-.57*leg)continue
    let proximal=0,distal=0
    for(let o=n*4;o<n*4+4;o++){
      const bone=ids.array[o],w=massByte.array[o]
      if(bone===id||bone===cap)proximal+=w
      if(bone===id+2)distal+=w
    }
    if(!proximal||distal)continue
    const posterior=fore?0:ease(8,41,(a[0]-p.getX(n))/b)
    const capWeight=ease(-leg*(fore?.437:.424+.073*posterior),-leg*(fore?.071:.076+.114*posterior),y)
    const blend=ease(-leg*.057,leg*.124,y)
    const free=Math.round(proximal*(1-capWeight))
    const fixed=Math.round(proximal*blend*capWeight)
    const lower=Math.round((255-proximal)*ease(-.123*leg,-.228*leg,y))
    ids.setXYZW(n,id,cap,hip,id+1)
    massByte.setXYZW(n,free/255,(255-fixed-free-lower)/255,fixed/255,lower/255)
  }
  // Lay the fetlock on the cannon. The short pastern bends between
  // there and the coronet, leaving the rigid hoof free to roll about
  // its toe. This uses the same four controls as the other ungulates.
  if(equine){
    for(let n=0;n<p.count;n++){
      const y=p.getY(n)
      if(y>j[1]+13*c)continue
      const t=ease(-leg+10.43*c,j[1]-.64*c,y)
      ids.setXYZW(n,id+2,id+3,0,0)
      massByte.setXYZW(n,t,1-t,0,0)
    }
  }
  blendSocketNormals(g,s.leg,distance)
  paint(g,s,head)
  if(s.wool||s.camel)fleece(g,s)
  root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true})))
}

// Broken rows on the back of a juvenile, thinning over the shoulder.
// Markings are evaluated in bind space. Each side has its own gaps,
// streaks and pairs instead of a repeating grid of white circles.
function rosettes(x,y,Z,noise) {
  const sign=Z<0?-1:1,z=abs(Z)
  const flank=ease(-147,-123,x)*ease(96,44,x)*ease(1,21,z)
  if(!flank||y< -28||y>69)return 0
  let value=0
  for(let row=0;row<5;row++){
    const pitch=17.87+row*1.63
    const u=x/pitch+row*.334+sign*.214
    const k=Math.round(u),seed=k*73.629+row*35.743+sign*16.442
    const xx=(u-k)*pitch+3.3*sin(13.13*seed)
    const yy=y-54+row*15.46-4*sin(.028*x-.56*row)+.061*x-3.63*cos(4.27*seed)
    const shape=sin(seed*3.23)
    const rx=5.46+1.79*shape,ry=3.36+1.02*cos(32.83*seed)
    const d=hypot(xx/rx,(yy+.18*xx)/ry)+.104*noise
    const density=ease(-.99,-.311,sin(seed*8.74)+.409-.136*row)
    value=max(value,ease(1.48,.438,d)*density*(.731+.278*sin(seed*2.365)))
  }
  return value*flank*ease(-25,7,y)
}

function paint(g,s,head,base=false,trunk=false) {
  const {type,suid,heavy,elk,young,goat,roe,fallow,leg,body,depth,skull,skullTilt,muzzle,poll,far}=s
  const [back,side,buff,deep]=s.palette
  const snow=rgb(0xffefd5),cream=rgb(0xf7ddaf),black=rgb(0x241d19)
  const {position:p,normal:n}=g.attributes,col=[]
  const spot=type==='sika'||!suid&&(fallow||young)
  const c=rgb(0)
  for(let i=0;i<p.count;i++){
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),z=abs(Z),x=X/body,y=Y/depth,ny=n.getY(i)
    if(s.domestic){
      col.push(...head.tone(stockColor(s,c,x,y,Z,ny,trunk),X,Y,Z))
      continue
    }
    const fx=((X-poll[0])*cos(skullTilt)+(Y-poll[1])*sin(skullTilt))/skull
    const fy=((Y-poll[1])*cos(skullTilt)-(X-poll[0])*sin(skullTilt))/skull
    const face=ease(-5,21,fx)*ease(-47,-16,fy)
    const legMix=ease(-44,-95,Y),noise=base?0:sin(X*7.71+Y*6.055+Z*6.321)*sin(X*1.713-Z*2.381+Y*.736)
    const stripe=ease(37,71,y)*ease(141,83,x)
    c.copy(side).lerp(back,.14+.65*stripe)
    const flank=ease(-7,-41,y)*(1-legMix)*(1-ease(62,115,x))
    c.lerp(buff,flank*(suid?.23:heavy?.085:.71))
    if(!suid&&x<119) {
      const area=ease(-154,-123,x)*ease(96,65,x)
      c.lerp(deep,(roe?.34:.53)*ease(13,2,z)*stripe)
      if(spot&&young){
        c.lerp(back,.31*ease(-11,46,y)*area)
        c.lerp(snow,rosettes(x,y,Z,noise))
      }else if(spot) {
        const yy=y-4*sin(x/49)-1.06*cos(x/17+y*.117)+.21*noise,band=Math.floor((yy+19)/16)
        const xx=(x+band*27.4+sin(band*9.73)*5+1.12*sin(.069*x+.132*y))/21.6
        const local=xx-Math.floor(xx)
        const dist=hypot((local-.51)*18,(yy+19-band*16-7.9)*.993)
        const radius=(type==='sika'?3.11:fallow?3.97:4.63)+1.08*sin(Math.floor(xx)*5.92+band*17.64)
        const strength=area*ease(-24,-4,y)*ease(64,46,y)*ease(13,32,z)
        c.lerp(snow,strength*ease(radius+1.81,radius-1.6,dist)*(type==='sika'?.71:.97))
        if(fallow) c.lerp(cream,area*.82*ease(5,.5,abs(yy+18)))
      }
      const patch=hypot((x+159)/(roe?37:30),(y-17)/(roe?46:37))
      if(!heavy&&!elk&&type!=='ibex') {
        if(fallow||type==='sika')c.lerp(black,ease(1.38,1.08,patch))
        c.lerp(young?cream:roe||fallow?snow:buff,ease(1.12,.87,patch)*(young?.79:1))
      }
      if(type==='ram') {
        const saddle=abs((x+19+sin(y*.06)*9-y*.19)/48)**2.4+abs((y-28+4*sin(x*.047))/36)**2.8
        c.lerp(snow,.928*ease(1.45,.64,saddle)*ease(19,31,z))
        c.lerp(deep,.88*ease(-4,-19,y)*ease(-42,-23,y)*area)
      }
    }
    const fore=ease(65,118,x)*ease(-104,-25,Y)*(1-face)
    if(type==='stag'||type==='sika'||type==='ibex'||heavy||elk||type==='ram')
      c.lerp(deep,fore*(.49+.26*ease(55,0,ny*60)))
    if(type==='caribou') c.lerp(cream,fore*ease(56,106,x)*(.76+.19*sin(y*.14)))
    c.lerp(elk?buff:deep,legMix*(suid||goat||heavy?.86:elk?.76:.48))
    if(!suid&&!heavy&&!elk&&type!=='chamois') c.lerp(buff,legMix*ease(27,10,z)*.56)
    c.lerp(deep,ease(-leg+49,-leg+11,Y)*(young?.51:.75))
    if(young&&!suid)c.lerp(cream,.359*legMix*ease(-leg+12,-leg+61,Y))
    if(suid) {
      if(young) {
        const yy=y-7.9*sin(.011*x+1.02)+1.83*cos(x*.062+.072*y)+.92*noise
        const mark=cos(.339*(yy+.042*x+1.8*sin(x/30)))+.267*sin(x*.126+y*.052)
        const strength=ease(-153,-96,x)*(1-ease(77,131,x))*ease(-39,-17,y)*ease(67,50,y)
        c.lerp(back,strength*.76*ease(.24,-.26,mark)).lerp(buff,strength*.818*ease(.061,.739,mark))
      } else {
        c.lerp(deep,ease(41,63,y)*.596)
        c.lerp(buff,ease(-48,-14,y)*ease(49,3,y)*ease(83,157,x)*.302)
        c.lerp(black,.371*ease(34,12,abs(y))*ease(24,7,z))
        c.lerp(deep,.321*ease(11,58,x)*ease(174,100,x)*ease(28,-38,y))
      }
    }
    if(heavy) {
      const cloak=ease(-32,85,x)*ease(-117,-18,y)
      c.lerp(deep,cloak*.627+ease(163,219,x)*.245)
      c.lerp(buff,ease(11,56,y)*ease(44,110,x)*ease(203,112,x)*.675)
      c.lerp(black,.684*face*ease(0,30,fx))
      c.lerp(buff,ease(-9,27,fy)*ease(29,12,fx)*ease(143,191,x)*.413)
    }
    const guard=.063*sin(.095*x+.831*y+z*.37)+.119*noise+.036*sin(x*.31-y*.142)
    c.multiplyScalar((far||base?1:1+guard)*(1-.135*ease(-.12,-.83,ny)))
    col.push(...head.tone(c,X,Y,Z))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
}

// A ridge of stiff bristles on boar, a dense bib on stags, and long
// pendant locks on the bison. The roots inherit the surface's skin bytes.
function guardHairs(root,g,s) {
  const {position:p,normal:n,color:c,_bones:ids,_blend:mass}=g.attributes
  const vertices=[],colors=[],normals=[],bones=[],weights=[],indices=[]
  let seed=2173
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const {suid,heavy}=s
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ny=n.getY(i),b=ids.getX(i)
    if(b===4||b===10||b===13||b>17&&(!heavy||b>22))continue
    const beard=heavy?ease(174,209,x)*ease(267,224,x)*ease(-47,-88,y)*ease(.671,-.29,ny):0
    const mane=heavy?ease(276,221,x)*max(beard,ease(-9,71,x)*ease(26,-39,y)*ease(-146,-81,y)*ease(.538,-.193,ny),
      .627*ease(12,86,y)*ease(-70,59,x)*ease(-.27,.47,ny),.45*ease(69,129,x)*ease(51,-19,y)*ease(-119,-72,y)):suid?ease(51,76,y)*ease(-136,-40,x)*ease(167,97,x)*ease(44,5,abs(z)):
      ease(48,122,x)*ease(s.heavy?65:117,16,y)*ease(-91,-50,y)*ease(.63,-.31,ny)
    if(mane<.114||random()>.648*min(1,mane*2))continue
    const a=vertices.length/3,h=(heavy?23+8*beard:18)*(.42+.74*random())*mane
    const w=(heavy?1.71:1.04)+random()*1.7,tone=(heavy?.776:.49)+random()*(heavy?.506:.823)
    const ridge=suid||heavy&&y>31
    const sweepBack=ridge?-.731:-.261+.18*beard+.223*(random()-.5)
    for(let k=0;k<3;k++){
      const side=k===0?-1:k===1?1:0
      vertices.push(x+(ridge?0:side*w)+(k===2?h*sweepBack:0),y+(k===2?h*(ridge?.9:-1):0),
        z+(ridge?side*w:0)+(k===2?n.getZ(i)*.236*h:0))
      const brightness=tone*(k===2?1.32:.92)
      colors.push(c.getX(i)*brightness,c.getY(i)*brightness,c.getZ(i)*brightness)
      normals.push(n.getX(i),ny,n.getZ(i))
      for(let j=0;j<4;j++){bones.push(ids.array[i*4+j]);weights.push(mass.array[i*4+j])}
    }
    if((ridge?n.getX(i)+.65*ny:z)>0)indices.push(a,a+2,a+1)
    else indices.push(a,a+1,a+2)
  }
  if(!indices.length)return
  const geo=new T.BufferGeometry()
  geo.setIndex(indices)
  for(const [name,values] of [['position',vertices],['normal',normals],['color',colors]]) geo.setAttribute(name,new T.Float32BufferAttribute(values,3))
  geo.setAttribute('_bones',new T.Uint8BufferAttribute(bones,4))
  geo.setAttribute('_blend',new T.Uint8BufferAttribute(weights,4,true))
  root.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true})))
}

function feet(root,s,legs) {
  const {far,calibre:c,leg,suid}=s
  for(let i=0;i<4;i++){
    const [x,y,z]=legs[i][3],k=c*(suid?.887:s.type==='caribou'?1.26:1)
    const bone=21+i*4
    if(far) {
      // Retain a heel and a pointed toe in the distant silhouette.
      const m=grid(root,3,5,(u,v,put)=>{
        const a=tau*v,r=u===1?0:u===0?.37:1
        put(x+5.88*c+cos(a)*11*k*r,-leg+max(0,(.72-u)*16*c),z+sin(a)*7*k*r,0x443832)
      },true).mesh
      m.userData.bone=bone
      continue
    }
    for(const sign of [-1,1]){
      const m=grid(root,8,11,(u,v,put)=>{
        const a=tau*v
        const [h,width,shift]=profile([[14.7,.1,1],[12.3,.57,1.9],[8.6,.88,3.8],[5.3,.94,5],
          [1.32,1,6.1],[.02,.92,6.4],[0,.02,6.2]],u)
        const toe=cos(a),near=sign*sin(a)
        put(x+shift*c+10.87*k*width*toe,-leg+h*c,
          z+sign*(3.25+3.77*near*width+.875*toe)*k,
          rgb(0x2d2623).lerp(rgb(0x887562),ease(.127,.741,u)*.74),
          .936+.157*sin(29*u)+.068*toe)
      }).mesh
      m.userData.bone=bone
      oval(root,[x-5.8*c,y+.27*c,z+sign*3.71*c],[2.43*c,4.87*c,2.38*c],0x574737,7,[0,.02,-.381]).userData.bone=bone
    }
  }
}

function tail(root,s) {
  const {far,suid,heavy,roe,fallow,tail:[x,y],type,palette:[back,side,buff,deep]}=s
  const len=heavy?165:suid?(s.young?34:68):roe?11:fallow?53:28
  const w=heavy?4.73:suid?3.52:roe?7:9.66
  const shape=[[x+8,y+7,0,w*.71],[x-8,y+1,0,w],[x-(heavy?27:16),y-.43*len,0,w*.86],
    [x-(heavy?28:14),y-.79*len,0,suid||heavy?w*(heavy?2.54:1.814):w*.58],[x-(heavy?37:11),y-len,0,.2]]
  const {mesh}=sweep(root,shape,far?5:16,far?4:9,(u,v,p)=>{
    if(suid||heavy)return u>.679?deep:back
    if(roe)return buff
    if(fallow&&p.x<x-13&&abs(p.z)<6)return 0x2d231f
    return p.x<x-11?side:buff
  })
  mesh.userData.bone=10
}

export function buildUngulate(key,far=false) {
  if(!Object.hasOwn(species,key))throw new RangeError('Unknown hoofed animal '+key)
  const s=anatomy(key,far),root=new T.Group()
  const legs=legsFor(s)
  const {g,head}=trunk(root,s,legs)
  if(!s.equine)feet(root,s,legs)
  const {ears,eyes,nose,jaw}=portrait(root,head)
  const tailChain=s.domestic?farmExtras(root,s,legs,g):null
  if(!s.domestic)tail(root,s)
  if(!s.domestic)crown(root,s)
  const geometry=weightedGeometry(root,s.unit)
  const m=a=>a.map(v=>v*s.unit)
  const anchors={skin:tailChain?38:34,hips:m(s.hips),chest:m(s.chest),neck:m(s.throat),nape:m(s.nape),head:m(s.poll),
    nose:m(nose),jaw:m(jaw),ears:ears.map(m),eyes:eyes.map(m),tail:m(s.tail),height:s.height,type:s.type,
    scale:1000*s.unit,toe:(s.equine?12.26:s.suid?8.89:10.23)*s.calibre*s.unit,period:s.period,stride:s.stride,run:s.run,legs:legs.map(l=>l.map(m)),
    feet:legs.map(l=>m([l[3][0]+5.91*s.calibre,-s.leg,l[3][2]]))}
  if(tailChain)anchors.tailChain=tailChain.map(m)
  if(s.equine)anchors.coronet=10.43*s.calibre*s.unit
  anchors.skullTilt=s.skullTilt
  const t=s.type,tip=s.face(s.muzzle+9,0)[0],top=s.heavy?130:s.suid?105:s.poll[1]+
    ({stag:211,roe:104,fallow:165,elk:152,ibex:166,ram:81,chamois:102,caribou:194,sika:133,
      highland:91,'wool-ram':66,billy:102,donkey:69}[t]??s.ear*51)
  const floor=-s.leg
  const span=s.unit*max(tip+173*s.body,top-floor)
  const focus=m([(tip-171*s.body)/2,(top+floor)/2,0])
  return {geometry,anchors,span,fit:s.unit*max((top-floor)*.911,(tip+174*s.body)*.734),foot:floor*s.unit,focus}
}
