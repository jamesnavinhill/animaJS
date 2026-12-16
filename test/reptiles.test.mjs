import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector2, Vector3 } from 'three'
import { buildReptile } from '../tools/reptiles.mjs'
import { makeReptile } from '../src/reptiles.js'
import { makeSurface } from '../src/frame.js'

const keys=['sand-lizard','wall-lizard','slow-worm','grass-snake','smooth-snake','adder']
function makeModel(key,far=false){
  const built=buildReptile(key,far)
  return {built,model:{key,span:built.span,fit:built.fit,foot:built.foot,anchors:built.anchors,
    parts:[{part:'body',copies:1,geo:built.geometry}]}}
}
function triangleCount(built){return built.geometry.index.count/3}
function checkSkin(pose,key){
  assert.ok(Array.isArray(pose.skin)&&pose.skin.length>0,key+' skin matrices')
  for(const [i,m] of pose.skin.entries())
    assert.ok(m.isMatrix4&&Number.isFinite(m.determinant())&&m.determinant()>0,key+' joint '+i)
}
function spineCenters(pose,anchors){
  return anchors.spine.map((point,i)=>new Vector3(...point).applyMatrix4(pose.skin[i]))
}

 test('six reptile builds preserve a shared, weighted body and fit both geometry budgets',()=>{
  for(const key of keys){
    const near=makeModel(key,false),far=makeModel(key,true),a=near.built.geometry,b=far.built.geometry
    assert.equal(triangleCount(near.built),a.index.count/3,key+' near triangles')
    assert.equal(triangleCount(far.built),b.index.count/3,key+' far triangles')
    assert.ok(triangleCount(near.built)<=35000,key+' near triangle budget: '+triangleCount(near.built))
    assert.ok(triangleCount(far.built)<=2000,key+' far triangle budget: '+triangleCount(far.built))
    assert.equal(a.attributes._bones.count,a.attributes.position.count,key+' near skin weights')
    assert.equal(b.attributes._bones.count,b.attributes.position.count,key+' far skin weights')
    assert.equal(near.model.anchors.skin,far.model.anchors.skin,key+' shared skeleton size')
    assert.deepEqual(near.model.anchors.spine,far.model.anchors.spine,key+' shared spine pivots')
    if(key==='sand-lizard'||key==='wall-lizard'){
      assert.equal(near.model.anchors.limbs.length,4,key+' four supporting limbs')
      assert.ok(near.model.anchors.limbs.every(l=>l.toes?.length===5),key+' five toes per foot')
    }
    assert.ok(near.model.span>0&&near.model.foot<0,key+' dimensions')
    for(const g of [a,b]){
      const p=g.attributes.position.array,color=g.attributes.color,c=[]
      assert.ok(p.length>0&&Array.from(p).every(Number.isFinite),key+' finite vertices')
      assert.equal(color.count,g.attributes.position.count,key+' vertex colors')
      for(let i=0;i<color.count;i++)c.push(color.getX(i),color.getY(i),color.getZ(i))
      assert.ok(c.every(v=>Number.isFinite(v)&&v>=0&&v<=1),key+' finite normalized colors')
      assert.ok(c.reduce((sum,v)=>sum+v,0)/c.length>0.065,key+' visible nonblack palette')
      assert.ok(Array.from(g.attributes.normal.array).every(Number.isFinite),key+' finite normals')
    }
  }
})

test('absolute-time poses are deterministic, route stops are stable, and ground frames can invert',()=>{
  const flat=makeSurface(),inverted=makeSurface({up:new Vector3(0,-1,0),forward:new Vector3(1,0,0)})
  for(const key of keys){
    const {model}=makeModel(key),animate=makeReptile({model,ground:flat,phase:0.73})
    const a=animate({seconds:2.41}),snapshot=a.skin.map(m=>m.elements.slice())
    animate({seconds:1.04})
    const repeated=animate({seconds:2.41})
    assert.equal(a.state,repeated.state,key+' stable state')
    assert.equal(snapshot.length,repeated.skin.length,key+' stable skeleton')
    for(let i=0;i<snapshot.length;i++)for(let j=0;j<16;j++)
      assert.ok(Math.abs(snapshot[i][j]-repeated.skin[i].elements[j])<1e-10,key+' deterministic joint '+i)
    checkSkin(repeated,key)
    const stationary=makeReptile({model,ground:flat,path:(t,out)=>out.set(0.012,0.006),phase:1.2})({seconds:3})
    assert.equal(stationary.state,'resting',key+' stationary route')
    checkSkin(stationary,key)
    const route=makeReptile({model,ground:flat,path:(t,out)=>out.set(0.018*t,0.012*Math.sin(1.7*t)),phase:0.2})
    const moving=route({seconds:2.5})
    assert.notEqual(moving.state,'resting',key+' moving route')
    checkSkin(moving,key)
    const upside=makeReptile({model,ground:inverted})({seconds:1.7})
    assert.ok(upside.up.y<-.999,key+' inverted support normal')
    checkSkin(upside,key)
  }
})

test('all articulated centers remain joined across a 60 Hz curved-path sweep',()=>{
  const ground=makeSurface()
  for(const key of keys){
    const {model}=makeModel(key),sample=makeReptile({model,ground,path:(t,out)=>out.set(0.026*t,0.032*Math.sin(1.35*t))})
    const rest=model.anchors.spine.map(v=>new Vector3(...v))
    let maxRatio=0,minRatio=Infinity
    for(let frame=0;frame<=180;frame++){
      const pose=sample({seconds:frame/60})
      checkSkin(pose,key)
      const centers=spineCenters(pose,model.anchors)
      for(let i=0;i<centers.length-1;i++){
        const expected=rest[i].distanceTo(rest[i+1]),actual=centers[i].distanceTo(centers[i+1])
        const ratio=actual/expected
        maxRatio=Math.max(maxRatio,ratio);minRatio=Math.min(minRatio,ratio)
      }
    }
    assert.ok(minRatio>0.42,key+' collapsed spine segments '+minRatio)
    assert.ok(maxRatio<2.1,key+' separated spine segments '+maxRatio)
  }
})

test('slithering has a visible tail wave even without a supplied route',()=>{
  const ground=makeSurface(),key='grass-snake',{model}=makeModel(key)
  const sample=makeReptile({model,ground,phase:0.31})
  const rest=model.anchors.spine.map(v=>new Vector3(...v))
  let lateral=0
  for(let frame=0;frame<=120;frame++){
    const pose=sample({seconds:frame/60}),centers=spineCenters(pose,model.anchors)
    lateral=Math.max(lateral,...centers.map(p=>Math.abs(p.z)))
    for(let i=0;i<centers.length-1;i++){
      const ratio=centers[i].distanceTo(centers[i+1])/rest[i].distanceTo(rest[i+1])
      assert.ok(ratio>0.35&&ratio<2,key+' pathless body continuity')
    }
  }
  assert.ok(lateral>0.006,'the travelling lateral wave remains visible')
})
