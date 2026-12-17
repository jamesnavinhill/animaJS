import * as T from 'three'
import {part,loft,sweep,oval,fur,grid,profile,metres,tau,rgb,ease,sat} from './sculpt.mjs'
import {weightedGeometry} from './skin-field.mjs'

const {sin,cos,abs,min,max}=Math
function bone(parent,id) {
  const g=new T.Group()
  g.userData.bone=id
  parent.add(g)
  return g
}

const wing=[
  // lateral distance, leading edge, scalloped trailing edge, camber
  [3,8.7,-19.5,0.84],[9,9.43,-26.1,1.67],[14,8.62,-25,2.38],[23,7.23,-21.6,2.69],
  [34,8.91,-24.29,3.54],[42,11.38,-23.32,3.27],[54,15.46,-30.41,3.25],
  [60,15.92,-26.7,2.86],[68,16.3,-24.07,2.36],[77,15.63,-25.125,2.11],
  [83,14.4,-20.3,1.84],[91,12.88,-16.37,1.63],[99,10.38,-11.51,1.14],
  [104,8.13,-6.62,0.78],[109,4.2,-1.7,0.42],[112,1.1,1.04,0.02]
]
function membrane(root,side,far) {
  const id=side<0?4:9
  const arm=bone(root,id)
  const low=rgb(0x3c2b2c),light=rgb(0x885749),tone=rgb(0)
  const rows=far?19:56,cols=far?4:19
  const pos=[],rgbv=[],idx=[]
  for(let i=0;i<=rows;i++) {
    const [z,x0,x1,h]=profile(wing,i/rows)
    for(let j=0;j<=cols;j++) {
      const t=j/cols
      const x=x0+(x1-x0)*t
      const grain=sin(0.56*z+0.97*x)*sin(2.48*x-0.671*z)
      const y=sin(Math.PI*t)*h+0.28*t-0.61+0.109*grain*t
      const edge=0.66+0.32*ease(0,0.31,t)
      tone.copy(low).lerp(light,sat(0.23+0.52*t+0.064*grain+0.082*sin(x*1.72+z*0.68))).multiplyScalar(edge)
      const u=pos.length/3
      if(i&&j) idx.push(u-1,u,u-cols-2,u,u-cols-1,u-cols-2)
      pos.push(x,y,side*z)
      rgbv.push(...tone)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgbv,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  arm.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})))
  const wrist=[13,0,54],elbow=[-3.68,0,25.9],shoulder=[7,0,5.3],ankle=[-25.75,0,9.55]
  const skin=0x39211d
  const ray=(p,colour=skin,rows=far?4:16,width=far?3:6)=>sweep(arm,p.map(([x,y,z,r])=>[x,y,z*side,r]),rows,width,colour)
  ray([[...shoulder,2.93],[-0.06,2.37,15,2.06],[-3.97,3.46,25,1.98],[2.75,3.46,36,1.51],
    [11.36,1.92,49,1.22],[...wrist,1.39]],0x684436,far?8:27,far?4:9)
  ray([[7,0,5,0.87],[8,0,16,0.548],[8,0,28,0.52],[13,0,45,0.519],[14,0,54,0.81]],0x432822)
  ray([[...wrist,0.97],[15.4,0,70,0.85],[12.72,0,90,0.45],[1,0,111.86,0.11]])
  ray([[...wrist,0.95],[5.3,2.81,74,0.65],[-3.72,1.58,91,0.47],[-9.77,0,100.27,0.14]])
  ray([[...wrist,0.83],[-1.85,3.12,66,0.59],[-16.1,1.75,74,0.53],[-25.12,0,77,0.19]])
  ray([[...wrist,1.02],[-3.87,3.27,54,0.74],[-16.5,2.72,55,0.466],[-30.2,0,54,0.18]])
  ray([[-13.8,0.01,4.3,2],[-19.8,0.62,12.91,1.76],[...ankle,0.91]],0x5c3a31)
  if(!far) {
    ray([[...wrist,1.09],[17,0.4,54.24,0.82],[19.71,0.96,54.95,0.59],[20.82,-0.41,54.98,0.21]],0x8c6055,9,6)
    for(let i=0;i<5;i++) ray([[...ankle,0.48],[-27.43,0,9.49+0.365*(i-2),0.38],
      [-29.52,0.74,9.51+0.695*(i-2),0.274],[-29.44,1.45,9.86+0.61*(i-2),0.09]],skin,6,4)
    for(let i=0;i<13;i++) {
      const [z,x0,x1,h]=profile(wing,(i+1)/15)
      ray([[x0,-0.52,z,0.081],[(x1+x0)*0.5,h-0.38,z,0.072],[x1,-0.29,z,0.043]],0x744838,13,3)
    }
  }
  // The thumb, long fingers and elbow carry the membrane. The trailing
  // edge near the ankle remains coupled to the leg during an upstroke.
  const blend=(p,i,ids,ws)=>{
    const z=abs(p.z),heel=ease(-12,-25,p.x)*(1-ease(10,36,z))
    const u=ease(4.5,11,z),fore=ease(18,34,z),hand=ease(47,61,z),tip=ease(75,95,z)
    const a=tip>0?id+2:hand>0?id+1:fore>0?id:0
    const b=tip>0?id+3:hand>0?id+2:fore>0?id+1:id
    const w=tip>0?tip:hand>0?hand:fore>0?fore:u
    const m=Math.round(heel*255),n=Math.round((255-m)*w)
    ids.push(a,b,id+4,0);ws.push(255-m-n,n,m,0)
  }
  arm.traverse(node=>{if(node.isMesh) node.userData.bind=blend})
  return [shoulder,elbow,wrist,[-1.4,1.21,78.8],ankle].map(([x,y,z])=>metres([x,y,z*side]))
}

function pipistrelle(far) {
  const root=new T.Group(),body=bone(root,0),face=bone(root,1)
  const flank=rgb(0x75412b),chest=rgb(0xb17952),tint=rgb(0),bark=rgb(0x4d3025)
  const back=loft(body,[[-18,0,0,0],[-16,0,3.55,3.89],[-9,0,6.11,5.71],[-2,0.2,7.46,6.44],
    [5,0.32,7.9,7.28],[9,0.89,6.93,6.87],[12,0,4.4,5.26],[14,0,0,0]],far?9:26,far?9:24,
    (x,y,z,ny,nz,u,v)=>tint.copy(flank).lerp(chest,ease(-0.2,-0.86,ny)).multiplyScalar(0.85+0.27*sin(197*v+27*u)))
  if(!far) fur(back,1836,1.83,0.241,-1,93)
  const head=loft(face,[[5,1.21,2.84,4.61],[10,1.63,6.41,6.85],[14,1.88,6.63,7.32],
    [18,1.24,5.36,6.13],[19.8,0,3.83,5.11],[23,-0.61,2.83,3.86],[24,-0.57,0.23,1.26]],
    far?7:22,far?8:23,(x,y,z,ny)=>tint.copy(flank).lerp(bark,ease(13,17,x)).lerp(chest,0.45*ease(-0.37,-0.88,ny)))
  if(!far) fur(head,530,0.971,0.217,-1,97)
  oval(face,[23.12,0.32,0],[1.76,1.41,3.27],0x201916,far?5:12)
  oval(face,[20.37,-2.36,0],[3.62,1.66,3.82],0x36231e,far?5:11)
  const ears=[],arms=[]
  for(const s of [-1,1]) {
    const ear=bone(root,s<0?2:3)
    const origin=[11,4.44,5.36*s]
    ears.push(metres(origin))
    grid(ear,far?5:17,far?6:16,(u,v,put)=>{
      const w=0.03+sin(Math.PI*(0.206+u*0.794))**0.59
      const a=cos(tau*v),b=sin(tau*v)
      const ridge=abs(b)>0.88
      put(10.73-1.6*u+2.83*a*w-1.68*b*s*w-(a>0&&!ridge?1.69:0)*w,
        3.14+11.6*u,5.37*s+(4.63*b+0.48*a)*w+2.31*u*s,ridge?0x8b5643:a<0?0x352420:0x643a32)
    },true)
    oval(face,[18.18,2.27,5.69*s],[1.03,1.06,0.94],0x100f10,far?5:12)
    if(!far) {
      oval(face,[18.75,2.78,6.33*s],[0.293,0.222,0.221],0xffebdc,7)
      oval(face,[24.57,0.57,1.27*s],[0.423,0.381,0.619],0x0d0e0e,8)
      sweep(ear,[[11.55,3.81,s*6.79,0.874],[12.62,6.68,s*7.65,0.79],[12.61,9.18,s*8.01,0.158]],8,5,0x714632)
      for(let j=0;j<7;j++) sweep(face,[[20.56,-0.4,s*3.48,0.108],[20.93,0.36*j,s*6.38,0.066],
        [19.22,-0.6+0.45*j,s*8.24,0.016]],3,3,0x8e6044)
    }
    arms.push(membrane(root,s,far))
  }
  const tail=bone(root,14)
  grid(tail,far?5:13,far?6:13,(u,v,put)=>{
    const width=0.02+11.3*sin(Math.PI*(u*0.89+0.11))**0.79
    put(-10-27*u,-1+0.48*cos(tau*v),width*sin(tau*v),0x52342c)
  })
  sweep(tail,[[-13,0,0,0.98],[-25,-0.48,0,0.78],[-37.66,-0.69,0,0.207]],far?4:16,far?4:7,0x653f33)
  return {geometry:weightedGeometry(root,0.001),anchors:{skin:15,arms,ears,head:metres([9,1,0]),tail:metres([-13,0,0])},
    span:0.224,fit:0.19,foot:-0.008,focus:[-0.002,0,0]}
}

function dipteran(midge,far) {
  const root=new T.Group(),body=part(root,'body')
  const shell=midge?rgb(0x51592b):rgb(0x4e3a32)
  const rim=midge?rgb(0xb9bf6a):rgb(0xc69b72),line=midge?rgb(0x344526):rgb(0x281e1b)
  const tint=rgb(0),palp=midge?0x55482a:0x40312c
  const mark=midge?0x93934b:0xbd9e76
  const mult=midge?1.31:1
  const legColour=u=>u>0.85?0x372b26:u>0.74?mark:palp
  const shellCol=(x,y,z,ny,nz,u,v)=>tint.copy(shell).lerp(rim,ease(0.26,0.84,abs(ny))*(0.62+0.36*sin(30*u)))
    .lerp(line,0.55*ease(0.14,0.61,ny)*ease(0.12,0.04,abs(z)))
  const thorax=loft(body,[[-0.54,0,0.099,0.09],[-0.344,0,0.386,0.349],[0.064,0.071,0.474,0.422],
    [0.373,0.046,0.38,0.368],[0.571,-0.01,0.218,0.236],[0.654,-0.05,0.021,0.045]],
    far?7:23,far?8:21,shellCol)
  if(!far) fur(thorax,274,0.116,0.013,-1,96)
  const abdomen=part(root,'abdomen',[-0.323,-0.043,0])
  const seg=(u,v)=>tint.copy(midge?rim:shell).lerp(line,0.38+0.24*cos(tau*v)).lerp(
    midge?line:rim,ease(0.57,0.98,sin(tau*u*7.7))*0.84)
  grid(abdomen,far?21:79,far?7:16,(u,v,put)=>{
    const a=cos(tau*v),b=sin(tau*v)
    const r=(0.203+0.03*sin(u*Math.PI))*(0.921+0.079*sin(7.7*u*tau))*(1-0.77*ease(0.87,1,u))
    put(-0.334-3.52*mult*u,-0.045-0.381*u-0.126*sin(Math.PI*u)+r*a,0.824*r*b,seg(u,v))
  },true)
  oval(body,[0.672,-0.063,0],[0.31,0.32,0.321],palp,far?6:14)
  if(!midge) {
    sweep(body,[[0.813,-0.095,0,0.059],[1.55,-0.336,0,0.036],[2.43,-0.679,0,0.037],[3.36,-1.03,0,0.026]],
      far?5:21,far?4:6,u=>u>0.94?0xb58d64:palp)
    oval(body,[3.36,-1.03,0],[0.118,0.046,0.039],palp,far?5:8,[0,0,-0.37])
  }
  for(const s of [-1,1]) {
    const wing=part(root,s<0?'silkwingL':'silkwingR',[0.07,0.226,0.259*s])
    const legs=part(root,s<0?'legsL':'legsR',[0.032,-0.319,0.198*s])
    const uv=(a,b)=>{
      const w=(midge?0.68:0.54)*max(0,sin(Math.PI*a))**0.643*(0.62+0.59*a)
      return [0.07-0.752*mult*a+w*b,0.226+0.069*sin(a*3.14)+0.029*b*b,(0.259+a*mult*4.348)*s]
    }
    const film=rgb(0xc0ad83),vein=rgb(0x594434)
    grid(wing,far?8:29,far?5:14,(u,v,put)=>{
      const b=cos(tau*v),p=uv(u,b)
      p[1]+=sin(tau*v)*0.004
      put(...p,tint.copy(film).lerp(vein,ease(0.63,0.96,abs(b))*0.65))
    })
    for(let i=0;i<(far?1:7);i++) {
      const curve=[]
      for(let j=0;j<=7;j++){
        const a=j/7
        const b=i===0?1:i===1?-1:(i-4)*0.43+0.12*sin(3.14*a)
        curve.push([...uv(a,b),i===0?0.024-0.009*a:0.014])
      }
      sweep(wing,curve,far?7:16,3,0x6b5942)
    }
    oval(body,[0.754,0.004,0.216*s],[0.246,0.271,0.161],midge?0x151d17:0x1d1513,far?6:19,[0,0.26*s,-0.23])
    if(!far) {
      oval(body,[0.843,0.174,0.339*s],[0.057,0.056,0.037],0xdde8dc,7)
      sweep(body,[[-0.249,-0.084,s*0.265,0.037],[-0.59,-0.139,s*0.571,0.027],
        [-0.641,-0.139,s*0.671,0.079]],7,5,0xd7b481)
      sweep(body,[[0.886,-0.198,s*0.124,0.053],[1.228,-0.253,s*0.154,0.042],
        [midge?1.328:1.55,-0.322,s*0.223,0.067]],7,5,0x594035)
    }
    const sep=midge?0.84:0.52,ax=midge?2.16:1.43
    const base=0.895
    const stem=part(root,s<0?'plumeL':'plumeR',[base,0.066,s*0.124])
    sweep(stem,[[base,0.066,s*0.124,0.062],[1.12,0.274,s*0.29,0.031],
      [ax+base,0.661,s*sep,0.016]],far?4:19,far?3:6,palp)
    if(midge||!far) {
      const count=midge?far?9:64:11
      for(let j=0;j<count;j++){
        const u=(j+1)/(count+1),t=j*2.399
        const width=midge?0.46*sin(Math.PI*u)**0.39:0.106
        const x=base+u*ax,y=0.202+0.459*u,z=s*(0.199+(sep-0.186)*u)
        sweep(stem,[[x,y,z,0.013],[x+0.27*width,y+width*0.59*cos(t),z+width*0.59*sin(t),0.011],
          [x+width*0.69,y+width*cos(t),z+width*sin(t),0.008]],far?2:4,3,j%3?palp:mark)
      }
    }
    for(let j=0;j<3;j++){
      const rear=j===2
      const x=0.245-j*0.227
      const end=(midge?[3.42,-1.52,-4.93]:[1.762,-0.412,-4.11])[j],z=[1.56,2.822,2.4][j]*s
      const knee=[x+(rear?-1.34:j===0?0.95:-0.08),rear?-0.12:-0.29,(rear?1.04:0.79)*s]
      const ankle=[end*0.679,midge&&j===0?-0.768:-1.84,z*0.826]
      const toe=[end,midge&&j===0?-0.217:rear?-2.205:-2.94,z]
      const chain=[[x,-0.237,s*0.192],knee,ankle,toe]
      for(let k=0;k<3;k++){
        const w=k===0?0.046:k===1?0.031:0.021
        sweep(legs,[[...chain[k],w],[...chain[k+1],w*0.772]],far?2:7,far?3:5,legColour)
        if(!far&&k<2) oval(legs,chain[k+1],[0.058,0.06,0.051],mark,7)
      }
    }
  }
  return {root,span:0.00922*mult,fit:0.00867*mult,foot:-0.003,focus:[-0.00052,-0.000438,0],
    anchors:{mouth:metres(midge?[1.16,-0.13,0]:[3.37,-1.03,0])}}
}

// Male Lamprohiza splendidula, in millimetres. The eyes sit under two
// windows in the pronotum. The hardened forewings stay open in flight.
function lesserGlowWorm(far) {
  const root=new T.Group(),body=part(root,'body')
  const chestnut=rgb(0x56352a),edge=rgb(0x926142),charcoal=rgb(0x291e1a)
  const bronze=rgb(0x8c6441),ink=rgb(0x201c17),mix=rgb(0)
  const shell=(x,y,z,ny,nz,u,v)=>mix.copy(chestnut)
    .lerp(charcoal,.26+.35*ease(.24,.96,ny)).lerp(edge,ease(.68,.996,abs(nz))*.82)
    .multiplyScalar(.92+.079*cos(51*x+8*v))
  loft(body,[[-.84,0,.24,.68],[-.44,.031,.674,1.171],[.66,.055,.841,1.313],
    [1.73,.062,.759,1.243],[2.28,.031,.51,1.012],[2.38,.043,.125,.439]],far?7:23,far?8:28,shell)
  const abdomen=part(root,'abdomen',metathorax),lantern=part(root,'lantern',organ)
  const width=u=>1.245*(.897+.103*sin(u*3.14159))*(1-.937*ease(.783,1,u))
  grid(abdomen,far?17:72,far?8:24,(u,v,put)=>{
    const a=cos(tau*v),b=sin(tau*v)
    const plate=.901+.099*ease(-.86,.06,sin(u*7*tau+.15))
    const colour=mix.copy(charcoal).lerp(chestnut,.56+.227*a)
      .lerp(bronze,.58*ease(.858,.984,abs(b))+.31*ease(.8,.98,cos(7*u*tau)))
    if(u>.557&&u<.859&&a<-.609)colour.lerp(rgb(0xc8bc87),.86)
    put(-.46-4.12*u,-.05-.049*u+.682*plate*a*(1-.866*ease(.832,1,u)),plate*width(u)*b,colour)
  },true)
  // Two separate ventral light fields. The pale plates remain visible
  // under the luminous layer when the animal stops signalling.
  for(const band of [4,5]) {
    const u=(band+.5)/7,x=-.46-4.12*u
    grid(lantern,far?3:8,far?8:18,(s,v,put)=>{
      const h=cos(tau*v),z=width(u)*.89*sin(tau*v)*(1-.26*(2*s-1)**6)
      const y=-.81+.39*(z/width(u))**2+.064*h
      put(x+.529*(s-.5),y,z,s<.24?0xc2ec5d:0xecff97)
    })
  }
  // Hood with a continuous rim and translucent-looking paired windows.
  loft(body,[[1.81,.345,.36,1.205],[2,.431,.508,1.357],[2.45,.483,.557,1.472],
    [3.226,.39,.597,1.384],[3.92,.293,.485,1.098],[4.32,.219,.254,.633],
    [4.464,.162,.083,.05]],far?10:29,far?10:44,(x,y,z,ny,nz,u)=>{
    const window=((x-3.604+.19*abs(z))/.481)**2+((abs(z)-.777)/.426)**2
    const stripe=ease(.774,.995,abs(nz))+.79*ease(.791,.961,u)
    const col=mix.copy(chestnut).lerp(bronze,min(1,.28+.69*stripe))
    if(ny>0)col.lerp(ink,.98*ease(1.295,.854,window)).lerp(rgb(0xdda966),.57*ease(1.32,.731,window)*ease(.66,1,u))
    return col
  })
  oval(body,[3.446,-.067,0],[.741,.427,.87],0x352317,far?6:14)
  for(const side of [-1,1]) {
    const suffix=side<0?'L':'R'
    const s=(x,y,z,r)=>[x,y,side*z,r]
    oval(body,s(3.478,-.13,.77).slice(0,3),[.6,.532,.507],0x120f0e,far?7:20,[0,-.242*side,-.11])
    if(!far){
      oval(body,[3.836,.009,1.144*side],[.09,.054,.051],0xc1bd9b,9)
      oval(body,[3.67,-.257,1.248*side],[.048,.023,.023],0x8c7869,6)
      sweep(body,[s(3.8,-.292,.144,.101),s(4.05,-.434,.277,.082),s(4.344,-.44,.283,.053)],7,5,0x84633e)
    }
    const feeler=[s(3.907,-.176,.65,.081),s(4.239,-.143,.843,.063),s(4.708,.026,1.29,.061),
      s(5.129,.126,1.813,.057),s(5.681,-.077,2.369,.044),s(5.879,-.312,2.581,.017)]
    sweep(body,feeler,far?6:32,far?3:6,u=>mix.copy(bronze).lerp(ink,.35+.298*u+.177*cos(tau*10*u)))
    const cover=part(root,'elytron'+suffix,[1.654,.671,.837*side])
    grid(cover,far?11:34,far?8:22,(u,v,put)=>{
      const a=cos(tau*v),b=sin(tau*v)
      const w=(.719+.047*sin(3.1416*u))*(1-.884*ease(.846,1,u))
      const margin=ease(.733,.973,abs(b))
      const ridge=sin(15*b+1.267*u)
      const y=.673-.35*u+.271*(1-b*b)+.058*a+.024*ridge+.197*sin(3.142*u)
      const col=mix.copy(charcoal).lerp(chestnut,.5+.13*ridge+.079*cos(39*u+31*v))
        .lerp(edge,.26*margin+.16*ease(.93,1,u))
      put(1.788-6.349*u,y,side*(.768+w*b-.467*ease(.78,1,u)),col)
    },side<0)
    const wing=part(root,'silkwing'+suffix,[1.046,.383,1.061*side])
    function membranePoint(u,b) {
      const camber=(.753+.439*u)*Math.max(0,sin(Math.PI*u))**.589
      return [1.062-3.322*u-.686*camber+b*camber*(b<0?1.19:.984),
        .378+.274*sin(3.14*u)-.122*b*b+.18*u*b,side*(1.053+5.908*u)]
    }
    grid(wing,far?9:31,far?6:14,(u,v,put)=>{
      const a=sin(tau*v),b=cos(tau*v),p=membranePoint(u,b)
      p[1]+=.008*a
      put(...p,mix.setHex(0xc0ad80).lerp(chestnut,.092+.72*ease(.75,.981,abs(b))))
    },side<0)
    for(const [low,high,x0,x1] of (far?[[0,1,.96,.96]]:[
      [0,1,.99,.97],[0,.922,.62,.426],[0,.96,-.48,.06],[.036,.906,-.76,-.88],
      [.45,.81,.54,.99],[.53,.968,-.134,-.485],[.23,.69,-.61,-.992]])){
      const path=Array.from({length:7},(_,i)=>{
        const u=i/6
        return [...membranePoint(low+(high-low)*u,x0+(x1-x0)*u),.028-.014*u]
      })
      sweep(wing,path,far?6:13,3,0x795b3b)
    }
    const legs=part(root,'legs'+suffix,[.848,-.456,.66*side])
    for(let i=0;i<3;i++){
      const bend=1-i
      const x=1.97-i*1.03
      const foot=x+1.031*bend-1.144
      const chain=[s(x,-.369,.597,.152),s(x+.62*bend,-.578,1.324,.16),
        s(x+.883*bend,-.939,1.67,.121),s(foot,-1.638-.143*bend,1.634,.079),
        s(foot-.483,-1.816-.211*bend,1.755,.047),s(foot-.743,-1.763-.236*bend,1.847,.018)]
      sweep(legs,chain,far?6:21,far?3:7,u=>mix.copy(chestnut).lerp(bronze,.55-.157*cos(tau*5*u)).lerp(ink,ease(.679,1,u)))
      if(!far)oval(legs,chain[2].slice(0,3),[.144,.134,.116],0x70472e,8)
    }
  }
  return {root,span:.0141,fit:.0113,foot:-.002071,focus:[.00034,-.00015,0],
    anchors:{mouth:metres([4.24,-.364,0]),lantern:metres(organ),abdomen:metres(metathorax)}}
}
const metathorax=[-.437,-.021,0],organ=[-3.395,-.795,0]

export function buildTwilight(key,far=false) {
  if(key==='lesser-glow-worm') return lesserGlowWorm(far)
  if(key==='common-pipistrelle') return pipistrelle(far)
  if(key==='common-midge'||key==='common-mosquito') return dipteran(key==='common-midge',far)
  throw new RangeError('Unknown twilight species')
}
