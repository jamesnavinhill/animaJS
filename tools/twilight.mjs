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

export function buildTwilight(key,far=false) {
  if(key==='common-pipistrelle') return pipistrelle(far)
  if(key==='common-midge'||key==='common-mosquito') return dipteran(key==='common-midge',far)
  throw new RangeError('Unknown twilight species')
}
