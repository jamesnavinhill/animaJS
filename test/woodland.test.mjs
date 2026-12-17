import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { buildWoodland } from '../tools/woodland.mjs'
import { makeWoodland, woodlandGaits } from '../src/woodland.js'
import { makeSurface } from '../src/frame.js'

const keys=['red-squirrel','hedgehog','brown-hare','wild-rabbit','leveret','rabbit-kit',
  'mountain-hare','domestic-rabbit','lop-rabbit']

const cache=new Map()
function makeModel(key,far=false){
  if(cache.has(key+far)) return cache.get(key+far)
  const built=buildWoodland(key,far),g=built.geometry,triangles=g.index.count/3
  const parts=[{part:'body',pivot:new Vector3(),triangles,copies:1}]
  assert.ok(g.attributes.position.array.every(Number.isFinite),key)
  assert.ok(g.attributes._bones.array.every(i=>i<34),key)
  assert.equal(g.attributes._blend.count,g.attributes.position.count)
  const result={...built,key,lod:far?1:0,parts,triangles}
  cache.set(key+far,result)
  return result
}

test('woodland builders return matching metre-scale near and far rigs within budget',()=>{
  for(const key of keys){
    const near=makeModel(key),far=makeModel(key,true)
    assert.ok(near.span>0&&near.fit>0&&near.foot<0,key)
    assert.equal(near.anchors.feet.length,4,key)
    assert.ok(near.anchors.nose.every(Number.isFinite),key)
    assert.ok(near.triangles>=20000&&near.triangles<=36000,`${key} near: ${near.triangles} triangles`)
    assert.ok(far.triangles<=2000,`${key} far: ${far.triangles} triangles`)
    assert.deepEqual(near.anchors,far.anchors,`${key} near/far anchors`)
    assert.equal(near.span,far.span,`${key} span`)
    assert.equal(near.fit,far.fit,`${key} fit`)
    assert.equal(near.foot,far.foot,`${key} foot`)
    assert.deepEqual(near.parts.map(p=>p.part),far.parts.map(p=>p.part),`${key} LOD parts`)
    for(let i=0;i<near.parts.length;i++) assert.ok(near.parts[i].pivot.distanceTo(far.parts[i].pivot)<1e-9,`${key}/${near.parts[i].part} pivot`)
    const points=new Vector3()
    const box=new Box3().setFromBufferAttribute(near.geometry.attributes.position)
    assert.ok(box.isEmpty()===false,key)
    points.subVectors(box.max,box.min)
    assert.ok(points.x>.12&&points.y>.08&&points.z>.03,`${key} dimensions ${points.toArray()}`)
  }
  assert.ok(makeModel('leveret').span<makeModel('brown-hare').span,'leveret is smaller than adult hare')
  assert.ok(makeModel('rabbit-kit').span<makeModel('wild-rabbit').span,'kit is smaller than adult rabbit')
  assert.ok(makeModel('mountain-hare').span<makeModel('brown-hare').span,'mountain hare keeps its smaller alpine scale')
})

test('woodland actions, stride controls and nose contact anchors work for the whole family',()=>{
  assert.deepEqual(woodlandGaits('hedgehog'),['walk','forage','idle','curl'])
  for(const key of keys.filter(key=>key!=='hedgehog'))
    assert.deepEqual(woodlandGaits(key),['bound','forage','alert','run','idle'],key)
  for(const key of keys){
    const model=makeModel(key),sample=makeWoodland({model,activity:'idle',phase:.37})
    const frame={seconds:.84,gait:key==='hedgehog'?'walk':'bound',lookDown:.38,lookYaw:.21}
    const full=sample({...frame,strideWeight:.72})
    const fullSkin=full.skin.map(matrix=>matrix.toArray())
    assert.equal(full.skin.length,34,key)
    assert.ok(full.skin.every(matrix=>matrix.elements.every(Number.isFinite)&&matrix.determinant()>0),key)
    const nose=new Vector3().fromArray(model.anchors.nose).applyMatrix4(full.skin[9])
    assert.ok(nose.toArray().every(Number.isFinite),key+' hunter contact anchor')
    const still=sample({...frame,strideWeight:0})
    const stillSkin=still.skin.map(matrix=>matrix.toArray())
    assert.ok(fullSkin.some((matrix,i)=>matrix.some((value,j)=>value!==stillSkin[i][j])),key+' strideWeight')
  }
  const curl=makeWoodland({model:makeModel('hedgehog'),activity:'curl',phase:.31})
  assert.ok(['curled','uncurling'].includes(curl({seconds:1.2}).state),'hedgehog curls and releases')
})

test('woodland sampler is deterministic and respects stopped, moving, sloped and inverted paths',()=>{
  const curved=makeSurface({height:(x,z,t)=>.009*Math.sin(13*x+t*.2)+.004*Math.cos(17*z-t*.3)})
  const inverted=makeSurface({up:new Vector3(0,-1,0),height:(x,z,t)=>.003*Math.sin(8*x+t*.1)})
  const moving=(t,out)=>out.set(.025*Math.sin(t*.38),.012*Math.sin(t*.24))
  const stopped=(_t,out)=>out.set(.014,-.006)
  for(const key of keys){
    const model=makeModel(key)
    for(const [ground,path] of [[curved,moving],[inverted,stopped]]){
      const sample=makeWoodland({model,ground,path,phase:.42})
      const a=sample({seconds:1.75}),snapshot=Object.fromEntries(Object.entries(a.skin).map(([name,m])=>[name,m.toArray()]))
      const b=sample({seconds:1.75})
      for(const [name,m] of Object.entries(b.skin)){
        assert.ok(m.elements.every(Number.isFinite),`${key}/${name} transform`)
        assert.deepEqual(m.toArray(),snapshot[name],`${key}/${name} timestamp determinism`)
        assert.ok(m.determinant()>0,`${key}/${name} transform orientation`)
      }
      assert.ok(a.position.toArray().every(Number.isFinite),key)
      assert.ok(a.up.toArray().every(Number.isFinite),key)
      assert.ok(a.skin.length===34,key)
      if(path===stopped) assert.ok(['sniffing','watching','listening'].includes(a.state),`${key} stopped state ${a.state}`)
    }
  }
})

test('bounding animals hold their paws through a wrap on a moving host path',()=>{
  const ground=makeSurface({up:new Vector3(0,-1,0)})
  for(const key of keys) {
    const speed=key==='hedgehog'?.077:key==='brown-hare'?.447:.29
    const path=(t,out)=>out.set(speed*t,.12*Math.sin(2*t))
    const sample=makeWoodland({model:makeModel(key),ground,path})
    const previous=Array.from({length:4},()=>new Vector3())
    const hold=[false,false,false,false]
    let contacts=0
    for(let i=0;i<560;i++){
      const pose=sample({seconds:i/160})
      for(const [j,paw] of pose.paws.entries()) {
        if(paw.planted) {
          if(hold[j]) assert.ok(previous[j].distanceTo(paw.position)<1e-6,key+' slid at '+i)
          assert.ok(Math.abs(paw.position.y)<1e-6,key)
          previous[j].copy(paw.position)
          contacts++
        }
        hold[j]=paw.planted
      }
    }
    assert.ok(contacts>347,key)
  }
})

test('the rabbit rolls over the same toe print and loads the ankle before a paired push-off',()=>{
  const model=makeModel('wild-rabbit')
  const row=model.anchors.legs[2].map(a=>new Vector3(...a))
  const sample=makeWoodland({model,activity:'bound'})
  const start=new Vector3()
  let shallow=180,released=0,loaded=0,slip=0
  for(let i=0;i<101;i++){
    const u=i/100,q=.716+.461*u
    const pose=sample({seconds:(q+.217+.0865)*.587+.411,stridePhase:q})
    const [knee,heel,pad]=row.slice(1,4).map((w,j)=>w.clone().applyMatrix4(pose.skin[27+j]))
    const angle=Math.atan2(heel.y-pad.y,pad.x-heel.x)*180/Math.PI
    if(i===0)start.copy(pose.paws[2].toe)
    slip=Math.max(slip,start.distanceTo(pose.paws[2].toe))
    if(i>0&&i<100)assert.ok(pose.paws[2].toeDown&&pose.paws[3].toeDown)
    if(i===38)loaded=knee.sub(heel).angleTo(pad.sub(heel))*180/Math.PI
    if(i===100)released=angle
    shallow=Math.min(shallow,angle)
  }
  assert.ok(slip<1e-7,'toe moved '+slip+' m')
  assert.ok(shallow>12&&shallow<23,'loaded foot '+shallow)
  assert.ok(loaded>51&&loaded<83,'ankle at 38% stance '+loaded)
  assert.ok(released>110&&released<135,'foot at toe-off '+released)
})

test('the hind chain does not invert at full reach or at the end of recovery',()=>{
  for(const key of keys.filter(k=>k!=='hedgehog')){
    const model=makeModel(key),height=-model.foot
    for(const activity of ['bound','run']){
      const sample=makeWoodland({model,activity}),rate=360
      const x=new Vector3(),v=new Vector3()
      for(const leg of [2,3]){
        const bind=new Vector3(...model.anchors.legs[leg][1])
        const last=new Vector3(),previous=new Vector3()
        for(let i=0;i<=rate*1.6;i++){
          const pose=sample({seconds:i/rate})
          x.copy(bind).applyMatrix4(pose.skin[19+4*leg])
          x.y+=pose.position.y
          v.subVectors(x,last).multiplyScalar(rate/height)
          if(i>1)assert.ok(v.distanceTo(previous)<13,key+' '+activity+' knee at '+i/rate)
          last.copy(x)
          previous.copy(v)
        }
      }
    }
  }
})
