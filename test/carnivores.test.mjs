import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {BufferAttribute,DataTexture,LinearMipmapLinearFilter,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {disposeInsectLibrary,insectLibrary} from '../src/catalog.js'
import {animalSpecies} from '../src/animals.js'
import {addCloseDetail} from '../src/detail.js'
import {makeSurface,offset} from '../src/frame.js'
import {carnivoreGaits,makeCarnivore} from '../src/carnivores.js'

async function read(name){
  const buf=await readFile(new URL('../assets/animals-'+name+'.glb',import.meta.url))
  return new GLTFLoader().parseAsync(new Uint8Array(buf).buffer,'')
}
const models=new Map()
for(const pack of ['companions','carnivores','predators','cats']) {
  for(const [key,model] of insectLibrary(await read(pack),await read(pack+'-far')))models.set(key,model)
}
const flat=makeSurface(),slope=makeSurface({up:new Vector3(0,-1,0),radius:21,
  origin:new Vector3(0,-21,0),height:(x,z)=>.054*x-.039*z+.027*Math.sin(1.73*x+z*1.14)})

test('a moving shoulder cannot pull a sheet of belly skin to the lower foreleg',()=>{
  assert.equal(models.size,19)
  assert.deepEqual([...models.keys()].sort(),Object.keys(animalSpecies).filter(k=>animalSpecies[k].motion==='stride').sort())
  for(const model of models.values())for(const lod of [model,model.distant]){
    const {key,anchors,parts}=lod
    assert.equal(anchors.skin,38)
    assert.equal(parts.length,1)
    const {skinIndex:j,skinWeight:w}=parts[0].geo.attributes
    const sliding=new Set()
    for(let i=0;i<j.count;i++){
      let torso=0,distal=0
      for(let k=0;k<4;k++){
        const id=j.getComponent(i,k),weight=w.getComponent(i,k)
        if(id<=2)torso+=weight
        if(id>=18&&id<34&&(id-18)%4>0)distal+=weight
        if(id>=34&&weight>.22)sliding.add(id)
      }
      assert.ok(torso<.04||distal<.04,key+' skin bridge')
    }
    assert.equal(sliding.size,4,key+' missing muscle')
  }
})

test('pads and toe tips hold the terrain on bends, with four beats in walk and a suspension in gallop',()=>{
  for(const model of models.values())for(const ground of [flat,slope]){
    for(const gait of ['walk','trot','run']){
      const id=model.key+' '+gait,H=-model.foot
      const sample=makeCarnivore({model,ground,activity:gait,phase:.32})
      const prev=Array.from({length:4},()=>({planted:false,pad:new Vector3(),toe:new Vector3(),n:0}))
      let air=0,alone=0
      for(let i=0;i<=300;i++){
        const pose=sample({seconds:i/144})
        let support=0
        for(let l=0;l<4;l++){
          const {position,up,toe,planted}=pose.paws[l],last=prev[l]
          if(planted){
            support++
            assert.ok(Math.abs(up.length()-1)<1e-6)
            if(last.planted){
              assert.ok(position.distanceTo(last.pad)<H*1e-6,id+' moving pad')
              assert.ok(toe.distanceTo(last.toe)<H*1e-6,id+' moving toe')
            }else last.n++
          }
          if(ground===flat)assert.ok(toe.y>=-H*.006,id+' buried toe')
          if(i)assert.ok(position.distanceTo(last.pad)<.241*H,id+' pad jump')
          last.planted=planted
          last.pad.copy(position);last.toe.copy(toe)
        }
        if(!support)air++
        if(support===1)alone++
      }
      assert.ok(prev.every(row=>row.n>=1),id+' unused limb')
      if(gait==='walk')assert.equal(air+alone,0,id)
      if(gait==='run')assert.ok(air>0,id+' missing suspension')
    }
  }
})

test('grooming cats keep the elbow below the shoulder as the muzzle follows the wrist',()=>{
  let checked=0
  for(const [key,model] of models) {
    if(!key.endsWith('kitten')&&!key.endsWith('cat')&&key!=='lynx')continue
    checked++
    const sample=makeCarnivore({model,activity:'groom'})
    const ref=model.anchors.legs[1].map(p=>new Vector3().fromArray(p))
    const [arm,elbow,wrist,pad]=ref.map(p=>p.clone())
    const prev=new Vector3(),nose=new Vector3(),H=-model.foot
    let close=Infinity,far=0
    for(let i=0;i<270;i++) {
      const pose=sample({seconds:i/120})
      assert.deepEqual(pose.paws.map(p=>p.planted),[true,false,true,true])
      if(i)prev.copy(elbow)
      const joints=[arm,elbow,wrist,pad]
      for(const [j,p] of joints.entries()) {
        p.copy(ref[j]).applyMatrix4(pose.skin[22+j])
        if(j)assert.ok(Math.abs(joints[j-1].distanceTo(p)-ref[j-1].distanceTo(ref[j]))<1e-6,key)
      }
      assert.ok(arm.y-elbow.y>H*.27&&wrist.x-elbow.x>H*.14&&wrist.y>pad.y,key)
      if(i)assert.ok(prev.distanceTo(elbow)<.012*H,key+' elbow snap')
      const d=nose.fromArray(model.anchors.nose).applyMatrix4(pose.skin[4]).distanceTo(wrist)/H
      close=Math.min(close,d)
      far=Math.max(far,d)
    }
    assert.ok(close<.21&&far>close+.064,key+' muzzle travel')
  }
  assert.equal(checked,10)
})

test('the leg chain stays connected, resists knee snaps and is independent of playback rate',()=>{
  const joint=new Vector3(),other=new Vector3(),timeSteps=360
  for(const model of models.values()){
    const H=-model.foot,sample=makeCarnivore({model})
    for(const gait of carnivoreGaits(model.key)){
      const message=model.key+' '+gait
      const last=Array.from({length:16},()=>new Vector3())
      const speed=last.map(()=>new Vector3())
      const delta=new Vector3()
      const pose=sample({seconds:.326,gait}),expected=pose.skin.flatMap(m=>m.toArray())
      const stop=gait==='jump'?1.91:gait==='rear'?1.63:1.45
      const hz=['walk','trot','run','jump'].includes(gait)?timeSteps:60
      for(let i=0;i<hz*stop;i++){
        const p=sample({seconds:i/hz,gait})
        for(const [leg,row] of model.anchors.legs.entries())for(let j=0;j<4;j++){
          const k=4*leg+j,b=18+k
          joint.fromArray(row[j]).applyMatrix4(p.skin[b])
          if(j){
            other.fromArray(row[j]).applyMatrix4(p.skin[b-1])
            assert.ok(joint.distanceTo(other)<H*.00002,message+' open joint '+b)
          }
          joint.y+=p.position.y
          if(i&&hz===timeSteps){
            delta.subVectors(joint,last[k]).multiplyScalar(hz/H)
            if(i>1)assert.ok(delta.distanceTo(speed[k])<(gait==='jump'?15:9),message+' snap '+b+' at '+i)
            speed[k].copy(delta)
          }
          last[k].copy(joint)
        }
      }
      assert.deepEqual(sample({seconds:.326,gait}).skin.flatMap(m=>m.toArray()),expected)
    }
  }
})

// Test deformed skin, including the innermost contact vertices. Reading
// pad targets alone would miss the original buried toes on the kitten.
test('sitting soles and folded hocks remain visible in the actual mesh',()=>{
  const v=new Vector3(),world=new Vector3()
  for(const model of models.values())for(const lod of [model,model.distant]){
    const H=-lod.foot,{position:p,skinIndex:j,skinWeight:w}=lod.parts[0].geo.attributes
    const sample=makeCarnivore({model:lod,activity:'sit'})
    for(const t of [.09,.65,1.42]){
      const pose=sample({seconds:t}),soles=[Infinity,Infinity,Infinity,Infinity]
      let low=Infinity
      for(let i=0;i<p.count;i++){
        let h=pose.position.y
        for(let k=0;k<4;k++){
          const weight=w.getComponent(i,k)
          if(weight<=0)continue
          v.fromBufferAttribute(p,i).applyMatrix4(pose.skin[j.getComponent(i,k)])
          h+=weight*v.y
        }
        low=Math.min(low,h/H)
        const leg=(j.getX(i)-21)/4
        if(Number.isInteger(leg)&&leg>=0&&leg<4)soles[leg]=Math.min(soles[leg],h/H)
      }
      for(const foot of pose.paws)assert.ok(foot.planted)
      assert.ok(low>-.041,lod.key+' floor '+low)
      assert.ok(soles.every(y=>y>-.019&&y<.036),lod.key+' soles '+soles)
      const row=lod.anchors.legs[3]
      v.fromArray(row[2]).applyMatrix4(pose.skin[32])
      offset(world,pose,v.x,v.y,v.z)
      assert.ok(world.y>.025*H,lod.key+' hock')
    }
  }
})

test('a calibrated walk rolls the pelvis without an exaggerated hip hike or collapsed stifle',()=>{
  const model=models.get('domestic-cat')
  const sample=makeCarnivore({model,activity:'walk',path:(t,out)=>out.set(.416*t/.589,0)})
  const {hips,legs}=model.anchors
  const heights=[],angles=[],roll=[]
  const a=new Vector3(),b=new Vector3(),c=new Vector3()
  for(let i=0;i<320;i++){
    const pose=sample({seconds:i/320*.589,stridePhase:i/320,strideSeconds:.589,heading:0})
    const {skin}=pose
    heights.push(a.fromArray(hips).applyMatrix4(skin[0]).y+pose.position.y)
    roll.push(-Math.asin(skin[0].elements[9])*180/Math.PI)
    a.fromArray(legs[2][0]).applyMatrix4(skin[26])
    b.fromArray(legs[2][1]).applyMatrix4(skin[27])
    c.fromArray(legs[2][2]).applyMatrix4(skin[28])
    angles.push(a.sub(b).angleTo(c.sub(b))*180/Math.PI)
  }
  const span=a=>Math.max(...a)-Math.min(...a)
  assert.ok(span(heights)>.010&&span(heights)<.019,'pelvic excursion '+span(heights))
  assert.ok(span(roll)>8&&span(roll)<14)
  assert.ok(Math.min(...angles)>100&&Math.min(...angles)<110,'minimum stifle angle '+Math.min(...angles))
  assert.ok(Math.max(...angles)>134&&Math.max(...angles)<146,'maximum stifle angle '+Math.max(...angles))
})

test('an authored coat survives grooming, follows strands and is released once',()=>{
  const base=models.get('domestic-cat'),part=base.parts[0]
  const geo=part.geo.clone(),mat=part.mat.clone()
  const uv=new BufferAttribute(new Float32Array(2*geo.attributes.position.count),2)
  const p=geo.attributes.position
  for(let i=0;i<uv.count;i++)uv.setXY(i,.48+.41*p.getX(i),.52+.39*p.getY(i))
  geo.setAttribute('uv',uv)
  const texture=new DataTexture(new Uint8Array([128,77,51,255]),1,1)
  mat.map=texture
  const model={...base,distant:undefined,parts:[{...part,geo,mat}]}
  addCloseDetail(model,{density:.15})
  assert.equal(model.close.parts.length,1)
  const close=model.close.parts[0]
  const a=close.geo.attributes
  assert.equal(close.mat.map,texture)
  assert.equal(close.mat.normalMap.channel,2)
  assert.equal(close.mat.roughnessMap.channel,1)
  assert.equal(a.uv2.count,a.position.count)
  assert.equal(a.uv.count,a.position.count)
  assert.ok(a.uv2.array.every(Number.isFinite))
  assert.deepEqual(a.uv.array.subarray(0,uv.count*2),uv.array)
  const last=close.geo.index.array.length
  for(let j=last-90;j<last;j+=3){
    const [i,k,l]=close.geo.index.array.subarray(j,j+3)
    assert.equal(a.uv.getX(i),a.uv.getX(k))
    assert.equal(a.uv.getY(i),a.uv.getY(l))
    assert.ok(a.uv.getX(i)>.1&&a.uv.getY(i)>.1)
  }
  assert.equal(geo.hasAttribute('uv2'),false)
  let maps=0,tiles=0
  texture.addEventListener('dispose',()=>maps++)
  close.mat.normalMap.addEventListener('dispose',()=>tiles++)
  disposeInsectLibrary(new Map([[base.key,model]]))
  assert.equal(maps,1)
  assert.equal(tiles,1)
})

test('close-only coat tiles share ownership, mipmaps and one draw across breeds',()=>{
  const a=models.get('shepherd-dog'),b=models.get('domestic-cat')
  assert.throws(()=>addCloseDetail(a,{normalStrength:Infinity}),RangeError)
  assert.throws(()=>addCloseDetail(b,{tileSize:0}),RangeError)
  const owners=[]
  for(const model of [a,b]){
    assert.equal(addCloseDetail(model.distant).close,undefined)
    assert.equal(model.close,undefined)
    assert.equal(model.parts[0].mat.map,null)
    addCloseDetail(model,{normalStrength:.4})
    assert.equal(model.close.parts.length,1)
    const {mat,geo}=model.close.parts[0]
    owners.push(mat)
    assert.ok(geo.attributes.uv.array.every(Number.isFinite))
    assert.equal(geo.attributes.position.count,geo.attributes.uv1.count)
    assert.equal(mat.normalScale.x,.4)
    assert.equal(mat.roughnessMap.channel,1)
    assert.equal(mat.normalMap.minFilter,LinearMipmapLinearFilter)
    assert.equal(mat.map.generateMipmaps,true)
    assert.equal(mat.map.image.width,256)
    assert.equal(model.distant.parts[0].geo.attributes.uv,undefined)
    assert.equal(model.parts[0].geo.attributes.uv,undefined)
  }
  let released=0
  for(const kind of ['map','normalMap','roughnessMap']){
    assert.equal(owners[0][kind],owners[1][kind])
    owners[0][kind].addEventListener('dispose',()=>released++)
  }
  disposeInsectLibrary(new Map([[a.key,a]]))
  assert.equal(released,0)
  disposeInsectLibrary(models)
  assert.equal(released,3)
})
