import * as T from 'three'
import {grid,oval,sweep,profile,ease,tau,pi,rgb,mix,sat} from './sculpt.mjs'
import {socket,faceSurface} from './sockets.mjs'

const {sin,cos,hypot,abs,min,max,exp}=Math
const black=rgb(0x151415),cream=rgb(0xffefd7),white=rgb(0xf8f2e5),nut=rgb(0xa87242)
const buffTint=rgb(0xd8a16c)
const rust=rgb(0x9a572e),lip=rgb(0x27171a),pink=rgb(0xc78273),chin=rgb(0xe4c49b)
const patch=(x,y,a,b,w,h)=>exp(-(((x-a)/w)**2+((y-b)/h)**2))

export function facialVolume(field,s) {
  const {head:[hx,hy],skull:k,cat,bear,bandit,fox,kit,lynx,reach:L,short,maskDog}=s
  const p=(x,y,z=0)=>[hx+x*k,hy+y*k,z*k]
  const ball=(q,r,soft,angle=0)=>field.ball(4,p(...q),r.map(v=>v*k),soft*k,angle)
  const link=(u,v,r1,r2,soft)=>field.link(4,p(...u),p(...v),r1*k,r2*k,soft*k)
  const w=s.persian?54:s.siam?kit?43:38:s.forest?48:cat?kit?48:lynx?49:46:bear?48:fox?38:short?37:42
  const h=s.persian?49:s.siam?40:cat?kit?48:44:bear?46:bandit?39:short?36:45
  const low=(s.nose[1]-hy)/k
  Object.assign(s,{p,w,h,low})
  const eyeX=s.persian?41.12:s.siam?39.7:s.forest?40.4:cat?42:bear?43:fox?44:46
  const eyeY=s.persian?5.27:s.siam?4.98:cat?6.41:bear?8.67:short?8:9.51
  const eyeZ=s.persian?20.72:s.siam?16.59:cat?kit?18.35:18.33:bear?25.7:fox?20.19:21.1
  s.eye=[eyeX,eyeY,eyeZ,s.persian?9.69:s.siam?kit?8.12:7.81:cat?kit?8.563:lynx?7.56:8.351:bear?5.39:bandit?6.48:fox?6.86:7.02]
  const front=s.siam?14.16:s.persian?15.39:cat?16.63:bear?20.69:bandit?13.76:fox?11.2:maskDog?14.1:short?12.7:16.68
  s.front=front
  const cheek=s.siam?.729:s.forest?.946:s.persian?1.097:cat?lynx?1.08:1:bear?1.21:s.heavy?1.115:1
  // Sloped braincase, a narrow nasal bridge, and the upward sweep of
  // the masseter on either side leave the muzzle free of the cheeks.
  ball([1,4],[cat?39:45,h*.948,w*.927],11,-.126)
  ball([14,-1],[s.siam?28:cat?31:34,h*.79,w*(s.siam?.806:.962)],7,-.321)
  ball([21,12],[s.persian?25.31:cat?23.6:25,s.siam?17:cat?21:23,w*.771],7,-.469)
  ball([27,-12],[cat?23:26,cat?19:23,w*(s.siam?.666:.771)],6,-.232)
  if(s.siam){
    ball([3,5],[27.5,31,42.4],6.9,-.319)
    ball([13,15],[24,24,38],8.74)
  }
  if(s.siam||s.forest) {
    // Bridge flows from the forehead into a tapered, triangular nose.
    link([17,15],[L-5,low+4],17.37,7.16,4.6)
    ball([3,18],[29,19,w*.97],7,-.157)
  }
  if(s.persian){
    ball([4,6],[41,42,55],7,.08)
    ball([8,-13],[33,36,55],10)
    ball([20,23],[27,19,39],7,-.4)
    for(const sign of [-1,1]){
      ball([16,26,sign*31],[20,19,22],9,.026)
      ball([37,17,sign*23],[12,7,17],6,-.494)
      ball([37,-13,sign*12],[17,12,16],5)
    }
  }
  link([24,6],[L-front*.816,low+1.79],cat?15.3:bear?21.4:18.7,front*.757,6)
  ball([L-front*.911,low-1.6],[front*.847,front*.655,front*.977],3.7,-.117)
  ball([L-front*1.168,low+front*.452],[front*1.211,front*.416,front*.637],4.114,-.303)
  for(const sign of [-1,1]){
    ball([eyeX-(cat?12.026:14.634),eyeY+7.86,sign*(eyeZ+1.99)],[15.71,7.828,12.715],8.133,-.284)
    ball([eyeX-(cat?13.27:12.86),eyeY-3.8,sign*(eyeZ+1.784)],[13.96,12.873,14.427],6.147,-.147)
    ball([20,-5.27,sign*w*(s.siam?.534:.704)],[cat?21:23,cat?17:21,w*(cat?.382:.346)*cheek],5.56,-.366)
    ball([8,-10.63,sign*w*(s.siam?.518:.667)],[cat?21:24,cat?21:25,w*.392*cheek],6.474,-.662)
    if(s.longhair)ball([4,-14,sign*w*.726],[24,28,21],9,-.47)
    const half=front*(cat?.625:.491)
    ball([L-front*.764,low-(cat?6.27:4.437),sign*half],
      [front*.82,front*(cat?.631:.676),front*(cat?.707:.844)],2.86,-.143)
  }
  if(cat)ball([L-26,-22],[20.8,13.48,23.36],6.35,-.311)
  else ball([L*.548,low-.187],[L*.182,front*1.054,front*1.276],6,-.143)
}


export function mask(s,c,X,Y,Z){
  const {head:[hx,hy],skull:k,eye:[ex,ey,ez,r],low,cat,bear,bandit,fox,kit,lynx,wild,
    collie,shepherd,short,maskDog,reach:L,colors:[back,side,bib,dark]}=s
  if(X<hx-32*k)return c
  const x=(X-hx)/k,y=(Y-hy)/k,z=abs(Z)/k
  const face=ease(-32,14,x)
  const pupil=hypot((x-ex)/(r*1.72),(y-ey)/(r*1.35),(z-ez)/(r*1.636))
  const eyeLine=ease(ex-48,ex-18,x)*ease(ex+16,ex+7,x)
  const lip=ease(L*.51,L*.91,x)*ease(low+3.18,low-6.713,y)
  const cheek=patch(x,y,ex-17,ey-23,24,16)
  const brow=patch(x,y,ex-5,ey+11,16,6.1)*ease(8,19,z)
  const blaze=ease(21,4,z)*ease(24,43,x)
  const base=side.clone().lerp(back,.38+.39*ease(13,42,y))
  if(s.siam){
    const point=hypot((y+6)/36.8,z/36.4)
    const cap=ease(1.33,.674,point+.049*sin(.182*z-.218*y))*ease(9,43,x)
    const fade=ease(21,55,x)*ease(1.238,.46,point)
    const ash=patch(x,y,17,17,23,14)*ease(38,23,z)
    base.lerp(bib,.77*ease(12,-34,y)).lerp(back,.676*eyeLine)
    base.lerp(dark,sat(1.199*cap+.319*fade+.582*ash))
    base.lerp(black,.357*ease(1.48,.613,pupil)+.18*fade)
    base.lerp(nut,.129*brow+.083*lip)
    base.lerp(chin,kit?.28*lip:.052*lip)
  }else if(s.persian){
    const socket=hypot((z-ez)/13,(y-ey)/13)
    const smudge=patch(z,y,11.3,-1.43,4.5,8.6)
    base.lerp(bib,sat(.342*cheek+.68*lip+.13*brow+.221*blaze))
    base.lerp(dark,sat(.086*ease(1.568,.664,socket)*eyeLine+.196*smudge))
    base.lerp(bib,.274*ease(1.743,.831,socket)*eyeLine)
    base.lerp(back,.288*patch(z,y,8,-2,2.921,12.8))
    base.lerp(white,.246*patch(z,y,13,-10,11,8))
  }else if(cat){
    const bill=patch(x,y,L-9,low-8,20,12)
    base.lerp(bib,.315*cheek+.244*bill)
    const fork=abs(z-15.35)-6.04-.083*(y-19)-1.51*sin(.276*y-.084*x)
    const stripe=exp(-(fork*fork)/9.77)*ease(11.25,22.72,y)*ease(-9,18,x)
    const split=exp(-(((z-3.842-.10*y)/2.28)**2))*ease(19.68,27,y)
    base.lerp(dark,sat(stripe*1.24+split))
    base.lerp(black,stripe*(kit?.391:.631))
    const cheekA=patch(x,y,28,2+.431*(x-26),21.78,2.911)
    const cheekB=patch(x,y,27,-11+.474*(x-26),19.69,3.456)
    const cheekC=patch(x,y,17,-16+.45*(x-26),16.7,2.456)
    base.lerp(dark,sat(max(cheekA,cheekB,cheekC)*ease(21,36,z)*1.265))
    base.lerp(bib,.596*brow+.221*blaze)
    const arc=hypot((z-ez)/12.1,(y-ey)/10.83)
    base.lerp(cream,.644*ease(1.634,1.116,arc)*eyeLine)
    base.lerp(white,max(bill,.63*lip))
    if(lynx){
      base.lerp(cream,.898*patch(x,y,6,-18,19,21))
      base.lerp(black,.91*patch(x,y,ex-13,ey-3+.812*(x-ex+13),15,3.126))
    }
    const liner=patch(x,y,ex+2,ey-7+.612*(z-10),19.53,2.744)
    const streak=patch(z,y,11.67+(y-2)*.279,1.61,2.821,9.12)
    base.lerp(black,sat(.913*liner*ease(13,10,z)+.969*streak*eyeLine))
    const band=patch(x,y,20,7.263+.516*(x-26),19,3.456)*ease(25,34,z)
    const outer=patch(z,y,29,11+.231*(z-24),13.3,2.4)*ease(14,32,x)
    const stroke=patch(x,y,28,-7.61+.656*(x-26),26.31,3.47)*ease(24,33,z)
    const tab=patch(z,y,17+.14*(y-25),29,3.76,14)*ease(-9,2,x)
    const tear=patch(z,y,10.06+.47*(y-1),.721,2.51,8.4)*ease(18,36,x)
    const ink=max(band,outer,stroke,tab,tear)
    base.lerp(black,ease(.083,.789,ink)*(kit?.498:.943))
    base.lerp(dark,ease(.391,.924,cos(.423*z-.153*y-.067*x))*ease(12,40,y)*.697)
    const whisker=patch(z,y,13.71,-14.9,14,9.3)*ease(44,59,x)
    const bridge=patch(z,y,0,3.6,10.3,18.3)*ease(29,38,x)
    base.lerp(kit?nut:rust,bridge*.454).lerp(kit?cream:nut,.436*whisker)
    base.lerp(dark,ease(.537,.917,whisker)*ease(.76,1,cos(1.919*y+.667*z)))
    if(s.forest) {
      const centre=ease(10.3,1.3,z+.094*y+1.23*sin(.223*y))*ease(39,23,y)
      const flare=ease(19.62,13.43,z+.432*y+1.44*sin(.26*x))
      const neck=ease(-3,-29,y)*ease(49,16,x)
      base.lerp(white,max(neck,(max(centre,flare*ease(6,-12,y)))*ease(11,39,x)))
      base.lerp(buffTint,.57*patch(x,y,5,-11,19,14)*ease(33,48,z))
    }
  }else if(bear){
    const mask=ease(29,69,x)
    base.lerp(dark,.578*eyeLine).lerp(bib,mask*.637)
    base.lerp(back,.87*lip).lerp(dark,.691*ease(L-23,L-4,x))
  }else if(bandit||maskDog) {
    const hood=patch(x,y,ex-7,ey+14,38,12)
    const band=patch(x,y,ex-12,ey-4+.366*(x-ex+12),37,18)
    base.lerp(bib,.811*hood).lerp(cream,.569*cheek+.24*lip)
    base.lerp(black,ease(.204,.646,band)*ease(10,21,z))
    base.lerp(dark,.832*blaze).lerp(white,.748*lip)
  }else if(collie){
    const stripe=ease(9.68,6.771,z+.683*sin(.37*x))*ease(-8,7,x)
    base.lerp(white,max(stripe,ease(52,71,x),.763*lip))
    base.lerp(nut,.173*brow)
  }else if(short||shepherd) {
    const hood=ease(32,64,x)*ease(42,14,z)
    base.lerp(nut,(short?.927:.764)*brow)
    base.lerp(bib,.798*cheek)
    base.lerp(black,ease(-26,12,y)*.48*eyeLine)
    base.lerp(short?rust:dark,hood*.931).lerp(black,.722*lip)
  }else{
    const moustache=patch(x,y,L-14,low-6,32,14)
    base.lerp(bib,sat(.877*cheek+.858*lip+.247*brow+.56*moustache))
    const streak=patch(x,y,ex+2,ey-6-.531*(x-ex),21,3.541)
    base.lerp(black,streak*.821*ease(13,23,z))
    base.lerp(dark,ease(11,2,z)*ease(-3,18,y)*.61)
    if(fox)base.lerp(cream,.702*ease(-4,-26,y))
    else {
      const ridge=patch(z,y,27,19,16,6.314)
      const hood=ease(6,23,y-abs(z)*.241)
      const collar=patch(x,y,10,-11,32,26)*ease(6,31,z)
      base.lerp(back,sat(.889*hood+.628*blaze*eyeLine))
      base.lerp(bib,sat(.261*ridge*eyeLine+.615*collar))
      base.lerp(dark,.818*patch(z,y,22+.741*y,6,9,3.73)*eyeLine)
    }
  }
  base.lerp(black,(cat?.748:.943)*ease(cat?.979:1.139,.478,pupil))
  const under=ease(low-9,low-22,y)
  base.lerp(s.forest||s.persian?bib:s.siam?dark:cat?chin:bear||shepherd?dark:bib,.512*under)
  return c.lerp(base,face)
}

function ear(root,s,sign) {
  const {p,w,h,far,cat,round,fox,bear,bandit,short,collie,lynx,kit,ear:length,skull:k,colors:[back,side,bib,dark]}=s
  const base=p(s.siam?2:cat?5:bear?-6:1,(short?.336:round?.606:s.siam?.23:s.persian?.303:.452)*h,
    sign*w*(short?.853:s.persian?.646:s.siam?.631:.587))
  const id=sign>0?6:5
  const width=s.siam?28.28:s.persian?20.7:short?24:round?16:fox?18:cat?22:21
  function at(u,v) {
    const a=cos(tau*v),b=sin(tau*v)
    const fold=collie?ease(.572,1,u):0
    const radius=width*(.686+.326*ease(0,.224,u))*(short?.537*(1-u)+.706*sin(pi*u)**.609:s.persian?.753*(1-u)+.784*sin(pi*u)**.727:
      round?.26*(1-u)+1.182*sin(pi*u)**.618:
      (.911*(1-u)**1.018+.51*sin(pi*u)**.816)*(1-.418*u))
    const cup=.53*a-.741*max(0,a)**2
    const sag=short?.247*sin(pi*u):.077*sin(tau*u)
    const x=(s.persian?.091:short?-.131:round?-.166:cat?-.186:-.191)*length*u+radius*(cup-.431*b)+
      length*sag+length*fold*.516
    const y=length*(short?-u:s.siam?.932*u:round?.927*u:1.027*u-.651*fold)-radius*(short?.231:.139)*b
    const z=length*(short?.19*sin(2.74*u):s.siam?.742*u:s.persian?.198*u:s.forest?.407*u:cat?.371*u:round?.541*u:.382*u+fold*.277)+
      radius*(b+.258*cup)
    return [base[0]+x*k,base[1]+y*k,base[2]+sign*z*k]
  }
  grid(root,far?5:18,far?7:22,(u,v,put)=>{
    const a=cos(v*tau)
    const edge=ease(.03,.41,a)*ease(.96,.62,u)
    const inside=s.siam?rgb(0x825455):s.persian?rgb(0x875f63):cat?rgb(kit?0xbb735f:0x735048):bear||s.shepherd||bandit?dark:rgb(0x76504b)
    const coat=fox||lynx||s.shepherd||collie||s.siam?dark:back
    const c=coat.clone().lerp(inside,(short?.116:.712)*edge)
    c.lerp(cat?chin:bib,.234*edge*ease(.62,.27,u)).lerp(black,.531*ease(.724,.932,u))
    put(...at(u,v),c,.741+.271*u+.083*cos(tau*v*11+u*5))
  },sign<0).mesh.userData.bone=id
  if(!far){
    if(lynx||s.forest)for(let i=0;i<14;i++){
      const anchor=at(.854+.086*sin(i),i/14)
      const length=(25.26+7.86*sin(i*1.471))*k*(s.forest?.332:1)
      sweep(root,[[...anchor,1.14*k],[anchor[0]-length*.135,anchor[1]+length*.451,anchor[2],.854*k],
        [anchor[0]-length*.429+1.773*cos(i),anchor[1]+length,anchor[2]+sign*(length*.237+2.599*cos(i*8)),.048]],4,3,black).mesh.userData.bone=id
    }
    for(let i=0;i<(round?14:23);i++){
      const u=.137+.622*((i*.61803399)%1),v=(i%2?.164:-.168)+sin(i*3.47)*.023
      const start=at(u,v),end=at(min(.916,u+.122+.071*cos(i)**2),v*.559)
      end[0]+=k*width*.367
      const c=(short?back:kit?cream:bib).clone().lerp(side,.437+.37*sin(i*3.72))
      const shift=sin(i*5.623)*k
      grid(root,1,3,(u,v,put)=>{
        const r=(1-u)*(cat?.343:.681)*k
        put(mix(start[0],end[0],u)+r*sin(tau*v),mix(start[1],end[1],u)+r*cos(tau*v),
          mix(start[2],end[2],u)+shift*u,c)
      }).mesh.userData.bone=id
    }
  }
  return base
}

function muzzle(root,s,side,front) {
  const {p,front:r,skull:k,low:y,reach:x,cat,fox,bear,bandit,short,lynx,far,colors:[back,,bib,dark]}=s
  const w=(cat?.463:fox?.711:.718)*r
  const leather=s.siam?rgb(0x34222a):s.persian?rgb(0x68434c):s.forest?pink:cat?rgb(lynx?0x6a3832:s.kit?0xb67364:0x824138):rgb(0x211e20)
  // Concave nostrils and a rolled leather edge. Close packing around
  // the openings protects the dark negative space when seen in profile.
  const nose=grid(root,far?5:21,far?10:43,(u,v,put)=>{
    const a=cos(tau*v),b=sin(tau*v)
    const [f,size]=profile([[-.81,.283],[-.356,.821],[-.12,.964],[.12,.958],
      [.276,.81],[.36,.602],[.413,.31],[.423,.002]],u)
    const h=size*a*(cat?.624:.687),z=b*size*(1+(cat?.497:.138)*a)
    const depth=abs(z)-(cat?.604:.559)
    const slope=h-(cat?.091:.134)-depth*(cat?.952:.384)
    const radius=hypot(depth/(cat?.221:.258),slope/(cat?.162:.194))
    const cup=ease(1.179,.584,radius)*ease(-.061,.188,f)
    const rim=exp(-(((radius-1.189)/.317)**2))*ease(-.146,.167,f)
    const seam=patch(z,h,0,-.309,.053,.602)
    const hue=leather.clone().lerp(black,sat(.566*ease(.62,-.512,a)+.687*seam+.521*ease(.752,.972,abs(b))))
    hue.lerp(rgb(0x070507),.979*cup)
    const tip=f+(cat?.056:.054)-.047*seam-.256*cup+.048*rim
    put(...p(x+w*(tip-.063*h),y+h*w+.563,z*w),hue,.829+.227*a+.247*rim+.058*sin(57*v-u*4.3))
  },true).mesh
  nose.userData.bone=4
  const hinge=p(cat?23:34,y-.72*r)
  const floor=y-(cat?.821:.866)*r
  const jaw=grid(root,far?6:17,far?6:13,(u,v,put)=>{
    const [X,Y,width,h]=profile([
      [x*.293,-18,w*.31,r*.21],[x*.443,-20,w*1.648,r*.651],
      [x*.664,floor-1.6,w*1.526,r*.513],[x*.843,floor-.776,w*1.289,r*.474],
      [x-.571*r,floor-.376,w*1.311,r*.442],[x-.316*r,floor+1.124,.197,.143]
    ],u)
    const a=cos(tau*v)
    const hue=(s.siam?dark:cat||fox||bandit||s.collie||s.key==='wolf'?bib:bear||s.shepherd||short?dark:back).clone()
    hue.lerp(lip,ease(-.423,.419,a)*.924)
    put(...p(X,Y+h*a,width*sin(tau*v)),hue,.869+.124*sin(v*14+u*5))
  }).mesh
  jaw.userData.bind=(_p,i,b,m)=>{
    const t=Math.round(255*ease(0,far?2:6,Math.floor(i/(far?6:13))))
    b.push(4,9,0,0);m.push(255-t,t,0,0)
  }
  if(far)return hinge
  const tongue=oval(root,p(x*.746,floor+.362*r),[.16*x*k,.133*r*k,.601*w*k],0x8e4845,12,[0,0,.059])
  tongue.userData.bone=9
  if(s.dog) {
    // The tongue is bound to the mandible. The upper jaw hides it
    // when the mouth closes between panting strokes.
    oval(root,p(x*.844,floor+.371*r),[.11*x*k,.124*r*k,.611*w*k],0xc97b74,12,[0,0,-.071]).userData.bone=9
  }
  for(const sign of [-1,1]){
    // Trace an actual split in the upper lip and follow the two pads.
    const tip=(z,h)=>{
      const Y=p(0,h)[1],Z=z*k
      return [front(-Z,Y)+.057*k,Y,sign*Z]
    }
    const pad=[]
    const split=y-(s.persian?.589:cat?.668:.823)*r
    if(sign>0){
      const fold=[]
      for(let j=0;j<=8;j++)fold.push([...tip(0,mix(y-w*.267,split,j/8)),k*(.237+.137*j/8)])
      sweep(root,fold,9,5,lip).mesh.userData.bone=4
    }
    for(let i=0;i<11;i++){
      const u=i/10
      pad.push([...tip((cat?1.021:.998)*u*r,split-(cat?.112:.079)*r*sin(u*pi)-(s.persian?5.36:2.218)*u),(.42-.171*u)*k])
    }
    sweep(root,pad,12,5,lip).mesh.userData.bone=4
    const path=[]
    for(let i=0;i<8;i++){
      const u=i/7,X=mix(x-(cat?22:39),x-.532*r,u),Y=y-(cat?.798:.832)*r-1.816*sin(u*pi)
      const q=p(X,Y)
      q[2]=sign*(side(q[0],q[1])+.096*k)
      path.push([...q,k*(.141+.523*sin(pi*u))])
    }
    sweep(root,path,13,5,lip).mesh.userData.bone=4
    if(!cat&&!bandit){
      const shape=[[x-1.12*r,y-r*.631,.743*r,1.461],[x-r,y-r*.854,.787*r,1.076],
        [x-r*.982,y-r*.976,.771*r,.097]]
      sweep(root,shape.map(([X,Y,Z,R])=>[...p(X,Y,Z*sign),R*k]),5,5,0xc0ad8e).mesh.userData.bone=4
    }
    for(let i=0;i<(cat?19:fox?15:9);i++){
      const row=i%3,band=Math.floor(i/3)
      const q=cat?tip(r*(.524+.251*row+.042*band+.063*cos(i*4.19)),y-r*.214-band*1.574+.741*sin(i*3.471)):
        p(x-r*(.381+row*.293+.134*cos(i*4.19)),y-r*.219-band*1.612+1.132*sin(i*3.471))
      if(!cat)q[2]=sign*(side(q[0],q[1])-.144*k)
      const len=(cat?60:bear?15:fox?37:24)*k*(.607+.553*sin(4.21*i)**2)
      const gain=.647-.127*band-.14*row,tilt=.276-.121*band
      const color=cat?i%5===0?dark:chin:i%3===0?chin:back
      const set=[[...q,.146*k],[q[0]+len*.196*gain,q[1]+len*.52*tilt,q[2]+sign*len*.401,.139*k],
        [q[0]+len*.619*gain,q[1]+len*.915*tilt,q[2]+sign*len*.793,.083*k],
        [q[0]+len*gain,q[1]+len*(tilt-.134),q[2]+sign*len,.018*k]]
      sweep(root,set,10,3,color).mesh.userData.bone=4
      oval(root,q,[.684*k,.471*k,.491*k],0x402c24,5).userData.bone=4
    }
  }
  return hinge
}

export function features(root,s,g) {
  const {cat,bear,bandit,kit,lynx,far,skull:k,p,eye:[ex,ey,ez,r],colors:[back,,bib]}=s
  const side=faceSurface(g,s.head[0]-s.skull*68)
  const angle=s.persian?1.34:s.siam?1.118:cat?1.223:bandit?1.036:bear?.865:1.041
  const ca=cos(angle),sa=sin(angle)
  const [X,Y,Z]=p(ex,ey,ez)
  const x=X*ca-Z*sa
  const projected=faceSurface(g,x-2.8*r*k,angle)
  const front=faceSurface(g,-2.131*s.front*k,pi*.5)
  const ears=[],eyes=[]
  const jaw=muzzle(root,s,side,front)
  for(const sign of [-1,1]){
    ears.push(ear(root,s,sign))
    eyes.push([X,Y,sign*Z])
    const brow=new T.Group()
    brow.rotation.y=sign*angle
    root.add(brow)
    const iris=s.siam?0x6298c6:s.forest?0x8e994d:s.persian?0xc67c2e:cat?kit?0x79968c:lynx?0xba8945:0x949750:s.key==='wolf'?0xbd8738:s.fox?0xa16428:0x6c4525
    socket(brow,{x,y:Y,r:r*k,sign,id:sign>0?8:7,far,surface:projected,iris,fur:mask(s,back.clone(),X,Y+r*k,Z),
      cat:cat&&!lynx,pupilWidth:s.persian?.371:kit?.356:.293,round:s.persian?.826:s.siam?.49:cat?kit?.657:.589:bear?.587:s.fox?.456:.502,
      slant:s.persian?-.047:s.siam?-.309:cat?-.16:-.262,deep:true})
    if(far)continue
    for(let i=0;i<(s.longhair?239:lynx?164:s.heavy?89:57);i++){
      const X=12+19*sin(i*.783),Y=-9.2+19*cos(i*.843)
      const a=p(X,Y)
      a[2]=sign*(side(a[0],a[1])-.197*k)
      const len=(s.persian?28:s.forest?29:lynx?33:s.heavy?21:8)*(.348+.731*sin(i*1.715)**2)
      const shade=mask(s,back.clone(),...a).lerp(bib,Math.min(1,ease(13,-34,Y)*(.241+.238*sin(i*5.762))))
      const dx=k*len*(.612+.321*sin(i*5.692)),dy=k*len*((s.longhair?.746:.464)+.271*sin(i*6.272))
      const q=grid(root,1,3,(u,v,put)=>{
        const w=k*(1-u)*(.436+.971*cos(i*.932)**2)
        put(a[0]-u*dx+cos(v*tau)*w,a[1]-u*dy+sin(v*tau)*w,a[2]+sign*u*k*len*.376,shade,.821+.167*u)
      })
      q.mesh.userData.bone=4
    }
  }
  return {jaw,ears,eyes}
}
