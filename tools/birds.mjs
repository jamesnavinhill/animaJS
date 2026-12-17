import * as T from 'three'
import { animalSpecies } from '../src/animals.js'
import { swanBody, swanFold, swanHead } from './swan.mjs'
import { plumage } from './bird-colours.mjs'
import {uplandForms,gameHead,gameNeck,breast,wingMark} from './gamebirds.mjs'

// Body, tail and bill proportions are relative to total length. The two
// wing bones use the actual half span, independently of the body plan.
//                torso x, y, z, head, bill, tail, leg, wing chord
const forms={
  round:       [.249,.175,.149,.143,.092,.331,.143,.335],
  thrush:      [.253,.155,.132,.116,.111,.352,.17,.326],
  finch:       [.245,.164,.146,.132,.083,.351,.149,.34],
  wren:        [.269,.185,.154,.139,.142,.268,.162,.369],
  lark:        [.249,.156,.132,.115,.109,.339,.157,.316],
  wagtail:     [.216,.118,.098,.104,.083,.458,.133,.294],
  starling:    [.266,.153,.143,.12,.143,.273,.166,.337],
  swallow:     [.195,.094,.1,.087,.055,.486,.091,.268],
  martin:      [.259,.143,.124,.12,.051,.365,.105,.332],
  swift:       [.268,.123,.114,.105,.046,.342,.074,.267],
  woodpecker:  [.246,.148,.118,.12,.141,.307,.136,.343],
  jay:         [.258,.151,.142,.114,.112,.35,.152,.324],
  nuthatch:    [.263,.157,.14,.133,.148,.25,.123,.357],
  pigeon:      [.277,.158,.146,.094,.066,.329,.152,.359],
  dove:        [.249,.145,.131,.102,.069,.389,.15,.336],
  cuckoo:      [.227,.128,.116,.094,.075,.429,.131,.291],
  magpie:      [.188,.11,.105,.083,.091,.531,.133,.232],
  crow:        [.26,.15,.145,.112,.139,.292,.172,.37],
  soar:        [.256,.169,.149,.108,.082,.326,.162,.428],
  kite:        [.234,.145,.124,.089,.073,.4,.126,.373],
  falcon:      [.239,.146,.123,.117,.072,.362,.151,.332],
  hawk:        [.209,.132,.122,.098,.073,.44,.173,.365],
  owl:         [.26,.206,.191,.176,.052,.247,.155,.436],
  stork:       [.193,.121,.109,.062,.181,.172,.434,.328],
  crane:       [.193,.115,.107,.064,.114,.186,.458,.327],
  heron:       [.198,.115,.105,.066,.165,.168,.361,.319],
  kingfisher:  [.258,.133,.13,.15,.251,.161,.095,.284],
  gull:        [.267,.134,.127,.102,.104,.276,.159,.326],
  tern:        [.216,.099,.098,.092,.116,.39,.098,.261],
  cormorant:   [.212,.106,.112,.076,.113,.296,.149,.281],
  duck:        [.28,.139,.142,.099,.13,.214,.142,.311],
  swan:        [.269,.144,.151,.049,.079,.128,.106,.335],
  goose:       [.238,.129,.124,.073,.098,.184,.128,.33],
  rail:        [.28,.163,.15,.113,.1,.232,.186,.358],
  grebe:       [.263,.133,.108,.085,.134,.175,.097,.237],
}
const necks={stork:0.382,crane:0.454,heron:0.37,swan:0.473,goose:0.284,cormorant:0.262,grebe:0.262,duck:0.143,
  pigeon:0.129,dove:0.135,pheasant:0.167,rail:0.136,owl:0.068,
  partridge:0.106,quail:0.086,capercaillie:0.172,grouse:0.118,hazel:0.125,ptarmigan:0.09}
const gamebirdProfiles={
  'pheasant-hen':'pheasant','grey-partridge':'partridge','common-quail':'quail',
  capercaillie:'capercaillie','black-grouse':'grouse','hazel-grouse':'hazel','rock-ptarmigan':'ptarmigan',
}
const mix=T.MathUtils.lerp, sat=t=>T.MathUtils.clamp(t,0,1), pi=Math.PI
const V=(x,y,z)=>new T.Vector3(x,y,z), white=0xefe9d9, black=0x19191b
const caches=new Map()
function paint(col) {
  if(col?.isColor) return col
  if(!caches.has(col)) caches.set(col,new T.Color(col))
  return caches.get(col)
}
function skin(geo,solid) {
  return new T.Mesh(geo,new T.MeshStandardMaterial({color:solid??0xffffff,vertexColors:solid==null}))
}
function geometry(far) {
  function oval(parent,origin,radii,tone,tilt=0,detail=0) {
    const n=far?[6,9,13][detail]:[10,20,67][detail]
    const geo=new T.SphereGeometry(1,n,Math.max(4,Math.floor(n*0.65)))
    const variable=typeof tone==='function'
    if (variable) {
      const p=geo.attributes.position, rgb=[], c=new T.Color()
      const step=far?0.047:0.027
      for(let i=0;i<p.count;i++) {
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        c.setRGB(0,0,0)
        for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) {
          const dx=x+a*step,dy=y+b*step
          const inv=1/Math.hypot(dx,dy,z)
          c.add(paint(tone(dx*inv,dy*inv,z*inv)))
        }
        c.multiplyScalar(1/9)
        const v=far?1:0.941+0.12*Math.sin(427*x+716*y)*Math.sin(31*x-13*y)
        rgb.push(v*c.r,v*c.g,v*c.b)
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    }
    const mesh=skin(geo,variable?null:tone)
    mesh.position.fromArray(origin)
    mesh.scale.fromArray(radii)
    mesh.rotation.z=tilt
    parent.add(mesh)
    return mesh
  }
  function sheet(group,n,m,point,reverse=false) {
    const pos=[],rgb=[],idx=[]
    function put(x,y,z,col,value=1) {
      const c=paint(col)
      pos.push(x,y,z)
      rgb.push(value*c.r,value*c.g,value*c.b)
    }
    for(let i=0;i<=n;i++) for(let j=0;j<=m;j++) {
      point(i/n,j/m,put)
      if (i===n||j===m) continue
      const a=i*(m+1)+j, b=a+m+1
      if (reverse) idx.push(a,a+1,b,a+1,b+1,b)
      else idx.push(a,b,a+1,a+1,b,b+1)
    }
    const geo=new T.BufferGeometry()
    geo.setIndex(idx)
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.computeVertexNormals()
    group.add(skin(geo))
  }
  // Loft an elliptical bill, toe or neck along the sagittal profile.
  function loft(group,path,col,sides=far?5:12) {
    sheet(group,path.length-1,sides,(u,v,put)=>{
      const i=Math.round(u*(path.length-1))
      const [x,y,z,r,w=r]=path[i], a=path[Math.max(0,i-1)], b=path[Math.min(path.length-1,i+1)]
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
      const h=r*Math.cos(2*pi*v)
      put(x-Math.sin(angle)*h,y+Math.cos(angle)*h,z+w*Math.sin(2*pi*v),
        typeof col==='function'?col(u,Math.cos(2*pi*v),v):col)
    },true)
  }
  return {oval,sheet,loft}
}

// A continuous breast, nape and saddle. The back rises gently into the
// crown while the belly narrows much faster towards the tail.
function trunk(q) {
  const {body,ax,ay,az,h,t,k,palette:p,sheet,far}=q
  const owl=t==='owl', low=t in necks&&!owl
  const profile=[
    [-1.34,-0.36,-0.38,0.009],[-1.16,-0.17,-0.54,0.32],[-0.86,0.16,-0.76,0.655],
    [-0.46,0.57,-0.964,0.915],[0,0.87,-1.035,1],[0.44,1.14,-0.976,0.958],
    [0.727,1.23,-0.779,0.826],[0.964,1.215,-0.502,0.664],[1.13,1.08,-0.127,0.474],
    [1.207,0.9,0.207,0.28],[1.225,0.57,0.563,0.008],
  ]
  const lerp=(a,b,c,d,t)=>b+0.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
  const rows=far?14:50, cols=far?12:46
  const tone=new T.Color(),speck=new T.Color()
  const flock=[],rgb=[],normals=[]
  const pin=(x,y,z,ny,nz,c,v)=>{
    flock.push(x*ax,y*ay,z*az)
    normals.push(0,ny,nz)
    rgb.push(c.r*v,c.g*v,c.b*v)
  }
  sheet(body,rows,cols,(u,v,put)=>{
    const step=u*(profile.length-1), i=Math.min(Math.floor(step),profile.length-2)
    const at=j=>lerp(profile[Math.max(0,i-1)][j],profile[i][j],profile[i+1][j],
      profile[Math.min(profile.length-1,i+2)][j],step-i)
    const a=2*pi*v,ny=Math.cos(a), nz=Math.sin(a)
    const x=at(0), y=mix(at(2),at(1),0.5+0.5*ny), z=at(3)*nz
    const front=sat((x+0.22)/1.27)
    const xx=owl?x*0.89:low?x*0.918:x
    const yy=owl?y*1.19:low?y-0.42*front**2:y
    tone.copy(p.body(x,y,z))
    if(q.game)breast(q,x,y,z,tone)
    if (k==='robin') {
      const bib=T.MathUtils.smoothstep(x+y*0.221-0.07*Math.abs(z),0.464,0.554)
      tone.copy(paint(0xe4ddca)).lerp(paint(0x75634d),sat((y-0.2*x+0.69)*1.45))
        .lerp(paint(p.chest),bib)
    }
    if(k==='blue-tit'||k==='great-tit') {
      if(y>0.38&&x>0.32&&x<1.10) tone.lerp(paint(0x182439),sat((y-0.48)*3))
    }
    const noise=Math.sin(409*u+19*v)*Math.sin(781*v+32*u)
    const grain=far?1:0.94+0.117*noise+0.064*Math.cos(21.3*x+4*y)
    put(ax*xx,ay*yy,az*z,tone,grain)
    if(!far&&u>0.076&&u<0.92&&v<1&&noise<0.28) {
      const length=0.061+0.022*Math.cos(871*u+362*v), down=0.024+front*0.07
      const mottled=(p.hunter||t==='lark'||k==='song-thrush')&&k!=='barn-owl'
      speck.copy(tone)
      if(mottled&&noise< -0.33) speck.multiplyScalar(0.43)
      const width=(mottled?0.024:0.016)+0.011*Math.abs(noise)
      for (const sign of [-1,1]) pin(xx,yy+ny*0.003+sign*nz*width,z+nz*0.002-sign*ny*width,
        ny,nz,speck,grain*0.8)
      pin(xx-length,yy-down+ny*0.029,z+nz*0.032,ny,nz,speck,1.24*grain)
    }
  },true)
  if(!far) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(flock,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    const feathers=skin(g)
    feathers.name='breast'
    body.add(feathers)
  }
}

// A cupped facial disc with a heart-shaped upper edge on the barn owl.
// Put the iris behind a shallow rounded cornea instead of on a full sphere.
function facialDisc({head,k,h,sheet,oval,far,palette:p}){
  const barn=k==='barn-owl',eagle=k==='eagle-owl'
  const edge=paint(barn?0x91451f:0x432318)
  const feather=paint(barn?0xfff1d4:eagle?0xba8144:0xd9a26a)
  const socket=paint(barn?0x795141:0x4a2d21),tone=new T.Color()
  sheet(head,far?20:92,far?6:23,(u,r,put)=>{
    const a=pi*2*u,s=Math.sin(a),c=Math.cos(a),flank=Math.abs(s)
    const z=0.897*s*r*(1+0.16*c)
    const y=c*r*(c>=0?(barn?0.88-0.326*Math.exp(-12*s*s):0.754):0.936)
    const around=Math.hypot((Math.abs(z)-0.387)*1.2,y-0.105)
    const x=0.926-0.226*r**2.5+0.062*Math.sin(r*pi)-0.122*Math.exp(-28*around**2)
    const shafts=Math.cos(52*a+5*r)*Math.sin(7*a-3*r)
    const dark=sat(1.48-3.39*around-(barn?0.45:0))
    tone.copy(feather).lerp(socket,dark).lerp(edge,T.MathUtils.smoothstep(r+0.015*shafts,0.87,0.966))
    if(!barn) tone.lerp(edge,0.18*(1+Math.sin(29*around+4*flank)))
    put(h*x,h*y,h*z,tone,0.92+0.122*shafts+0.053*Math.cos(146*r+31*a))
  })
  for(const s of [-1,1]){
    const r=h*(eagle?0.186:barn?0.147:0.168),z=s*h*0.387
    const round=(x,depth,scale,tone)=>oval(head,[h*x,h*0.112,z],[r*depth,r*scale,r*scale],tone,0,far?0:1)
    round(0.844,0.54,1.19,0x211819)
    if(!far) {
      round(0.89,0.49,1,p.iris)
      round(0.94,0.27,eagle?0.62:0.874,0x08070b)
      oval(head,[0.981*h,h*0.159,z-0.043*h],[r*0.083,r*0.137,r*0.145],0xfff9df)
      sheet(head,16,5,(u,v,put)=>{
        const y=0.215+0.217*Math.sin(2.69*u)+0.081*u-0.079*v
        const x=0.99-0.228*u*u+0.021*Math.sin(pi*v)
        const z=s*(0.059+0.661*u)
        put(x*h,y*h,z*h,feather,0.74+0.31*Math.sin(pi*v)+0.13*Math.sin(39*u))
      },s>0)
    }
  }
}

function face(q) {
  const {head,h,bill,palette:p,k,t,far,oval,loft}=q
  const owl=t==='owl', flat=t==='duck'||t==='swan'||t==='goose'
  const hooked=p.hunter||t==='cormorant'
  const finch=t==='finch', short=['swallow','martin','swift'].includes(t)
  const x=h*(owl?1.02:1.141), z=h*(owl?1.08:0.965)
  const skull=oval(head,[0,0,0],[x,h,z],p.head,0,2)
  const compact=!(t in necks), vertex=skull.geometry.attributes.position
  for(let i=0;i<vertex.count;i++){
    const u=vertex.getX(i),v=vertex.getY(i),w=vertex.getZ(i)
    const base=1-T.MathUtils.smoothstep(v,-0.82,0.19)
    const nape=compact?(0.27-0.18*u)*base:(owl?0.031:0.14)*base
    vertex.setXYZ(i,u*(owl&&u>0?0.79:1)-nape,v*(1.042-0.134*Math.max(0,v))-0.062*u-
      (compact?0.22*base:0),w*(1+(compact?0.17:0.056)*base))
  }
  skull.geometry.computeVertexNormals()
  const normal=skull.geometry.attributes.normal
  const vector=V(0,0,0),throat=V(0,0,0)
  if(compact) for(let i=0;i<vertex.count;i++){
    const u=vertex.getX(i),v=vertex.getY(i),w=vertex.getZ(i)
    const weight=1-T.MathUtils.smoothstep(v,-0.63,0.01)
    throat.set(0.7*(u+0.6),0.045-u*0.14,w).normalize()
    vector.fromBufferAttribute(normal,i).lerp(throat,weight*0.898).normalize()
    normal.setXYZ(i,...vector)
  }
  if(owl) facialDisc(q)
  const broadGamebill=t==='capercaillie'||t==='quail'
  const height=h*(owl?0.186:flat?0.229:finch?0.328:hooked?0.279:short?0.152:broadGamebill?0.245:0.169)
  const width=h*(flat?0.45:short?0.31:finch?0.293:broadGamebill?0.31:0.187)
  const start=x*0.796, tip=x+(owl?0.63:1)*bill, y=-(owl?0.081:0.069)*h
  const hook=hooked?0.34*h:flat?0.085*h:0.058*h
  const path=[
    [start,y,0,height*0.87,width*1.14],
    [x*0.994,y,0,height,width],
    [mix(x,tip,0.46),y-0.18*hook,0,height*(flat?0.67:0.74),width*(flat?0.97:0.71)],
    [mix(x,tip,0.85),y-(hooked?0.46:0.75)*hook,0,height*(flat?0.59:0.35),width*(flat?0.99:0.36)],
    [tip,y-hook,0,height*(flat?0.24:0.047),width*(flat?0.62:0.055)],
    [tip+bill*0.016,y-hook*1.04,0,0.0007*h,0.0007*h],
  ]
  const low=paint(p.bill).clone().multiplyScalar(0.7)
  loft(head,path,(u,v)=>{
    if (p.hunter && u<0.24 && !owl) return 0xe9a932
    if (k==='moorhen'&&u>0.56) return 0xefbf32
    if (k==='common-tern'&&u>0.78||t==='swan'&&u<0.24||k==='tufted-duck'&&u>0.73) return black
    return v<-0.21?low:p.bill
  })
  for(const s of [-1,1]) {
    const r=h*(short?0.115:0.145)
    const at=V(x*0.396,h*0.103,z*s*0.848)
    const gaze=V(0.46,0.11,0.91*s).normalize()
    const dot=(offset,radius,c)=>oval(head,at.clone().addScaledVector(gaze,r*offset).toArray(),
      [r*radius,r*radius,r*radius],c)
    if (!far&&!owl) {
      const rim=k==='blackbird'?0xe08c1d:p.hunter&&!owl?0xc1944e:0x302525
      dot(-0.02,1.18,rim)
      dot(0.23,1,p.iris)
      dot(0.66,0.652,0x0b0b10)
      const glint=at.clone().addScaledVector(gaze,1.246*r)
      glint.y+=0.282*r
      glint.x+=0.149*r
      glint.z-=0.031*r*s
      oval(head,glint.toArray(),[r*0.151,r*0.144,r*0.158],0xfffdf3)
      oval(head,[x+0.21*bill,y+0.38*height,s*width*0.787],[bill*0.071,h*0.039,h*0.023],0x452e22)
      loft(head,[[x*0.946,y-height*0.25,s*width*1.01,0.019*h],
        [x+bill*0.46,y-height*0.18-hook*0.18,s*width*(flat?0.955:0.721),0.016*h],
        [x+bill*0.89,y-hook*0.82,s*width*(flat?0.83:0.283),0.006*h]],0x312624,4)
    } else if(!owl) dot(0.38,1.14,0x171516)
    if(['capercaillie','grouse','ptarmigan'].includes(t)) {
      const comb=t==='capercaillie'?0xc23c28:t==='grouse'?0xc83a30:0xb83a2b
      oval(head,[x*0.39,h*0.43,z*s*0.85],[h*0.22,h*0.081,h*0.073],comb,0.18)
    }
    if(t==='hazel'&&!far) {
      for(let i=0;i<3;i++) {
        const f=i-1
        loft(head,[[-0.43*h,h*(0.66+0.022*f),s*h*(0.19+0.055*f),h*0.054],
          [-0.73*h,h*(0.92+0.026*f),s*h*(0.22+0.058*f),h*0.031],
          [-0.94*h,h*1.03,s*h*(0.24+0.06*f),h*0.004]],p.crown,5)
      }
    }
    if (k==='eagle-owl'||t==='grebe'||t==='lark') {
      const a=t==='lark'?0.77:1
      loft(head,[[0,h*0.65,z*s*0.5,h*0.26],[-h*0.43,h*a,z*s*0.68,h*0.172],
        [-h*(owl?0.56:1.2),h*a*(owl?1.38:1.11),z*s*0.76,0.012*h]],p.crown)
    }
  }
  if(k==='mute-swan') oval(head,[x*0.95,y+height,0],[0.2*h,0.19*h,0.245*h],black)
  if (k==='tufted-duck'||k==='grey-heron') loft(head,[[-0.63*h,0.48*h,0,0.22*h],
    [-1.17*h,0.29*h,0,0.13*h],[-1.85*h,0.017*h,0,0.009*h]],black)
}

// Long remiges lie under staggered rows of coverts. The stroke runs with
// each shaft and the tips curve back toward the support at the edge.
function foldedWing(q,mantle,s,sickle) {
  const {t,k,ax,ay,az,sheet,palette:p,far,length}=q
  const water=['swan','goose','duck','grebe','rail'].includes(t)
  const swan=t==='swan'
  const tip=t==='swift'?2.08:sickle?1.99:t==='pheasant'?1.37:water?1.43:1.55
  const rounded=water?swanFold(length,s):null
  const fold=swan?rounded:water?(u,v,depth=0)=>{
    const [x,y,z]=rounded(u,v,depth*0.92)
    return [x/length*ax*4.09,y/length*ay*4.49+ay*(0.17-0.321*u),z/length*az*6.37]
  }:(u,v,depth=0)=>{
    const x=ax*(0.593-(tip+0.593)*u)+ax*(0.58-v)*0.231*Math.sin(pi*u)
    const radius=Math.max(0,Math.sin(pi*u**0.739))**0.63*(1-0.18*u)
    const theta=(v-0.67)*2.01
    const y=ay*((q.game?.492:.503)-(q.game?.726:1.021)*u+(0.5-v)*(q.game?1.227:1.309)*radius-0.7*depth*Math.sin(theta))
    const z=az*(0.064+1.018*Math.max(0,1-(u-0.235)**2*1.52)**1.213)
    return [x,y,s*(z*(1-0.715*(v-0.622)**2)+depth*az*Math.cos(theta))]
  }
  sheet(mantle,far?10:29,far?5:13,(u,v,put)=>{
    const shade=far?0.944:0.82+0.06*Math.sin(16*pi*v+u*5)
    put(...fold(u,v),p.panel(u,v),shade)
  },s<0)
  if(far) return
  const tint=new T.Color(),light=paint(k==='blue-tit'?0xb8cdda:t==='crow'?0x485267:swan?0xf9fbff:0xe9d2b2)
  const rows=swan?[[8,0.371,0.982,0.158],[9,0.218,0.798,0.166],[11,0.094,0.574,0.155],[13,0.039,0.339,0.131]]:
    [[7,0.285,0.998,0.145],[8,0.145,0.711,0.161],[9,0.046,0.484,0.15],[9,0.018,0.299,0.143]]
  for (const [layer,[count,start,stop,width]] of rows.entries()) {
    for(let i=0;i<count;i++){
      const n=(i+0.46)/count, seed=3.37*i+6.858*layer
      const from=start+0.081*(1-n)+0.014*Math.sin(seed)
      const taper=swan?0.186*Math.sin(n*pi*1.52+layer*0.36)-0.098:0.17*n*n
      const to=Math.min(1,stop-taper+(swan?0.039:0.017)*Math.cos(seed*0.863))
      const dir=swan?0.272+0.065*Math.sin(n*pi):0.099+0.051*Math.cos(pi*n)
      sheet(mantle,swan?11:8,6,(a,b,put)=>{
        const cross=2*b-1
        const reach=0.975-0.113*(cross-0.13)**2*a**5+0.019*Math.cos(seed)
        const u=sat(mix(from,to,a*reach))
        const arc=(1-0.84*a**9)*Math.min(1,0.512+1.7*a)
        const v=0.056+0.814*n+dir*(a-0.764)+0.029*Math.sin(pi*a+seed*0.14)+cross*width*arc*0.627
        const arch=Math.sin(b*pi),spine=b===0.5
        const embed=Math.min(1,5.5*a,0.361+5.9*(1-a))*Math.min(1,23*u,13*(1-u))
        const featherThickness=(0.019+0.023*layer+0.021*n+0.019*arch+0.017*b)*embed*
          (swan?0.71:1)*Math.min(1,23*Math.max(0,v))
        const color=p.panel(u,v)
        tint.copy(color).lerp(light,spine?(swan?0.049:0.075):b===1?0.072:0.004)
        if(q.game)wingMark(q,u,v,a,b,layer,seed,tint)
        const lightness=(swan?0.728:0.754)+0.048*layer+0.139*arch+
          (swan?0.055:0.086)*Math.sin(seed)-0.151*a**5-0.125*cross**6
        put(...fold(u,sat(v),featherThickness),tint,lightness)
      },s<0)
    }
  }
}

// Yard birds use the same continuous flight surface and the same wrist
// station as their wild relatives. Folded coverts are species-specific.
export function poultryHead(head,k,form,c,far){
  const q={head,h:form.headRadius,headCentre:new T.Vector3(),k,
    bill:form.bill*form.L,palette:c,far,...geometry(far)}
  gameHead(q)
  return q.beak
}

export function poultryWings(joints,k,form,c,far) {
  const panelColor=new T.Color(),light=paint(c.light),dark=paint(c.dark)
  const joint=(name,pivot)=>{
    const part=joints.get(name)
    if(pivot)part.position.fromArray(pivot)
    return part
  }
  function panel(u,v) {
    panelColor.copy(paint(c.wing))
    if(k==='turkey')panelColor.lerp(paint(c.bronze),.49-.457*Math.cos(88*u+.711*v))
    if(k==='hen')panelColor.lerp(dark,.186+.164*Math.sin(32*u+7*v))
    if(k==='rooster')panelColor.lerp(paint(c.tail),sat((u-.38)*2.18)).lerp(light,.31*sat(1-v*4))
    if(k==='guinea-fowl')panelColor.lerp(light,.51*sat(5*Math.sin(37*u)*Math.cos(31*v)-3.4))
    return panelColor
  }
  wingPair({joint,k,far,ax:form.ax,ay:form.ay,az:form.az,span:form.S,
    t:k==='domestic-goose'?'goose':k==='domestic-duck'?'duck':'poultry',
    chord:form.wing*form.L,palette:{panel,belly:c.body},airOnly:true,...geometry(far)})
}

function wingPair(q) {
  const {joint,k,t,far,ax,ay,az,chord,span,palette:p,sheet}=q
  const glider=['soar','kite','stork','crane','heron','crow','hawk','swan','goose','cormorant'].includes(t)
  const sickle=['swift','swallow','martin','tern','falcon','gull'].includes(t)
  const big=t==='swan'||t==='goose'||t==='heron'||t==='stork'
  const mantle=joint('mantle')
  // Put the joint inside the trunk. Even on the strongest upstroke the
  // leading edge enters the shoulder rather than ending at a tangent.
  const reach=span*0.5-az*0.464, split=sickle?0.435:0.487
  const wrist=(s,u)=>[0.168*ax+chord*0.217*Math.sin(pi*u),ay*0.34+reach*0.056*u,(az*0.464+reach*u)*s]
  const tint=new T.Color(),light=paint(t==='swan'?0xf0f0f3:p.hunter?0xcbb397:0xe1dfd3)
  function plume(u,v,under=false) {
    tint.copy(p.panel(u,v,true))
    if(k==='pheasant'&&u>.58)tint.lerp(light,.396*sat((Math.cos(51*v+11*u)-.437)*2))
    if (under) {
      if(k==='buzzard'&&u<0.715) tint.lerp(paint(0xd8c6a9),v>0.56?0.18:0.69)
      else if(k==='red-kite'&&u<0.452) tint.lerp(paint(0xae6540),0.55)
      else if(p.hunter&&k!=='red-kite') tint.lerp(paint(p.belly),v>0.63?0.21:0.46)
      else if(t==='gull'||t==='tern') tint.lerp(paint(0xe4e2dc),u>0.8?0.22:0.56)
      else if (!glider) tint.lerp(paint(p.belly),0.29)
    }
    return tint
  }
  for(const s of [-1,1]) {
    const sign=s>0?'R':'L'
    if(!q.airOnly)foldedWing(q,mantle,s,sickle)
    // The chord contracts towards the hand. A rounded shoulder and thin
    // trailing edge give the airfoil a different silhouette from below.
    function surface(u,v,depth=0) {
      const [x,y,z]=wrist(s,u)
      const sweep=(t==='falcon'?0.624:sickle?1.09:glider?0.318:0.477)*u**2.67
      const w=sickle?Math.max(0.006,1-u**2.16)**0.786:glider?
        (1-0.133*u-0.064*u**3-0.091*T.MathUtils.smoothstep(u,0.61,0.96)):Math.max(0.011,1-u**3.8)**0.61
      const length=chord*w
      const ridge=chord*0.117*Math.exp(-32*(u-0.107)**2)
      const arch=0.084*Math.sin(pi*v)-0.125*v**2
      return [x+chord*(0.296-sweep)-v*length,y+arch*length+depth*chord+ridge*(1-0.81*v),z]
    }
    for (const outer of [false,true]) {
      const from=outer?split:0, edge=outer?(glider?0.798:1):split+(q.game||q.airOnly?.087:.026)
      const origin=wrist(s,from)
      const node=joint((outer?'hand':'arm')+sign,origin)
      const add=(put,v,c,gain)=>put(v[0]-origin[0],v[1]-origin[1],v[2]-origin[2],c,gain)
      const start=outer?from-(q.game||q.airOnly?.101:.049):0
      const thickness=u=>(0.018+0.029*(1-u)+0.028*Math.exp(-26*(u-0.091)**2))
      const half=(u,v)=>thickness(u)*Math.sqrt(Math.max(0,4*v*(1-v)))*Math.max(0,1-v)**0.81
      sheet(node,far?8:27,far?4:20,(a,w,put)=>{
        const u=mix(start,edge,a)
        const v=far?w:0.5*(1-Math.cos(2*pi*w)), under=!far&&w>0.5
        const local=(outer?Math.min(1,11*a):1)
        const depth=far?0:(under?-1:1)*half(u,v)*local
        const ridge=Math.abs(Math.sin(19*pi*u+v*v*0.47))
        const point=surface(u,v*(1-0.066*v**4),depth)
        const gain=(t==='swan'?0.814:0.938)-0.215*v+0.071*ridge-0.157*(1-ridge)**4
        add(put,point,plume(u,v,under),gain)
      },s>0)
      // Separate primaries and secondaries trail the upper and lower
      // coverts. The tips are rounded and overlap across the joint.
      if(!far) {
        const rows=[[outer?(glider?7:9):10,0.294,1.012],[outer?8:11,0.134,0.644],[outer?10:12,0.071,0.409]]
        if (glider||t==='owl'||t==='falcon') rows.push([outer?9:10,0.132,0.571])
        for (const [layer,[n,begin,finish]] of rows.entries()) {
          const under=layer===3
          for(let i=0;i<n;i++) {
            const step=(edge-start)/n, phase=21.9*i+3.17*layer
            const center=start+step*(i+0.5+0.076*Math.cos(phase))
            const count=layer===0?7:5
            sheet(node,count,4,(a,b,put)=>{
              const cross=2*b-1, arch=Math.sin(pi*b)
              const fan=(outer?0.919*center:0.127)*a*a
              const spread=(b-0.5)*(1.43-0.464*a**5)
              const u=T.MathUtils.clamp(center+step*(spread+fan-0.19*Math.sin(pi*a)),0.004,
                glider&&outer?0.851:0.997)
              const v=mix(begin,finish+0.019*Math.sin(phase)-0.055*cross**2*a**4,a)
              const lift=(0.006+0.011*layer+0.009*arch+0.004*b)*Math.min(1,6*a)
              const depth=(under?-1:1)*(half(u,v)+lift)
              const soft=0.768+0.066*layer+0.131*arch+0.077*Math.sin(phase)-0.099*a
              const col=plume(u,v,under).lerp(light,b===0.5?0.058:b===1?0.076:0)
              add(put,surface(u,v,depth),col,soft)
            },(s<0)!==under)
          }
        }
      }
      if(outer && glider) for(let i=0;i<8;i++) {
        const f=i/7, u0=0.639+0.039*f
        sheet(node,far?4:10,far?1:5,(a,b,put)=>{
          const u=mix(u0,1-0.174*f**2-0.071*(1-f)**5,a)
          const base=surface(u,0.159+f*0.647)
          const spread=(f-0.45)*a**2*(big?0.372:0.543)
          const cross=2*b-1
          const width=(0.164+0.053*Math.sin(pi*a)-0.045*a)*(1-0.61*a**9)
          base[0]+=chord*((b-0.5)*width-spread)
          base[1]+=chord*(0.008+0.013*Math.sin(pi*b)+f*0.01+0.058*a*a)
          base[2]+=s*reach*(0.039*Math.sin(pi*a)-0.012*cross**2*a**5)
          const c=t==='stork'||t==='kite'||t==='crane'?black:p.panel(mix(0.664,0.948,a),f,true)
          add(put,base,c,0.692+0.255*Math.sin(pi*b)-0.158*a)
        },s<0)
      }
    }
  }
}

function fan(q) {
  const {ax,ay,az,tailLength,far,palette:p,k,t,joint,sheet}=q
  const swimmer=q.webbed||t==='rail'
  const group=joint('tail',[-.935*ax,t==='swan'?.138*ay:swimmer?-.046*ay:q.game?.064*ay:-.323*ay,0])
  const fork=t==='swallow'?0.55:t==='tern'?0.38:t==='kite'?0.238:t==='swift'||t==='martin'?0.17:0
  const slender=t==='pheasant'||t==='magpie'
  const lyre=k==='black-grouse'
  const fanWidth=lyre?5.2:t==='capercaillie'?4.7:3.3
  const n=far?5:lyre||t==='capercaillie'?13:11
  for(let i=0;i<n;i++) {
    const f=i/(n-1)*2-1, a=Math.abs(f)
    const length=tailLength*(t==='capercaillie'?1.024-.578*a*a:fork?1-fork*(1-a**2):lyre?.574+.426*a:
      1-(slender?0.48:t==='swan'?0.45:0.127)*a*a)
    sheet(group,far?3:t==='pheasant'?32:11,far?1:t==='pheasant'?2:3,(u,v,put)=>{
      const x=-length*u+(lyre?az*.244*a**3*u*u:0)+ay*(q.game?.038:0)*u**6*(2*v-1)**2
      const spread=az*(t==='swan'?0.509-0.109*u:lyre?.412+.411*u:t==='capercaillie'?.228+.603*u:.294+u*(slender?.172:fork?.849:.475))
      const z=spread*(f+(v-0.5)*(t==='swan'?4.4:fanWidth)/n*(1-0.45*u**10))+
        (lyre?Math.sign(f)*az*0.34*a**3*Math.sin(pi*u*0.72):0)
      const y=ay*(0.102*(1-a*a)-0.043*u*u+0.029*Math.sin(pi*v)+0.019*f+(t==='swan'?0.051:-0.11)*u)+
        (lyre?ay*.796*a**4*u**2.62:t==='capercaillie'?ay*.308*a**4*u**1.3:0)+(q.game?ay*.254*u:0)
      let c=p.tail
      if(k==='pheasant-hen'&&Math.sin(33*u+9*f)>0.21) c=0x493a2e
      if(k==='grey-partridge'&&u>0.79) c=0x332a28
      if(k==='capercaillie')c=u>.765&&u<.957&&v>.22&&v<.605&&Math.sin(24*f)>-.326?0xcad3cc:0x22242a
      if(k==='black-grouse')c=a<.78&&u<.896?0xf5ebd7:0x27323b
      if(k==='rock-ptarmigan'&&u>0.76&&a>0.54) c=0x272724
      if ((k==='white-wagtail'&&a>0.71)||(t==='dove'&&u>0.704)||
        (k==='barn-swallow'&&u>0.49&&u<0.695&&a<0.87)) c=white
      if ((t==='pigeon'||t==='falcon'||k==='bullfinch')&&u>0.78&&u<0.972) c=black
      if(t==='pheasant')c=k==='pheasant'?0xaf7949:0x967451
      const bar=t==='pheasant'?Math.cos(88*u+.82*i+Math.abs(v-.5)*.605)>.438:(p.striped||p.hunter)&&Math.cos(29*u)>0.42
      put(x,y+(t==='swan'?0.071*ay*(u-0.65*a):0),z,c,(0.735+0.265*Math.sin(pi*v))*(bar?t==='pheasant'?.121:.58:1))
    })
  }
}

function stance(q) {
  const {joint,leg,ay,az,ax,far,loft,oval,palette:p,t,sheet}=q
  const root=joint('feet',[-0.113*ax,-0.657*ay,0])
  root.userData.copies=2
  const length=leg+ay*0.302
  if(q.webbed) {
    const w=az*0.364, r=az*0.059
    const a=length*0.62
    const shade=paint(p.legs).clone().multiplyScalar(0.63)
    loft(root,[[0,0,0,r*3.52],[-0.226*length,-a*0.36,0,r*1.47],[0,-a,0,r*0.96]],p.legs,far?4:8)
    if(t!=='grebe') sheet(root,far?3:7,far?4:10,(u,v,put)=>{
      const d=(2*v-1),edge=1-0.164*Math.sin(2*pi*v)**2-0.094*d*d
      put(r*0.82*Math.sin(v*2*pi)**2*u,-a-u*(length-a)*edge,w*u*d,p.legs,0.72+0.26*u)
    })
    for (const sign of [-1,0,1]) {
      const end=length*(1-0.032*Math.abs(sign))
      if(t==='grebe') sheet(root,far?4:9,far?2:4,(u,v,put)=>{
        const pad=0.28*w*Math.sin(pi*u)**0.64*(0.62+0.38*Math.sin(3*pi*u)**2)
        put(r*0.422*Math.sin(pi*v),-a-u*(end-a),sign*u*w+(2*v-1)*pad,p.legs,0.699+0.23*u)
      })
      loft(root,[[0,-a,0,r*0.526],[0,-(a+end)*0.5,sign*w*0.51,r*0.425],
        [0,-end,sign*w,r*0.147],[-0.4*r,-end-r*0.54,sign*w,r*0.031]],shade,far?3:6)
    }
    return root.position.y-length
  }
  const r=Math.min(length*0.068,az*(p.hunter?0.113:0.058))
  const ankle=length-r*0.73
  const wader=['stork','heron','crane'].includes(t)
  const hock=length*(wader?0.084:0.326)
  const dark=paint(p.legs).clone().multiplyScalar(0.52)
  const legColour=paint(p.legs).clone().multiplyScalar(0.78)
  if(wader) {
    const stream=joint('trailing',root.position.toArray())
    stream.userData.copies=2
    const rear=-length*1.092
    loft(stream,[[0,0,0,r*3.1],[-length*0.397,-r*1.746,0,r*1.26],
      [-length*0.491,-r*1.58,0,r*1.398],[rear,0,0,r*0.79]],legColour,far?4:7)
    for(let i=-1;i<=1;i++) {
      loft(stream,[[rear,0,0,r*0.481],[rear-r*4.3,r*0.16,i*r*0.858,r*0.408],
        [rear-r*(i?8:9.83),-r*0.16,i*r*1.92,r*0.077]],dark,far?3:5)
    }
  }
  loft(root,[[0,0,0,r*3.46],[-hock*0.82,-length*0.347,0,r*1.44],
    [-hock,-length*0.42,0,r*1.28],[-hock*0.24,-length*0.846,0,r*0.76],
    [0,-ankle,0,r*0.94]],legColour,far?4:8)
  if(!far){
    oval(root,[-0.54*hock,-length*0.174,0],[r*3.42,Math.min(ay*0.437,length*0.34),r*3.21],p.belly,wader?-0.12:-0.66)
    oval(root,[-hock,-length*0.418,0],[r*1.44,r*1.51,r*1.43],dark)
    for(let i=0;i<5;i++){
      const u=i/5
      oval(root,[-hock*(0.855-0.8*u),-length*(0.511+0.459*u),0],[r*1.04,r*0.5,r],legColour,wader?0.14:0.47)
    }
  }
  const reach=az*(t==='swift'?0.36:0.598)
  if(['gull','tern','cormorant'].includes(t)) sheet(root,far?2:5,far?4:8,(u,v,put)=>{
    const side=2*v-1
    put(u*reach*(0.964-0.262*Math.abs(side)), -length+r*(0.63-0.356*u), u*0.406*reach*side,legColour)
  })
  for(const a of [-1,0,1,2]) {
    const x=(a===2?-0.63:a===0?1:0.75)*reach
    const z=(a===2?0:a)*0.43*reach
    loft(root,[[0,-ankle,0,r*0.73],[x*0.49,-length+r*0.55,z*0.46,r*0.62],
      [x*0.79,-length+r*0.71,z*0.84,r*0.47],[x,-length+r*0.036,z,r*0.05]],
    (u)=>u>0.63?dark:legColour,far?3:6)
  }
  if(!far&&['capercaillie','hazel','ptarmigan'].includes(t)) {
    const feather=t==='ptarmigan'?paint(p.belly):paint(p.back)
    const shade=feather.clone().multiplyScalar(0.82)
    for(let i=0;i<3;i++) {
      const u=i/2
      oval(root,[-hock*(0.39+0.12*u),-length*(0.61+0.15*u),0],
        [r*(2.5-0.42*u),length*(0.18-0.035*u),r*(2.75-0.5*u)],i===1?shade:feather,0.11)
    }
  }
  return root.position.y-length
}
function neck(q) {
  const {neckRoot,headCentre,h,body,ax,ay,az,k,t,loft,palette:p,oval,joint,far}=q
  const delta=headCentre.clone().sub(neckRoot)
  const neckColour=t==='swan'?0xf7f7ee:k==='canada-goose'||t==='crane'?black:t==='heron'||t==='stork'?p.chest:p.crown
  if (t in necks && t!=='owl') {
    const node=joint('neck',neckRoot.toArray())
    const long=delta.length()>h*3
    const curved=t==='swan'||t==='heron'
    const path=[],steps=far?7:16
    for(let i=0;i<=steps;i++) {
      const u=i/steps
      const x=u*delta.x+(curved?-0.85*h*Math.sin(u*2*pi):0.012*h)*Math.sin(pi*u)
      const r=h*(long?0.563+0.58*(1-u)**3:0.875+0.31*(1-u)**2)
      path.push([x,delta.y*u,0,r,r*0.92])
    }
    const tone=(u,v)=>{
      if(k==='pheasant-hen') return u<0.5?0x9b7c55:0x806344
      if ((k==='mallard'||t==='pheasant')&&u<0.44) return u>0.31?white:p.chest
      if (t==='dove'&&u>0.48&&u<0.61&&v>0) return black
      if (k==='wood-pigeon'&&u>0.34&&u<0.58 &&Math.abs(v)<0.57) return white
      if (k==='grey-heron'&&v< -0.75) return 0x4c5562
      return neckColour
    }
    loft(node,path,tone,far?6:16)
    if(t==='heron') {
      // The bill stays forward while the middle of the neck folds back
      // over the breast. Keep the standing S curve for wading.
      const tucked=joint('tuckedNeck',neckRoot.toArray())
      const curve=[[0,0,1.12],[0.84,-0.244,1.07],[1.68,-0.41,0.93],[2.12,-0.104,0.709],
        [2.041,0.31,0.643],[1.51,0.678,0.61],[1.336,0.974,0.561],
        [1.617,1.312,0.594],[2.31,1.449,0.64]]
      loft(tucked,curve.map(([x,y,r])=>[x*h,y*h,0,r*h,r*h*0.932]),tone,far?6:14)
      q.tuckedHead=[neckRoot.x+2.31*h,neckRoot.y+1.449*h,0]
    }
  }
}

export function buildBird(key,far=false) {
  const entry=animalSpecies[key],{span,length}=entry
  const t=gamebirdProfiles[key]??entry.profile
  const root=new T.Group()
  function joint(name,pos=[0,0,0]) {
    const g=new T.Group()
    g.name=name
    g.position.fromArray(pos)
    root.add(g)
    return g
  }
  const game=uplandForms[key]
  const [ax,ay,az,h,bill,tailLength,leg,chord,pollX,pollY]=(game??forms[t]).map(v=>v*length)
  const palette=plumage(t===entry.profile?entry:{...entry,profile:t})
  const long=['swan','stork','crane','heron','goose','cormorant','grebe'].includes(t)
  const neckRoot=V(ax*0.57,ay*0.39,0)
  const headCentre=V(ax*(t==='owl'?0.484:long?1.39:t in necks?0.955:0.797),
    ay*(t==='owl'?0.984:long?0.8:t in necks?0.557:0.921)+(necks[t]??0.028)*length,0)
  if(game){
    neckRoot.set(ax*.604,ay*.309,0)
    headCentre.set(pollX,pollY,0)
  }
  if(t==='swan') {
    neckRoot.set(0.178*length,0.101*length,0)
    headCentre.set(0.158*length,0.416*length,0)
  }
  const body=joint('body'),head=joint('head',headCentre.toArray())
  const q={joint,far,k:key,t,game,body,head,neckRoot,headCentre,span,length,ax,ay,az,h,bill,tailLength,
    leg,chord,palette,webbed:['swan','goose','duck','grebe'].includes(t),...geometry(far)}
  if(t==='swan') {
    swanBody(q)
    swanHead(q)
  } else {
    trunk(q)
    if(game){
      gameNeck(q)
      gameHead(q)
    }else{
      neck(q)
      face(q)
    }
  }
  wingPair(q)
  fan(q)
  const foot=stance(q)
  const rear=-0.935*ax-tailLength
  const front=q.beak?.[0]??headCentre.x+1.04*h+bill
  const top=headCentre.y+1.1*h
  const anchors={
    head:headCentre.toArray(), neck:neckRoot.toArray(), beak:q.beak??[front,headCentre.y-0.123*h,0],
    feet:[-0.113*ax,-0.657*ay,0],stand:[-0.113*ax,foot,0],width:[az,ay,ax],
  }
  if(t==='swan') anchors.airHead=[0.534*length,0.084*length,0]
  if(q.tuckedHead) anchors.tuckedHead=q.tuckedHead
  if(q.webbed) anchors.webbed=[1]
  const fit=Math.max(front-rear,(top-foot)*1.12)
  return {root,span,fit,foot,focus:[(front+rear)/2,(top+foot)/2,0],anchors}
}
