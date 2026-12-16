import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { buildWoodland } from '../tools/woodland.mjs'
import { makeWoodland } from '../src/woodland.js'
import { makeSurface } from '../src/frame.js'

const keys=['red-squirrel','hedgehog','brown-hare','wild-rabbit']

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
    assert.ok(near.triangles<=40000,`${key} near: ${near.triangles} triangles`)
    assert.ok(far.triangles<=2000,`${key} far: ${far.triangles} triangles`)
    assert.deepEqual(near.parts.map(p=>p.part),far.parts.map(p=>p.part),`${key} LOD parts`)
    for(let i=0;i<near.parts.length;i++) assert.ok(near.parts[i].pivot.distanceTo(far.parts[i].pivot)<1e-9,`${key}/${near.parts[i].part} pivot`)
    const points=new Vector3()
    const box=new Box3().setFromBufferAttribute(near.geometry.attributes.position)
    assert.ok(box.isEmpty()===false,key)
    points.subVectors(box.max,box.min)
    assert.ok(points.x>.12&&points.y>.08&&points.z>.03,`${key} dimensions ${points.toArray()}`)
  }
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
