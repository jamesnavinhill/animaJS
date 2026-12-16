import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { buildFreshwater } from '../tools/freshwater.mjs'
import { makeFreshwater } from '../src/freshwater.js'
import { makeSurface } from '../src/frame.js'

const keys=['roach','stickleback']

function checkModel(key,far=false){
  const model=buildFreshwater(key,far),geo=model.geometry
  const triangles=geo.index.count/3,pos=geo.attributes.position,ids=geo.attributes._bones,weights=geo.attributes._blend
  assert.ok(ids&&weights&&ids.count===pos.count&&weights.count===pos.count,key+' skin attributes')
  for(let i=0;i<pos.count;i++){
    assert.ok(Number.isFinite(pos.getX(i)+pos.getY(i)+pos.getZ(i)),key+' vertex')
    let total=0
    for(let j=0;j<4;j++){
      assert.ok(ids.getComponent(i,j)<model.anchors.skin,key+' bone index')
      total+=weights.getComponent(i,j)
    }
    assert.ok(Math.abs(total-1)<.001,key+' normalized weights '+total)
  }
  return {...model,key,triangles}
}

test('freshwater models have skinned near/far geometry and remain inside triangle budgets',()=>{
  for(const key of keys){
    const near=checkModel(key),far=checkModel(key,true)
    assert.ok(near.span>0&&near.fit>0&&near.foot<0,key)
    assert.ok(near.anchors.skin>=8,key)
    assert.ok(near.triangles>=12000&&near.triangles<=30000,`${key} near ${near.triangles}`)
    assert.ok(far.triangles>=500&&far.triangles<=2000,`${key} far ${far.triangles}`)
    assert.equal(near.anchors.skin,far.anchors.skin,key+' LOD bone count')
    assert.deepEqual(near.anchors,far.anchors,key+' LOD anchors')
    assert.equal(near.anchors.eyes.length,2,key+' paired eye anchors')
    if(key==='stickleback'){
      assert.equal(near.anchors.dorsalRoots.length,3,key+' dorsal spine roots')
      assert.equal(near.anchors.dorsalSpines.length,3,key+' dorsal spine tips')
      for(let i=0;i<3;i++) assert.ok(near.anchors.dorsalSpines[i][1]>near.anchors.dorsalRoots[i][1],key+' rooted spine')
    }
    assert.ok(near.geometry.boundingBox.max.x>near.geometry.boundingBox.min.x,key+' longitudinal bounds')
  }
})

test('freshwater sampler supports water, ground fallback, default surface and stationary paths',()=>{
  const ground=makeSurface({origin:new Vector3(0,1.25,0),height:(x,z,t)=>.006*Math.sin(x*8+t*.2)+.004*Math.cos(z*11)})
  const water=makeSurface({origin:new Vector3(0,0,0),height:(x,z,t)=>.002*Math.sin(x*6+t*.1)})
  const stopped=(_t,out)=>out.set(.021,-.013)
  const moving=(t,out)=>out.set(.035*t,.006*Math.sin(t*.2))
  for(const key of keys){
    const model={...buildFreshwater(key),key}
    for(const options of [
      {ground,path:stopped},
      {water,path:moving},
      {path:stopped},
      {},
    ]){
      const sample=makeFreshwater({model,phase:.63,...options})
      const a=sample({seconds:1.75}),before=Object.fromEntries(a.skin.map((m,i)=>[i,m.toArray()]))
      const b=sample({seconds:1.75})
      assert.equal(a.skin.length,model.anchors.skin,key+' skin length')
      assert.ok(a.position.toArray().every(Number.isFinite),key+' root position')
      assert.ok(a.up.toArray().every(Number.isFinite),key+' surface normal')
      for(let i=0;i<a.skin.length;i++){
        assert.ok(a.skin[i].elements.every(Number.isFinite),key+' joint matrix')
        assert.ok(a.skin[i].determinant()>0,key+' positive joint determinant')
        assert.deepEqual(b.skin[i].toArray(),before[i],key+' timestamp determinism')
      }
      if(options.path===stopped) assert.ok(['hovering','holding-position'].includes(a.state),key+' stationary state')
    }
    const cruise=makeFreshwater({model,water,phase:.63})
    const start=cruise({seconds:1.75}),startTail=start.skin[5].toArray(),startDorsal=start.skin[8]?.toArray()
    const surfaceFrame=water.sample(start.uv.x,start.uv.y,start.seconds)
    assert.ok(new Vector3().subVectors(start.position,surfaceFrame.position).dot(surfaceFrame.up)<-.02,key+' stays below water')
    assert.ok(start.uv.length()>.149&&start.uv.length()<.151,key+' default school radius')
    const later=cruise({seconds:1.93})
    assert.notDeepEqual(startTail,later.skin[5].toArray(),key+' moving tail')
    if(key==='stickleback') assert.notDeepEqual(startDorsal,later.skin[8].toArray(),key+' moving dorsal spine')
  }
})

test('all three free dorsal spines stay attached throughout a dart, in metre coordinates',()=>{
  const model=checkModel('stickleback')
  const {dorsalRoots:roots,dorsalSpines:tips}=model.anchors
  const motion=makeFreshwater({model}),p=new Vector3(),q=p.clone()
  for(let i=0;i<3;i++) {
    const base=new Vector3(...roots[i]),tip=new Vector3(...tips[i])
    assert.ok(base.length()<model.span*.32&&tip.length()<model.span*.45)
    const length=base.distanceTo(tip)
    for(let n=0;n<128;n++) {
      const matrix=motion({seconds:n/90}).skin[8+i]
      p.copy(base).applyMatrix4(matrix)
      q.copy(tip).applyMatrix4(matrix)
      assert.ok(p.distanceTo(base)<.0015,'root within the trunk')
      assert.ok(q.y>p.y+.002,'visible free tip')
      assert.ok(Math.abs(q.distanceTo(p)-length)<.0001)
    }
  }
})
