import * as T from 'three'
import { weightedGeometry } from './skin-field.mjs'
import { ease, grid, metres, mix, oval, profile, rgb, sat, sweep, tau } from './sculpt.mjs'

const {abs,cos,floor,max,min,sin,sqrt}=Math
// All drawings are in millimetres. Each transverse section is defined by
// its longitudinal station, centre height and vertical / lateral radii.
const species={
  roach:{
    span:.194,fit:.151,focus:[-4,2,0],skin:8,eye:[70,7.4,6.1],nose:[90,0],
    spine:[66,34,8,-20,-45,-68],pectoral:[39,-8,.9],
    path:[[-74,1,.05,.05],[-71,1,7.8,2.25],[-64,.7,9.1,3.8],[-55,.48,10.6,4.52],
      [-43,.4,14.61,6.32],[-28,.56,20.36,8.48],[-11,.51,26.42,11.67],[6,.44,29.7,13.7],
      [21,-.14,29.55,14.5],[39,-1.05,26.42,14],[52,-1.37,22.17,12.76],[63,-.39,18.48,11.51],
      [74,1.42,13.77,9.42],[82,1.49,9.16,7.52],[88,.92,4.2,4.45],[90,.49,1.6,2.97],[90.18,.54,0,0]]
  },
  stickleback:{
    span:.064,fit:.052,focus:[-1,1,0],skin:13,eye:[20.7,2.28,2.39],nose:[29,1.6],
    spine:[24,10.8,2.2,-6.2,-14.5,-23.8],pectoral:[9.6,-.6,.38],
    dorsal:[[9.07,6.9,3.15,.59],[2.25,7.29,3.16,.52],[-4.71,4.76,1.68,.37]],
    path:[[-25.2,.43,0,0],[-24.4,.42,1.45,.79],[-22.3,.4,1.57,.96],[-19.8,.33,1.96,1.13],
      [-15.6,.25,3.59,1.82],[-10.6,.35,5.61,2.6],[-4,.21,7.12,3.62],[3,-.13,7.92,4.38],
      [8,-.52,7.96,4.89],[13.2,-.54,7.33,4.66],[17,.04,6.15,4.06],[20.41,.63,5.11,3.53],
      [23.68,.71,3.72,2.73],[26,1,2.28,1.96],[28.6,1.74,1.07,1.17],[29.21,1.73,0,0]]
  }
}

function slice(path,x) {
  let a=0,b=1
  for(let i=0;i<18;i++) {
    const t=(a+b)*.5
    if(profile(path,t)[0]<x)a=t
    else b=t
  }
  return profile(path,(a+b)*.5)
}

function wrap(path,x,y) {
  const [,cy,ry,rz]=slice(path,x)
  return rz*sqrt(max(0,1-((y-cy)/max(1e-3,ry))**2))
}

function along({spine}) {
  return (p,i,bones,weights)=>{
    let at=0
    while(at<4&&p.x<spine[at+1])at++
    const b=Math.round(sat((spine[at]-p.x)/(spine[at]-spine[at+1]))*255)
    bones.push(at,at+1,0,0);weights.push(255-b,b,0,0)
  }
}

function trunk({root,ro,spec,far,bind}) {
  const silver=rgb(ro?0x9ca7a9:0x708e82),belly=rgb(ro?0xeee7d6:0xdbccaf)
  const back=rgb(ro?0x39463d:0x3c5143),gold=rgb(0xb5a16e),throat=rgb(0xc73518),c=rgb(0)
  const skin=grid(root,far?23:ro?144:124,far?16:56,(u,v,put)=>{
    const [x,cy,ry,rz]=profile(spec.path,u),a=cos(tau*v),b=sin(tau*v),y=cy+ry*a
    const cheek=ease(ro?40:10,ro?52:14,x)
    const lateral=ease(.13,.64,abs(b))*(1-cheek)
    c.copy(silver).lerp(back,ease(ro?.29:.12,1,a)*.982)
    c.lerp(belly,ease(-.16,-.84,a)).lerp(gold,cheek*.26)
    let noise=1,raise=0
    if(ro) {
      // Broken rows of scales. Keep the seams out of the flat gill plate.
      const rows=12*Math.acos(a)/Math.PI+.36*sin(.044*x)
      const band=floor(rows),py=rows-band-.5
      const dx=x/3.17+.5*(band&1)+py*py*1.1
      const seam=max(0,cos(dx*tau))**3
      const glint=sin(band*71.64+floor(dx)*27.3)
      noise+=lateral*(.058*glint-.117*seam-.122*py)
      raise=.043*lateral*(1-seam)
      c.lerp(gold,.183*ease(.24,.58,a)*(1-ease(.59,.87,a)))
    } else {
      const stain=ease(0,-.56,a)*ease(-9,12,x)
      c.lerp(throat,stain).lerp(back,.55*max(0,sin(.84*x+3*a+sin(.52*x)))**4*ease(-.22,.53,a)*(1-cheek))
      // Bony lateral plates taper into the caudal keel.
      const keel=cos(3*x+1.84*a*a)
      noise+=lateral*(.091*keel-.17*max(0,-keel)**5+.068*sin(5.4*x+17*a))
      raise=.058*lateral*keel
    }
    const ridge=ease(.115,.02,abs(a+.089))*lateral
    const bump=far?0:raise+ridge*(ro?.12:.062)
    put(x,y+a*bump,b*(rz+bump),c,far?1:noise-.14*ridge)
  })
  skin.mesh.userData.bind=bind
  if(ro&&!far)scaleRows(root,spec.path,bind)
}

// Each silver crescent follows the flank and is weighted like the skin.
// Four small faces per scale make a discontinuous edge in grazing light.
function scaleRows(root,path,bind) {
  const p=[],col=[],tri=[],norm=[]
  const n=new T.Vector3(),bright=rgb(0xd0d5ce),dusk=rgb(0x606d62),c=rgb(0)
  for(const s of [-1,1]) for(let j=-5;j<=5;j++) {
    for(let i=0;i<33;i++) {
      const x=42-3.23*i-1.6*(j&1)-.37*abs(j)
      const [,cy,ry]=slice(path,x)
      const y=cy+ry*(j*.137+.036*sin(x*.047))
      const a=p.length/3,glint=.11*sin(i*155.8+j*32.94)
      const height=min(2.48,ry*.077)
      for(let k=0;k<3;k++) {
        const yy=y+(k-1)*height
        for(let l=0;l<=1;l++) {
          const xx=x+(k===1?-1.28:-.04)+l*(k===1?.49:.131)
          const z=wrap(path,xx,yy)
          n.set(wrap(path,xx-.2,yy)-wrap(path,xx+.2,yy),
            wrap(path,xx,yy-.2)-wrap(path,xx,yy+.2),s*.4).normalize()
          p.push(xx,yy,s*(z+.082))
          c.copy(dusk).lerp(bright,(l?.65:.16)+glint-.109*max(0,j-1))
          col.push(...c);norm.push(...n)
        }
      }
      for(let k=a;k<a+4;k+=2) {
        if(s>0)tri.push(k,k+1,k+2,k+2,k+1,k+3)
        else tri.push(k,k+2,k+1,k+2,k+3,k+1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  for(const [key,data] of [['position',p],['normal',norm],['color',col]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
  geo.setIndex(tri)
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true}))
  mesh.userData.bind=bind;root.add(mesh)
}

// A curved fan with raised fin rays sewn into the membrane itself.
// The two curves describe root line and trailing edge in matching order.
function fan(g,start,end,hue,n,joint=null,bend=[0,0,0]) {
  const {root,far,bind}=g,rows=far?2:6,cols=far?max(4,n-1):n*3
  const p=[],col=[],triangles=[],c=rgb(hue)
  for(let j=0;j<=cols;j++) {
    const u=j/cols,a=profile(start,u),b=profile(end,u),ray=j%3===0&&!far
    for(let i=0;i<=rows;i++) {
      const t=i/rows,h=sin(t*Math.PI)*(ray?1.31:1)
      for(let d=0;d<3;d++) p.push(mix(a[d],b[d],t)+bend[d]*h)
      const f=(.69+.38*t)*(ray?.55+.26*t:1)+.031*sin(j*6.86)
      col.push(c.r*f,c.g*f,c.b*f)
      const k=j*(rows+1)+i,l=k+rows+1
      if(i<rows&&j<cols)triangles.push(k,k+1,l,l,k+1,l+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setIndex(triangles);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
  if(joint==null)mesh.userData.bind=bind
  else mesh.userData.bone=joint
  root.add(mesh)
}

function fins(g,anchors) {
  const {ro,spec}=g
  if(ro) {
    fan(g,[[-68,8,0],[-69,1,0],[-68,-7,0]],
      [[-102,23,0],[-97,16,0],[-88,4,0],[-87,1,0],[-89,-4,0],[-97,-14,0],[-103,-21,0]],
      0x9b5846,20,5,[0,0,.81])
    fan(g,[[6,22,0],[-7,20,0],[-25,14,0]],
      [[-7,50,0],[-10,51,0],[-18,43,0],[-26,37,0],[-35,31,0]],0x756253,12,null,[.58,1.36,.41])
    fan(g,[[-27,-17,0],[-35,-15,0],[-48,-9,0]],
      [[-43,-34,0],[-46,-32.6,0],[-50,-27,0],[-59,-20,0],[-61,-17,0]],0xbe5033,11,null,[1,0,.36])
  } else {
    fan(g,[[-23,1.82,0],[-24,.4,0],[-23,-1,0]],
      [[-34,5.66,0],[-34.34,3.41,0],[-34.18,.6,0],[-34.59,-2.49,0],[-34,-4.59,0]],
      0xb49764,12,5,[0,0,.27])
    fan(g,[[-6.83,5.08,0],[-12,3,0],[-20,1.78,0]],
      [[-10.28,10.1,0],[-12,10.48,0],[-16,9.29,0],[-22.84,3.3,0]],
      0xab975c,11,null,[.22,.29,.118])
    fan(g,[[-7.6,-4.5,0],[-14,-3,0],[-19.5,-.87,0]],
      [[-13,-8.7,0],[-17,-7,0],[-23.2,-2.6,0]],0xb89c6d,9,null,[.19,-.17,.109])
  }
  for(const s of [1,-1]) {
    const [x,y,w]=spec.pectoral,z=wrap(spec.path,x,y)-w
    const at=(dx,dy,dz)=>[x+dx,y+dy,s*(z+dz)]
    anchors.pectoral.push(metres(at(0,0,0)))
    const bone=s>0?6:7
    if(ro) {
      fan(g,[at(0,3,-.65),at(1,-1,0),at(-1,-5,-.54)],
        [at(-29,-1,5),at(-26,-6,6),at(-19,-11,5),at(-11,-13,4)],0xcd7743,13,bone,[0,-.6,s*1.1])
      fan(g,[[6,-24,s*4],[4,-23,s*5],[-3,-22,s*6]],
        [[-11,-43,s*12],[-15,-39,s*11],[-20,-30,s*9]],0xd64822,9,null,[.61,-.3,s*.81])
    } else {
      fan(g,[at(0,1,0),at(.25,0,-.14),at(-.52,-1,-.19)],
        [at(-10.77,2.78,2.98),at(-11,1.6,3.18),at(-10,-2.6,3.75),at(-8,-3.39,3.3),at(-6,-3.87,3.1)],
        0xb49d68,9,bone,[.2,-.1,s*.57])
    }
  }
}

function spines(g,anchors) {
  const {root,far,spec}=g
  for(const [j,[x,h,d,r]] of spec.dorsal.entries()) {
    const [,cy,ry]=slice(spec.path,x),y=cy+ry-.46
    const base=[x,y,0],tip=[x-d,y+h,0]
    anchors.dorsalRoots.push(metres(base))
    anchors.dorsalSpines.push(metres(tip))
    const path=[[...base,r],[x-d*.35,y+h*.54,0,r*.54],[...tip,.028]]
    const ridge=sweep(root,path,far?4:9,far?4:7,(u,v)=>rgb(v<.5?0x66522f:0xc2b575))
    ridge.mesh.userData.bone=8+j
    if(!far)oval(root,[x,y+.17,0],[r*1.72,.92*r,r],0x706852,8).userData.bone=8+j
  }
  for(const s of [1,-1]) {
    const [x,y,z]=[3.29,-6.59,s*1.72]
    anchors.pelvic.push(metres([x,y,z]))
    const spike=sweep(root,[[x,y,z,.61],[x-3.1,y-2.67,z*1.46,.43],[x-7.9,y-4.19,z*2,.031]],
      far?4:9,far?4:7,0xb5b18c)
    spike.mesh.userData.bone=s>0?11:12
  }
}

function face(g,anchors,s) {
  const {spec,ro,root,far}=g,{path,eye:[x,y,r],nose:[nx,ny]}=spec
  // Orient the iris against the local cheek normal so its rear edge
  // cannot disappear into the skull when viewed obliquely.
  const h=r*.18,z=wrap(path,x,y),normal=new T.Vector3(
    wrap(path,x-h,y)-wrap(path,x+h,y),wrap(path,x,y-h)-wrap(path,x,y+h),s*2*h).normalize()
  const at=new T.Vector3(x,y,s*z).addScaledVector(normal,-r*.094)
  anchors.eyes.push(metres(at.toArray()))
  const socket=new T.Group()
  socket.position.copy(at)
  socket.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
  socket.userData.bone=0;root.add(socket)
  const lens=(px,py,pz,size,depth,hue,segments)=>
    oval(socket,[s*px*r,py*r,pz*r],[size*r,size*r,depth*r],hue,far?6:segments)
  lens(0,0,0,1.029,.39,0x353825,16)
  lens(0,0,.131,.909,.372,ro?0xe0731e:0x287da1,16)
  if(!far) lens(0,-.078,.216,.766,.318,ro?0xedbb56:0x6bb8bc,14)
  lens(.074,.006,.343,.601,.27,0x090d14,16)
  if(!far) {
    lens(.211,.264,.583,.119,.06,0xfffcf4,9)
    lens(-.093,-.353,.538,.065,.044,0xbfd9eb,7)
  }
  const lines=ro?[[51,15],[46,7],[44,-4],[46,-14],[55,-20],[61,-17.5]]:
    [[14.8,5],[12.4,2.1],[11.5,-1.7],[13.2,-4.9],[16.4,-5.1]]
  const mark=(path2,width,hue)=>{
    const points=Array.from({length:far?7:22},(_,j)=>{
      const u=j/(far?6:21),[x,y]=profile(path2,u)
      return [x,y,s*(wrap(path,x,y)+width*.11),width*(.28+sin(Math.PI*u)**.65)]
    })
    const line=sweep(root,points,far?7:27,far?3:5,hue)
    line.mesh.userData.bind=g.bind
  }
  mark(lines,r*.101,0x525949)
  if(!far) {
    mark(lines.map(([x,y])=>[x+r*.116,y]),r*.112,ro?0xdfd9bf:0x9cad85)
    mark(ro?[[58,11],[55,4],[54,-7],[65,-12],[72,-8]]:[[16,2],[15,-.7],[16,-3],[20,-3.3]],
      r*.041,ro?0x939481:0x815b36)
    const lip=ro?[[78,-5.52],[82,-4.01],[87,-1.7],[89.79,.02]]:[[24.4,-.54],[26.8,.57],[29,1.69]]
    mark(lip,r*.074,0x493834)
    mark(lip.map(([x,y])=>[x-.021*r,y-.128*r]),r*.079,ro?0xc6aa8e:0xa27b54)
    const dot=[nx-r*1.25,ny+r*1.19]
    oval(root,[...dot,s*wrap(path,...dot)],[r*.14,r*.092,r*.112],0x45473c,7).userData.bone=0
  }
}

export function buildFreshwater(key,far=false) {
  const spec=species[key]
  if(!spec)throw new RangeError('Unknown freshwater fish '+key)
  const root=new T.Group(),g={root,spec,far,ro:key==='roach',bind:along(spec)}
  const anchors={skin:spec.skin,nose:metres([...spec.nose,0]),tail:spec.spine[5]*.001,
    spine:spec.spine.map(x=>x*.001),eyes:[],pectoral:[],dorsalRoots:[],dorsalSpines:[],pelvic:[]}
  trunk(g);fins(g,anchors)
  if(!g.ro)spines(g,anchors)
  for(const s of [-1,1])face(g,anchors,s)
  const geometry=weightedGeometry(root,.001)
  geometry.computeBoundingBox();geometry.computeBoundingSphere()
  return {root,geometry,span:spec.span,fit:spec.fit,foot:g.ro?-.043:-.011,focus:metres(spec.focus),anchors}
}
