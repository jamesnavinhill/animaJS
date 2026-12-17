import * as T from 'three'
import {grid,oval,sweep,profile,ease,pi,tau,rgb,mix,sat} from './sculpt.mjs'

const {sin,cos,hypot,sqrt,min,max,exp,abs,pow}=Math
const black=rgb(0x171314),wet=rgb(0x262227),warm=rgb(0x583727)
const tan=rgb(0xc39570),fawn=rgb(0xe4c69c),bone=rgb(0xf9eed2)
const lip=rgb(0x291e1e),gum=rgb(0x613633),inside=rgb(0x1e0e10)

// Sections along the dental axis, from the occiput to the front of the
// upper lip. Values are percentages of skull length. Each section gives
// the floor of the cheek, bridge of the nose and half width.
const profiles={
  swine:[
    [-36,-8,-7,1],[-29,-33,24,24.3],[-13,-42,39,34],[1,-44,40,37.9],
    [16,-44,36,37.1],[27,-42.1,30.9,35],[39,-36,25,30.7],
    [48,-30.8,20.7,27.5],[58,-24.4,16.9,24],[69,-20.3,15.2,20.8],
    [77,-17.8,14.4,17.92],[89,-16.2,14.6,16.1],[95,-13.7,13.6,15.4],
    [100,-9.6,9.3,10.31],[102,-2,2,.25]],
  horse:[
    [-19,-11,-10,.4],[-14,-23,6,9],[-6,-32,15.2,15.6],[5,-38.7,18.3,18.93],
    [16,-41.8,18.6,20.07],[25,-41.1,17,19.5],[35,-37.4,15.8,17.1],[43,-29.3,15.17,14.4],
    [51,-22.1,15.23,12],[61,-16.9,14.96,10.96],[72,-12.1,14.9,11.02],
    [78,-11.7,14.72,12.41],[86,-11.78,14.07,15.41],[90,-11.8,12.41,15.34],
    [95,-11.3,9.96,14.26],[98.4,-9.33,6.42,11.31],[100.7,-6.1,2.2,7.53],[101.7,-3.3,-2.62,.16]],
  deer:[
    [-23,-4,-3,.29],[-16,-16,13,16.79],[-8,-24.4,20.4,21.13],[4,-30.6,25.81,24.78],
    [16,-32.8,26.42,26.24],[26,-31.6,24.9,25.67],[34,-27.9,21.34,24.81],
    [46,-21.5,17.27,19.81],[55,-14.5,15,16.26],[64,-10.51,13.43,13.58],
    [72,-9.98,13.23,12.16],[82,-9.82,13.65,13.06],[89,-9.51,13.42,14.28],
    [95,-8.6,11.8,13.66],[99,-6.21,8.48,10.41],[101,-2.85,4.59,6.31],[101.8,.26,.45,.17]],
  bovine:[
    [-19,-7,-6,.36],[-11,-29,15.4,21],[-2,-34,23.64,24.7],[9,-39.62,25.37,26.9],
    [23,-39.94,24.2,25.79],[34,-35.74,20.17,23.6],[46,-28.19,16.94,20.97],
    [59,-20.3,15.88,18.39],[67,-14.84,16.26,17.92],[76,-13.5,17.65,19.46],
    [85,-13.36,20.78,22.94],[94,-12.8,19.56,22.72],[98.6,-10.6,14,18.78],
    [101,-6.04,8,11.2],[102,1.1,2.17,.73]],
  sheep:[
    [-36,-3,-2,2.1],[-28,-28,20,19],[-14,-35,26,29.3],[2,-41.24,29.15,32.86],
    [16,-41.61,29.83,33.02],[27,-38.92,27.23,31.25],[39,-33.16,22.07,29.88],
    [51,-24.83,19.96,24.83],[62,-17.74,17.42,20.86],[73,-14.53,15.88,18.48],
    [82,-13.21,15.67,18.23],[91,-11.98,14.36,20.04],[95,-11.17,12.76,19.58],
    [98.6,-9.41,8.33,15.44],[101,-4.87,4.42,8.23],[101.7,-1.7,-.88,1.04]],
  goat:[
    [-22,-4,-3,.22],[-13,-22.6,14.8,17.88],[0,-30.62,22.81,22.79],
    [16,-35.8,24.42,23.94],[27,-32.68,22.9,23.76],[37,-29.74,19.96,22.54],
    [49,-24.66,17.88,19.43],[62,-15.92,16.32,16.18],[69,-11.72,15.79,15.07],
    [78,-10.98,14.55,14.08],[87,-10.7,12.45,14.66],[94,-10.4,10.25,14.92],
    [98.6,-8.64,6.2,12.08],[101,-4.2,2.34,6.21],[101.6,-1.4,-.78,.53]]
}

function section(shape,x) {
  let index=1
  while(index<shape.length-1&&x>shape[index][0])index++
  const start=shape[index-1],end=shape[index]
  return profile(shape,(index-1+sat((x-start[0])/(end[0]-start[0])))/(shape.length-1))
}

function paintLine(root,s,id,nodes,amount=9,sides=5,col=black) {
  const {at,k}=s
  const p=nodes.map(([x,y,z,r])=>[...at(x,y,z),k*r])
  const m=sweep(root,p,amount,sides,col).mesh
  m.userData.bone=id
  return m
}

function dual(mesh,from,to,ratio) {
  mesh.userData.bind=(p,i,ids,mass)=>{
    const w=Math.round(sat(ratio(i))*255)
    ids.push(from,to,0,0)
    mass.push(255-w,w,0,0)
  }
  return mesh
}

function portraitSpace(s) {
  const {type,heavy,elk,young,roe,goat,equine,ox,camel,palette,face,skull,muzzle,skullTilt,suid}=s
  const bovine=heavy||ox
  const shape=profiles[suid?'swine':equine?'horse':bovine?'bovine':s.wool||camel?'sheep':goat?'goat':'deer']
  const W=(s.faceWidth??1)*(young?1.043:1)
  const k=skull*muzzle*.01
  const at=(x,y,z=0)=>face(x*muzzle*.01,y*muzzle*.01,z*muzzle*.01)
  const [back,side,buff,deep]=palette
  const eyeX=suid?(s.domestic?38.86:36.4):equine?24.63:bovine?23.74:camel?26.4:s.wool?31.36:goat?28.2:31.13
  const eyeY=suid?8.3:equine?3.09:bovine?6.7:goat?6.42:6.84
  const eyeSize=(suid?4.738:equine?5.611:bovine?6.477:camel?8.17:goat?6.69:roe?8.367:7.51)*(young?1.138:1)
  const noseX=equine?85.468:bovine?90.93:goat?94.1:94.2
  const noseY=equine?4.06:bovine?5.38:goat?1.74:4.71
  const noseWidth=equine?5.267:bovine?5.466:5.27
  const noseHeight=equine?6.689:bovine?6.314:2.868
  const muzzleTone=equine?rgb(0x393134):s.pink?rgb(0xc08b7f):rgb(bovine?0x343032:0x241e1e)
  const pale=type==='white'||type==='grey'||type==='sheep'||type==='lamb'

  function shapeAt(x) {
    const row=section(shape,x)
    if(type!=='stag'){
      const depth=suid?5.38:equine?10.18:bovine?heavy?14.1:10.91:goat?12.4:10.08
      row[1]-=depth*ease(37,76,x)*ease(100.9,93,x)
      if(young&&!suid&&!bovine){
        row[2]+=ease(61,14,x)*(equine?3.2:3.85)
        row[3]*=1+.064*ease(58,21,x)
      }
      if(equine){
        row[1]-=3.02*ease(24,44,x)*ease(77,47,x)
        row[2]-=1.42*exp(-(((x-52)/24)**2))
      }
    }
    return row
  }
  function lipHeight(x) {
    return shapeAt(x)[1]+(equine?7.12:goat?8.21:6.892)+2.35*ease(89,96,x)+1.43*ease(84,74,x)
  }
  const region=(x,y,u,v,a,b)=>exp(-(((x-u)/a)**2+((y-v)/b)**2))
  function width(x,y,row=shapeAt(x)) {
    const [,lo,hi,r]=row
    const v=sat((y-lo)/max(.01,hi-lo))*2-1
    const slope=pow(max(0,1-v*v),equine?.447:.428)
    const cheek=region(x,y,19,-18,17,11)
    const ridge=region(x,y,42,-5-.33*(x-39),17,4.16)
    const hollow=region(x,y,55,-1,18,4.85)
    const brow=region(x,y,eyeX-1,eyeY+eyeSize*.898,eyeSize*1.865,eyeSize*.64)
    const orbit=region(x,y,eyeX,eyeY,eyeSize*1.119,eyeSize*.83)
    const temple=region(x,y,eyeX-11,eyeY+5,9.59,7.1)
    const nostril=suid?0:region(x,y,noseX,noseY,noseWidth*.879,noseHeight*.942)
    const split=type==='stag'?0:region(x,y,87,lipHeight(x),13.1,1.56)
    const z=r*(1-.061*v)+cheek*3.542+ridge*3.17-hollow*1.738-temple*1.362+brow*2.794-orbit*1.362-nostril*3.186-split*.538
    return max(.013,z*W*slope)
  }
  const grey=rgb(0x8c817c),sandy=rgb(0xd7b18b)
  function shade(x,y,z) {
    const nose=ease(equine?69:bovine?73:80,equine?96:93,x)
    const edge=abs(z)
    const u=hypot((x-eyeX)/eyeSize,(y-eyeY)/(eyeSize*.81))
    const cheek=region(x,y,26,-14,21,13)
    const eyeBand=region(x,y,eyeX,eyeY,eyeSize*2.171,eyeSize*1.647)
    const mark=region(x,y,59,3.8,20,7)
    const top=ease(0,14,y)
    const c=side.clone().lerp(back,.277+.285*top)
    const tear=region(x,y,eyeX+7.86,eyeY-4.481-.43*(x-eyeX-7.86),6.36,2.073)
    c.lerp(deep,.308*ease(3,19,x)*(1-ease(10,21,y))+.236*mark)
    if(!pale)c.lerp(side,.243*cheek)
    c.lerp(buff,(equine?.07:heavy?.12:.42)*ease(-9,-25,y))
    c.lerp(deep,ease(13,2,edge)*top*(equine?.49:.27))
    const soft=ease(4.6,1.528,u)
    if(!equine&&!bovine&&!suid)c.lerp(buff,(roe?.467:.726)*eyeBand).lerp(fawn,.158*soft)
    else c.lerp(deep,.57*soft)
    c.lerp(black,(suid?.544:.817)*ease(2.05,.59,u))
    if(equine){
      c.lerp(grey,nose*.228).lerp(muzzleTone,.893*nose)
      c.lerp(tan,.337*region(x,y,69,-10,11,8))
      if(type==='bay'||type==='foal'||type==='draft') {
        const width=(type==='foal'?4.93:3.03)+2.35*sin(.119*x)+.768*cos(.364*x)
        const center=.93*sin(x*.245)+.442*cos(.641*x)
        const mark=type==='draft'?ease(width+4.08,width+1.1,abs(z-center)):max(
          ease(width+2.87,width-.061,hypot(z-center,(x-20)*.427)),ease(2.56,.634,abs(z-center))*ease(13,29,x)*ease(76,51,x))
        c.lerp(bone,mark*ease(6,14,y)*.949)
      }
      if(type==='donkey')c.lerp(sandy,ease(48,85,x)*.86)
    }else if(suid) {
      const pig=s.domestic||young
      c.lerp(side,.391*cheek).lerp(back,.469*ease(3,24,y))
      if(pig)c.lerp(buff,.341*ease(-3,-34,y))
      c.lerp(deep,.374*ease(84,101,x)+.198*ease(8,3,abs(y+6)))
      if(!s.domestic)c.lerp(buff,.491*region(x,y,39,-4.6-.41*(x-39),25,9))
      c.lerp(black,.364*ease(2.557,.86,u))
      if(s.pink)c.lerp(rgb(0xf4a696),.46*ease(72,94,x))
    }else if(bovine) {
      if(heavy)c.lerp(deep,.686).lerp(black,.569*mark)
      if(s.whiteFace)c.lerp(bone,ease(-9,6,x)*.944)
      if(type==='holstein')c.lerp(bone,ease(13,23,y)*ease(1,.54,abs(z+1.35*sin(x*.245))/(1+18*ease(58,8,x))))
      c.lerp(muzzleTone,ease(77,88,x)*ease(-16,-9,y))
      if(type==='holstein')c.lerp(black,.841*ease(2.17,.71,hypot((x-92)/4.3,(z-3)/7)))
    }else {
      c.lerp(buff,ease(-3,-13,y)*.529*ease(37,71,x))
      if(type==='chamois') {
        c.lerp(fawn,.838)
        c.lerp(black,ease(11,4,abs(y-11.4+x*.149))*ease(6,15,edge))
      }
      if(roe||type==='sika')c.lerp(black,.68*ease(52,87,x)*ease(-5,5,y))
      if(type==='ibex'||type==='ram')c.lerp(deep,.573*ease(14,3,edge)*top)
      c.lerp(muzzleTone,ease(goat?87:83,95,x)*ease(-13,-3,y))
      if(s.wool)c.lerp(buff,.751*ease(-6,-18,y)).lerp(buff,.386*eyeBand)
      c.lerp(black,.44*ease(2.19,.783,abs(z))*ease(84,98,x))
    }
    if(!equine&&!bovine&&!goat&&!suid) {
      // A buff eye line, dark preorbital pit and the short pale chin
      // distinguish the face from the ruff and the dark nasal pad.
      const blaze=region(x,y,76,-2,22,12)
      c.lerp(fawn,.46*blaze*ease(96,81,x)).lerp(black,.623*tear)
      c.lerp(fawn,.573*region(x,y,eyeX-1,eyeY+8.37,10.36,2.891))
      c.lerp(black,.351*region(x,y,eyeX+2,eyeY-7.63,9.97,1.791))
      c.lerp(fawn,.691*ease(-4,-12,y)*ease(44,76,x))
    }
    if(roe||type==='calf') {
      c.lerp(deep,.411*ease(19,5,edge)*ease(8,19,y))
      c.lerp(black,.91*ease(81,93,x)*ease(-9,2,y))
      c.lerp(bone,.86*ease(-8,-15,y)*ease(68,88,x))
    }
    if(equine){
      c.lerp(deep,.496*tear)
      c.lerp(side,.386*region(x,y,54,-7,22,3.728))
      c.lerp(black,.481*region(x,y,17,5,12,8.981))
      c.lerp(tan,.41*region(x,y,67,-11,11,6.451))
      c.lerp(deep,.271*region(x,y,42,-7-.397*(x-39),19,2.718))
    }
    const grain=.044*sin(x*3.823+z*.685+y*5.49)+.028*sin(x*.542+1.652*y+z*2.119)
    return c.multiplyScalar(1+grain+.084*cheek-.151*ease(1,-13,y))
  }
  return {...s,shape,shapeAt,lipHeight,at,k,side,deep,back,buff,width,shade,bovine,eyeX,eyeY,eyeSize,
    noseX,noseY,noseWidth,noseHeight,muzzleTone,skullTilt}
}

function eye(root,s,sign) {
  const {at,k,far,width,shade,eyeX:x,eyeY:y,eyeSize:r,skullTilt,goat,equine}=s
  const iris=rgb(goat?0xa5834d:equine?0x52321f:0x6d4025)
  const glass=rgb(0x28272a),ink=rgb(0x0f0b0c)
  const twist=-skullTilt*.938-.093,c=cos(twist),d=sin(twist)
  const id=sign>0?8:7
  function map(u,v,lift) {
    const X=x+(u*c-v*d)*r,Y=y+(u*d+v*c)*r
    return [X,Y,sign*(width(X,Y)+(lift+.05)*r)]
  }
  const pivot=at(...map(0,0,.248))
  const cols=far?7:28,rows=far?2:10
  // The lens closes inside the almond-shaped opening. The iris, horizontal
  // pupil and the two small reflections move as one with the inner rim.
  const lens=grid(root,rows,cols,(u,v,put)=>{
    const a=tau*v,dx=cos(a)*u
    const dy=sin(a)*u*(.592-.084*dx-.109*dx*dx)+.033*dx
    const surface=map(dx,dy,.066+.337*(1-u*u))
    const pupil=hypot((dx-.118)/.674,(dy+.039)/(goat?.149:.39))
    const core=hypot(dx-.123,(dy+.035)*1.13)
    const glint=exp(-(((dx-.213)/.19)**2+((dy-.212)/.079)**2))
    const c=glass.clone().lerp(iris,ease(.882,.678,core))
    c.lerp(ink,.98*ease(1.151,.818,pupil)).lerp(ink,.843*ease(.844,1,u))
    c.multiplyScalar(.955-.477*dy+.144*sin(a*22+u*5))
    c.lerp(rgb(0x96a6b0),.199*ease(.093,.558,dy)).lerp(bone,glint*.878)
    put(...at(...surface),c)
  },sign>0).mesh
  lens.userData.bone=id
  if(!far){
    const upper=rgb(0x302320),rim=rgb(0x3c2b26)
    const ring=grid(root,7,cols,(u,v,put)=>{
      const a=v*tau
      const dx=cos(a)*(1+u*.635)
      const dy=sin(a)*(.592-.084*cos(a)-.109*cos(a)**2+u*(sin(a)>0?.747:.527))+.033*dx
      const bulge=.109+.119*sin(pi*u)+.038*cos(a),lift=bulge*(1-u)+.045*sin(tau*u)
      const [X,Y,Z]=map(dx,dy,lift)
      const c=(sin(a)>0?upper:rim).clone().lerp(shade(X,Y,Z),ease(.152,.922,u))
      if(u<.23&&sin(a)<0)c.lerp(gum,.334)
      put(...at(X,Y,Z),c,.878+.129*cos(a*3+u*4))
    },sign>0).mesh
    dual(ring,id,4,i=>ease(0,1,Math.floor(i/cols)/7))
    const corner=map(.151,.236,.396)
    oval(root,at(...corner),[.088,.068,.041].map(v=>v*k*r),0xe0e7e1,7,[0,0,twist+skullTilt]).userData.bone=id
    // A lash fringe emerges from the dark lid. Its ends are deliberately
    // irregular in length and pitch.
    for(let i=0;i<14;i++){
      const a=.186+2.663*i/13,dx=cos(a),dy=sin(a)*(.614-.102*dx-.121*dx*dx)+.086*dx
      const [X,Y,Z]=map(dx,dy,.128)
      const h=r*(.269+.163*cos(3.43*i))
      const q=at(X,Y,Z)
      const m=grid(root,1,3,(u,v,put)=>{
        const j=(1-u)*r*.044*k
        put(q[0]-.143*h*k*u+cos(v*tau)*j,q[1]+h*k*u*(.191+.22*sin(i))+sin(v*tau)*j,q[2]+sign*h*k*u,ink)
      }).mesh
      m.userData.bone=id
    }
    const duct=[map(.914,.042,.147),map(1.17,.007,.108),map(1.493,-.105,.02)]
    paintLine(root,s,4,duct.map((v,i)=>[...v,[.26,.396,.039][i]]),6,4,lip)
  }
  return pivot
}

function nostril(root,s,sign) {
  const {far,at,noseX:x,noseY:y,noseWidth:rx,noseHeight:ry,width,shade,equine,bovine}=s
  const center=rgb(s.pink?0x491e22:0x0f0e10),rim=rgb(s.pink?0xd09083:0x494447)
  // Recessed opening and a raised asymmetric alar fold. An outer bevel
  // returns to the actual section of the nose rather than a flat decal.
  const n=far?2:9
  const m=grid(root,n,far?8:21,(u,v,put)=>{
    const a=v*tau
    const r=1.418*u
    const dy=sin(a)*r*((equine?.743:.788)-.372*cos(a))-.126*r*cos(a)
    const dx=r*cos(a)*(1+.374*sin(a))+.289*r*sin(a)**2
    const X=x+rx*(dx-(equine?.618:.395)*dy)
    const Y=y+ry*(dy+.439*dx)
    const ring=exp(-(((r-1.024)/.211)**2))
    const lift=(equine?2.32:bovine?1.86:1.443)*ring*(.898-.581*cos(a))+.79*(1-u)+.087
    const c=center.clone().lerp(rim,ease(.816,.981,r))
    c.lerp(shade(X,Y,width(X,Y)),ease(1.04,1.418,r))
    put(...at(X,Y,sign*(width(X,Y)+lift)),c,.847+.201*sin(a)+ring*.34)
  },sign>0).mesh
  m.userData.bone=13
}

function ear(root,s,sign){
  const {at,far,ear:factor,skull,skullTilt,type,bovine,equine,camel,goat,heavy,young,back,buff,deep,side}=s
  const idx=sign<0?5:6,donkey=type==='donkey'
  const base=at(equine?-3:bovine?1:s.suid?11:-5,equine?7.2:bovine?3:s.suid?20:11,sign*(equine?12.68:bovine?17.43:s.suid?23.8:17.2))
  const height=(equine?donkey?52:34.8:bovine?heavy?56:young?47:44.5:s.suid?47:camel?49:s.wool?59:goat?51:43.7)*factor*s.k
  const width=height*(equine?donkey?.137:.177:bovine?heavy?.248:.207:s.suid?.34:camel?.201:.238)
  const tilt=equine?.262:bovine?.286:goat?.612:.721
  const up=equine?donkey?.911:.971:bovine?heavy?.29:.188:s.suid?.827:camel?.938:s.wool?.216:goat?.484:.674
  const across=equine?donkey?.563:.348:bovine||s.wool?1.092:s.suid?.598:camel?.329:.811
  const fore=equine?donkey?-.21:.188:bovine?-.036:s.suid?.167:camel?-.07:s.wool?.127:goat?-.21:-.389
  const pink=s.pink?rgb(0xd89680):equine?rgb(0x674433):bovine?rgb(0x945a41):rgb(young?0xc39478:0x9a7459)
  const dark=equine?rgb(0x231a19):deep
  function earPoint(u,v) {
    const a=v*tau,c=cos(a),d=sin(a),f=(.524*(1-u)**1.39+sin(pi*u)**.776)*width
    const cup=(s.ox?.634:.448)*c-(s.ox?.842:.661)*max(c,0)**2
    const rim=d*(s.wool?.341:bovine?.198:equine?.57:s.suid?.477:.69)
    const drop=s.ox?.136:s.suid&&s.domestic&&!young?1.237:goat&&!camel&&(s.wool||type==='dairy')?.531:0
    const tip=equine?.108*sin(pi*u):.096*sin(1.4+pi*u)+(s.suid?drop*u*u*.137:0)
    return [base[0]+height*(fore*u+tip*u)+f*(cup+rim),
      base[1]+height*(up*u-drop*u**3)+f*d*(bovine||s.wool?.926:s.suid?.589:.437),
      base[2]+sign*(height*(across*u-.141*u**3)+f*(tilt*cup-d*(equine?.868:s.wool?.178:bovine?.244:s.suid?.547:.703)))]
  }
  const mesh=grid(root,far?5:17,far?6:20,(u,v,put)=>{
    const a=v*tau,c=cos(a)
    const front=ease(.006,.441,c)*ease(.983,.783,u)
    const out=side.clone().lerp(dark,ease(.361,.97,u)*(equine?.984:.716))
    out.lerp(dark,ease(-.238,.22,c)*.916)
    out.lerp(pink,front*((s.ox?.41:.57)+.422*sin(pi*u))).lerp(dark,ease(.911,.998,u))
    put(...earPoint(u,v),out,.943+.144*sin(31*a+u*14)+.109*c)
  },sign<0).mesh
  mesh.userData.bone=idx
  if(!far){
    for(let i=0;i<(equine?20:30);i++){
      const u=.172+.613*((i*.618)%1),v=(i%2?.164:-.168)+sin(i*3.47)*.023
      const anchor=earPoint(u,v),end=earPoint(min(.94,u+.063+.09*cos(i*.9)**2),v*.51)
      end[0]+=width*.233
      const shade=pink.clone().lerp(buff,.22+.26*sin(i*.36))
      const m=grid(root,1,3,(t,r,put)=>{
        const h=(1-t)*width*.029
        put(mix(anchor[0],end[0],t)+h*cos(r*tau),mix(anchor[1],end[1],t)+h*sin(r*tau),mix(anchor[2],end[2],t),shade)
      })
      m.mesh.userData.bone=idx
    }
  }
  return base
}

function mouth(root,s) {
  const {at,k,far,equine,shade,shapeAt}=s
  const hinge=at(33,equine?-24:-17)
  if(s.wool||s.camel||s.goat){
    if(!far){
      // A short central philtrum separates the two upper lips.
      const tone=s.pink?rgb(0x743d39):lip
      paintLine(root,s,13,[[101.63,.244,0,.24],[101.66,-2.36,0,.559],
        [100.56,-6.47,0,.493],[99.14,-9.244,0,.02]],8,5,tone)
    }
  }
  if(s.type!=='stag'){
    if(!far)for(const sign of [-1,1]){
      const nodes=Array.from({length:11},(_,i)=>{
        const u=i/10,x=mix(equine?70:s.suid?54:62,s.suid?88:97.21,u),y=s.lipHeight(x)
        return [x,y,sign*(s.width(x,y)+.087),.126+.412*sin(pi*u)**.691]
      })
      paintLine(root,s,9,nodes,18,6,s.pink?gum:lip)
    }
    return hinge
  }
  const path=
    [[17,-16,4,5],[30,-17.61,12.78,15.44],[43,-17.7,10.81,14.01],[57,-15.1,7.88,11.38],
      [67,-13.7,6.03,10.26],[79,-13,5.31,10.92],[89,-13,4.74,11.75],[96,-11.84,3.8,8.19],[98.3,-9.41,.379,1.47]]
  const rows=far?7:22,cols=far?6:16
  const chin=grid(root,rows,cols,(u,v,put)=>{
    const [x,y,a,b]=profile(path,u)
    const dy=cos(tau*v),dz=sin(tau*v)
    const Y=y+dy*a,Z=b*dz
    const hue=shade(x,Y,Z)
    hue.lerp(s.buff,.691*ease(-6,-19,Y)*ease(32,64,x))
    hue.lerp(lip,ease(-.303,.56,dy)*ease(34,66,x))
    put(...at(x,Y,Z),hue,.935+.115*sin(u*61+v*3))
  }).mesh
  dual(chin,4,9,i=>ease(0,.419,Math.floor(i/cols)/rows))
  if(far)return hinge

  function pad(id,x,y,rx,ry,rz,col,tilt=0) {
    const m=oval(root,at(x,y),[rx*k,ry*k,rz*k],col,14,[0,0,s.skullTilt+tilt])
    m.userData.bone=id
  }
  const depth=10.58,breadth=9.94
  pad(4,70,-depth+.62,23.2,2.31,breadth*.94,inside,.08)
  pad(9,70,-depth-.54,24.4,2.73,breadth,gum,.067)
  pad(9,73,-depth+1.267,18.3,2.062,breadth*.812,rgb(0xb76660),.038)
  // Two continuously skinned cheek panels occlude the gap behind the
  // open jaw. This is most visible during the stag's rutting call.
  for(const sign of [-1,1]){
    const flap=grid(root,6,9,(u,v,put)=>{
      const x=42+23*v,drop=shapeAt(x)[1]
      const w=mix(9.728,breadth*.574,v)*(1-.157*sin(pi*u))
      put(...at(x,drop+6.17-u*6.738,w*sign),inside.clone().lerp(gum,v*.764),.679+.251*v)
    },sign>0).mesh
    dual(flap,4,9,i=>Math.floor(i/9)/6)
    const pathLip=[]
    for(let i=0;i<8;i++){
      const u=i/7,[x,y,a,b]=profile(path,.373+u*.591)
      pathLip.push([x,y+a*(.451+.229*u),sign*b*(.921-.173*u),.29+.548*sin(pi*u)])
    }
    paintLine(root,s,9,pathLip,15,6,lip)
  }
  return hinge
}

// The same facial sections drive both the visible features and the
// implicit volume. Tabulate the lateral radius once per cross-section,
// then sample it along the skull axis. The result is a single continuous
// surface from the shoulder to the lips, including a deforming throat.
export function portraitField(f,animal) {
  const s=portraitSpace(animal)
  const {poll,skullTilt,at,k,shape,shapeAt,shade,width}=s
  const ca=cos(skullTilt),sa=sin(skullTilt)
  const start=shape[0][0],finish=shape.at(-1)[0],cols=97,rows=288
  const lut=new Float32Array(cols*(rows+1)),center=[],height=[]
  for(let i=0;i<=rows;i++){
    const x=mix(start,finish,i/rows),q=shapeAt(x)
    const h=(q[2]-q[1])*.5
    center.push(q[1]+h)
    height.push(h)
    for(let j=0;j<cols;j++){
      const v=.999*(2*j/(cols-1)-1)
      lut[i*cols+j]=width(x,center[i]+v*h,q)/sqrt(1-v*v)
    }
  }
  const ends=[at(start,0),at(finish,0)]
  const lo=ends[0].map((v,i)=>min(v,ends[1][i])-k*54)
  const hi=ends[0].map((v,i)=>max(v,ends[1][i])+k*54)
  function distance(X,Y,Z){
    const dx=X-poll[0],dy=Y-poll[1]
    const x=(dx*ca+dy*sa)/k
    if(x<start-1||x>finish+1){
      // A conservative distance outside the occupied section. Other
      // head and neck volumes can still influence the same bind vertices.
      const end=x<start?ends[0]:ends[1]
      return hypot(X-end[0],Y-end[1],Z)
    }
    const y=(dy*ca-dx*sa)/k
    const u=rows*sat((x-start)/(finish-start))
    const i=min(rows-1,Math.floor(u)),a=u-i
    const h=max(.15,mix(height[i],height[i+1],a))
    const v=(y-mix(center[i],center[i+1],a))/h
    const j=sat(.5+.5*v)*(cols-1)
    const b=min(cols-2,Math.floor(j)),m=j-b,o=i*cols+b
    const w=max(.15,mix(mix(lut[o],lut[o+1],m),mix(lut[o+cols],lut[o+cols+1],m),a))
    const z=Z/(k*w)
    return (sqrt(v*v+z*z)-1)*min(h,w)*k
  }
  f.volume(4,lo,hi,animal.suid?11:animal.ox?9:7,distance)

  function local(X,Y,Z) {
    const dx=X-poll[0],dy=Y-poll[1]
    return [(dx*ca+dy*sa)/k,(dy*ca-dx*sa)/k,Z/k]
  }
  function tone(c,X,Y,Z) {
    if(X<lo[0]||Y<lo[1]||Y>hi[1])return c
    const [x,y,z]=local(X,Y,Z)
    const mass=ease(-23,12,x)*ease(13,1,distance(X,Y,Z))
    return mass>0?c.lerp(shade(x,y,z),mass):c
  }
  function bind(g) {
    const {position:p,_bones:id,_blend:b}=g.attributes
    for(let i=0;i<p.count;i++){
      const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i)
      if(X<lo[0]||Y<lo[1])continue
      const [x,y]=local(X,Y,Z)
      if(x< -22||y< -55||y>47)continue
      const q=shapeAt(x)
      const extent=ease(11,2,distance(X,Y,Z))*ease(-19,16,x)
      if(extent<.017)continue
      const lower=s.type!=='stag'&&x>38?ease(.353,.141,(y-q[1])/(q[2]-q[1]))*ease(38,71,x):0
      const nose=Math.round(255*ease(65,91,x)*(1-lower)),jaw=Math.round(255*lower)
      const free=255-nose-jaw
      const nape=Math.round(free*(1-extent))
      id.setXYZW(i,4,13,9,11)
      const offset=4*i
      b.array[offset]=free-nape
      b.array[offset+1]=nose
      b.array[offset+2]=jaw
      b.array[offset+3]=nape
    }
  }
  return {s,tone,bind}
}

// The mobile nasal disc on pigs is almost end-on. Its rim, grooves
// and both recessed nostrils share the snout joint.
function disc(root,s) {
  const {far,at,young,domestic,pink}=s
  const soft=pink||young&&!domestic
  const clay=rgb(pink?0xd07971:soft?0xb87c62:0x544341)
  const rim=rgb(pink?0xf9aa98:soft?0xd39676:0x806763)
  const dark=rgb(pink?0x5e2821:0x180f0e)
  const width=domestic?21:18.83,height=domestic?16.1:14.42
  grid(root,far?4:15,far?9:30,(u,v,put)=>{
    const [x,r]=profile([[89,.759],[92,.92],[96.1,1],[101,.968],[102.11,.918],[102.24,.78],[102.31,.41],[102.84,.01]],u)
    const a=cos(tau*v),b=sin(tau*v)
    const y=r*height*a,z=r*width*b*(1+.068*a)
    const center=hypot((abs(z)-width*.398)/3.17,(y-1.6)/4.43)
    const lift=sat(.66*ease(1.476,.516,center))*ease(.314,.51,u)
    const color=clay.clone().lerp(rim,.629*sin(u*pi)**2).lerp(dark,lift)
    put(...at(x+.118*y-3.813*lift,y,z),color,.928+.071*sin(tau*v*4+u*5))
  },true).mesh.userData.bone=13
  for(const sign of [-1,1]){
    grid(root,far?2:8,far?6:16,(u,v,put)=>{
      const r=1.48*u
      const y=1.49+4.581*r*sin(v*tau)
      const z=sign*(width*.411+3.073*r*cos(v*tau)-.138*y)
      const lift=.697+1.103*exp(-(((r-1.08)/.248)**2))-.876*ease(.976,.431,r)
      const color=dark.clone().lerp(rim,ease(.738,1.164,r)).lerp(clay,ease(1.164,1.497,r)*.523)
      put(...at(102.394+.118*y+lift,y,z),color,.71+.237*u)
    },sign<0).mesh.userData.bone=13
    if(!far&&s.type==='boar'&&!domestic){
      const path=[[56,-23,18,3],[69,-19,21,4.76],[74,-12,24,4.18],
        [73,-6,26.8,2.967],[69.3,2.683,27,.317]]
      sweep(root,path.map(([x,y,z,r])=>[...at(x,y,z*sign),r*s.k]),13,8,
        u=>rgb(0x876f52).lerp(rgb(0xfdeac1),u)).mesh.userData.bone=9
    }
  }
}

function beard(root,s) {
  const bell=s.elk?49:s.heavy?24:s.type==='ibex'?18:s.type==='billy'?44:s.type==='dairy'?13:0
  if(!bell)return
  const tan=s.deep.clone().lerp(s.side,.17)
  const n=s.far?2:27
  for(let i=0;i<n;i++){
    const u=(i*.618034)%1,spread=sin((i+.5)*3.121)
    const len=bell*(.594+.51*sin(u*3.13)),z=sin(i*4.936)*6.21
    const x=(s.elk?29:51)+u*(s.elk?14:23)
    const y=s.shapeAt(x)[1]+6
    const tint=tan.clone().multiplyScalar(.658+.593*cos(i*61)**2)
    const w=i<2?5:1.04+1.872*sin(i*1.438)**2
    paintLine(root,s,9,[[x,y,z,w],[x+2,y-len*.41,z,w*.873],[x+len*.22,y-len*.771,z*1.38+spread,w*.616],
      [x+len*.518+2.3*sin(i),y-len,z*1.522+1.638*spread,.09]],s.far?4:7,s.far?3:4,tint)
  }
}

export function portrait(root,s) {
  const {at,far,width,equine,bovine}=s
  beard(root,s)
  if(s.suid)disc(root,s)
  // Detailed elements ride with their own skin channels, so the upper lip
  // can quiver independently of chewing and a blink never flattens the brow.
  const eyes=[],ears=[]
  const jaw=mouth(root,s)
  for(const sign of [-1,1]){
    eyes.push(eye(root,s,sign))
    ears.push(ear(root,s,sign))
    if(!s.suid)nostril(root,s,sign)
    if(far)continue
    for(let j=0;j<(equine?18:11);j++){
      const x=73.2+((j*7.33)%22.28),y=-5.74+3.36*cos(3.811*j)
      const z=width(x,y)*sign
      const length=(4.8+3.81*sin(j*9.14)**2)*(bovine?1.32:1)
      const color=rgb(0x9b8064).lerp(s.deep,.68*sin(j*4)**2)
      paintLine(root,s,13,[[x,y,z,.139],[x+length*.22,y-1.6,z+sign*length*.55,.086],
        [x+length*.21+1.4*cos(j),y-.814*length,z+sign*length,.021]],3,3,color)
    }
  }
  return {ears,eyes,nose:at(s.suid?103:98,equine?-.8:2),jaw}
}
