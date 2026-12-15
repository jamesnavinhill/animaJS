import * as T from 'three'
import { ease, grid, loft, metres, mix, oval, part, pi, profile, rgb, sat, sweep, tau, V } from './sculpt.mjs'

const forms={
  'common-frog':{size:1,width:1,top:0x9e683d,bronze:0xbd8e54,belly:0xe6d4ad,mask:0x3e261c,spot:0x4d3021,iris:0xd9a85d},
  'tree-frog':{size:0.575,width:0.908,top:0x52a939,bronze:0x8bcf4c,belly:0xe8ecce,mask:0x212820,spot:0x457625,iris:0xc4913d},
  'marsh-frog':{size:1.291,width:1.076,top:0x647135,bronze:0x9da74f,belly:0xe1dfb6,mask:0x404a24,spot:0x303621,iris:0xbca546},
}
const floor=-17.5, dark=0x1e1b14
const torso=[[-38,-6,0,0],[-35,-5.7,6,9.1],[-29,-4.28,9.61,12],
  [-21,-2.16,12.41,16.3],[-11,0,14.01,19.41],[-2,1.3,14.7,20.24],[9,2.1,14.5,19.32],
  [17,3.54,12.85,17.92],[26,4.14,8.34,14.26],[29,4.64,0,0]]
const skull=[[-2,3.3,0,0],[4,3.6,11.38,18.55],[10,4.13,12.99,19.86],
  [17,4.84,12.3,20.1],[23,5.51,11.73,19.1],[29,5.08,10.48,17.25],
  [34,4.93,8.66,14.8],[38.1,4.44,6.52,11.61],[41,4.69,4.49,7.56],
  [42.45,4.66,2.05,4.68],[42.84,4.41,0,0]]
const spots=[
  [-29,0,5,4],[-26,7,3,3.7],[-19.5,-8,3.17,4.6],[-17,2,2.16,2.7],[-17,12,2.48,3.03],
  [-11,-3.69,3.42,4.3],[-8.26,9.34,3.17,4.49],[-4.47,-12,4,4.41],[-1.9,1,1.7,2.8],
  [5,-6,4.78,4.24],[4.42,9.62,2.8,3.42],[11,2,2.15,3.7],[15,-9,2.08,2.79],[18.88,2,2.8,3.42],
  [26,-5,1.91,2.04],[29.21,6,1.14,1.26],
]
function paintSkin(g,isHead){
  const {tree,marsh,far,p}=g
  const top=rgb(p.top),light=rgb(p.bronze),cream=rgb(p.belly),brown=rgb(p.spot),mask=rgb(p.mask),tint=rgb(0)
  return (x,y,z,ny,nz,u,v)=>{
    const a=ny+0.065*Math.sin(0.23*x),k=Math.abs(nz)
    const grain=far?0:Math.cos(x*7.31+215*v)*Math.sin(376.18*v+x*0.52)
    const m=Math.sin(x*0.37+3*Math.sin(v*22))*Math.cos(0.52*z+23*v)
    tint.copy(top).lerp(light,0.24+0.16*m+0.076*grain)
    if(!tree){
      if(ny>0.15){
        for(const [cx,cz,w,h] of spots){
          const q=((x-cx)/w)**2+((z-cz)/h)**2
          if(q<1.46) tint.lerp(brown,ease(1.34,0.57,q+0.21*m+0.139*grain))
        }
        const ridge=Math.abs(k-0.671-0.048*Math.sin(x*0.198))
        if(x<14)tint.lerp(light,ease(0.103,0.029,ridge)*0.877)
        if(marsh) tint.lerp(light,ease(1.59,0.287,Math.abs(z)))
      }
      if(ny<0.293&&m>0.38) tint.lerp(brown,sat(1.56*m))
    }
    const slope=0.246+0.0017*x+0.048*Math.cos(x*0.15)
    if(tree) {
      // The black stripe runs through the eye and turns upwards at the hip.
      const offset=ny-slope-0.461*Math.exp(-0.09*(x+22)**2)
      if(x>-27&&x<39) {
        tint.lerp(cream,ease(0.269,0.121,Math.abs(offset)))
        tint.lerp(mask,ease(0.172,0.074,Math.abs(offset)))
      }
    } else if(!marsh&&x>3&&x<36) {
      const field=1-((x-16.5)/15)**2
      const d=Math.abs(ny-0.141)
      if(d<field*0.436+0.133) tint.lerp(mask,ease(0.17,0.029,d-field*0.41))
    }
    const belly=isHead?-0.244:tree?-0.126:-0.377
    tint.lerp(cream,ease(belly+0.086,belly-0.18,a))
    return tint.multiplyScalar(0.925+(tree?0.035:0.122)*grain+0.062*m)
  }
}
function surface(g,head=false){
  const {tree,w,far}=g
  const path=head?skull:torso
  const limb=head?g.head:g.body
  loft(limb,path,far?12:48,far?12:52,paintSkin(g,head),(p,ny,nz,u,v)=>{
    const ridge=1-ease(0.012,0.131,Math.abs(Math.abs(nz)-0.675))
    const noise=far||tree?0:0.083*Math.sin(452*v)*Math.cos(128*u)
    p[2]*=w
    if(!head&&ny>0) p[1]+=ridge*(tree?0.17:0.876)
    if(head&&ny>0){
      const orbit=((p[0]-22)/7.31)**2+((Math.abs(p[2]/w)-13.42)/5.8)**2
      p[1]+=6.16*Math.exp(-orbit*0.88)
    }
    p[1]+=ny*noise
    p[2]+=nz*noise
  })
}
function eyes(g,s){
  const {head,w,p,tree,far}=g
  const E=V(25.21,15.92,s*w*16.87)
  const n=V(0.46,0.13,0.893*s).normalize(),right=V(0,1,0).cross(n).normalize(),up=n.clone().cross(right)
  const r=tree?5.428:5.013, point=V()
  // Orbital fold, bronze iris and horizontal pupil on a common cornea.
  oval(head,[21.48,13.83,s*12.23*w],[7.23,7.26,6.83],p.top,far?7:16)
  const ochre=rgb(p.iris),light=rgb(0xffe399),brown=rgb(0x4e3019),pupilTone=rgb(0x100e0b),c=rgb(0)
  grid(head,far?5:12,far?10:29,(u,v,put)=>{
    const th=pi*(1-u),a=tau*v,dx=Math.sin(th)*Math.cos(a),dy=Math.sin(th)*Math.sin(a)
    const pupil=Math.hypot(dx/0.826,dy/0.419),limb=ease(0.901,0.983,Math.sin(th))
    c.copy(ochre).lerp(light,0.39+0.26*Math.sin(71*a+u*5))
      .lerp(brown,limb*0.95+0.124*Math.cos(2.4*a+11.35*u))
    if(u<0.5)c.copy(brown)
    if(u>0.5)c.lerp(pupilTone,ease(1.21,0.781,pupil))
    point.copy(E).addScaledVector(right,dx*r).addScaledVector(up,dy*r*0.893)
      .addScaledVector(n,Math.cos(th)*r*0.694)
    put(...point,c,0.97+0.188*Math.sin(39*a)*Math.cos(11.9*u))
  })
  if(!far) {
    const top=E.clone().addScaledVector(up,0.261*r).addScaledVector(right,s*0.264*r).addScaledVector(n,r*0.645)
    oval(head,top.toArray(),[0.548,0.443,0.33],0xfffaeb,7)
    const lid=[]
    for(let i=0;i<8;i++){
      const a=i/7*pi
      const center=E.clone().addScaledVector(right,Math.cos(a)*r*1.04)
        .addScaledVector(up,Math.sin(a)*r).addScaledVector(n,0.86)
      lid.push([...center,0.404+0.51*Math.sin(a)])
    }
    sweep(head,lid,13,6,p.top)
    oval(head,[12.2,7.48,s*19.37*w],[3.58,3.76,0.734],p.mask,14)
    oval(head,[12.2,7.48,s*19.67*w],[2.87,3.04,0.656],tree?0x59683a:g.marsh?0x646933:0x65432c,11)
    oval(head,[37.87,10.18,s*6.86*w],[0.989,0.47,0.688],p.mask,8)
    const lip=[]
    for(let j=0;j<=15;j++){
      const u=mix(0.17,1,j/15)
      const [x,y,ry,rz]=profile(skull,u)
      const q=-0.316+0.102*Math.cos(5.1*u+0.2)
      lip.push([x,y+q*ry,s*w*(rz*Math.sqrt(1-q*q)+0.085),0.21+0.26*Math.sin(u*pi)])
    }
    sweep(head,lip,23,5,0x42321e)
  }
}

function digits(g,space,s,x,z,hind){
  const n=hind?5:4
  const spread=hind?1.26:1.04
  const width=hind?1.05:0.836
  const roots=[]
  for(let j=0;j<n;j++){
    const a=2*j/(n-1)-1
    const l=hind?[9,14,18,23,14.4][j]:[7.81,10.06,12.86,8.5][j]
    const angle=(hind?0.147:0.316)+a*spread
    const dx=Math.cos(angle)*l,dz=s*Math.sin(angle)*l
    const rz=z+s*a*1.93, reach=s*(hind?1.07:0.83)*Math.cos(14.11*j)
    const tx=x+dx,tz=rz+dz
    const h=g.tree?1.646:0.683
    const d=[[x-1.6,floor+1.66,rz,width*1.22],
      [x+0.38*dx,floor+1.46,rz+0.34*dz+reach,width],
      [x+0.77*dx,floor+0.94,rz+0.736*dz+0.43*reach,width*0.68],
      [tx,floor+0.611,tz,width*(g.tree?0.73:0.119)]]
    if(!g.far||j%2===0) sweep(space,d,g.far?3:7,g.far?3:5,u=>u<0.44?g.p.top:g.p.bronze)
    if(!g.far&&g.tree) oval(space,[tx,floor+0.45,tz],[h,0.492,0.86*h],0xc2c76e,9)
    roots.push(d)
  }
  if(hind&&!g.tree&&!g.far){
    // Scalloped membrane between neighbouring digits. The leading tips
    // are free and the span of each web follows the shorter toe.
    for(let i=0;i<roots.length-1;i++){
      const left=roots[i],right=roots[i+1]
      grid(space,6,6,(t,v,put)=>{
        const u=(g.marsh?0.815:0.668)*(1-0.296*Math.sin(v*tau)**2)*t
        const a=profile(left,u),b=profile(right,u)
        const f=0.5+0.5*Math.cos(tau*v)
        put(mix(a[0],b[0],f),mix(a[1],b[1],f)+0.124*Math.sin(v*tau)-0.165,mix(a[2],b[2],f),g.p.bronze,0.73)
      })
    }
  }
}

function legs(g,s){
  const {p,w,tree,far,root}=g
  const side=s<0?'left':'right',z=s*w
  const r=tree?0.856:1
  const a=rgb(p.top),b=rgb(p.bronze),c=rgb(p.spot),tint=rgb(0)
  const striped=(u,v)=>{
    const band=Math.sin(14.55*u+0.98*Math.sin(v*tau))
    return tint.copy(a).lerp(b,0.33+0.18*Math.sin(v*13+1.1))
      .lerp(c,tree?0.052:0.87*ease(0.37,0.679,band))
  }
  const fore=[10,1.3,14*z],palm=[16,floor+1.79,22.9*z]
  const arm=part(root,'fore-'+side,fore)
  sweep(arm,[[...fore,4.71*r],[6.76,-1.34,19*z,5*r],
    [5.21,-6.4,22.51*z,4.19*r],[7.04,-9.6,23.41*z,4.34*r],
    [12,-13.7,23.18*z,3.54*r],[...palm,2.1*r],[18.88,-16,23*z,0.96*r]],far?7:19,far?5:11,striped)
  digits(g,arm,s,palm[0]+1.54,palm[2],false)
  const hip=[-29,-3.84,10.6*z],knee=[-5.67,-4.29,25.24*z],ankle=[-38.27,-13.64,27.71*z]
  const thigh=part(root,'hind-'+side,hip)
  const shank=part(root,'shank-'+side,knee)
  const foot=part(root,'hindfoot-'+side,ankle)
  sweep(thigh,[[...hip,6.18*r],[-25,-2.62,17.74*z,9.17*r],[-15,-1.2,21.21*z,9.68*r],
    [-8.74,-2.35,23.31*z,7.77*r],[...knee,5.68*r],[-2.85,-4.8,25.55*z,4.14*r],
    [-1.23,-5.78,25.85*z,0.11]],far?7:19,far?6:14,striped)
  sweep(shank,[[...knee,4.78*r],[-8.75,-6.3,28*z,5.68*r],[-15.17,-7.6,30*z,6.38*r],
    [-24.81,-9.41,30.25*z,5.91*r],[-35,-12.49,28.37*z,3.7*r],
    [...ankle,2.72*r],[-40.71,-14.5,27.53*z,0.51]],far?8:18,far?6:12,striped)
  sweep(foot,[[...ankle,2.74*r],[-34,-14.75,28.9*z,2.61*r],[-27.14,-15.27,29.88*z,2.085*r],
    [-19.61,-15.65,32*z,1.84*r],[-17.85,-16.3,32.4*z,0.86]],far?5:11,far?4:8,striped)
  digits(g,foot,s,-19.21,32*z,true)
}

export function buildFrog(key,far=false){
  const p=forms[key]
  if(!p) throw new RangeError('Unknown frog '+key)
  const root=new T.Group()
  const g={root,far,p,w:p.width,tree:key==='tree-frog',marsh:key==='marsh-frog',
    body:part(root,'body'),head:part(root,'head',[9,4,0]),throat:part(root,'throat',[18,-5,0])}
  surface(g)
  surface(g,true)
  oval(g.throat,[19.61,-4.61,0],[14.68,5.72,13.43*g.w],p.belly,far?9:24,[0,0,0.276])
  for(const s of [-1,1]){
    eyes(g,s)
    legs(g,s)
  }
  const anchors={}
  for(const joint of root.children) {
    joint.position.multiplyScalar(p.size)
    joint.children[0].position.multiplyScalar(p.size)
    joint.children[0].scale.multiplyScalar(p.size)
    anchors[joint.name]=joint.position.toArray()
  }
  const point=xyz=>metres(xyz).map(v=>v*p.size)
  anchors.snout=point([42.84,4.41,0])
  anchors.eyeLeft=point([25.21,15.92,-16.87*p.width])
  anchors.eyeRight=point([25.21,15.92,16.87*p.width])
  return {root,span:0.084*p.size,fit:0.104*p.size,foot:0.001*floor*p.size,
    focus:point([0.71,0.86,0]),anchors}
}
