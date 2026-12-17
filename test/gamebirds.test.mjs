import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, Float32BufferAttribute, Vector2, Vector3 } from 'three'
import { animalSpecies } from '../src/animals.js'
import { makeBird } from '../src/birds.js'
import { makeSurface } from '../src/frame.js'
import { gamebirdKeys, gamebirdLaunchStroke, makeGamebirdFlightPath } from '../src/gamebirds.js'
import { buildBird } from '../tools/birds.mjs'

const keys=[...gamebirdKeys].filter(k=>animalSpecies[k].pack!=='poultry')
const packKeys=['pheasant-hen','grey-partridge','common-quail','capercaillie',
  'black-grouse','hazel-grouse','rock-ptarmigan']
const rigKeys=[...packKeys,'pheasant']

function specimen(key,far=false) {
  const built=buildBird(key,far)
  const parts=built.root.children.map(joint=>{
    const geo=new BufferGeometry()
    geo.setAttribute('position',new Float32BufferAttribute([
      -0.02,-0.11,-0.01, 0.015,-0.13,0, 0.04,-0.12,0.01,
    ],3))
    return {part:joint.name,pivot:joint.position.clone(),geo}
  })
  return {key,span:built.span,foot:built.foot,anchors:built.anchors,parts,built}
}

function triangleCount(model) {
  let total=0
  for(const joint of model.built.root.children) {
    const copies=joint.userData.copies??1
    joint.traverse(o=>{
      if(o.isMesh) total+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*copies
    })
  }
  return total
}

function matricesFinite(pose) {
  for(const [name,value] of Object.entries(pose.transforms)) {
    if(value==null) continue
    for(const matrix of Array.isArray(value)?value:[value]) {
      assert.ok(matrix.isMatrix4,name)
      assert.ok(matrix.elements.every(Number.isFinite),name)
      assert.ok(matrix.determinant()>0,name)
    }
  }
}

test('seven new gamebirds and the farmland cock have distinct, bounded models',()=>{
  assert.deepEqual([...gamebirdKeys].filter(k=>!keys.includes(k)).sort(),['chick','guinea-fowl','hen','rooster','turkey'])
  assert.deepEqual(keys.slice().sort(),rigKeys.slice().sort())
  assert.deepEqual(keys.filter(key=>animalSpecies[key].pack==='gamebirds').sort(),packKeys.sort())
  for(const key of keys) {
    const entry=animalSpecies[key]
    assert.equal(entry.kind,'bird',key)
    if(key==='pheasant') {
      assert.equal(entry.pack,'farmland')
      assert.equal(entry.profile,'pheasant')
      assert.equal(entry.length,0.81)
      assert.ok(Math.abs(entry.span-0.83)<1e-12)
    } else {
      assert.equal(entry.pack,'gamebirds',key)
      assert.equal(entry.profile,'gamebird',key)
    }
    const near=specimen(key,false),far=specimen(key,true)
    assert.ok(near.built.fit>0&&near.span>0&&Number.isFinite(near.built.foot),key)
    assert.ok(triangleCount(near)<=42000,`${key} near ${triangleCount(near)}`)
    assert.ok(triangleCount(far)<=2200,`${key} far ${triangleCount(far)}`)
  }
})

test('ground activities keep finite, planted feet and stable heads',()=>{
  const ground=makeSurface(),seconds=[0,0.2,0.71,1.3,2.4,4.7]
  for(const key of keys) {
    const model=specimen(key).built,modelView=specimen(key)
    const bird={key,span:modelView.span,foot:modelView.foot,anchors:modelView.anchors,parts:modelView.parts}
    for(const activity of ['walk','forage','alert']) {
      const sample=makeBird({model:bird,ground,activity,phase:0.23})
      for(const t of seconds) {
        const pose=sample({seconds:t})
        assert.equal(pose.state,activity,key+'/'+activity)
        assert.equal(pose.flight,0,key+'/'+activity)
        assert.ok(Number.isFinite(pose.position.x+pose.position.y+pose.position.z),key)
        matricesFinite(pose)
      }
    }
  }
})

test('16-second flush clip starts grounded, arcs over one patch and lands',()=>{
  const ground=makeSurface()
  for(const key of keys) {
    const modelView=specimen(key),model={key,span:modelView.span,foot:modelView.foot,
      anchors:modelView.anchors,parts:modelView.parts}
    const sample=makeBird({model,ground,activity:'flush',phase:0.41})
    const start=sample({seconds:0})
    assert.equal(start.flight,0,key)
    assert.ok(start.position.y>-model.foot-0.001,key)
    const launch=sample({seconds:1.55})
    assert.equal(launch.state,'flush',key)
    assert.ok(launch.flight>0&&launch.flight<1,key)
    const cruise=sample({seconds:8})
    assert.equal(cruise.flight,1,key)
    assert.ok(cruise.transforms.armL&&cruise.transforms.handL&&cruise.transforms.armR&&cruise.transforms.handR,key)
    const landing=sample({seconds:14.65})
    assert.ok(landing.flight<1,key)
    const settled=sample({seconds:15.5})
    assert.equal(settled.flight,0,key)
    assert.equal(settled.transforms.armL,null,key)
    assert.ok(settled.transforms.mantle,key)
    assert.ok(Math.hypot(settled.uv.x,start.uv.x)+Math.hypot(settled.uv.y,start.uv.y)<1e-5,key)
    const nextLoop=sample({seconds:16})
    assert.equal(nextLoop.flight,0,key)
    assert.ok(Number.isFinite(cruise.position.length()),key)
    for(const pose of [start,launch,cruise,landing,settled]) matricesFinite(pose)
  }
})

test('approach crossing triggers one natural flush and control phases stay deterministic',()=>{
  const ground=makeSurface(),view=specimen('grey-partridge')
  const model={key:'grey-partridge',span:view.span,foot:view.foot,anchors:view.anchors,parts:view.parts}
  const wingControl={approach:0,flush:0}
  const sample=makeBird({model,ground,activity:'walk',phase:0.37,wingControl})
  assert.equal(sample({seconds:0}).state,'walk')
  wingControl.approach=0.84
  assert.equal(sample({seconds:0.1}).state,'flush')
  assert.ok(sample({seconds:1.35}).flight>0)
  assert.equal(sample({seconds:16.2}).state,'walk')
  wingControl.approach=0.1
  sample({seconds:16.3})
  wingControl.approach=0.9
  assert.equal(sample({seconds:16.4}).state,'flush')
  const first=gamebirdLaunchStroke(1.03,5.6,0.37,0.9)
  const second=gamebirdLaunchStroke(1.03,5.6,0.37,0.9)
  assert.equal(first,second)
  assert.ok(Number.isFinite(first))
})

test('ordinary gamebird flight keeps the articulated wings visible',()=>{
  const view=specimen('capercaillie')
  const model={key:'capercaillie',span:view.span,foot:view.foot,anchors:view.anchors,parts:view.parts}
  const sample=makeBird({model,ground:makeSurface(),activity:'flight',phase:0.18})
  const pose=sample({seconds:1.2})
  assert.equal(pose.flight,1)
  for(const name of ['armL','handL','armR','handR']) assert.ok(pose.transforms[name]?.isMatrix4,name)
  matricesFinite(pose)
})

test('flush wing shoulders inherit the hip-pivoted torso without wrist gaps',()=>{
  const ground=makeSurface()
  for(const key of keys) {
    const view=specimen(key),model={key,span:view.span,foot:view.foot,
      anchors:view.anchors,parts:view.parts}
    const pose=makeBird({model,ground,activity:'flush',phase:0.41})({seconds:1.55})
    const torso=pose.transforms.body
    assert.ok(Math.abs(torso.elements[1])+Math.abs(torso.elements[4])>1e-5,key+' launch torso bends')
    for(const side of ['L','R']) {
      const shoulder=view.parts.find(part=>part.part==='arm'+side).pivot
      const wrist=view.parts.find(part=>part.part==='hand'+side).pivot
      const delta=wrist.clone().sub(shoulder)
      const arm=pose.transforms['arm'+side],hand=pose.transforms['hand'+side]
      const expected=shoulder.clone().applyMatrix4(torso)
      const actual=new (shoulder.constructor)().setFromMatrixPosition(arm)
      assert.ok(actual.distanceTo(expected)<1e-8,key+'/'+side+' shoulder stays on torso')
      const wristAt=delta.applyMatrix4(arm)
      assert.ok(new (shoulder.constructor)().setFromMatrixPosition(hand).distanceTo(wristAt)<1e-8,
        key+'/'+side+' hand begins at animated wrist')
    }
  }
})

test('the wrist folds the span on recovery without stretching either segment',()=>{
  const ground=makeSurface(),view=specimen('pheasant')
  const model={key:'pheasant',span:view.span,foot:view.foot,anchors:view.anchors,parts:view.parts}
  const control={stroke:0,glide:0}
  const sample=makeBird({model,ground,activity:'flight',phase:.17,wingControl:control})
  const hand=view.parts.find(p=>p.part==='handR').pivot
  const tip=new Vector3(0,0,view.span*.5-hand.z)
  const span=[]
  for(let i=0;i<80;i++){
    control.stroke=i*Math.PI/40
    const {transforms:t}=sample({seconds:.4})
    for(const part of [t.armL,t.handL,t.armR,t.handR]){
      assert.ok(Math.abs(part.determinant()-1)<1e-8,'flight stretched a bone')
    }
    const a=tip.clone().applyMatrix4(t.handR),b=tip.clone().negate().applyMatrix4(t.handL)
    assert.ok(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.z+b.z)<1e-7,'asymmetric wingtips')
    span.push(2*a.z)
  }
  assert.ok(span[0]>.5*span[40]&&span[0]<.86*span[40],`observed span ratio ${span[0]/span[40]}`)
  assert.ok(span[40]>.94*view.span)
})

test('the mantle reappears after a long flight and is independent of playback order',()=>{
  const view=specimen('pheasant'),ground=makeSurface()
  const run=()=>makeBird({model:view,ground,activity:'flush'})
  const cycle=run()
  let hadOpen=false,recovered=false
  for(let i=0;i<=960;i++){
    const pose=cycle({seconds:i/60})
    if(!pose.transforms.mantle)hadOpen=true
    else if(hadOpen)recovered=true
    matricesFinite(pose)
  }
  assert.ok(recovered)
  for(const time of [14.82,1.076,14.896,.681]){
    const pose=cycle({seconds:time}),reference=run()({seconds:time})
    for(const p of ['body','head','mantle','armL','handL','tail']){
      assert.deepEqual(pose.transforms[p]?.toArray(),reference.transforms[p]?.toArray(),p+' at '+time)
    }
  }
})

test('flush overlaps the folding mantle until flight wings open',()=>{
  const ground=makeSurface()
  for(const key of keys) {
    const view=specimen(key),model={key,span:view.span,foot:view.foot,
      anchors:view.anchors,parts:view.parts}
    const sample=makeBird({model,ground,activity:'flush',phase:.41})
    let transition=null
    for(let t=.82;t<=1.62;t+=.01) {
      const pose=sample({seconds:t})
      if(pose.transforms.mantle&&pose.transforms.armL) {
        const m=pose.transforms.mantle.elements
        const zScale=Math.hypot(m[8],m[9],m[10])
        if(zScale>0&&zScale<.999) { transition=pose;break }
      }
    }
    assert.ok(transition,key+' has a wing unfold handoff')
    const scaleZ=Math.hypot(transition.transforms.mantle.elements[8],
      transition.transforms.mantle.elements[9],transition.transforms.mantle.elements[10])
    assert.ok(scaleZ>0&&scaleZ<1,key+' folded cover retracts gradually')
    matricesFinite(transition)
    const cruise=sample({seconds:6.8})
    assert.equal(cruise.transforms.mantle,null,key+' cover is hidden in flight')
    for(const name of ['armL','handL','armR','handR']) assert.ok(cruise.transforms[name],key+'/'+name)
  }
})

test('the existing kestrel, heron and swan samplers retain their profiles',()=>{
  const ground=makeSurface()
  for(const [key,activity] of [['kestrel','flight'],['grey-heron','wade'],['mute-swan','swim']]) {
    const view=specimen(key),model={key,span:view.span,foot:view.foot,anchors:view.anchors,parts:view.parts}
    const pose=makeBird({model,ground,water:ground,bed:ground,activity,phase:0.31})({seconds:0.7})
    assert.equal(pose.state,activity,key)
    assert.equal(pose.flight,activity==='flight'?1:0,key)
    matricesFinite(pose)
  }
})

test('flush path closes and remains inside the requested local radius',()=>{
  const path=makeGamebirdFlightPath({span:0.34,center:[1.2,-0.4],radius:0.72,phase:0.61})
  const a=new Vector2(),b=new Vector2(),p=new Vector2()
  path(0,a);path(14.15,b)
  assert.ok(a.distanceTo(b)<1e-12)
  let max=0
  for(let i=0;i<=200;i++) {
    path(14.15*i/200,p)
    max=Math.max(max,p.distanceTo(a))
  }
  assert.ok(max<=0.72+1e-10)
  assert.throws(()=>makeGamebirdFlightPath({span:0.34,radius:8}),RangeError)
})
