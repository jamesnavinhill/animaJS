import * as T from 'three'
import {ease,mix,sat,rgb,tau} from './sculpt.mjs'

const {sin,cos,abs,min,max,sqrt,PI}=Math
const sq=x=>x*x
const ink=rgb(0x15141a),sand=rgb(0xf1dfb8),bronze=rgb(0x974622)
const cream=rgb(0xf4efe4),chestnut=rgb(0x743c26),smoke=rgb(0x342f2c)
const teal=rgb(0x123f42),indigo=rgb(0x172034),slate=rgb(0x344354),smalt=rgb(0x536569),taupe=rgb(0x9f846e)
const copper=rgb(0xc36a31),straw=rgb(0xd7b678),fawn=rgb(0xb19469)
const ivory=rgb(0xe4caa2),red=rgb(0xb01e1b),orange=rgb(0xf18136)

// Dimensions in body lengths. The neck is measured from the front
// half of the back, the bill from the anterior surface of the skull.
//                       torso x,y,z, head, bill, tail, leg, chord, poll x,y
export const uplandForms={
  pheasant:        [.207,.106,.091,.042,.034,.467,.155,.227,.259,.198],
  'pheasant-hen':  [.249,.129,.114,.051,.041,.354,.163,.264,.307,.223],
  'grey-partridge':[.281,.185,.164,.081,.064,.186,.142,.326,.367,.214],
  'common-quail':  [.287,.186,.173,.089,.073,.131,.131,.337,.392,.182],
  capercaillie:    [.248,.149,.143,.056,.049,.317,.166,.305,.247,.286],
  'black-grouse':  [.259,.158,.147,.069,.056,.257,.153,.319,.286,.232],
  'hazel-grouse':  [.271,.17,.148,.073,.063,.215,.156,.321,.316,.231],
  'rock-ptarmigan':[.284,.182,.171,.079,.049,.177,.142,.338,.343,.193],
}

const face=[
  [-1.47,-.164,-.145,.009],[-1.28,-.515,.414,.52],[-1.02,-.774,.69,.766],
  [-.726,-.939,.859,.876],[-.356,-.994,.975,.921],[.068,-.967,.978,.889],
  [.477,-.86,.92,.794],[.758,-.704,.826,.638],[.961,-.497,.669,.469],
  [1.124,-.328,.443,.306],[1.182,-.132,.141,.129],[1.199,-.011,.001,.006],
]

function at(x) {
  let i=1
  while(i<face.length-1&&x>face[i][0])i++
  const prev=face[max(0,i-2)],a=face[i-1],b=face[i],next=face[min(face.length-1,i+1)]
  const dx=b[0]-a[0],u=sat((x-a[0])/dx),v=1-u
  const p=j=>mix(a[j],b[j],u*u*(3-2*u))+u*v*dx*
    (v*(b[j]-prev[j])/(b[0]-prev[0])-u*(next[j]-a[j])/(next[0]-a[0]))
  return [p(1),p(2),p(3)]
}

function cheek(x,y) {
  const [a,b,r]=at(x)
  return r*sqrt(max(.001,1-sq((2*y-a-b)/(b-a))))
}

function lappet(x,y) {
  // A backward point above the eye, a cut under the eye, and the long
  // patch of exposed cheek are separate contours on the same skull.
  const mask=min(
    sq((x-.19)/.731)+sq((y-.337-.176*x)/.327),
    sq((x-.682)/.264)+sq((y-.276)/.51),
    sq((x-.037+.076*y)/.46)+sq((y+.34)/.626))
  const slit=sq((x+.41)/.512)+sq((y-.095+.235*x)/.092)
  const grain=sin(x*60+y*37)*cos(y*43-x*14)
  return ease(1.11,.85,mask+.071*grain)*ease(.76,1.44,slit)
}

function faceTone(key,x,y,z,out) {
  const m=sin(42*x+11*y+3*sin(y*5))*cos(31*y+8*x)+.47*sin(63*x-88*y)
  const streak=y-.126*x+.026*sin(8*x)+.021*m
  if(key==='pheasant'){
    const mask=lappet(x,y)
    out.copy(ink).lerp(teal,.58*ease(-.3,.99,y)).lerp(indigo,.631*ease(.24,-.88,y))
    out.lerp(red,mask).multiplyScalar(1+mask*(.35+.245*m))
  }else if(key==='chick'){
    out.copy(cream).lerp(straw,.623+.117*y+.049*m).lerp(copper,.126*ease(.16,.88,y))
    out.lerp(smoke,.558*ease(.311,.152,Math.hypot(x-.154,y-.279)))
  }else if(key==='domestic-goose'||key==='domestic-duck'){
    out.copy(cream).lerp(straw,.049+.018*m).multiplyScalar(.909)
    out.lerp(orange,.536*ease(.236,.137,Math.hypot(x-.154,y-.279)))
  }else if(key==='rooster'||key==='hen'){
    out.copy(chestnut).lerp(copper,ease(.645,-.75,x))
       .lerp(red,ease(-.77,.266,x+.103*y+.075*m))
    out.lerp(smoke,.749*ease(.301,.134,Math.hypot(x-.147,y-.284)))
  }else if(key==='turkey'||key==='guinea-fowl'){
    out.copy(slate).lerp(cream,.413+.183*y+.19*m)
      .lerp(red,ease(-.007,-.819,y+.152*x+.136*m))
    out.lerp(indigo,.751*ease(.47,.183,Math.hypot(x-.154,y-.279)))
  }else if(key==='capercaillie'||key==='black-grouse'){
    out.copy(ink).lerp(key==='capercaillie'?slate:indigo,.326+.471*ease(-.62,.75,y))
    out.lerp(smalt,.113*ease(.03,.812,y)*ease(.62,-1,x))
  }else if(key==='rock-ptarmigan'){
    out.copy(cream).lerp(smoke,ease(.561,.121,y)*ease(.118,.199,y)*ease(-.574,.36,x))
    out.lerp(smoke,.348*ease(.37,.832,y+.21*m))
  }else if(key==='grey-partridge'){
    out.copy(chestnut).lerp(copper,ease(-.77,.5,x)*ease(.949,.615,streak))
      .lerp(smoke,.692*ease(.41,.806,streak))
    out.lerp(straw,.45*ease(.41,-.651,y)*ease(-.44,.55,x))
  }else{
    const quail=key==='common-quail',hazel=key==='hazel-grouse'
    out.copy(fawn).lerp(straw,.586*ease(.103,-.78,y))
      .lerp(smoke,(quail?.89:.64)*ease(.416,.814,streak+.146*m))
    const width=.14+.052*cos(5.37*x)
    out.lerp(sand,.86*ease(width+.069,width*.58,abs(streak-.504))*ease(1.053,.377,x))
      .lerp(chestnut,.838*ease(.124,.026,abs(streak-.256))*ease(.757,-.35,x))
    const edge=-.37+.319*x+.154*x*x
    if(hazel||quail){
      out.lerp(sand,.826*ease(.158,.059,abs(streak-edge-.115)))
         .lerp(ink,(hazel?.971:.653)*ease(.1,-.114,streak-edge))
    }
    if(quail)out.lerp(sand,.831*ease(.155,.012,abs(z))*ease(.268,.783,y))
    if(key==='pheasant-hen')out.lerp(bronze,.85*ease(.34,.21,Math.hypot(x-.156,y-.281)))
  }
  return out.multiplyScalar(.909+.116*m+.154*y)
}

function eyes(q,side) {
  const {h,k,far,oval,sheet,head,palette:p}=q
  const ex=.154,ey=.279,ring=k==='pheasant',pt=k==='rock-ptarmigan'
  const r=ring?.191:k==='domestic-goose'||k==='domestic-duck'?.147:k==='capercaillie'?.169:k==='common-quail'||k==='chick'?.222:.184
  const shade=k==='pheasant-hen'||k==='turkey'?0xa34320:ring?0xf0b646:pt?0x66402b:p.iris
  const z=(x,y)=>side*h*(cheek(x,y)+(ring?.046*lappet(x,y):0))
  if(far){
    oval(head,[h*ex,h*ey,z(ex,ey)],[h*r,h*r,h*r*.555],0x100f12)
    return
  }
  const rings=[
    [.001,0x0c0b10,.584],[ring?.449:.628,0x09080f,.526],[ring?.542:.741,0x26130c,.464],
    [ring?.606:.783,shade,.434],[.911,shade,.282],[.977,0x4a2d21,.17],
    [1.046,0x170e0c,.128],[1.157,ring?0xd89a81:0x796457,.19],[1.293,0x2d1f1b,-.021],
  ]
  sheet(head,rings.length-1,26,(u,v,put)=>{
    const [rad,c,d]=rings[Math.round(u*(rings.length-1))]
    const a=tau*v,x=ex+r*rad*cos(a),y=ey+r*rad*.938*sin(a)
    const upper=1-.28*max(0,sin(a))
    put(h*x,h*y,z(x,y)+side*h*r*d,c,upper*(1+.136*sin(16*a)*u))
  },side<0)
  const gx=ex+.28*r,gy=ey+.313*r
  oval(head,[h*gx,h*gy,z(gx,gy)+side*h*r*.562],[.127*r*h,.098*r*h,.06*r*h],0xfffafa)
  if(['black-grouse','capercaillie','rock-ptarmigan','hazel-grouse'].includes(k)){
    const breadth=k==='rock-ptarmigan'?.4:k==='hazel-grouse'?.327:.562
    const height=k==='hazel-grouse'?.127:k==='black-grouse'?.391:.253
    sheet(head,28,6,(u,v,put)=>{
      const x=ex+breadth*(2*u-1),curve=max(.0001,sin(PI*u))**.61
      const y=ey+.181+.112*curve+height*(v-.2)*curve+.021*sin(58*u)*v
      put(x*h,y*h,z(x,y)+side*h*(.019+.077*sin(PI*v)*curve),
        v<.4?0x9f1517:0xd32324,.866+.242*sin(66*u+26*v))
    },side<0)
  }
}

function waterBill(q){
  const {h,k,far,oval,sheet,head}=q
  const goose=k==='domestic-goose'
  const end=goose?2.459:2.86,drop=goose?.714:.568
  const ridge=goose?.634:.475,brim=goose?.406:.473
  const primrose=rgb(goose?0xef9961:0xefad21),sepia=rgb(0x9b4422)
  const tone=new T.Color()
  for(const lower of [false,true]){
    sheet(head,far?6:23,far?6:16,(u,v,put)=>{
      const x=mix(.693,end-(lower?.067:0),u)
      const y=-.381-.143*sin(u*PI*.627)-drop*.23*u**3
      const taper=sqrt(max(.002,1-u**6))
      const halfWidth=brim*(goose?1.347-.66*u:1+.102*sin(6.719*u+2.873))*taper
      const top=ridge*(goose?1.31-.956*u:.349+.998*(1-u)**3.57)
      const r=lower?-.205*taper:top*taper
      const groove=.511+.489*cos(tau*v)
      const z=halfWidth*sin(tau*v)*(1.215-.396*groove)
      tone.copy(primrose).lerp(sepia,.687*ease(.153,0,groove)).lerp(cream,goose?.438*ease(.75,.981,u):.16*ease(.82,1,u))
      if(lower)tone.multiplyScalar(.84)
      put(x*h,(y+groove*r-(lower?.028:0))*h,z*h,tone,.934+.077*cos(tau*v))
    },!lower)
  }
  for(const side of [-1,1]){
    const x=goose?1.46:1.55,y=goose?-.097:-.263,z=goose?.334:.369
    const hole=oval(head,[x*h,y*h,z*h*side],[h*.119,h*.038,h*.044],0x77391e,goose?-.326:-.124)
    hole.rotation.y=side*.09
  }
  q.beak=[q.headCentre.x+end*h,q.headCentre.y-(.509+drop*.23)*h,0]
}

function bill(q){
  const {k,h,head,far,sheet,oval,bill,palette:p}=q
  if(k==='domestic-duck'||k==='domestic-goose')return waterBill(q)
  const cock=k==='pheasant',grouse=k==='capercaillie'
  const heavy=grouse||k==='black-grouse'||k==='rooster'||k==='hen'
  const tip=1.114+bill/h,drop=cock?.711:grouse?.665:heavy?.442:.493
  const width=heavy?.437:cock?.346:.311
  const horn=rgb(grouse?0xf2dfa0:cock?0xdcc496:p.bill),root=rgb(cock?0x746451:0x3e3027)
  const tint=new T.Color()
  // Separate upper and lower mandibles. Cut the gape below the nostril
  // and let the keratin hook over the end of the lower mandible.
  for(const lower of [false,true]){
    const end=lower?.861:1
    sheet(head,far?4:14,far?5:12,(u,v,put)=>{
      const a=u*end,t=PI*2*v
      const x=mix(.549,tip,a)
      const w=width*(1-.38*a)*(1-.968*u**3),wedge=max(.002,1-u*u)
      const y=-.166-.128*a-(drop-.294)*a**4
      const depth=wedge*(heavy?.208:.139)*(1+.231*sin(PI*u))
      const half=lower?-.58:1
      const dy=half*(depth*(1+cos(t))+.019*(1-u))
      const tilt=(.951+.121*cos(t))*(1-.31*lower)
      const shade=.844+.16*cos(t)+.041*sin(13*t+21*a)
      tint.copy(root).lerp(horn,.538+.47*a)
      if(lower)tint.multiplyScalar(.75)
      put(x*h,(y+dy)*h,w*sin(t)*h*tilt,tint,shade)
    },!lower)
  }
  if(!far)for(const side of [-1,1]){
    const origin=[1.11*h,.111*h,side*h*.745*width]
    oval(head,origin,[.211*h,.089*h,.128*h],horn,-.462)
    oval(head,[1.15*h,.086*h,side*h*(.745*width+.102)],[.095*h,.031*h,.027*h],0x402c20,-.525)
  }
  q.beak=[q.headCentre.x+tip*h,q.headCentre.y-drop*h,0]
}

export function gameHead(q){
  const {k,h,head,far,sheet,loft}=q
  const cock=k==='pheasant',beard=k==='capercaillie'
  const tint=new T.Color()
  const smoothBill=k==='domestic-duck'||k==='domestic-goose'
  const rows=k==='rooster'?42:smoothBill||k==='chick'?36:53
  sheet(head,far?11:rows,far?9:35,(u,v,put)=>{
    const x=mix(-1.47,1.199,u),[lo,hi,r]=at(x)
    const y=mix(lo,hi,.5+.5*cos(tau*v)),z=r*sin(tau*v)
    const knurl=sin(97*x+25*y)*sin(77*y-66*x)
    const mask=cock?lappet(x,y):0
    const width=z+(z<0?-1:1)*(.046+.011*knurl)*mask
    const xx=smoothBill?x-.175*ease(.16,-.924,y)*(1-.315*x):x
    put(xx*h,y*h,width*h,faceTone(k,x,y,z,tint))
  },true)
  for(const side of [-1,1]){
    eyes(q,side)
    if(!far&&(cock||k==='hazel-grouse')){
      for(let i=0;i<5;i++){
        const d=(i-2)/2,peak=cock?.57+.139*d:1.021+.093*d
        loft(head,[[-.654*h,.492*h,.556*side*h,.093*h],
          [-1.019*h,(.566+.13*d)*h,.529*side*h,.128*h],
          [-(1.524-.202*abs(d))*h,peak*h,.541*side*h,.008*h]],cock?0x142127:0x60492f,5)
      }
    }
    if(beard&&!far)for(let i=0;i<15;i++){
      const u=i/14,a=.571+.44*sin(3.163*i),w=side*.473*u
      loft(head,[[.132*h,-.561*h,w*h,.161*h],[(.316+.286*u)*h,-.91*h,w*h,.127*h],
        [(.59+.653*u)*h,-(1.313+.337*a-.471*u)*h,w*h,.009*h]],i%2?0x192129:0x22272b,4)
    }
  }
  bill(q)
}

export function gameNeck(q){
  const {joint,k,neckRoot,headCentre,sheet,h,ay,az,far,palette:p}=q
  const neck=joint('neck',neckRoot.toArray()),delta=headCentre.clone().sub(neckRoot)
  const cock=k==='pheasant',hen=k==='pheasant-hen'
  const high=k==='capercaillie',black=k==='black-grouse',pale=k==='rock-ptarmigan'
  const base=rgb(p.chest),crown=rgb(p.crown),tint=new T.Color()
  const top=(high?1.011:black?.926:.821)*h
  // The poll is tucked under the back of the skull. The base follows
  // the breast and narrows above it instead of ending in a straight tube.
  sheet(neck,far?8:28,far?7:26,(u,v,put)=>{
    const a=cos(tau*v),b=sin(tau*v),curl=sin(PI*u)
    const swell=(high?.206:black?.171:cock?.097:.091)*curl
    const radius=top+(ay*.76-top)*(1-u)**2.41+h*swell
    const width=.924*top+(az*.718-.924*top)*(1-u)**2.43+h*.097*curl
    const seat=.123+.877*ease(0,.214,u)
    const x=(delta.x-h*.49)*u-.425*h*curl-a*radius*seat
    const y=(delta.y-h*.146)*u+a*radius*.497*seat
    const z=width*b*seat
    const wave=sin(v*tau*17+2.271*cos(7*u))*.5
    const line=u+.013*wave-.012*cos(5.3*v)
    const stripe=sin(66*line+2.042*sin(55*v))
    if(cock){
      tint.copy(bronze).lerp(teal,ease(.205,.336,line))
        .lerp(indigo,ease(.416,.653,line)).lerp(ink,ease(.634,.961,line))
      const ring=ease(.283,.34,line)*ease(.457,.408,line)*ease(.944,.716,a)
      tint.lerp(cream,ring)
    }else if(hen||k==='common-quail'||k==='hazel-grouse'){
      tint.copy(fawn).lerp(sand,.47-.36*a)
      tint.lerp(smoke,.75*ease(.086,.637,stripe)*(.57+.43*wave)*ease(1,.31,u))
    }else if(high||black){
      tint.copy(high?teal:indigo).lerp(slate,(high?.887:.434)*sin(PI*u))
      tint.lerp(ink,.677*ease(.35,.91,u))
    }else if(pale)tint.copy(cream)
    else tint.copy(base).lerp(crown,ease(.204,.844,u))
    if(u<.383)tint.lerp(p.body((x+neckRoot.x)/q.ax,(y+neckRoot.y)/ay,z/az),ease(.383,.093,u)*.874)
    put(x,y,z,tint,.864+.131*wave+.066*stripe+.095*sin(PI*u))
  },true)
}

// Broken dark borders, pale fringes and spots on adjacent contour
// feathers. Stagger the rows and bend them around the breast.
export function breast(q,x,y,z,c) {
  const {k}=q
  const m=sin(23*x+8*y)*sin(31*y+6*x)
  const row=6.9*y-2.56*x+.094*m
  const col=8.186*x+.509*Math.floor(row)+.239*y+.153*sin(y*13)
  const u=abs(col-Math.round(col))
  const v=row-Math.floor(row)
  const rim=ease(.19,.012,abs(v-.196-1.841*u*u))
  const spot=ease(.104,.012,(u*.691)**2+sq(v-.439))
  if(k==='pheasant'){
    c.copy(bronze).lerp(copper,.161+.73*ease(.921,-.733,x))
    c.lerp(smoke,.69*ease(-.638,-1.053,y))
    c.lerp(ink,.752*rim)
    c.lerp(sand,.461*ease(.073,.926,y)*spot)
  }
  if(k==='pheasant-hen'||k==='common-quail'||k==='hazel-grouse'){
    c.lerp(sand,.42*rim)
    c.lerp(smoke,(.31+.46*ease(-.85,.5,y))*spot)
  }
  if(k==='capercaillie'||k==='black-grouse'){
    const high=k==='capercaillie'
    c.copy(ink).lerp(high?teal:slate,.112+.283*ease(-.019,.761,x))
      .lerp(high?slate:indigo,.734*ease(-.068,.43,y))
    c.lerp(cream,ease(.43,.923,m)*ease(-.27,-.67,y)*spot)
  }
  if(k==='rock-ptarmigan')c.lerp(cream,.516*ease(-.01,-.713,y))
  c.multiplyScalar(.94-.104*rim+.102*m)
}

export function wingMark(q,u,v,a,b,layer,seed,tint){
  const {k}=q
  const darkEdge=ease(.715,.929,a)+.53*ease(.359,.493,abs(b-.5))
  const shaft=ease(.079,.007,abs(b-.493))
  const pin=ease(.158,.039,sq((b-.499)*.79)+sq(a-.614))
  if(k==='pheasant'||k==='pheasant-hen'){
    const male=k==='pheasant',bronzed=male?copper:straw
    const light=male?ivory:sand
    const saddle=male?taupe:fawn
    const outer=layer===0
    tint.copy(outer?smoke:saddle)
    if(outer) tint.lerp(cream,.611*ease(.261,.725,sin(21*a+3*b+seed)))
    else{
      tint.lerp(bronzed,ease(.612,.034,u)*.61)
      tint.lerp(male?cream:smoke,(male?.657:.64)*pin)
      tint.lerp(ink,(male?.952:.613)*sat(darkEdge))
      tint.lerp(light,.63*ease(.961,.998,a))
    }
    tint.lerp(light,shaft*(outer?.337:.096))
  }
  if(k==='common-quail'||k==='hazel-grouse'){
    tint.lerp(smoke,.563*pin)
    tint.lerp(sand,.373*shaft)
  }
  if(k==='capercaillie')tint.lerp(smoke,.513*pin)
}
