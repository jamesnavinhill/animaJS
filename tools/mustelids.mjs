import * as T from 'three'
import {ease,fur,grid,loft,mix,oval,pi,rgb,sat,sweep,tau} from './sculpt.mjs'
import {weightedGeometry} from './skin-field.mjs'
import {faceSurface,socket} from './sockets.mjs'

const {abs,cos,exp,hypot,max,min,sin}=Math

// Transverse sections in the workshop's millimetres. Shape the skull,
// jowl, throat and upper back as one continuous surface. A raised muzzle
// must carry the stripes with it without revealing a seam under the chin.
const anatomy={
  badger:{
    unit:.001,floor:-236,span:863,fit:683,focus:[-3,-31,0],
    hips:[-151,5,0],chest:[104,-5,0],neck:[173,4,0],head:[247,12,0],
    jaw:[305,-38,0],nose:[397,-19,0,17.1],eye:[316,23,54,10.38],
    ear:[247,54,58,39,30],tail:[-248,-19,0],trail:196,brush:[31,47,41,23,1.48],
    fur:[0x756f68,0x645f5a,0x191918,0x131413,0xf6efdc],length:10.36,
    form:[[-286,-32,0,0],[-276,-17,65,57],[-250,1,100,92],[-209,6,131,117],
      [-148,8,144,122],[-89,4,146,119],[-25,-5,143,117],[27,-12,136,115],
      [93,-12,126,107],[134,-11,116,102],[167,-6,106,95],[193,1,90,88],
      [223,6,84,86],[252,10,78,79],[279,8,73,71],[304,5,66,63],
      [320,2,59,53],[337,-4,52,47],[356,-11,43,41],[374,-17,34,32],
      [387,-21,23,23],[395,-20,17,14],[399,-20,0,0]],
    fore:[[124,-32,69],[82,-116,71],[142,-188,73],[156,-215,73],[199,-223,73]],
    hind:[[-168,-29,71],[-109,-116,84],[-192,-177,74],[-170,-216,71],[-131,-223,71]],
    radii:[[56,39,26,17],[72,53,28,18]],paw:[39,16.3,25,22.7]
  },
  'pine-marten':{
    unit:.001,floor:-151,span:811,fit:616,focus:[-41,-1,0],
    hips:[-142,1,0],chest:[85,4,0],neck:[154,22,0],head:[218,51,0],
    jaw:[249,13,0],nose:[312,37,0,9.28],eye:[265,61,36,8.52],
    ear:[219,81,39,45,24.7],tail:[-178,-4,0],trail:312,brush:[24,38,43,32,1],
    fur:[0x4c3021,0x593826,0x36211c,0x2b1d1b,0xf1ad58],length:8.33,
    form:[[-223,-3,0,0],[-211,4,40,37],[-192,9,65,53],[-151,8,76,62],[-83,3,69,55],
      [-21,0,61,54],[41,-2,67,61],[89,1,70,62],[122,8,64,55],[151,16,56,51],
      [171,28,51,49],[196,40,49,47],[222,49,49,48],[242,50,48,46],[259,50,42,41],
      [273,46,34,35],[280,39,28,30],[292,34,23,25],[303,33,18,19],[311,35,11,11],[315,35,0,0]],
    fore:[[91,-3,38],[69,-57,44],[109,-119,46],[115,-140,46],[133,-144,46]],
    hind:[[-148,-5,41],[-107,-58,48],[-169,-105,46],[-142,-141,44],[-122,-144,44]],
    radii:[[32,20,11,9],[41,27.5,12,9.4]],paw:[19,8.4,14,9.6]
  },
  'stone-marten':{
    unit:.001,floor:-148,span:771,fit:573,focus:[-38,-1,0],
    hips:[-137,0,0],chest:[82,0,0],neck:[151,18,0],head:[213,41,0],
    jaw:[244,8,0],nose:[296,30,0,9.42],eye:[254,52,37,7.77],
    ear:[211,72,37,36,23],tail:[-181,-6,0],trail:281,brush:[24,35,38,31,.6],
    fur:[0x756355,0x876f5e,0x40342e,0x322521,0xfff9e9],length:7.91,
    form:[[-228,-2,0,0],[-212,6,51,41],[-185,8,70,60],[-136,4,79,67],[-67,1,70,59],
      [-13,-3,66,58],[46,-5,70,64],[88,-1,72,64],[123,4,64,58],[151,11,59,52],
      [172,20,52,49],[196,32,48,46],[214,39,50,48],[236,41,47,45],[250,42,43,41],
      [261,37,34,35],[269,31,29,30],[279,26,23,25],[289,25,18,18],[296,27,11,11],[300,28,0,0]],
    fore:[[87,-3,41],[65,-56,46],[104,-119,47],[110,-138,46],[129,-141,46]],
    hind:[[-144,-5,43],[-102,-59,51],[-163,-103,48],[-139,-138,45],[-121,-141,45]],
    radii:[[32,21,11,9],[43,28.5,13,9.4]],paw:[19,8.3,14,9]
  },
  polecat:{
    unit:.001,floor:-128,span:656,fit:497,focus:[-6,1,0],
    hips:[-137,2,0],chest:[74,0,0],neck:[146,13,0],head:[209,32,0],
    jaw:[246,-4,0],nose:[301,23,0,10.8],eye:[252,42,42,8.27],
    ear:[202,58,40,30,22.37],tail:[-177,-8,0],trail:165,brush:[22,27,29,21,.72],
    fur:[0x55382b,0x6a4832,0x341e19,0x221615,0xeee1c5],length:6.11,
    form:[[-223,-3,0,0],[-207,6,47,41],[-182,9,66,52],[-141,7,72,62],[-66,0,64,53],
      [-10,-2,60,54],[47,-4,64,58],[83,-3,65,61],[113,1,60,54],[144,7,52,48],
      [171,14,49,47],[191,23,48,46],[210,31,49,48],[229,32,48,48],[249,31,44,45],
      [263,28,36,39],[272,22,31,33],[283,18,27,28],[293,18,21,22],[301,20,12,13],[306,21,0,0]],
    fore:[[81,-4,38],[61,-52,42],[96,-99,43],[101,-117,42],[119,-121,42]],
    hind:[[-144,-7,42],[-105,-51,47],[-159,-86,43],[-136,-117,42],[-117,-121,42]],
    radii:[[30,19,10.7,8.2],[36,25,11.8,8.5]],paw:[18,8,13,8.1]
  },
  stoat:{
    unit:.00082,floor:-74.4,span:433,fit:324,focus:[-10,2,0],
    hips:[-78,0,0],chest:[52,2,0],neck:[102,9,0],head:[141,25,0],
    jaw:[162,2,0],nose:[194,20,0,5.75],eye:[167,31,22,4.52],
    ear:[138,40,21,16.4,10.6],tail:[-98,-1,0],trail:126,brush:[7,9,10.4,10,.37],
    fur:[0x8c4f2e,0x9a5832,0xf1d3a1,0xa26841,0xfff1cc],length:3.34,
    form:[[-122,-2,0,0],[-114,5,23,20],[-93,8,33,27],[-71,6,35,29],[-32,-1,31,24],
      [5,-3,29,25],[40,-2,32,29],[69,2,34,29],[88,6,29,27],[106,12,26,25],
      [120,17,25,24],[134,23,26,25],[146,25,27,26],[158,25,27,25],[166,25,24,24],
      [174,21,19,20],[182,17,16,15],[189,16,12,13],[194,18,8,8],[198,19,0,0]],
    fore:[[53,-1,18],[41,-28,20],[60,-58,20],[64,-69,20],[74,-71,20]],
    hind:[[-76,-1,20],[-55,-29,23],[-88,-51,22],[-72,-69,21],[-61,-71,21]],
    radii:[[15,8.91,5,4.1],[18,11,5.6,4.4]],paw:[10.4,4.2,6.6,4.5]
  },
  'least-weasel':{
    unit:.00078,floor:-52.5,span:332,fit:254,focus:[5,1,0],
    hips:[-63,0,0],chest:[41,0,0],neck:[86,6,0],head:[121,16,0],
    jaw:[137,-2,0],nose:[165,13,0,4.51],eye:[144,22,17,4.03],
    ear:[120,28,16,11,8.8],tail:[-85,-2,0],trail:59,brush:[4.7,5.7,6,5.5,.32],
    fur:[0x904a2d,0xa75e3b,0xf0d4ad,0x9f613e,0xfff5e4],length:2.22,
    form:[[-99,-2,0,0],[-93,5,17,15],[-81,7,26,21],[-57,5,27,22],[-25,0,24,19],
      [7,-3,22,18],[34,-3,25,22],[55,0,25,22],[74,4,22,20],[87,9,20,19],
      [103,12,19,18],[115,15,20,19],[127,17,21,21],[138,17,21,20],[145,16,19,18],
      [152,14,15,15],[158,11,12,13],[162,10,9,10],[166,11,6,6],[168,12,0,0]],
    fore:[[41,-2,14],[33,-21,15],[46,-41,15],[49,-48.3,15],[57,-49.7,15]],
    hind:[[-61,-3,15],[-46,-22,17],[-70,-38,16],[-59,-48.2,15],[-51,-49.7,15]],
    radii:[[10,6.8,3.8,3.2],[14,8.7,4.17,3.47]],paw:[7.6,3.18,5.23,3.76]
  },
  otter:{
    unit:.001,floor:-168,span:1246,fit:896,focus:[-61,4,0],
    hips:[-234,3,0],chest:[151,7,0],neck:[243,22,0],head:[315,38,0],
    jaw:[357,-5,0],nose:[433,39,0,21],eye:[382,66,64,8.98],
    ear:[308,70,63,20,17.2],tail:[-275,-15,0],trail:511,brush:[65,54,41,29,1.4],
    fur:[0x553825,0x6b4732,0x856044,0x443222,0xd1ae83],length:4.71,
    form:[[-354,-16,0,0],[-327,-5,69,65],[-282,2,99,89],[-226,5,109,96],[-132,5,104,89],
      [-30,1,103,84],[77,-2,105,90],[142,-3,110,93],[192,4,108,93],[223,16,94,83],
      [254,27,78,75],[281,31,69,72],[309,38,65,74],[339,42,63,78],[365,42,61,77],
      [382,40,54,69],[395,35,46,65],[410,27,43,57],[422,25,33,42],[432,30,24,29],[438,35,0,0]],
    fore:[[167,-6,61],[137,-65,67],[174,-132,66],[187,-155,68],[213,-159,68]],
    hind:[[-222,-10,62],[-177,-74,74],[-257,-117,72],[-223,-154,67],[-191,-159,67]],
    radii:[[47,27,17,12],[56,36,18,14]],paw:[26,10.98,19.5,7.6]
  }
}


function weights(i,j,t,ids,w){
  const n=Math.round(255*sat(t))
  if(n<128){ids.push(i,j,0,0);w.push(255-n,n,0,0)}
  else{ids.push(j,i,0,0);w.push(n,255-n,0,0)}
}

function torso(root,s){
  const {key,c,far,brock,marten,pine,stoat,weasel,otter}=s
  const [back,side,belly,,ivory]=c.fur.map(rgb)
  const [ex,ey,,r]=c.eye
  const [mx,my,,n]=c.nose
  const [ax,ay]=c.ear
  const color=rgb(0),shadow=rgb(brock?0x141414:0x261a18),chestnut=rgb(0x643a28)
  const form=loft(root,c.form,far?24:122,far?15:55,(x,y,z,ny,nz,u,v)=>{
    const noise=sin(x*.91/r+31*nz)*cos(51*v+x*.431/r)+.439*sin(1.7*x/r-12*ny)
    const lateral=abs(z)
    const face=ease(c.neck[0],ax+.96*r,x)
    const line=ny+.034*noise
    color.copy(back).lerp(side,ease(.971,.018,line)).lerp(belly,ease(.062,-.816,line))
    if(brock){
      const cream=ease(164,245,x)*ease(-.924,-.419,line)
      color.lerp(ivory,cream*.963)
      const stripeY=ey+(ex-x)*.532-.00163*(x-ex)*(x-ex)
      const mask=ease(181,232,x)*ease(395,378,x)*ease(.315,.647,abs(nz))*
        ease(1.24,.81,abs(y-stripeY+noise*1.04)/mix(28,6,ease(262,394,x)))
      color.lerp(shadow,mask*.997).lerp(shadow,ease(-.49,-.919,line)*.74)
    }else if(marten){
      // A throat bib follows the underside of the neck. The pale fork on
      // the stone marten reaches toward the two forelimbs.
      const bib=ease(c.chest[0]+22,c.neck[0]+28,x)*ease(ex+13,ex-39,x)
      const branch=pine?0:ease(74,114,x)*ease(163,118,x)*ease(14,32,lateral)*ease(53,34,lateral)
      const throat=max(branch*ease(-.46,-.77,line),bib*ease(-.1,-.38,line))
      color.lerp(ivory,throat).lerp(shadow,face*ease(-.521,.12,line)*(pine?.418:.251))
      color.lerp(ivory,ease(.653,.913,(x-ax)/(mx-ax))*ease(.391,-.54,line)*.267)
    }else if(otter){
      const chin=ease(108,328,x)*ease(.069,-.547,line)
      color.lerp(ivory,chin*.93)
      color.lerp(shadow,face*ease(.24,.91,line)*.213)
    }else if(weasel){
      const margin=(stoat?-.276:-.131)+(stoat?.033:.076)*sin(.096*x)+.29*face
      color.lerp(ivory,ease(margin+.074,margin-.079,line))
      if(!stoat)color.lerp(chestnut,exp(-(((x-ex-2)/2.69)**2+((y-ey+9.4)/2.14)**2)))
    }else {
      color.lerp(shadow,ease(.237,.994,ny)*.251)
      const eyeBand=exp(-(((y-ey+(x-ex)*.283)/16.48)**4))
      const top=ease(31,60,y)*ease(191,236,x)*ease(281,242,x)
      color.lerp(ivory,max(top*.861,ease(262,283,x),face*ease(.033,-.472,line)*.69))
      color.lerp(shadow,eyeBand*ease(192,223,x)*ease(280,266,x)*ease(.094,.59,abs(nz)))
    }
    const orbit=hypot((x-ex)/(r*1.45),(y-ey)/(r*1.22))
    color.lerp(shadow,(1-ease(.681,1.52,orbit))*.653)
    return color.multiplyScalar((1+.072*noise)*(ny<0?.91+.086*ny:1.04))
  },(p,ny,nz,u,v)=>{
    const [x,y]=p
    const orbit=hypot((x-ex)/(r*1.42),(y-ey)/(r*1.071))
    const cheek=exp(-(((mx-x-1.42*n)/n)**2+((y-my+.572*n)/n)**2))
    const noise=far?0:.013*r*sin(172*v-u*94)*sin(134*u-45*v)
    p[1]+=noise*ny
    p[2]+=noise*nz+Math.sign(nz)*(-r*.21*exp(-1.41*orbit*orbit)+
      r*.101*exp(-4.36*(orbit-1.12)**2)+n*.116*cheek)
  })
  const nodes=[c.hips[0],(c.hips[0]+c.chest[0])*.5,c.chest[0],c.neck[0],c.head[0]]
  form.mesh.userData.bind=(p,i,ids,w)=>{
    for(let b=0;b<4;b++)if(p.x<nodes[b+1])
      return weights(b,b+1,ease(nodes[b],nodes[b+1],p.x),ids,w)
    const jaw=ease(ex-.86*r,mx-.43*n,p.x)*ease(my-.414*n,my-1.21*n,p.y)
    weights(4,9,jaw,ids,w)
  }
  if(!far)fur(form,brock?7480:otter?3621:5182,c.length,c.length*.143,-1,428,.862)
  return faceSurface(form.mesh.geometry,ax-r*.46)
}

function face(root,s,surface){
  const {c,far,brock,pine,marten,otter,weasel}=s
  const [ex,ey,,r]=c.eye,[x,y,,n]=c.nose
  const [a,b,z,h,w]=c.ear
  const inner=rgb(brock?0x393133:marten?0x8e584c:otter?0x634537:0x966960)
  const edge=rgb(brock?0xe9e0ca:pine?0xd89a5c:marten?0xbaa182:s.key==='polecat'?0xead8af:0xab8667)
  const outer=rgb(brock?0x221f1c:c.fur[0]),dark=rgb(0x352021)
  const nose=rgb(s.key==='stone-marten'||s.key==='least-weasel'?0x985e52:0x1e1b19)
  const leather=rgb(brock?0x564f45:0x564142)
  const snout=grid(root,far?5:13,far?8:27,(u,v,put)=>{
    const depth=sin(pi*u),t=cos(tau*v)*depth
    const top=sin(tau*v)*depth
    const swell=(.861+.193*top)*t
    const gloss=ease(.18,1,top)*.74+.071*sin(t*21)*sin(33*top)
    put(x+n*(.696*cos(pi*u)-.114*abs(top)),y+n*(top*.733-.186*t*t),
      swell*n*(otter?1.67:1.448),nose.clone().lerp(leather,gloss))
  }).mesh
  snout.userData.bone=4
  for(const sign of [-1,1]){
    const id=sign<0?5:6,base=brock?.337:marten?.223:otter?.412:.271
    const ear=grid(root,far?5:16,far?8:24,(u,v,put)=>{
      const edgeU=sin(pi*u),rise=edgeU*sin(tau*v),span=edgeU*cos(tau*v)
      const rim=exp(-181*(u-.543)**2)
      const broad=1-(brock?.033:marten?.19:.047)*rise
      const length=w*span*broad
      const depth=w*(-.348*cos(pi*u)-.487*ease(.56,.884,u)+.135*rim)
      const shade=outer.clone().lerp(inner,ease(.544,.681,u)).lerp(dark,ease(.71,1,u)*.86)
      shade.lerp(edge,rim*ease(-.528,.29,rise))
      put(a+length*.683+depth*.739-.08*h*rise,b+h*(base+.592*rise),
        sign*(z-.719*length+.717*depth+.223*h*rise),shade,.947+.073*sin(v*49))
    },sign>0).mesh
    ear.userData.bone=id
    socket(root,{x:ex,y:ey,r,sign,id:id+2,far,surface,round:brock?.714:otter?.772:.884,slant:-.105,
      iris:brock?0x493122:otter?0x453123:0x442d1c,fur:brock?0x19181a:s.key==='polecat'?0x2d1f1b:c.fur[0]})
    if(far)continue
    oval(root,[x+.516*n,y+.042*n,sign*n*(otter?.851:.716)],
      [.142*n,.198*n,.339*n],0x101011,9,[sign*.173,sign*.515,.079]).userData.bone=4
    // Follow the lower muzzle into its centreline. A floating
    // whisker-coloured stroke reads as an open jaw in profile.
    const lip=[]
    for(let i=0;i<17;i++){
      const u=i/16,X=x-n*(.36+2.337*u),Y=y-n*(1.297+.186*sin(pi*u)-.114*u)
      const Z=surface(X,Y)
      if(Z>n*.124)lip.push([X,Y,sign*(Z+.009*n),n*(.017+.043*sin(pi*u))])
    }
    if(lip.length>2){
      const [x0,y0,z0]=lip[0]
      let lo=x0,hi=c.form.at(-1)[0]
      for(let j=0;j<13;j++){
        const mid=(lo+hi)*.5
        if(surface(mid,y0))lo=mid
        else hi=mid
      }
      lip.unshift([lo+.018*n,y0+.017*n,0,n*.056],[mix(x0,lo,.74),y0,z0*.497,n*.041])
      sweep(root,lip,17,5,0x382420).mesh.userData.bone=9
      const chin=[[x+.349*n,y-.424*n,0,n*.074],[x+.129*n,y-.923*n,0,n*.044],[lo,y0,0,n*.033]]
      if(sign===1)sweep(root,chin,7,5,0x301c19).mesh.userData.bone=9
    }
    for(let i=0;i<(otter?17:10);i++){
      const k=sin(i*18.13+1.79),v=cos(i*8.227),bend=sin(i*5.72)
      const X=x-n*(1.592+.68*k),Y=y+n*(-.413+.454*v),Z=surface(X,Y)
      const l=n*(otter?2.492:3.263)*(1+.26*k)
      const rootR=n*(otter?.019:.016)
      const path=[[X,Y,sign*(Z-.129*n),rootR],[X+.028*l,Y+.051*v*l,sign*(Z+.241*l),rootR],
        [X+l*(.181*bend-.091),Y+v*.176*l,sign*(Z+.77*l),rootR*.681],
        [X+l*(.492*bend-.226),Y+(v*.353-.093)*l,sign*(Z+l),rootR*.114]]
      sweep(root,path,7,3,i%4===0?0x534135:0xdbccba).mesh.userData.bone=4
    }
  }
}


function brush(root,s){
  const {c,far,stoat,pine,otter}=s
  const [x,y]=c.tail
  const tawny=rgb(stoat?0xaf6737:c.fur[0]),dark=rgb(stoat?0x171413:pine?0x301f1b:c.fur[3])
  const tip=rgb(s.brock?0xa9a291:c.fur[0])
  const knots=c.brush.map((r,i)=>[x-c.trail*i/4,y,0,r,r*(otter?1.048:.92)])
  const tail=sweep(root,knots,far?13:37,far?7:22,(u,v)=>{
    const coat=tawny.clone().lerp(dark,stoat?ease(.654,.721,u):ease(.04,.91,u)*.69)
    if(s.brock)coat.lerp(tip,ease(.28,.984,u)*.911)
    return coat.multiplyScalar(1+.111*sin(138*v-4*u)*cos(51*u))
  })
  tail.mesh.userData.bind=(p,i,ids,w)=>{
    const a=8*(x-p.x)/c.trail,k=max(0,min(6,Math.floor(a-.5)))
    weights(10+k,11+k,ease(k+.526,k+1.47,a),ids,w)
  }
  if(!far)fur(tail,otter?629:1716,c.length*(pine?1.82:.86),c.length*.126,1,18)
}

function limbs(root,s){
  const {c,far,brock,marten,weasel,otter}=s
  const [l,h,w,n]=c.paw,y=c.floor
  const low=rgb(weasel?0xebd4b8:c.fur[3]),high=rgb(brock?0x393834:c.fur[1])
  const outer=rgb(weasel?0xe8c7a2:brock?0x111113:marten?0x29201e:c.fur[3])
  for(let i=0;i<4;i++){
    const [a,b,d,e,f]=s.legs[i],fore=i<2,bone=18+4*i
    const [r0,r1,r2,r3]=c.radii[fore?0:1]
    const mid=(p,q,t,r,k=1)=>[...p.map((v,j)=>mix(v,q[j],t)),r,r*k]
    const path=[
      [a[0],a[1]+r0*.695,a[2]*.371,r0*.242],
      [...a,r0*.964,r0*.728],mid(a,b,.411,r0*(fore?1.129:1.081),.736),
      [...b,r1,r1*.96],mid(b,d,.36,r1*.916),mid(b,d,.69,r2*1.347),
      [...d,r2],mid(d,e,.431,mix(r2,r3,.317)),[...e,r3],[...f,r3*.433]
    ]
    for(const row of path)row[4]??=row[3]
    const limb=sweep(root,path,far?8:26,far?6:15,(u,v)=>{
      const blend=ease(.097,brock?.36:weasel?.62:.479,u)
      return high.clone().lerp(low,blend).multiplyScalar(.909+.111*sin(103*u+33*v))
    })
    // The top of the limb stays tucked under the flank. The distant end
    // of the forearm can move through its full range without dragging fur
    // from the belly into the moving wrist.
    limb.mesh.userData.bind=(p,j,ids,w)=>{
      const u=Math.floor(j/limb.cols)*9/limb.rows
      if(u<1.787)weights(fore?2:0,bone,ease(.05,1.743,u),ids,w)
      else if(u<4.521)weights(bone,bone+1,ease(2.321,3.83,u),ids,w)
      else if(u<7.114)weights(bone+1,bone+2,ease(5.283,6.712,u),ids,w)
      else weights(bone+2,bone+3,ease(7.229,8.805,u),ids,w)
    }
    if(!far)fur(limb,518,c.length*.614,c.length*.094,1,171+i,.794)
    const x=f[0],z=f[2]
    oval(root,[x-l*.22,y+h*.953,z],[l*(far?1.019:.828),h*.944,w*.973],outer,
      far?6:12).userData.bone=bone+3
    if(far)continue
    for(let j=0;j<5;j++){
      const side=(j-2)*.5
      const center=x+l*(.444-side*side*.229),width=z+w*side*.793
      const length=n*(1-.319*side*side)*(brock&&!fore?.531:1)
      const tone=outer.clone().lerp(low,.31+.131*sin(3*j))
      oval(root,[center,y+h*.611,width],[l*.441,h*.585,w*.269],tone,7,[0,-side*.146,.053]).userData.bone=bone+3
      const thick=length*(brock?.124:.139)
      sweep(root,[
        [center+.218*l,y+h*.81,width,thick],
        [center+.342*l+length*.367,y+h*.629,width+side*w*.034,thick*.919],
        [center+.342*l+length*.759,y+h*.42,width+side*w*.051,thick*.634],
        [center+.342*l+length,y+h*.108,width+side*w*.086,.095*thick]
      ],7,4,brock?0x806f58:weasel?0xd4b798:0x685142).mesh.userData.bone=bone+3
    }
    if(otter)oval(root,[x+.371*l,y+h*.49,z],[l*.453,h*.26,w*.949],0x604432,12).userData.bone=bone+3
  }
}

export function buildMustelid(key,far=false) {
  if(!Object.hasOwn(anatomy,key))throw new RangeError('Unknown mustelid '+key)
  const c=anatomy[key],root=new T.Group()
  const mirrored=limb=>limb.map(([x,y,z])=>[x,y,-z])
  const legs=[mirrored(c.fore),c.fore,mirrored(c.hind),c.hind]
  const s={key,c,far,legs,brock:key==='badger',pine:key==='pine-marten',marten:key.endsWith('-marten'),
    weasel:key==='least-weasel'||key==='stoat',stoat:key==='stoat',otter:key==='otter'}
  const surface=torso(root,s)
  face(root,s,surface)
  brush(root,s)
  limbs(root,s)
  const m=p=>p.slice(0,3).map(n=>n*c.unit)
  const pair=p=>[m([p[0],p[1],-p[2]]),m(p)]
  const span=c.span*c.unit,r=c.eye[3]
  const anchors={
    skin:34,scale:span,hips:m(c.hips),chest:m(c.chest),neck:m(c.neck),head:m(c.head),
    jaw:m(c.jaw),nose:m(c.nose),noseSize:c.nose[3]*c.unit,eyes:pair(c.eye),eyeSize:m([r,.81*r,.587*r]),
    ears:pair(c.ear),tail:m(c.tail),tailLength:c.trail*c.unit,legs:legs.map(row=>row.map(m)),
    feet:legs.map(row=>m([row[4][0],c.floor,row[4][2]])),pawLength:c.paw[0]*c.unit,
    clawLength:c.paw[3]*c.unit
  }
  return {geometry:weightedGeometry(root,c.unit),anchors,span,foot:c.floor*c.unit,fit:c.fit*c.unit,focus:m(c.focus)}
}
