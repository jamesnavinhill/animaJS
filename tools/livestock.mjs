import * as T from 'three'
import {grid,sweep,oval,profile,mix,ease,sat,rgb,tau,pi} from './sculpt.mjs'

const {sin,cos,hypot,min,max,exp,abs}=Math
// Shoulder height and proportions in the shared ungulate design frame.
// Herd variants differ in build and skeleton as well as pigment.
export const breeds={
  horse:         [1.617,214,1.083,1.06,1.062,1.073,1.074,1.002,1.01,1.17,'bay',0x482519,0x905027,0xc68a54,0x241919],
  'grey-horse':  [1.581,218,1.058,1.033,1.031,1.098,.976,1.018,.98,1.146,'grey',0x5d5c57,0xb5b3ab,0xe3dbc8,0x484441],
  'draft-horse': [1.662,196,1.145,1.153,1.257,1.025,1.298,1.097,1.028,1.376,'draft',0x57311d,0x9c5330,0xe9c889,0x3e231d],
  pony:          [1.025,177,1.074,1.128,1.179,.847,1.191,.979,.869,1.157,'pony',0x5c331e,0x934626,0xf2e5ce,0x331e18],
  foal:          [1.074,242,.879,.79,.798,.864,.809,1.081,1.174,1.058,'foal',0x6a3c2a,0xb37043,0xf3d7ab,0x543a2c],
  donkey:        [1.218,201,1.061,1.039,.978,.921,1.052,1.053,1.057,1.073,'donkey',0x54443a,0x907d68,0xe1cfaa,0x372c26],
  cow:           [1.482,221,1.171,.978,1.007,1.074,1.081,1.091,1.126,1.172,'holstein',0x201e1c,0x35312b,0xf5eddc,0x191818],
  'simmental-cow':[1.446,208,1.132,1.047,1.141,1.014,1.159,1.078,1.088,1.196,'fleck',0x82411f,0xb56837,0xfbead0,0x412a23],
  'highland-cow':[1.246,162,1.052,1.145,1.222,.951,1.301,1.07,.977,1.29,'highland',0x6a2f1e,0xa85321,0xd78d43,0x502714],
  bull:          [1.596,185,1.144,1.221,1.326,.983,1.448,1.117,1.02,1.48,'bull',0x302320,0x5a3725,0xa17547,0x211c1a],
  calf:          [.848,231,.977,.936,.879,.94,.967,1.108,1.156,1.111,'dairy-calf',0x34251f,0x68442d,0xf9efdb,0x271c19],
  'water-buffalo':[1.512,178,1.112,1.181,1.224,1.008,1.426,1.133,1.11,1.425,'buffalo',0x282522,0x46443d,0x847b70,0x20201f],
  sheep:         [.719,177,1.018,1.071,1.109,.883,1.152,1.113,.927,1.028,'sheep',0x9c8970,0xe0d4b8,0xffefcd,0x544638],
  ram:           [.849,174,1.058,1.139,1.174,.882,1.247,1.111,.938,1.176,'wool-ram',0x847356,0xd8c6a9,0xfde5c6,0x554331],
  lamb:          [.416,185,.924,.944,1.03,.897,1.087,1.163,1.069,.979,'lamb',0xb9ac91,0xefe3cc,0xfff1de,0x665342],
  goat:          [.791,193,1.021,1.025,1.022,.975,.941,.957,1.086,.976,'dairy',0xa18b69,0xe1d7bc,0xf7eed4,0x604e3d],
  'billy-goat':  [.904,184,1.068,1.086,1.119,1.03,1.239,1.077,1.053,1.121,'billy',0x513321,0xa76b41,0xf4dbb4,0x28211d],
  'goat-kid':    [.394,208,.914,.887,.855,.893,.897,1.064,1.341,.933,'kid',0x806344,0xb79066,0xffefd7,0x46382a],
  alpaca:        [.947,209,.922,1.062,1.016,1.136,1.069,.877,.918,1.072,'alpaca',0x8c5c37,0xc78e52,0xf8dfb0,0x63442d],
  llama:         [1.187,214,.992,1.031,.991,1.077,.941,.906,1.18,1.102,'llama',0x8b664c,0xb48c6a,0xf2ddbf,0x422f28],
  pig:           [.867,157,1.092,1.12,1.126,.942,1.135,1.241,1.078,1.156,'sow',0x9c6860,0xe4988c,0xf7c4a7,0x844842],
  'saddleback-pig':[.893,159,1.105,1.117,1.112,.967,1.143,1.223,1.067,1.187,'boar',0x211f20,0x413837,0xf5d9bb,0x281e20],
  piglet:        [.302,166,.933,.952,.986,.951,1.009,1.216,1.207,.995,'piglet',0xba7663,0xf2b399,0xffdcc2,0x78493c],
}

export function conformation(s){
  const {type:t,body:b,depth:d,width:w,length:l,leg,neck,skull}=s
  const equine=['bay','grey','draft','pony','foal','donkey'].includes(t)
  const ox=['holstein','dairy-calf','fleck','highland','bull','buffalo'].includes(t)
  const wool=['sheep','lamb','wool-ram'].includes(t)
  const camel=t==='llama'||t==='alpaca'
  const young=['foal','lamb','kid','dairy-calf','piglet'].includes(t)
  const suid=['boar','sow','piglet'].includes(t)
  const goat=!suid&&!ox&&!equine
  const chestX=(equine?111:ox?110:99)*b
  const hips=[-b*(equine?109:ox?108:102),equine?14:11,0],chest=[chestX,9,0]
  const shoulder=(equine?91:ox?92:goat?82:83)*d
  const unit=s.height/(leg+shoulder)
  const poll=equine?[chestX+(young?92:110)*l,138*l,0]:
    ox?[chestX+(young?92:t==='holstein'?113:t==='fleck'?106:93)*l,(young?101:t==='bull'?62:t==='buffalo'?56:t==='highland'?72:78)*l,0]:
      camel?[chestX+62*l,(t==='llama'?218:177)*l,0]:
        suid?[chestX+72*l,young?19:3,0]:[chestX+97*l,(wool?91:118)*l,0]
  const skullTilt=equine?(t==='donkey'?-.851:-.976):ox?(young?-.693:-.844):suid?(young?-.338:-.481):camel?-.244:wool?-.679:-.574
  const muzzle=equine?young?98:107:ox?young?88:98:camel?71:goat?young?67:wool?78:84:young?78:90
  const throat=[chestX-(equine?24:12),equine?33:ox?17:suid?6:23,0]
  const nape=[mix(throat[0],poll[0],.477)-(equine||camel?11:6),mix(throat[1],poll[1],.492)+(equine?12:9),0]
  const tail=[-b*(equine?167:ox?161:suid?156:147),d*(equine?52:ox?49:41),0]
  return {...s,domestic:true,equine,ox,camel,goat,wool,young,suid,unit,hips,chest,poll,throat,nape,tail,skullTilt,muzzle,
    pink:['holstein','fleck','dairy-calf','lamb','sheep','sow','piglet'].includes(t),
    whiteFace:t==='fleck'||t==='dairy-calf',faceWidth:t==='draft'?1.09:t==='foal'?1.019:t==='llama'?1.05:camel?1.091:wool?1.136:ox?1.127:suid?1.131:1,
    shaggy:wool||camel||t==='billy'||t==='highland',
    face(x,y,z=0){
      return [poll[0]+skull*(x*cos(skullTilt)-y*sin(skullTilt)),poll[1]+skull*(y*cos(skullTilt)+x*sin(skullTilt)),z*skull]
    }}
}

// Longitudinal stations give the ventral line, the topline and the
// half breadth. Separate the tucked flank and the loin from the deep
// rib cage. The sacrum is higher and much more angular in dairy cattle.
const equineBarrel=[
  [-169,12,16,2],[-161,-14,44,21],[-143,-32,68,39],[-119,-39,78,51],
  [-97,-34,79,51],[-76,-27,74,45],[-53,-35,68,43],[-19,-49,66,50],
  [17,-58,68,55],[47,-59,74,54],[71,-54,85,49],[89,-52,88,45],
  [107,-50,77,41],[126,-36,53,35],[143,-11,32,23],[152,8,11,1]
]
const cattleBarrel=[
  [-161,34,41,4],[-154,-8,70,25],[-138,-29,81,41],[-113,-37,89,54],
  [-86,-43,86,51],[-61,-57,80,49],[-35,-72,78,58],[0,-76,78,61],
  [29,-72,80,59],[63,-66,85,52],[84,-65,90,46],[102,-73,85,43],
  [118,-67,66,37],[128,-44,44,31],[139,-19,23,16],[144,5,8,1]
]
function barrel(f,s) {
  const horse=s.equine,rows=horse?equineBarrel:cattleBarrel
  const b=s.body,d=s.depth,w=s.width
  const left=rows[0][0],right=rows[rows.length-1][0]
  const profile=[]
  // Interpolate once per design unit. The distance function is sampled
  // hundreds of thousands of times while authoring a single near coat.
  for(let i=0;i<rows.length-1;i++){
    const a=rows[max(0,i-1)],p=rows[i],q=rows[i+1],r=rows[min(rows.length-1,i+2)]
    for(let x=p[0];x<q[0]||i===rows.length-2&&x===q[0];x++){
      const t=(x-p[0])/(q[0]-p[0])
      function sample(j){
        const m=(q[j]-a[j])*(q[0]-p[0])/(q[0]-a[0])
        const n=(r[j]-p[j])*(q[0]-p[0])/(r[0]-p[0])
        return p[j]+t*(m+t*(3*(q[j]-p[j])-2*m-n+t*(m+n+2*(p[j]-q[j]))))
      }
      const bottom=sample(1)*d,top=sample(2)*d
      profile.push([(top+bottom)*.5,(top-bottom)*.5,sample(3)*w])
    }
  }
  function shell(x,y,z) {
    const t=x/b-left,i=min(profile.length-2,max(0,Math.floor(t))),k=sat(t-i)
    const p=profile[i],q=profile[i+1]
    const center=mix(p[0],q[0],k),ry=mix(p[1],q[1],k),rz=mix(p[2],q[2],k)
    const v=(y-center)/ry,u=z/rz
    const width=horse?1-.076*v:1-.137*v+.099*ease(.62,.85,v)
    const r=hypot(u/max(.77,width),v)
    const cut=max(-t,t-profile.length+1)
    return max(cut*b,(r-1)*min(ry,rz))
  }
  // Overlap only in the binding falloff. The loin flexes between the
  // pelvic and thoracic anchors without adding a moving seam.
  for(const [id,start,end] of [[0,left,-48],[1,-56,46],[2,38,right]]){
    f.volume(id,[start*b,-88*d,-76*w],[end*b,99*d,76*w],.01,
      (x,y,z)=>max(shell(x,y,z),start*b-x,x-end*b))
  }
  if(horse){
    f.link(2,[23*b,63*d,0],[83*b,82*d,0],5.3*d,8.33*d,5.27)
    for(const sign of [-1,1]){
      f.ball(0,[-126*b,26*d,sign*26*w],[32*b,47*d,24.5*w],10,.043)
      f.link(0,[-101*b,65*d,sign*23*w],[-145*b,26*d,sign*31*w],14*w,14*w,8)
      f.link(2,[95*b,-32*d,sign*20*w],[123*b,-13*d,sign*18*w],19*w,16*w,10)
    }
  }else{
    f.link(1,[-116*b,80*d,0],[83*b,82*d,0],4.6*d,5.83*d,7.63)
    for(const sign of [-1,1]){
      f.ball(0,[-96*b,49*d,sign*39*w],[23*b,19*d,15*w],7,-.14)
      f.link(0,[-142*b,41*d,sign*32*w],[-111*b,57*d,sign*37*w],9*w,13*w,6)
      f.link(2,[98*b,-36*d,sign*14*w],[119*b,4*d,sign*16*w],22*w,17*w,12)
    }
  }
}

export function stockTrunk(f,s) {
  const {body:b,width:w,depth:d,equine,ox,camel,young,wool,goat,type:t,neck:r,throat,nape,poll}=s
  if(s.suid){
    // A long loin, full hams and low jowls distinguish the farm breeds
    // from the tall withers and sharply tapered head of a forest boar.
    f.ball(1,[-5*b,-1*d,0],[136*b,69*d,51*w],22)
    f.link(1,[-103*b,45*d,0],[77*b,49*d,0],24*d,20*d,16)
    f.ball(0,[-101*b,7*d,0],[64*b,65*d,54*w],18,-.087)
    f.ball(2,[67*b,-2*d,0],[68*b,63*d,48*w],17,-.036)
    f.link(3,throat,nape,46*r,36*r,16)
    f.link(11,nape,[poll[0]-8,poll[1]-3,0],35*r,23*r,17)
    f.link(3,[95*b,32*d,0],[poll[0]-11,poll[1]+13,0],28*r,17*r,15)
    f.ball(3,[s.chest[0]+21,-14*d,0],[49*b,41*d,41*w],13,-.032)
    f.link(11,[s.chest[0]+25,-28*d,0],s.face(13,-24),24*r,20*r,14)
    return
  }
  const heavy=t==='bull'||t==='buffalo'||t==='draft'
  const croup=wool?62:54
  const tall=camel?1.31:1
  const belly=wool?67:62
  const cX=-92
  if(equine||ox)barrel(f,s)
  else{
    f.ball(0,[cX*b,11*d,0],[60*b,croup*d,51*w],16,-.084)
    f.ball(1,[-12*b,4*d,0],[121*b,belly*d,54*w],21,-.024)
    f.ball(2,[61*b,(camel?9:5)*d,0],[76*b,(belly+2)*d,49*w],17,-.108)
    f.link(1,[-101*b,53*d,0],[43*b,50*d,0],(wool?20:15)*d,(wool?24:16)*d,13)
    f.ball(2,[73*b,46*d,0],[51*b,37*d,29*w],14,.171)
  }
  // Under the throat, the jugular groove narrows towards the head.
  if(s.ox&&['holstein','fleck','highland'].includes(t)){
    // Define the gland within the same skin field as the abdomen.
    // The higher rear attachment runs up between the thighs.
    const milk=t==='highland'?.861:1
    for(const sign of [-1,1]){
      f.ball(0,[-96*b,-55*d,sign*10*w],[36*b,40*d*milk,17*w],10,.137)
      f.link(0,[-119*b,-28*d,sign*10*w],[-108*b,-70*d,sign*11*w],13*w,21*w*milk,11)
      f.link(0,[-98*b,-74*d*milk,sign*12*w],[-63*b,-67*d,sign*11*w],19*w*milk,13*w,10)
    }
  }
  const span=s.chest[0],x=nape[0],y=nape[1]
  f.link(3,throat,nape,(equine?48:ox?49:41)*r,(equine?31:ox?39:31)*r,17)
  f.link(11,nape,[poll[0]-11,poll[1]-3,0],(equine?31:ox?39:31)*r,(ox?25:18)*r,14)
  if(equine){
    f.link(2,[span-21,17,0],[span+12,-4*d,0],34*w,25*w,12)
    f.link(3,[span+8,.036*y,0],[x+2,y-35,0],33*r,26*r,16)
    f.link(11,[x+4,y-29,0],[poll[0]-13,poll[1]-24,0],24.1*r,19.7*r,16)
    f.link(3,[92*b,71*d,0],[x-8,y+18,0],17*r,22.4*r,12)
    f.link(11,[x-9,y+19,0],[poll[0]-9,poll[1]+6,0],22.4*r,13.6*r,11)
    for(const sign of [-1,1]){
      f.link(3,[span-14,18,30*w*sign],[x+2,y-15,22*r*sign],11*r,5.1*r,10)
    }
  }else if(ox){
    f.link(3,[83*b,53*d,0],[x+5,y+9,0],36*r,28*r,17)
    f.link(2,[span-4,-35*d,0],[span+16,-19*d,0],26*r,21*r,13)
    f.link(11,[span+15,-16*d,0],[poll[0]-14,poll[1]-39,0],19*r,17*r,15)
    // Taper the dewlap into the brisket, with a much thinner leading edge.
    f.ball(3,[span+23,-18*d,0],[12*r,38*d,10*w],9,-.38)
    f.link(3,[span+34,-12*d,0],[x+13,y-35,0],11*r,10*r,9)
    f.link(11,[x+13,y-35,0],[poll[0]-5,poll[1]-46,0],9*r,7*r,9)
    f.ball(2,[span-9,-53*d,0],[24*b,20*d,26*w],10,.24)
    for(const sign of [-1,1]){
      f.link(2,[74*b,21,28*w*sign],[span-11,-38*d,29*w*sign],21*w,11*w,15)
    }
  }else{
    f.ball(3,[span+7,.6*y,0],[37*r,(wool?54:46)*tall*r,32*r],12,-.434)
    if(wool||camel){
      f.ball(0,[-104*b,5*d,0],[61*b,69*d,55*w],17)
      f.ball(2,[77*b,2*d,0],[72*b,76*d,53*w],19)
      f.link(3,[span,-21,0],nape,41*r,39*r,13)
    }
  }
}

function pattern(x,y,z) {
  const a=sin(.047*x+.864*sin(y*.063)+z*.029)+.62*cos(y*.074+.42*cos(.054*x)-.047*z)
  return a+.22*cos(.161*x+.167*y)*cos(.049*z)+.127*sin(.317*x+.274*y+z*.058)
}

const pearl=rgb(0xf0e3cc),white=rgb(0xf7f1e7),jet=rgb(0x211c1c)
const milkSkin=rgb(0xd19a87)
export function stockColor(s,col,x,y,z,ny,trunk=false) {
  const {leg,type:t,ox,wool,camel,equine,suid,young,palette:[back,side,buff,deep]}=s
  const v=abs(z)
  const backMix=ease(0,68,y)*(.53+.257*ease(38,1,v))
  const rump=.5+.5*cos(.03*x+.05*y)
  const belly=ease(-11,-81,y)*ease(163,88,abs(x))
  const lower=ease(-53,-163,y)
  const noise=sin(.493*x-.362*y+.126*z)*sin(2.42*x+5.23*y+1.141*z)
  col.copy(side).lerp(back,.076+backMix)
  col.lerp(buff,belly*.219)
  if(equine) {
    const satin=.047*sin(.072*x+.028*y)*cos(.09*z+.01351*y)
    const bay=ease(-102,-12,y)*ease(82,27,y)
    const muscle=cos(x*.086+y*.044)*ease(45,99,abs(x))*ease(-103,-8,y)
    col.multiplyScalar(.912+.11*rump+satin-.089*muscle-.049*bay+.046*noise)
    if(t==='bay'||t==='foal'||t==='draft'){
      const shade=ease(64,84,x)*ease(25,-3,y)*ease(-96,-62,y)
      col.lerp(deep,.264*shade+.173*ease(38,71,y)*ease(69,32,v))
      col.lerp(buff,.056*ease(-22,-47,y)*ease(91,13,abs(x)))
    }
    if(t==='grey'){
      const dapple=sin(x*.47+.31*sin(.47*z))*cos(y*.46+.23*sin(x*.31))*.321+
        .22*sin(.521*z+.33*x+.417*y)+.271*cos(x*.21-.45*y)
      const mid=ease(-54,24,y)
      col.lerp(back,.714*mid*ease(.091,.564,dapple))
      col.lerp(buff,.36*ease(-.27,-.55,dapple))
    }
    if(t==='pony')col.lerp(pearl,ease(-.26,-.478,pattern(x,y,z)+.82*sin(x*.037+.25)))
    if(t==='donkey'){
      col.lerp(deep,.611*max(ease(9,1,abs(x-85))*ease(12,61,y),ease(10,3,v)*ease(17,70,y)))
      col.lerp(buff,.543*belly)
    }
    const blackLegs=t==='bay'||t==='foal'||t==='grey'
    col.lerp(deep,lower*(t==='foal'?.471:blackLegs?.972:.38))
    if(t==='foal')col.lerp(buff,.789*ease(-112,-201,y*s.depth+noise*5))
    const socks=t==='draft'?46:t==='foal'?(x<0?56:38):t==='bay'?(x<0?z>0?34:18:z<0?8:-10):-12
    if(socks>0){
      const edge=sin(x*.253)*4+2.9*sin(z*.44)+noise*1.35
      col.lerp(pearl,ease(socks+3,socks-4,y*s.depth+leg+edge))
    }
    const fore=ease(36,111,x)*ease(42,151,y)
    col.lerp(deep,.553*fore*ease(34,8,v))
    col.lerp(blackLegs?jet:back,ease(-leg+24,-leg+14,y*s.depth)*.23)
  }else if(ox){
    if(t==='holstein'||t==='fleck'||t==='dairy-calf'){
      const value=pattern(x,y,z)+.238*cos(x*.091)-.372*belly
      const mark=max(ease(.082,-.067,value+(t==='fleck'?.125:0)),lower*.994)
      col.lerp(white,mark*.974)
      if(s.whiteFace)col.lerp(white,ease(142,207,x))
    }else if(t==='highland')col.lerp(buff,ease(-21,62,y)*(.411+.114*noise))
    else col.lerp(deep,.36*ease(3,114,x))
    if(trunk&&(t==='holstein'||t==='fleck'||t==='highland')){
      const front=ease(-47,-69,x),rear=ease(-148,-121,x),fold=ease(39,26,v/s.width)
      const skin=front*rear*fold*ease(-39,-65,y-.313*(x+97))
      col.lerp(milkSkin,skin*(.95+.043*noise))
    }
  }else if(suid) {
    if(t==='boar'){
      const centre=-21+.27*y+4*sin(.149*z)+3*cos(.071*y)
      col.lerp(buff,ease(68,59,abs(x-centre)))
    }else col.lerp(buff,ease(22,-72,y)*.596)
    col.lerp(deep,ease(157,239,x)*.401)
  }else if(wool||camel) {
    const wave=sin(1.421*x+.437*z+.887*y)*cos(.434*x+1.073*y)
    col.lerp(buff,.216+.187*wave)
    if(t==='llama')col.lerp(white,ease(.28,-.18,pattern(.81*x,y,z)))
    if(t==='wool-ram')col.lerp(deep,ease(62,107,x)*.366)
    col.lerp(deep,.532*lower)
  }else{
    if(t==='billy'||t==='kid'){
      col.lerp(jet,.816*ease(19,2,v)*ease(29,66,y))
      col.lerp(buff,.616*belly)
      col.lerp(deep,.833*lower)
      if(t==='kid')col.lerp(white,.814*ease(.12,-.141,pattern(x,y,z)))
    }
  }
  return col.multiplyScalar((1+.058*noise)*(1-.166*ease(-.11,-.917,ny)))
}

// Uneven locks follow the body down to the edge of the blanket. Warp
// the cells in rest space so the fleece does not slide as the neck bends.
export function fleece(g,s) {
  const {position:p,normal:n,color:c}=g.attributes
  const hash=(i,j,k)=>((Math.imul(i,257887921)^Math.imul(j,112430801)^Math.imul(k,1846752577))>>>0)/4294967296
  const wool=s.wool,area=wool?1:.778
  const scale=s.far?1/34:1/(wool?16.1:18.9)
  const q=new T.Vector3(),v=q.clone()
  for(let i=0;i<p.count;i++) {
    q.fromBufferAttribute(p,i)
    const {x,y,z}=q
    const front=(x-s.poll[0])*cos(s.skullTilt)+(y-s.poll[1])*sin(s.skullTilt)
    const weight=ease(-s.leg*.58,-s.leg*.318,y)*ease(24,-6,front)
    if(weight<=.001)continue
    const a=scale*x+.286*sin(.138*y+.071*z)
    const b=scale*y+.31*cos(.066*x+.11*z)
    const d=scale*z+.288*sin(.08*y+.067*x)
    const cx=Math.floor(a),cy=Math.floor(b),cz=Math.floor(d)
    let f=4,f2=4,h=0
    for(let j=cx-1;j<=cx+1;j++)for(let k=cy-1;k<=cy+1;k++)for(let l=cz-1;l<=cz+1;l++){
      const g=hash(j,k,l)
      const r=(a-j-.091-.818*g)**2+(b-k-.137-.742*hash(l,j,k))**2+(d-l-.107-.784*hash(k,l,j))**2
      if(r<f) {f2=f;f=r;h=g}
      else if(r<f2)f2=r
    }
    const ridge=ease(0,.348,f2-f)
    const nap=sin(.711*y+.263*x)*cos(.471*z-.319*x)*.817
    const raised=(2.91+3.68*ridge+2.17*h-3.46*f+nap)*weight*area
    q.addScaledVector(v.fromBufferAttribute(n,i),raised)
    p.setXYZ(i,q.x,q.y,q.z)
    const gain=1+weight*(.156*ridge+.151*h-.183*f+.063*nap-.193)
    c.setXYZ(i,c.getX(i)*gain,c.getY(i)*gain,c.getZ(i)*gain)
  }
  g.computeVertexNormals()
}

function strand(root,path,hue,n,side,bone,bend=.32) {
  const c=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)),false)
  const p=new T.Vector3(),v=p.clone(),lat=p.clone(),norm=p.clone()
  const g=new T.BufferGeometry(),pos=[],col=[],nor=[],idx=[]
  const edge=new T.Vector3(side?.139:.96,.16,side?.974:.119)
  for(let i=0;i<=n;i++){
    const u=i/n,r=profile(path,u)[3]
    c.getPoint(u,p);c.getTangent(u,v)
    lat.crossVectors(v,edge).normalize()
    norm.crossVectors(lat,v).normalize()
    for(let j=0;j<2;j++){
      const a=j?1:-1
      pos.push(p.x+a*lat.x*r,p.y+a*lat.y*r,p.z+a*lat.z*r)
      const light=.63+.33*u+.208*sin(j*3.1+u*5)+.093*j
      col.push(hue.r*light,hue.g*light,hue.b*light)
      nor.push(norm.x+lat.x*a*bend,norm.y+lat.y*a*bend,norm.z+lat.z*a*bend)
    }
    const q=i*2
    if(i<n)idx.push(q,q+1,q+2,q+2,q+1,q+3)
  }
  g.setIndex(idx)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true}))
  root.add(mesh)
  mesh.userData.bone=bone
  return mesh
}

// Independently pigmented guide locks overlap the solid crest. They are
// geometry at authoring time only, bound to the same cervical chain.
function mane(root,s,random,color,crest) {
  const {far,poll,nape,throat,neck:r,type,young}=s
  const draped=type==='draft'||type==='pony'
  const donkey=type==='donkey'
  const corner=throat[0]-(draped?56:33)
  const length=poll[0]-corner
  const topAt=x=>{
    let top=-Infinity
    for(let i=-5;i<=5;i++)top=max(top,crest.get(Math.round(x)+i)??-Infinity)
    return Number.isFinite(top)?top:poll[1]
  }
  const b=type==='draft'?11:young?4:6.7
  const guide=Array.from({length:10},(_,i)=>{
    const u=i/9,x=corner+length*u,h=topAt(x)
    return [x,h+b*.04,0,b*(.32+.872*sin(pi*u)**.65)]
  })
  const bind=(m,x)=>{
    const w=Math.round(255*ease(nape[0]-23,nape[0]+22,x))
    m.userData.bind=(p,i,bones,mass)=>{bones.push(3,11,0,0);mass.push(255-w,w,0,0)}
  }
  const spine=sweep(root,guide,far?9:22,far?4:8,color).mesh
  spine.userData.bind=(p,i,bones,mass)=>{
    const w=Math.round(255*ease(nape[0]-23,nape[0]+22,p.x))
    bones.push(3,11,0,0);mass.push(255-w,w,0,0)
  }
  if(far)return
  const total=draped?259:236
  for(let i=0;i<total;i++){
    const u=(i+random())/total,x=corner+length*u,y=topAt(x)
    const sign=random()>.167?1:-1
    const l=(young?12:donkey?15:draped?74:49)*(.42+.33*cos(u*18)+random()*.722)
    const h=(.318+.871*random())*b
    const w=.173+random()**2.13*1.953
    const z=sign*(3+3*random()),drop=r*(1.074-.456*u)
    const tone=color.clone().multiplyScalar(.73+random()*1.23)
    const fan=5.37*sin(u*27)+3.37*cos(i*27)
    const p=donkey||young?[[x,y-9,z,w],[x-3,y+1,z,w*.918],[x-9,y+l,z+.41*w,.08]]:
      [[x,y-6,z*.36,w],[x-3,y+h*.497,z*1.57,w*1.221],[x-8,y+h*.37,z*2.837,w],
       [x-11+fan,y-8*drop,sign*26*drop,w*.871],[x-l*.314+fan,y-l*.714,sign*35.9*drop,w*.543],
       [x-l*.528+fan,y-l,sign*(36+random()*7)*drop,.019]]
    const m=strand(root,p,tone,donkey?4:9,true,3,.29)
    bind(m,x)
  }
  const L=s.muzzle
  for(let i=0;i<52;i++){
    const z=(random()-.5)*24,len=young?19:donkey?13:(draped?49:37)*(.48+.819*random())
    const sway=.375*z+5.33*sin(i*1.297)
    const pts=[[-13,7,z*.52,1.31],[-9,17,z*.72,1.77],[-3,21+1.6*sin(i),z,1.48],
      [len*.37,21,z+sway*.42,1.18],[len*.716,18.48,z+sway,.87],[len,17+1.6*cos(i),z+sway+1.7,.063]]
      .map(([u,v,z,r])=>[...s.face(u*L*.01,v*L*.01,z),r])
    strand(root,pts,color.clone().multiplyScalar(.67+random()*1.571),9,i%2,4)
  }
}

function horseFeet(root,s,legs) {
  const {calibre:c,leg,type,far}=s
  for(let i=0;i<4;i++){
    const [x,y,z]=legs[i][3],id=21+4*i
    const stone=rgb(type==='draft'||type==='foal'||type==='bay'&&i>1?0x9b7758:0x403936)
    const shoe=grid(root,far?3:9,far?7:15,(u,v,put)=>{
      const a=v*tau
      const [h,r,offset]=profile([[14.7,.1,.79],[13.74,.61,2.12],[11.3,.77,3.74],
        [9.71,.796,4.07],[2.51,.97,5.43],[.81,1,6.1],[0,.97,6.31],[0,.08,6.31]],u)
      const toe=cos(a),width=(i<2?9.47:8.51)+.679*toe
      const d=(i<2?12.62:12.36)*c
      put(x+c*offset+d*r*toe,-leg+max(0,h*c),z+c*width*sin(a)*r,stone,
        .724+.269*sin(2.449*u)+.094*cos(22*a)-.146*ease(.757,.946,u))
    }).mesh
    shoe.userData.bone=id
    if(!far)oval(root,[x+1.57*c,y-4.566*c,z],[7.12*c,5.45*c,7.413*c],
      i>1&&type==='bay'||type==='draft'?pearl:s.palette[3],11,[0,0,-.213]).userData.bone=id-1
  }
}

// Four overlapping tail controls. The long tail may trail in a gallop
// and flick across the haunches without swinging like a rigid plank.
function horseTail(root,s,random,color){
  const [x,y]=s.tail,{far,type,young}=s
  const size=type==='donkey'?.67:young?.478:type==='pony'?.893:.879
  const len=(s.leg+y)*size
  const guides=[[x+19,y+6,0,7],[x-3,y,0,10],[x-17,y-.103*len,0,11],
    [x-22,y-.334*len,0,12.71],[x-21,y-.713*len,0,10.8],[x-24,y-.934*len,0,7.98],[x-27,y-len,0,.24]]
  if(type==='donkey')for(let i=1;i<4;i++)guides[i][3]*=.32
  const controls=[0,.25,.5,.75,1].map(u=>[x-24*ease(0,.27,u),y-u*len,0])
  function bind(mesh){
    mesh.userData.bind=(p,i,b,m)=>{
      const a=4*sat((y-p.y)/len),j=min(3,Math.floor(a)),t=Math.round(255*(a-j))
      b.push(j===0?10:33+j,34+j,0,0)
      m.push(255-t,t,0,0)
    }
  }
  bind(sweep(root,guides,far?9:18,far?5:12,(u,v)=>color.clone().multiplyScalar(.843+.217*sin(22*v+u))).mesh)
  if(!far)for(let i=0;i<98;i++){
    const az=tau*i/98,d=.932+.551*random(),scale=.777+random()*.258
    const tone=color.clone().multiplyScalar(.584+.99*random())
    const points=guides.map(([x0,y0,z0,w],j)=>{
      const a=az+.551*sin(j*.576+i*3)
      return [x0+w*cos(a)*d,y-(y-y0)*scale,z0+w*sin(a)*d+.848*j*sin(i*8),(j===6?.02:.721+2.35*random())]
    })
    bind(strand(root,points,tone,12,i%2,10,.317))
  }
  return controls
}

function horns(root,s) {
  const {type:t,ox,camel,wool,goat,far,face,poll}=s
  if(camel||t==='lamb'||t==='sheep'||t==='kid'||t==='dairy-calf'||t==='holstein')return
  const r=t==='bull'?11:t==='highland'?10:ox?9:7
  for(const sign of [-1,1]){
    const [x,y,z]=face(6,ox?12:16,sign*(ox?17:11))
    const path=t==='wool-ram'?Array.from({length:17},(_,j)=>{
      const u=j/16,a=1.073+5.539*u,h=53-18*u
      return [-21+h*cos(a),-34+h*sin(a),54*u,16.6*(1-u)**.56+.214]
    }):t==='highland'?[[0,-6,0,10],[-4,9,16,10],[-6,18,59,7.3],[1,23,84,5.1],[14,42,99,2.77],[16,57,105,.24]]:
      t==='buffalo'?[[0,-6,0,r],[-21,3,22,12],[-59,7,43,9.3],[-104,16,62,7.9],[-118,41,57,4.23],[-114,58,48,.23]]:
      ox?[[0,-7,-3,r],[1,4,13,r],[-1,18,32,r*.624],[11,28,37,r*.413],[24,39,34,.146]]:
      [[0,-6,0,r],[0,11,4,r],[-9,31,9,r*.859],[-29,50,16,r*.693],[-57,63,22,r*.437],[-76,67,24,.216]]
    const scale=t==='dairy'?.612:1
    const color=t==='buffalo'||t==='billy'?rgb(0x5d4938):rgb(0xe1c79b)
    const shape=path.map(([dx,dy,dz,r])=>[x+dx*scale,y+dy*scale,z+sign*dz*scale,r])
    sweep(root,shape,far?7:t==='wool-ram'?35:17,far?5:10,(u,v)=>color.clone().lerp(jet,ease(.748,1,u)*.843)
      .multiplyScalar(.961+.147*sin(tau*v*4+.397)+.116*cos(u*71))).mesh.userData.bone=12
    if(!far)oval(root,[x,y,z],[r*1.17,r*1.581,r*1.33],s.palette[0],9).userData.bone=4
  }
}

function udder(root,s){
  if(!['holstein','fleck','highland','dairy'].includes(s.type))return
  if(s.ox) {
    if(s.far)return
    const milk=s.type==='highland'?.861:1
    for(const sign of [-1,1]) for(const dir of [-1,1]){
      const x=-96+dir*13.4,y=-58-(dir<0?35:32)*milk,z=sign*(dir<0?10:13)
      const teat=grid(root,7,9,(u,v,put)=>{
        const r=(2.51+.91*dir*u+.93*ease(.26,.021,u))*ease(1,.793,u)
        put((x+1.229*dir*u+r*cos(v*tau))*s.body,(y+4.96-u*14.37)*s.depth,
          (z+sign*.82*u+r*sin(v*tau))*s.width,rgb(0xb47968),.76+.18*sin(pi*u))
      }).mesh
      teat.userData.bone=0
    }
    return
  }
  for(const sign of [-1,1]){
    const x=s.hips[0]+36,y=-49*s.depth,w=11.2
    oval(root,[x,y,sign*w*.554],[w*1.744,w*1.479,w],0xbc8569,s.far?5:14,[0,0,.24]).userData.bone=0
    if(!s.far)oval(root,[x,y-w*1.278,sign*w*.769],[2.76,7.57,2.73],0xb5796c,8,[sign*-.09,0,0]).userData.bone=0
  }
}

function stockTail(root,s,random) {
  const {tail:[x,y],ox,goat,wool,camel,young,suid,far,type:t,palette:[back,side,buff,deep]}=s
  if(suid) {
    // The corkscrew uncoils slightly at the tip. It is carried by a
    // short muscular base that can twitch during rooting.
    const r=young?7.34:10.76
    const points=[[x+19,y-4,0,6],[x+5,y,0,4.7],[x-8,y+5,0,3.8]]
    for(let i=0;i<18;i++) {
      const u=i/17,a=pi*(1.124+2.55*u)
      points.push([x-9-r*.288*u-r*.837*sin(a)-22*u**3,
        y+6+(1-cos(a+pi))*r-19*u**6,u*13-6,3.493-3.414*u])
    }
    sweep(root,points,far?11:28,far?4:8,u=>side.clone().lerp(deep,.21+u*.318)).mesh.userData.bone=10
    return null
  }
  if(!ox) {
    const upright=goat&&!wool&&!camel
    const l=camel?56:wool?49:41
    const tip=upright?l*.757:-l
    const p=[[x+17,y-5,0,9],[x-1,y,0,11],[x-17,y+tip*.337,0,12.76],
      [x-(upright?31:21),y+tip*.773,0,9.3],[x-(upright?41:24),y+tip,0,.24]]
    sweep(root,p,far?5:13,far?5:10,(u,v)=>side.clone().lerp(buff,.57+.31*sin(v*tau))).mesh.userData.bone=10
    if(!far)for(let j=0;j<20;j++){
      const end=(random()-.5)*27
      strand(root,p.map(([x,y,z,w],i)=>[x+sin(j)*w,y+sin(j*3.1)*w*.351,z+end*min(i*.32,1),i===4?.09:w*.178]),
        side.clone().lerp(buff,random()),6,true,10)
    }
    return null
  }
  const len=(s.leg+y)*(young?.691:.87)
  const base=t==='holstein'||t==='fleck'||t==='dairy-calf'?white:side
  const end=t==='holstein'||t==='fleck'||t==='dairy-calf'?pearl:deep
  const guides=[[x+19,y+6,0,8.06],[x-2,y+2,0,6.1],[x-19,y-.191*len,0,4.3],
    [x-22,y-.48*len,0,3.48],[x-19,y-.682*len,0,4.83],[x-24,y-.827*len,0,8.973],[x-26,y-len,0,.31]]
  const controls=[0,.25,.5,.75,1].map(u=>[x-20*ease(0,.27,u),y-u*len,0])
  const bind=(p,i,b,m)=>{
    const a=4*sat((y-p.y)/len),j=min(3,Math.floor(a)),t=Math.round(255*(a-j))
    b.push(j===0?10:33+j,34+j,0,0)
    m.push(255-t,t,0,0)
  }
  sweep(root,guides,far?8:21,far?4:10,(u,v)=>base.clone().lerp(end,ease(.588,.742,u))
    .multiplyScalar(.869+.167*cos(38*v+u))).mesh.userData.bind=bind
  if(!far)for(let i=0;i<34;i++){
    const a=i/34*tau,w=.75+random()*.413
    const p=guides.slice(-3).map(([x,y,z,r],j)=>[x+cos(a)*(r+2*j)*w,y-random()*4*j,z+sin(a)*(r+3*j)*w,j===2?.071:1.291])
    strand(root,p,end.clone().multiplyScalar(.61+random()*.76),6,i%2,10).userData.bind=bind
  }
  return controls
}

export function farmExtras(root,s,legs,g){
  let seed=38117
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  if(s.equine){
    const color=s.type==='draft'?rgb(0xe4c893):s.type==='grey'?rgb(0x837f77):rgb(0x241e1c)
    const crest=new Map(),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=Math.round(p.getX(i))
      if(abs(p.getZ(i))<14)crest.set(x,max(crest.get(x)??-Infinity,p.getY(i)))
    }
    horseFeet(root,s,legs)
    mane(root,s,random,color,crest)
    return horseTail(root,s,random,color)
  }
  if(s.ox||s.goat)horns(root,s)
  udder(root,s)
  return stockTail(root,s,random)
}
