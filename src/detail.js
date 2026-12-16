import {BufferAttribute,BufferGeometry,Vector3} from 'three'
import {animalSpecies} from './animals.js'

// Optional authoring pass at load time. No shaders, textures or additional
// draws. A single shared copy is kept only for the models the host requests.
const {sin,sqrt,max,min}=Math
function seedOf(text) {
  let h=31623
  for(const c of text) h=(Math.imul(h,97)+c.charCodeAt(0))>>>0
  return ()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296}
}

function fibers(part,model,amount) {
  const {geo}=part,a=geo.attributes
  if(!a.position||!a.normal||!a.color||a.color.itemSize!==3||a.uv||part.mat.transparent) return part
  const p=a.position,n=a.normal,c=a.color,skinned=!!a.skinWeight
  const bird=model.kind==='bird',bat=model.key==='common-pipistrelle'
  const hedgehog=model.key==='hedgehog'
  const size=bird?animalSpecies[model.key].length:model.span
  const facial=part.part==='head'
  const count=p.count,nt=part.triangles
  const A=new Vector3(),B=new Vector3(),C=new Vector3(),N=new Vector3(),D=new Vector3()
  const across=new Vector3(),tip=new Vector3(),tint=new Vector3()
  const random=seedOf(model.key+'/'+part.part)
  const area=new Float64Array(nt)
  const at=i=>geo.index?geo.index.getX(i):i
  let total=0
  for(let i=0;i<nt;i++) {
    const u=at(i*3),v=at(i*3+1),w=at(i*3+2)
    A.fromBufferAttribute(p,u)
    B.fromBufferAttribute(p,v)
    C.fromBufferAttribute(p,w)
    const bone=a.skinIndex?.getX(u)
    const face=facial||skinned&&bone===4
    const front=(A.x+B.x+C.x)/3
    // Keep eyes, hard bills, whiskers, webbing, soles and spine tips clear.
    const soft=(!bat||bone===0)&&(!skinned||bone<5||bone>=10&&bone<18&&!hedgehog||
      bone>=18&&(bone-18)%4<2)&&(!bird||!face||front<size*0.069)&&
      (!face||!skinned||front<(model.anchors.head?.[0]??0)+size*0.048)&&
      (!hedgehog||bone===4)&&c.getY(u)>0.0014&&c.getY(u)<0.978
    if(soft) total+=B.sub(A).cross(C.sub(A)).length()
    area[i]=total
  }
  if(!(total>0))return part
  const mass=count+3*amount
  function grow(source,ArrayType=Float32Array) {
    const dst=new BufferAttribute(new ArrayType(mass*source.itemSize),source.itemSize)
    if(!source.normalized&&!source.isInterleavedBufferAttribute)dst.array.set(source.array)
    else for(let i=0;i<count;i++) for(let j=0;j<source.itemSize;j++)
      dst.setComponent(i,j,source.getComponent(i,j))
    return dst
  }
  const position=grow(p),normal=grow(n),color=grow(c)
  const ids=skinned?grow(a.skinIndex,Uint16Array):null
  const blend=skinned?grow(a.skinWeight):null
  const index=new (mass>65535?Uint32Array:Uint16Array)(3*(nt+amount))
  if(geo.index)index.set(geo.index.array)
  else for(let i=0;i<nt*3;i++)index[i]=i
  let tr=0
  const channels=new Float32Array(model.anchors.skin??0)
  const used=new Uint16Array(12),top=new Uint16Array(4)
  // The GLB parser has already converted skin weights to linear floats.
  // Scratch storage is shared by every triangle in this one-time pass.
  function weight(first,u,v,w,l,m,h) {
    let count=0
    const joints=a.skinIndex.array,weights=a.skinWeight.array
    for(let i=0;i<3;i++) {
      const row=4*(i===0?u:i===1?v:w),share=i===0?l:i===1?m:h
      for(let j=row;j<row+4;j++) {
        const id=joints[j],x=weights[j]*share
        if(!x)continue
        if(!channels[id])used[count++]=id
        channels[id]+=x
      }
    }
    let size=0
    for(let i=0;i<count;i++) {
      const id=used[i]
      let k=size
      while(k&&channels[top[k-1]]<channels[id]) {
        if(k<4)top[k]=top[k-1]
        k--
      }
      if(k<4)top[k]=id
      if(size<4)size++
    }
    let sum=0
    for(let j=0;j<size;j++)sum+=channels[top[j]]
    for(let j=0;j<size;j++) {
      const value=channels[top[j]]/sum
      for(let k=first*4+j;k<(first+3)*4;k+=4) {
        ids.array[k]=top[j]
        blend.array[k]=value
      }
    }
    for(let i=0;i<count;i++)channels[used[i]]=0
  }
  for(let i=0;i<amount;i++) {
    const f=(i+random())/amount*total
    while(tr+1<area.length&&area[tr]<=f) tr++
    const u=at(tr*3),v=at(tr*3+1),w=at(tr*3+2)
    const t=sqrt(random()),s=random(),l=1-t,m=t*(1-s),h=t*s
    function interpolate(out,attr) {
      out.fromBufferAttribute(attr,u).multiplyScalar(l)
      out.addScaledVector(B.fromBufferAttribute(attr,v),m)
      out.addScaledVector(C.fromBufferAttribute(attr,w),h)
    }
    interpolate(A,p);interpolate(N,n);interpolate(tint,c)
    N.normalize()
    if(N.lengthSq()<0.5)N.set(0,1,0)
    const primary=a.skinIndex?.getX(u)
    const small=facial||skinned&&primary===4
    const tuft=skinned&&primary>=10&&primary<18
    const length=size*(bird?0.014:bat?0.0045:tuft?0.017:0.011)*(small?0.42:1)*(0.42+random()*0.927)
    const breadth=length*(bird?0.178:0.098)*(0.71+0.38*random())
    const bend=0.11*sin(A.x*56/size+A.y*40/size)+0.13*(random()-0.5)
    D.set(-1,-0.23+0.158*N.y,bend).projectOnPlane(N)
    if(D.lengthSq()<1e-5) D.set(0,-1,bend).projectOnPlane(N)
    D.normalize()
    across.crossVectors(N,D).normalize()
    D.addScaledVector(across,bend)
    tip.copy(A).addScaledVector(D,length).addScaledVector(N,length*(bird?0.17:0.29+0.18*random()))
    const gain=(bird?0.74:0.59)+(bird?0.72:0.93)*random()
    if(bird) tint.addScalar(0.0027*random())
    const first=count+3*i
    if(skinned)weight(first,u,v,w,l,m,h)
    for(let j=0;j<3;j++){
      const k=first+j
      const light=gain*(j===2?1.26:j===1?0.78:0.94)
      if(j===2) C.copy(tip)
      else C.copy(A).addScaledVector(across,j?breadth:-breadth).addScaledVector(N,-length*0.036)
      position.setXYZ(k,C.x,C.y,C.z)
      B.copy(N).addScaledVector(across,j===2?0:j===1?-0.17:0.17).normalize()
      normal.setXYZ(k,B.x,B.y,B.z)
      color.setXYZ(k,min(1,tint.x*light),min(1,tint.y*light),min(1,tint.z*light))
    }
    const offset=3*(nt+i)
    // Root to tip winding must agree with the surface for double-sided
    // materials, whose backfaces flip the lighting normal.
    index[offset]=first;index[offset+1]=first+2;index[offset+2]=first+1
  }
  const g=new BufferGeometry()
  g.setAttribute('position',position).setAttribute('normal',normal).setAttribute('color',color)
  if(skinned)g.setAttribute('skinIndex',ids).setAttribute('skinWeight',blend)
  g.setIndex(new BufferAttribute(index,1))
  return {...part,geo:g,triangles:part.triangles+amount}
}

export function addCloseDetail(model,{density=1}={}) {
  if(!model?.parts||!(density>0&&density<=2)) throw new TypeError('Expected an animal model and density in (0, 2]')
  if(model.close||model.lod===1||!['bird','mammal'].includes(model.kind)) return model
  const budget=model.kind==='bird'?{body:3740,head:1460,mantle:2190,neck:1180}:
    model.key==='hedgehog'?{body:1648}:model.key==='common-pipistrelle'?{body:1372}:
    model.anchors.skin?{body:11540}:{body:4760,head:2136,tail:model.key==='edible-dormouse'?2420:346}
  const parts=model.parts.map(part=>Object.hasOwn(budget,part.part)?
    fibers(part,model,max(1,Math.floor(budget[part.part]*density))):part)
  if(parts.some((p,i)=>p!==model.parts[i])) {
    model.close={...model,parts,distant:undefined}
    model.radius=max(model.radius,model.span*0.863)
  }
  return model
}
