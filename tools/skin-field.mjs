import * as T from 'three'
import {ease} from './sculpt.mjs'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

await MeshoptSimplifier.ready

// Match the normal of the sliding muscle to its socket as it emerges
// from the rib cage. The angle to the body falls off below the elbow.
// This is baked into the ordinary normal attribute, never a shader pass.
export function blendSocketNormals(g,leg,at,width=19){
  const {position:p,normal:n}=g.attributes
  const unit=new T.Vector3(),base=new T.Vector3()
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(y<-.476*leg)continue
    const weight=ease(-leg*.476,-leg*.14,y)*ease(width,-1,at(x,y,z))
    if(weight<=.003)continue
    const r=width*(2.51/19)
    base.set(at(x+r,y,z)-at(x-r,y,z),at(x,y+r,z)-at(x,y-r,z),at(x,y,z+r)-at(x,y,z-r)).normalize()
    unit.fromBufferAttribute(n,i)
    if(base.dot(unit)>.005){
      unit.lerp(base,weight*.955).normalize()
      n.setXYZ(i,unit.x,unit.y,unit.z)
    }
  }
}

// Generate a continuous coat around bones in the rest pose. Coordinates in
// this authoring step are millimetres. Nothing is meshed during playback.
export function makeField(bindingScale=1) {
  const pieces=[]
  function ball(bone,[x,y,z],[rx,ry,rz],soft=9,tilt=0) {
    const cs=Math.cos(tilt),sn=Math.sin(tilt),r=Math.min(rx,ry,rz)
    const w=Math.abs(sn*ry)+Math.abs(cs*rx),h=Math.abs(sn*rx)+Math.abs(cs*ry)
    pieces.push({bone,soft,lo:[x-w,y-h,z-rz],hi:[x+w,y+h,z+rz],
      at(X,Y,Z) {
        const a=X-x,b=Y-y,u=(a*cs+b*sn)/rx,v=(b*cs-a*sn)/ry,t=(Z-z)/rz
        return (Math.sqrt(u*u+v*v+t*t)-1)*r
      }})
  }
  function link(bone,[x,y,z],[a,b,c],ra,rb,soft=8) {
    const dx=a-x,dy=b-y,dz=c-z,k=1/(dx*dx+dy*dy+dz*dz)
    pieces.push({bone,soft,lo:[Math.min(x-ra,a-rb),Math.min(y-ra,b-rb),Math.min(z-ra,c-rb)],
      hi:[Math.max(x+ra,a+rb),Math.max(y+ra,b+rb),Math.max(z+ra,c+rb)],
      at(X,Y,Z){
        const t=Math.max(0,Math.min(1,((X-x)*dx+(Y-y)*dy+(Z-z)*dz)*k))
        const u=X-x-t*dx,v=Y-y-t*dy,w=Z-z-t*dz
        return Math.sqrt(u*u+v*v+w*w)-ra-(rb-ra)*t
      }})
  }
  function mesh(step,target,paint=null) {
    const first=[],n=[]
    for(let i=0;i<3;i++){
      first[i]=Math.min(...pieces.map(p=>p.lo[i]))-31.71
      n[i]=Math.ceil((Math.max(...pieces.map(p=>p.hi[i]))+32-first[i])/step)
    }
    const [nx,ny,nz]=n,plane=nx*ny,total=plane*nz
    const [x0,y0,z0]=first
    const field=new Float32Array(total).fill(1000)
    // Restrict each distance evaluation to its rounded bounding box.
    for(const {at,lo,hi,soft} of pieces){
      const margin=soft+3*step
      const [x1,y1,z1]=lo.map((v,i)=>Math.max(0,Math.floor((v-margin-first[i])/step)))
      const [x2,y2,z2]=hi.map((v,i)=>Math.min(n[i],Math.ceil((v+margin-first[i])/step)))
      for(let z=z1;z<z2;z++)for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++){
        const i=x+y*nx+z*plane
        const a=field[i],b=at(x0+step*x,y0+step*y,z0+step*z)
        const h=Math.max(0,soft-Math.abs(a-b))
        field[i]=Math.min(a,b)-h*h/(4*soft)
      }
    }
    const cells=new Int32Array(total).fill(-1),delta=[1,nx,plane],pos=[],idx=[]
    const offsets=Array.from({length:8},(_,v)=>(v&1)+((v>>1)&1)*nx+((v>>2)&1)*plane)
    for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
      const i=x+y*nx+z*plane
      let mask=0
      for(let j=0;j<8;j++) if(field[i+offsets[j]]<0) mask|=1<<j
      if(!mask||mask===255)continue
      let px=0,py=0,pz=0,hits=0
      for(let u=0;u<8;u++)for(let axis=0;axis<3;axis++) {
        const d=1<<axis
        if(u&d) continue
        const v=u+d
        if(!(((mask>>u)^(mask>>v))&1))continue
        const a=field[i+offsets[u]],b=field[i+offsets[v]],w=a/(a-b)
        px+=(u&1)+(axis===0?w:0)
        py+=((u>>1)&1)+(axis===1?w:0)
        pz+=((u>>2)&1)+(axis===2?w:0)
        hits++
      }
      const q=cells[i]=pos.length/3
      pos.push(x0+(x+px/hits)*step,y0+(y+py/hits)*step,z0+(z+pz/hits)*step)
      for(let k=0;k<3;k++){
        if((field[i]<0)===(field[i+delta[k]]<0))continue
        const da=delta[(k+1)%3],db=delta[(k+2)%3]
        const a=cells[i-da],b=cells[i-da-db],c=cells[i-db]
        if(Math.min(a,b,c)<0)throw Error('Open coat surface')
        if(field[i]<0)idx.push(q,a,b,q,b,c)
        else idx.push(q,c,b,q,b,a)
      }
    }
    const xyz=new Float32Array(pos),relax=new Float32Array(pos.length),count=new Uint16Array(pos.length/3)
    const smooth=(i,j)=>{
      count[i]++
      for(let c=0;c<3;c++)relax[i*3+c]+=xyz[j*3+c]-xyz[i*3+c]
    }
    for(const gain of [0.48,-0.43,0.42,-0.28,0.39]){
      relax.fill(0);count.fill(0)
      for(let i=0;i<idx.length;i+=6) {
        const a=idx[i],b=idx[i+1],c=idx[i+2],d=idx[i+5]
        smooth(a,b);smooth(b,c);smooth(c,d);smooth(d,a)
      }
      for(let i=0;i<xyz.length;i++) xyz[i]+=gain*relax[i]/count[Math.floor(i/3)]
    }
    const source=new Uint32Array(idx)
    // On patterned coats the outline alone cannot protect a spot, stripe
    // or eye mask. Include the broad colour fields in the simplifier's
    // error metric. Fine grain is painted after decimation.
    let colors
    if(paint) {
      const base=new T.BufferGeometry()
      base.setAttribute('position',new T.BufferAttribute(xyz,3))
      base.setIndex(new T.BufferAttribute(source,1))
      base.computeVertexNormals()
      paint(base)
      colors=base.attributes.color.array
      base.dispose()
    }
    const bound=Math.min(source.length,target*3)
    const [faces]=colors?
      MeshoptSimplifier.simplifyWithAttributes(source,xyz,3,colors,3,[.045,.061,.041],null,bound,.15):
      MeshoptSimplifier.simplify(source,xyz,3,bound,.15)
    const remap=new Map(),vertices=[],indices=[]
    for(const v of faces) {
      if(!remap.has(v)){
        remap.set(v,vertices.length/3)
        vertices.push(xyz[3*v],xyz[3*v+1],xyz[3*v+2])
      }
      indices.push(remap.get(v))
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const bones=[],weights=[]
    for(let i=0;i<vertices.length;i+=3) {
      const x=vertices[i],y=vertices[i+1],z=vertices[i+2],hits=new Map()
      for(const p of pieces) {
        const d=p.at(x,y,z),range=(y< -93*bindingScale?12:23)*bindingScale
        if(d>range) continue
        const w=Math.exp(-d/(range*0.247))
        hits.set(p.bone,Math.max(hits.get(p.bone)??0,w))
      }
      const ordered=Array.from(hits).sort((a,b)=>b[1]-a[1]).slice(0,4)
      if(!ordered.length)throw Error('Missing bind weights')
      const sum=ordered.reduce((t,p)=>t+p[1],0)
      let totalWeight=0
      for(let k=0;k<4;k++){
        bones.push(ordered[k]?.[0]??0)
        const weight=ordered[k]?Math.round(ordered[k][1]*255/sum):0
        totalWeight+=weight;weights.push(weight)
      }
      weights[weights.length-4]+=255-totalWeight
    }
    g.setAttribute('_bones',new T.Uint8BufferAttribute(bones,4))
    g.setAttribute('_blend',new T.Uint8BufferAttribute(weights,4,true))
    return g
  }
  // A bounded analytic surface can join the same continuous skin as
  // the muscle volumes. It also participates in the bind-weight query.
  function volume(bone,lo,hi,soft,at){pieces.push({bone,lo,hi,soft,at})}
  // Evaluate the analytic skin at a few authoring-time samples, without
  // allocating a second voxel grid for nearby overlapping surfaces.
  function distance(x,y,z) {
    let v=1000
    for(const piece of pieces){
      const {lo,hi,soft}=piece
      if(x<lo[0]-31||y<lo[1]-31||z<lo[2]-31||x>hi[0]+31||y>hi[1]+31||z>hi[2]+31)continue
      const d=piece.at(x,y,z)
      const k=Math.max(0,soft-Math.abs(v-d))
      v=Math.min(v,d)-k*k/(4*soft)
    }
    return v
  }
  return {ball,link,volume,mesh,distance}
}

// Smooth only the moving transition into the torso. Filtering a
// probability vector per bone before selecting the four contributors
// keeps the inner thigh continuous where the two legs nearly meet.
export function relaxWeights(g,size,falloff,iterations=3) {
  const {position:p,_bones:id,_blend:b}=g.attributes
  const count=p.count,blend=new Float32Array(count),degree=new Uint32Array(count)
  let a=new Float32Array(count*size),next=new Float32Array(count*size)
  for(let i=0;i<count;i++){
    blend[i]=falloff(p.getX(i),p.getY(i),p.getZ(i))
    for(let j=0;j<4;j++)a[i*size+id.array[4*i+j]]+=b.array[4*i+j]
  }
  const index=g.index.array
  for(const i of index)degree[i]+=2
  for(let pass=0;pass<iterations;pass++){
    next.fill(0)
    for(let t=0;t<index.length;t+=3){
      const i=index[t]*size,j=index[t+1]*size,k=index[t+2]*size
      for(let m=0;m<size;m++){
        const x=a[i+m],y=a[j+m],z=a[k+m]
        next[i+m]+=y+z
        next[j+m]+=x+z
        next[k+m]+=x+y
      }
    }
    for(let i=0;i<count;i++){
      const u=blend[i],w=degree[i]?u/degree[i]:0
      for(let j=i*size;j<i*size+size;j++)next[j]=a[j]*(1-u)+next[j]*w
    }
    const tmp=a;a=next;next=tmp
  }
  const top=new Uint16Array(4)
  for(let i=0;i<count;i++)if(blend[i]>0) {
    const start=i*size
    let used=0
    for(let j=0;j<size;j++){
      const w=a[start+j]
      if(w<.31)continue
      let k=used
      while(k&&w>a[start+top[k-1]])k--
      if(k>=4)continue
      for(let h=Math.min(3,used);h>k;h--)top[h]=top[h-1]
      top[k]=j
      used=Math.min(4,used+1)
    }
    let sum=0,total=0
    for(let j=0;j<used;j++)sum+=a[start+top[j]]
    for(let j=0;j<4;j++){
      const weight=j<used?Math.round(a[start+top[j]]*255/sum):0
      id.array[i*4+j]=j<used?top[j]:0
      b.array[i*4+j]=weight
      total+=weight
    }
    b.array[i*4]+=255-total
  }
}

// Pack all the little surfaces (lids, whiskers, nose, ears and tail) into
// one weighted geometry. Keep skin data as two compact glTF custom attributes.
export function weightedGeometry(root,scale) {
  const pos=[],rgb=[],normals=[],bones=[],weights=[],indices=[]
  const matrix=new T.Matrix3(),p=new T.Vector3(),n=p.clone(),c=new T.Color()
  root.updateMatrixWorld(true)
  root.traverse(o=>{
    if(!o.isMesh)return
    const {geometry:g,material:m}=o, a=g.attributes, start=pos.length/3
    if(!a.normal)g.computeVertexNormals()
    const color=m.color
    matrix.getNormalMatrix(o.matrixWorld)
    const flip=o.matrixWorld.determinant()<0
    for(let i=0;i<a.position.count;i++) {
      p.fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld)
      n.fromBufferAttribute(a.normal,i).applyMatrix3(matrix).normalize()
      if(n.lengthSq()<0.5)n.set(0,1,0)
      c.copy(color)
      if(a.color)c.multiply(tint.fromBufferAttribute(a.color,i))
      if(!Number.isFinite(p.x+p.y+p.z+n.x+n.y+n.z+c.r+c.g+c.b))
        throw new RangeError('Invalid vertex on '+(o.name||o.parent.name||'skinned mesh')+' at '+i)
      for(const channel of c)rgb.push(Math.round(65535*Math.max(0,Math.min(1,channel))))
      pos.push(p.x*scale,p.y*scale,p.z*scale)
      normals.push(...n)
      if(a._bones) for(let j=0;j<4;j++) {
        bones.push(a._bones.array[i*4+j]);weights.push(a._blend.array[i*4+j])
      }
      else if(o.userData.bind) o.userData.bind(p,i,bones,weights)
      else {
        const id=o.userData.bone??o.parent.userData.bone
        if(id===undefined)throw Error('Unbound detail mesh')
        bones.push(id,0,0,0);weights.push(255,0,0,0)
      }
    }
    const at=i=>start+(g.index?g.index.getX(i):i)
    for(let i=0;i<(g.index?.count??a.position.count);i+=3)
      indices.push(at(i),at(flip?i+2:i+1),at(flip?i+1:i+2))
  })
  const g=new T.BufferGeometry()
  if(bones.length!==4*pos.length/3||weights.length!==bones.length)throw Error('Missing skin influences')
  for(let i=0;i<bones.length;i+=4) {
    let mass=0
    for(let k=i;k<i+4;k++) {
      if(!Number.isInteger(bones[k])||bones[k]<0||bones[k]>255||
         !Number.isInteger(weights[k])||weights[k]<0||weights[k]>255) throw Error('Invalid skin byte at '+k)
      mass+=weights[k]
    }
    if(mass!==255)throw Error('Unnormalized skin at '+i/4)
  }
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Uint16BufferAttribute(rgb,3,true))
  g.setAttribute('_bones',new T.Uint8BufferAttribute(bones,4))
  g.setAttribute('_blend',new T.Uint8BufferAttribute(weights,4,true))
  return g
}
const tint=new T.Color()
