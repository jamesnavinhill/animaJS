import * as T from 'three'

// Model small specimens in millimetres. Each moving joint is still a
// translation-only node in metres at the exporter boundary.
export const pi=Math.PI, tau=2*pi
export const mix=T.MathUtils.lerp
export const sat=x=>T.MathUtils.clamp(x,0,1)
export const ease=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)}
export const V=(...xyz)=>new T.Vector3(...xyz)
export const metres=xyz=>xyz.map(v=>v*0.001)
export const rgb=hex=>new T.Color(hex)
const solids=new Map()
function paint(col){
  if(col?.isColor) return col
  if(!solids.has(col)) solids.set(col,rgb(col))
  return solids.get(col)
}

export function part(root,name,pivot=[0,0,0]) {
  const joint=new T.Group(),space=new T.Group()
  joint.position.fromArray(metres(pivot))
  joint.name=name
  space.scale.setScalar(0.001)
  space.position.copy(joint.position).negate()
  joint.add(space)
  root.add(joint)
  return space
}

function material(col) {
  return new T.MeshStandardMaterial({color:col??0xffffff,vertexColors:col==null,side:T.DoubleSide})
}
export function oval(target,at,size,hue,detail=10,rot=null) {
  const mesh=new T.Mesh(new T.SphereGeometry(1,detail,Math.max(4,Math.round(detail*0.64))),material(hue))
  mesh.position.fromArray(at)
  mesh.scale.fromArray(size)
  if(rot) mesh.rotation.set(...rot)
  target.add(mesh)
  return mesh
}

// Wrapped grid with shared seam normals. u runs along the model, v around it.
export function grid(target,rows,cols,emit,reverse=false) {
  const pos=[],rgb=[],idx=[]
  function put(x,y,z,col,gain=1) {
    const c=paint(col)
    pos.push(x,y,z)
    rgb.push(c.r*gain,c.g*gain,c.b*gain)
  }
  for(let i=0;i<=rows;i++) for(let j=0;j<cols;j++){
    emit(i/rows,j/cols,put)
    if(i===rows) continue
    const a=cols*i+j,b=cols*i+(j+1)%cols,c=a+cols,d=b+cols
    if(reverse) idx.push(a,c,b,b,c,d)
    else idx.push(a,b,c,b,d,c)
  }
  if(pos.length!==3*(rows+1)*cols) throw Error('A sculpted surface must have one vertex per sample')
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,material())
  target.add(mesh)
  return {mesh,rows,cols}
}

export function profile(path,u) {
  const step=sat(u)*(path.length-1)
  const i=Math.min(Math.floor(step),path.length-2),t=step-i
  return path[i].map((b,j)=>{
    const a=path[Math.max(0,i-1)][j], c=path[i+1][j], d=path[Math.min(path.length-1,i+2)][j]
    return b+0.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
  })
}
export function loft(target,path,rows,cols,colour,sculpt){
  return grid(target,rows,cols,(u,v,put)=>{
    const [x,cy,ry,rz,cz=0]=profile(path,u)
    const ny=Math.cos(tau*v),nz=Math.sin(tau*v)
    const p=[x,cy+Math.max(0.016,ry)*ny,cz+Math.max(0.016,rz)*nz]
    if(sculpt) sculpt(p,ny,nz,u,v)
    put(...p,typeof colour==='function'?colour(...p,ny,nz,u,v):colour)
  })
}

// Rounded cross sections along a Catmull-Rom centreline. Retain the same
// ring frame for the whole section so toes do not twist at their tips.
export function sweep(target,path,rows,cols,colour) {
  const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)),false,'centripetal')
  const frame=curve.computeFrenetFrames(rows,false),center=V(),p=V()
  return grid(target,rows,cols,(u,v,put)=>{
    const i=Math.round(rows*u),data=profile(path,u)
    const ny=Math.cos(tau*v),nz=Math.sin(tau*v)
    const r=Math.max(0.014,data[3]),w=Math.max(0.014,data[4]??data[3])
    curve.getPoint(u,center)
    p.copy(center).addScaledVector(frame.normals[i],ny*r).addScaledVector(frame.binormals[i],nz*w)
    put(...p,typeof colour==='function'?colour(u,v,p,ny,nz):colour)
  })
}

// Guard hairs sample the already sculpted surface and follow its grain.
// They share the base normal and draw with the same opaque joint material.
export function fur(surface,amount,length,width,flow=-1,seed=41,limit=1) {
  const {mesh,rows,cols}=surface
  const {position,normal,color}=mesh.geometry.attributes
  const source=mesh.userData.bind?new Uint32Array(amount):null
  const pos=[],norm=[],rgb=[],n=V(),p=V(),end=V(),side=V(),tangent=V(),c=new T.Color()
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const push=(q,v)=>{
    pos.push(q.x,q.y,q.z)
    norm.push(...n)
    rgb.push(c.r*v,c.g*v,c.b*v)
  }
  for(let i=0;i<amount;i++){
    const u=1+Math.floor(random()*(rows-2)*limit),j=Math.floor(random()*cols),index=u*cols+j
    if(source)source[i]=index
    n.fromBufferAttribute(normal,index).normalize()
    p.fromBufferAttribute(position,index)
    tangent.fromBufferAttribute(position,index+flow*cols).sub(p)
    const step=tangent.length()
    tangent.projectOnPlane(n).normalize()
    side.crossVectors(tangent,n).normalize()
    p.addScaledVector(side,(random()-0.5)*width*2.85).addScaledVector(tangent,(random()-0.5)*step*0.89)
    const l=length*(0.39+0.69*random()),w=width*(0.37+0.63*random())
    const light=0.71+0.52*random()
    c.fromBufferAttribute(color,index)
    end.copy(p).addScaledVector(tangent,l).addScaledVector(n,l*(0.073+0.21*random()))
      .addScaledVector(side,w*(random()-0.5)*1.57)
    p.addScaledVector(n,-0.063*w)
    push(p.addScaledVector(side,-w),light*0.74)
    push(p.addScaledVector(side,2*w),light*0.92)
    push(end,light*1.23)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  const hair=new T.Mesh(geo,material())
  if(source)hair.userData.bind=(p,i,ids,w)=>mesh.userData.bind(p,source[Math.floor(i/3)],ids,w)
  mesh.parent.add(hair)
}
