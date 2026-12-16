import * as T from 'three'
import {makeField, weightedGeometry} from './skin-field.mjs'
import {grid, oval, sweep, loft, fur, tau, mix, ease, sat, rgb} from './sculpt.mjs'

const sin=Math.sin,cos=Math.cos,abs=Math.abs
const clamp=T.MathUtils.clamp
const tint=new T.Color(),paint=(a,b,t)=>tint.copy(a).lerp(b,sat(t))
const charcoal=rgb(0x261d1b), flank=rgb(0xb78d64), buff=rgb(0xe4c89e),
  cream=rgb(0xffefd7), band=rgb(0x422f23), red=rgb(0xc25a24), rust=rgb(0xde762c)
const grain=(x,y,z)=>0.94+0.054*sin(0.23*x+y*0.17)*cos(0.33*z+0.12*x)+0.036*sin(0.13*x-0.18*z+y*0.38)
function coat(x,y,z,fox){
  const a=abs(z)
  const head=ease(145,186,x)
  const legs=ease(-63,-132,y),brow=ease(18,65,y)
  const bib=sat(ease(79,142,x)*ease(5,24,x*0.41-y-34)+ease(-54,-79,y)*(1-legs))
  if(fox) {
    paint(red,rust,ease(13,40,a))
    tint.lerp(cream,sat(bib+head*ease(58,21,y)+0.2*ease(-90,-157,x)))
    tint.lerp(charcoal,legs*ease(-81,-146,y))
    if(head>0)tint.lerp(red,head*brow)
    tint.lerp(band,head*ease(206,226,x)*ease(44,30,y)*ease(15,27,a))
  }else{
    const ripple=0.187*x+0.054*y+0.69*sin(x*0.051+y*0.073)+0.28*sin(0.128*y-0.074*x+0.063*a)
    const streak=ease(0.06,1,sin(ripple))*ease(-66,-6,y+11*sin(x*0.137))
    paint(flank,buff,ease(8,-74,y))
    tint.lerp(band,sat(streak*0.87+0.83*ease(16,6,a)*ease(7,38,y))*(1-head))
    if(legs>0) {
      tint.lerp(band,legs*ease(0.2,0.96,cos(0.26*y+0.059*x))*0.85)
      tint.lerp(cream,ease(x>0?-154:-161,x>0?-177:-193,y+0.15*a))
    }
    tint.lerp(cream,bib)
    if(head>0) {
      const strip=ease(0.27,0.96,cos(a*0.38+0.04*(x-212)+0.028*y))
      const cheek=ease(34,45,a)*ease(50,30,y)*ease(2,18,y)
      tint.lerp(flank,head)
      tint.lerp(band,head*sat(brow*strip*0.9+cheek*(0.39+0.61*cos(y*0.49-x*0.26))))
      tint.lerp(cream,head*sat(ease(39,16,y)+ease(199,226,x)*ease(12,2,a)))
      const stripe=ease(0,7,a-20)*ease(226,213,x)
      tint.lerp(charcoal,0.92*head*stripe*ease(6,1,abs((y-51)-0.31*(210-x))))
    }
  }
  return tint.multiplyScalar(grain(x,y,z)*(1-0.12*ease(4,-51,y)))
}

function body(fox,far,legs) {
  const shape=makeField(),{ball,link}=shape
  // Pelvis, waist, rib cage, shoulder blades and the continuous ruff.
  ball(0,[-112,-11,0],[69,69,55],12,0.08)
  ball(1,[-32,-11,0],[100,55,48],22,-0.05)
  ball(2,[65,-21,0],[90,69,53],22,-0.075)
  ball(2,[107,-15,0],[49,59,46],14,0.23)
  link(3,[106,-3,0],[157,33,0],49,36,19)
  ball(3,[146,16,0],[43,51,43],14,0.51)
  ball(4,[184,46,0],fox?[48,44,41]:[47,48,48],13)
  ball(4,[199,32,0],fox?[46,35,39]:[41,38,47],9)
  if(fox)link(4,[213,36,0],[267,19,0],28,10,6)
  else ball(4,[223,33,0],[24,21,30],8)
  for(const [i,row] of legs.entries()){
    const [a,b,c,d,e]=row,id=18+i*4,front=i<2
    const width=fox?0.93:1
    link(id,a,b,(front?28:38)*width,(front?20:28)*width,front?15:19)
    if(!front) ball(id,[a[0]+5,a[1]-24,a[2]],[41,56,28],9,0.26)
    link(id+1,b,c,(front?19:22)*width,(front?11:13)*width,8.5)
    link(id+2,c,d,12*width,9.7*width,5)
    link(id+3,d,e,11,10.5,4)
    ball(id+3,[e[0]-4,e[1]+1,e[2]],[17,11.3,14],4)
  }
  const g=shape.mesh(far?5.5:3.26,far?1200:24500)
  const pos=g.attributes.position,col=[]
  for(let i=0;i<pos.count;i++)col.push(...coat(pos.getX(i),pos.getY(i),pos.getZ(i),fox))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  return g
}
function facialDisc(root,sign,fox,far) {
  const face=new T.Group()
  face.userData.bone=sign<0?7:8
  const x=fox?221:222,y=fox?51:52,z=fox?21:23
  root.add(face)
  face.position.set(x,y,z*sign)
  face.rotation.y=-sign*(fox?0.72:0.594)
  const iris=fox?0xe59122:0x9ea545, rim=fox?0x703611:0x566423
  const w=fox?9.5:10,h=fox?6.8:8.2
  // Local +X is the optical axis. Model the dark eyelid and the domed
  // iris as an almond to keep the feline slant from every angle.
  grid(face,far?4:11,far?8:28,(u,v,put)=>{
    const a=cos(tau*v),b=sin(tau*v)
    const lateral=b*u,vertical=a*u
    let color=u>0.85?0x211616:u>0.74?rim:iris
    if(!far&&u<=0.74){
      color=paint(rgb(iris),rgb(0xf6d587),sat(0.82-u-vertical*0.35))
        .clone().multiplyScalar(0.81+0.16*cos(v*tau*13.8)+0.125*sin(v*tau*27))
    }
    put(9.7-u*u*5.4,vertical*h*(1-0.22*abs(b))+lateral*sign*2.35,lateral*w,color)
  })
  oval(face,[9.87,0,0],[0.92,0.657*h,fox?2.36:2.61],0x100f10,far?5:12)
  if(!far){
    oval(face,[10.56,2.88,-1.34*sign],[0.77,1.27,1.43],0xfffef0,8)
    oval(face,[10.73,1.65,0.37*sign],[0.35,0.45,0.52],0xfffdf2,6)
  }
  return [x,y,z*sign]
}
function ears(root,s,fox,far) {
  const pinna=new T.Group()
  root.add(pinna)
  pinna.userData.bone=s<0?5:6
  const origin=[169,66,(fox?25:28)*s]
  const x=origin[0],z=origin[2],height=fox?68:54,wide=fox?22:24
  grid(pinna,far?4:16,far?6:20,(u,v,put)=>{
    const a=cos(tau*v),b=sin(tau*v),width=(1-u)**0.67+0.016
    const inner=a>0&&u>0.13&&u<0.92&&abs(b)<0.86
    const hue=inner?paint(rgb(fox?0x66392b:0x844331),rgb(0xf1b59e),u+0.24*abs(b)):
      fox?a<0?0x261815:0xe9a86b:u>0.87?0x36251f:abs(b)>0.88?0xe5ca9d:0x79523a
    const fold=b*s
    put(x-6*u+(a*(20-6*u)-(inner?8:0)-13*fold-6*fold**2)*width,
      58+height*u-4*fold*width,z+width*b*wide+s*(13*u+5*(a-0.4)*width),hue,0.96+0.057*cos(v*67+u*31))
  },true)
  if(!far)for(let k=0;k<19;k++){
    const u=k*0.021+0.18,t=1-u
    const q=s*(k%2?1:-1),wind=t**0.67
    const a=x-6*u+(8-8*q*s)*wind,b=z+wind*q*16+s*13*u
    sweep(pinna,[[a-3,58+height*u,b,1.52],
      [a+1,60+height*u,b-q*3,0.61],
      [a+3,63+height*u,b-q*7,0.055]],2,3,k%3===0?0xd4a775:0xffe6cd)
  }
  return origin
}

function faceDetails(root,fox,far) {
  const mask=new T.Group(),jaw=new T.Group()
  mask.userData.bone=4; jaw.userData.bone=9
  root.add(mask,jaw)
  const nose=fox?[274,23,0]:[249,36,0]
  const [x,y]=nose
  const w=fox?10:7.3
  grid(mask,far?4:10,far?7:17,(u,v,put)=>{
    const width=w*(0.11+0.89*Math.min(1,u*1.6))*Math.min(1,0.15+6*(1-u))
    put(x+(fox?5:3)*cos(v*tau),y-6+10*u,sin(v*tau)*width,fox?0x1d1816:u<0.36?0x714840:0xbe7770)
  },true)
  if(fox){
    loft(jaw,[[197,14,1,1],[212,12,17,27],[235,8,11,19],[257,7,6,9],[269,9,2,1]],far?4:16,far?6:14,
      (a,b,c,ny)=>ny>0.48?0x2f1916:0xf4e4cb)
  }else {
    oval(jaw,[232,18,0],[13,8,14],0xffefdb,far?5:13)
  }
  for(const s of [-1,1]) {
    const eye=facialDisc(root,s,fox,far)
    const mouth=fox?258:240
    oval(mask,[mouth,fox?20:28,s*(fox?7:10)],fox?[14,9,8]:[11.7,12.5,14],fox?0xe9c9a0:0xffefd6,far?5:16)
    if(far)continue
    oval(mask,[x+(fox?4.3:2.39),y,s*(fox?6.9:4)],[1.25,1.68,1.95],0x321f1c,8)
    const [a,b,c]=eye
    sweep(mask,[[a+3,b+6,c-6*s,0.15],[a-1,b+9,c+2*s,1.53],[a-8,b+10,c+11*s,1.22],
      [a-17,b+6,c+15*s,0.07]],11,5,fox?0xf8c088:0xd9b484)
    sweep(mask,[[x+0.3,y-3,0,0.64],[mouth+10,y-12,s*0.38,0.85],
      [mouth+6,y-16,s*10,0.94],[mouth-4,y-15,s*17,0.08]],9,5,0x56372d)
    for(let i=0;i<10;i++) {
      const dy=Math.floor(i/4)*3.25+(i%4)*1.12-5,bend=(i-4.5)*2.49+2.35*sin(i*1.25)
      const length=(fox?39:52)-i%3*5
      const z=fox?12:19
      const p=[mouth+5-(i%4)*2, y-7+dy,z*s]
      oval(mask,p,[0.78,0.67,0.62],0x604132,5)
      sweep(mask,[[...p,0.38],[p[0]+7,p[1]+bend*0.33,(z+16)*s,0.32],
        [p[0]-4,p[1]+bend*0.61-1,(z+length*0.77)*s,0.17],
        [p[0]-21+i*2,p[1]+bend-5+2*cos(i),(z+length)*s,0.026]],7,3,i%4?0xf9edda:0x735447)
    }
  }
}

function tail(root,fox,far,start,len) {
  const r=fox?34:14.5,rows=far?15:60
  const mesh=grid(root,rows,far?6:18,(u,v,put)=>{
    const tip=Math.sqrt(Math.max(0.0001,1-ease(fox?0.67:0.934,1,u)))
    const width=r*tip*(fox?0.51+0.59*sin(2.94*u):0.90+0.13*cos(3*u))
    const col=fox?paint(red,cream,ease(0.74,0.80,u+0.049*sin(tau*v*4))):
      paint(flank,band,Math.max(ease(0.86,0.92,u),ease(-0.15,0.56,cos(54*u+0.54*sin(tau*v)))))
    put(start[0]-len*u,start[1]+width*cos(tau*v),width*sin(tau*v),col,0.81+0.19*sin(u*54+v*tau*15))
  },true)
  const assign=p=>{
    p.userData.bind=(point,i,bones,weights)=>{
      const u=clamp((start[0]-point.x)/len*8-0.5,0,7)
      const n=Math.floor(u),w=Math.round(255*(u-n))
      bones.push(10+n,Math.min(17,11+n),0,0);weights.push(255-w,w,0,0)
    }
  }
  assign(mesh.mesh)
  if(!far){fur(mesh,fox?1900:710,fox?19:7,fox?1.69:0.84,1,83);assign(root.children.at(-1))}
}

export function buildCarnivore(key,far=false) {
  const fox=key==='red-fox'
  const scale=fox?0.00155:0.001
  const z=fox?35:38,heel=fox?-245:-215
  const legs=[]
  for(let i=0;i<4;i++) {
    const s=i%2?1:-1, front=i<2
    legs.push(front?[[105,-22,z*s],[64,-105,z*s],[103,heel+36,(z-1)*s],
      [111,heel+13,(z-2)*s],[125,heel+10,(z-2)*s]]:
      [[-120,-3,z*s],[-68,-86,(z+7)*s],[-145,heel+72,(z+8)*s],
      [-118,heel+13,(z+4)*s],[-102,heel+10,(z+4)*s]])
  }
  const root=new T.Group(),g=body(fox,far,legs)
  const coatMesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true}))
  root.add(coatMesh)
  const tailAt=[-163,14,0],tailLength=fox?298:311
  const earAt=[-1,1].map(s=>ears(root,s,fox,far))
  const eyeAt=[-1,1].map(s=>[fox?221:222,fox?51:52,(fox?21:23)*s])
  faceDetails(root,fox,far)
  tail(root,fox,far,tailAt,tailLength)
  const geometry=weightedGeometry(root,scale)
  const m=point=>point.map(x=>x*scale)
  const anchors={skin:34,hips:m([-120,-3,0]),chest:m([96,-7,0]),neck:m([132,9,0]),head:m([176,39,0]),
    ears:earAt.map(m),eyes:eyeAt.map(m),jaw:m([211,12,0]),tail:m(tailAt),tailLength:tailLength*scale,
    legs:legs.map(l=>l.map(m)),scale:scale*1000}
  return {geometry,anchors,span:0.764*scale*1000,foot:heel*scale,fit:scale*589,focus:m([-25,-29,0])}
}
