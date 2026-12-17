import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Group, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { animalPacks,animalSpecies,insectPacks,animalPackFiles,animalLibrary,disposeAnimalLibrary,birdKeys,
  makeAnimalGroup,makeAnimalMotion,makeAnimalView,makeSurface } from '../src/index.js'
import { makeKestrelHunt, makeVoleHunt, voleHunters } from '../src/hunt.js'
import { makeFrame,orient } from '../src/frame.js'
import { carnivoreActions,makeCarnivore } from '../src/carnivores.js'
import { addCloseDetail } from '../src/detail.js'

const file=name=>readFile(new URL('../assets/'+name,import.meta.url))
const {packs}=JSON.parse(await file('animals.json'))
const license=await readFile(new URL('../LICENSE',import.meta.url),'utf8')
const models=new Map()
async function load(report) {
  const b=await file(report.file)
  assert.equal(createHash('sha256').update(b).digest('hex'),report.sha256)
  assert.equal(b.length,report.bytes)
  const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  assert.match(gltf.asset.extras.source,/^animaJS original/)
  assert.equal(gltf.asset.extras.license,license)
  return gltf
}
for(const [pack,{near,far,entries}] of Object.entries(packs)){
  assert.deepEqual(animalPackFiles(pack),{near:near.file,far:far.file})
  const lib=animalLibrary(await load(near),await load(far))
  assert.equal(lib.size,entries.length)
  for(const [key,model] of lib) {
    assert.equal(animalSpecies[key].pack,pack)
    assert.equal(model.kind,animalSpecies[key].kind)
    assert.equal(model.motion,animalSpecies[key].motion)
    assert.ok(!models.has(key))
    models.set(key,model)
  }
}
after(()=>disposeAnimalLibrary(models))

test('the two glow-worms keep distinct flight, light organs and night signals',()=>{
  const ground=makeSurface(),male=models.get('lesser-glow-worm')
  const fly=makeAnimalMotion({model:male,ground})
  const crawl=makeAnimalMotion({model:models.get('glow-worm'),ground})
  const local=new Vector3(),relative=new Matrix4()
  const origin=new Vector3().fromArray(male.anchors.lantern).sub(new Vector3().fromArray(male.anchors.abdomen))
  const angles=[]
  let dark=0
  for(let i=0;i<180;i++) {
    const frame={seconds:i/60,hour:21.7,sunset:21.5}
    const beetle=fly(frame),female=crawl(frame)
    const {abdomen,lantern,silkwingL,elytronL}=beetle.transforms
    assert.ok(beetle.flight===1&&beetle.position.y>.09)
    assert.ok(female.flight===0&&female.position.y<.01&&female.glow===1)
    assert.ok(!female.transforms.silkwingL)
    if(beetle.glow<.07)dark++
    // A signalling segment rotates with the abdomen, even when dim.
    relative.copy(abdomen).invert().multiply(lantern)
    assert.ok(local.setFromMatrixPosition(relative).distanceTo(origin)<1e-8)
    angles.push([silkwingL.elements[6],elytronL.elements[6]])
  }
  assert.ok(dark>3&&dark<30)
  const range=index=>Math.max(...angles.map(a=>a[index]))-Math.min(...angles.map(a=>a[index]))
  assert.ok(range(0)>.65&&range(1)<.18)
  for(const sample of [fly,crawl]) {
    const frame={seconds:.1,hour:23}
    assert.ok(sample(frame).glow>.9)
    for(const settings of [{hour:12},{artificialLight:true},{weather:'rain'},{hour:20,sunset:21.5}])
      assert.equal(sample({...frame,...settings}).glow,0)
    assert.ok(sample({...frame,hour:4,sunrise:4.5}).glow>.9)
  }
  const folded=fly({seconds:.1,hour:23,wingOpen:0})
  assert.equal(folded.glow,0)
  assert.ok(folded.transforms.silkwingL.determinant()<.001)
  assert.ok(fly({seconds:.1,hour:23}).transforms.silkwingL.determinant()>.99)
})

test('all 263 distant models work from a single GLB with no detailed slots or camera dependency',async()=>{
  const ground=makeSurface(),home=ground.sample(0,0,0),socket=()=>home,parent=new Group()
  let count=0
  for(const pack of Object.keys(animalPacks)) {
    const b=await file(animalPackFiles(pack).far)
    const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
    const distant=animalLibrary(gltf)
    for(const [key,model] of distant) {
      assert.equal(model.lod,1,key)
      assert.equal(model.distant,undefined,key)
      const sample=makeAnimalMotion({model,home,ground,water:ground,perch:socket,flower:socket})
      const pose=sample({seconds:3.2})
      const g=makeAnimalGroup(parent,model,1,{batchFar:true})
      assert.ok(g.parts.length>0&&g.parts.every(p=>p.coarse),key)
      g.reset()
      g.place(pose)
      const stats=g.finish()
      assert.deepEqual([stats.near,stats.far],[0,1],key)
      assert.ok(stats.calls>0&&stats.triangles>0,key)
      if(key==='common-vole') assert.equal(stats.calls,1)
      if(models.has(key)) {
        const paired=makeAnimalGroup(parent,models.get(key),1,{batchFar:true})
        paired.reset({visible:()=>true,nearSpans:0,eye:new Vector3(30,40,50)})
        paired.place(pose)
        assert.deepEqual(paired.finish(),stats,key)
        paired.dispose()
      }
      g.reset()
      assert.equal(g.finish().calls,0)
      g.dispose()
      count++
    }
    disposeAnimalLibrary(distant)
  }
  assert.equal(parent.children.length,0)
  assert.equal(count,263)
})

test('263 animal models in 42 lazy packs, with a matching high and low mesh for each new animal',()=>{
  const keys=Object.keys(animalSpecies)
  assert.equal(keys.length,263)
  assert.equal(Object.keys(animalPacks).length,42)
  assert.equal(Object.keys(packs).length,31)
  assert.equal(birdKeys.length,70)
  assert.equal(models.size,179)
  const count=kind=>keys.filter(key=>animalSpecies[key].kind===kind).length
  assert.deepEqual(['insect','annelid','amphibian','mammal','bird','reptile','mollusc','fish'].map(count),[88,1,5,89,70,6,2,2])
  assert.doesNotMatch(JSON.stringify(animalSpecies),/spider|spinne|araneae|arachnid/i)
  for(const key of keys) {
    const {pack}=animalSpecies[key]
    assert.equal(models.has(key),!Object.hasOwn(insectPacks,pack))
    if(!models.has(key)) continue
    const model=models.get(key)
    assert.deepEqual(model.distant.focus,model.focus)
    assert.equal(model.distant.fit,model.fit)
    assert.equal(model.distant.foot,model.foot)
    assert.deepEqual(model.distant.anchors,model.anchors)
    const record=packs[pack].entries.find(r=>r.key===key)
    for(const level of [model,model.distant]) {
      const total=level.parts.reduce((n,p)=>n+p.triangles*p.copies,0)
      assert.equal(total,level===model?record.near:record.far)
      assert.ok(level.radius<=1.17*level.span,key+' bounding radius '+level.radius)
      for(const {part,geo} of level.parts) {
        const a=geo.attributes
        assert.equal(a.position.count,a.color.count,key+'/'+part)
        for(const v of [a.position,a.color,a.normal]) assert.ok(v.array.every(Number.isFinite),key+'/'+part)
        assert.ok(!geo.index||geo.index.array.every(i=>i<a.position.count))
      }
    }
    assert.ok(record.far<record.near*0.25,key)
  }
})

const charts=[makeSurface(),makeSurface({origin:new Vector3(0,-12,0),radius:12,
  up:new Vector3(0,-1,0),height:(x,z,t)=>0.001*Math.sin(x*61+3*t)*Math.cos(32*z)})]
function checkPose(p,m){
  assert.ok(p.position.toArray().every(Number.isFinite))
  for(const v of [p.up,p.forward,p.across]) assert.ok(Math.abs(v.length()-1)<1e-8,m.key)
  assert.ok(Math.abs(p.up.dot(p.forward))<1e-7,m.key)
  if(m.anchors.skin) {
    assert.equal(p.skin?.length,m.anchors.skin,m.key)
    for(const joint of p.skin) assert.ok(joint.elements.every(Number.isFinite)&&joint.determinant()>0,m.key)
    return
  }
  for(const part of m.parts){
    const value=p.transforms[part.part]
    if(value===null) continue
    // Unanimated roots use the pivot baked into the GLB.
    if(value===undefined&&part.part==='body') {
      assert.ok(part.pivot.toArray().every(Number.isFinite))
      continue
    }
    const matrices=Array.isArray(value)?value:[value]
    assert.equal(matrices.length,part.copies,m.key+'/'+part.part)
    for(const mat of matrices) assert.ok(mat?.elements.every(Number.isFinite)&&mat.determinant()>0,m.key+'/'+part.part)
  }
}
const snapshot=p=>JSON.stringify([p.position,p.up,p.forward,p.bank,p.pitch,p.state,p.transforms,p.skin])
test('articulated poses are seekable at 30, 60 and 120 Hz, on upright and inverted charts',()=>{
  for(const ground of charts) for(const [key,model] of models){
    const opts={model,ground,water:ground,perch:()=>ground.frame}
    for(const activity of model.kind==='bird'?[animalSpecies[key].habitat,'flight']:[undefined]){
      const motion=makeAnimalMotion({...opts,activity})
      const reference=new Map()
      for(const hz of [30,60,120]) {
        for(let i=0;i<=hz;i++) {
          const pose=motion({seconds:1.75+i/hz})
          if(i%(hz/30)) continue
          checkPose(pose,model)
          if(hz===30) reference.set(i,snapshot(pose))
          else assert.equal(snapshot(pose),reference.get(i*30/hz),key+' '+activity)
        }
      }
      const batch=makeAnimalGroup(new Group(),model,1),pose=motion({seconds:2.5})
      const camera=new PerspectiveCamera(50,1,0.00001,120)
      const view=makeAnimalView({nearSpans:4,maxDistance:120})
      for(const dist of [2,8]){
        camera.position.copy(pose.position).addScaledVector(pose.across,model.span*dist)
        camera.up.copy(pose.up)
        camera.lookAt(pose.position)
        batch.reset(view.update(camera))
        batch.place(pose)
        const stats=batch.finish()
        assert.equal(dist===2?stats.near:stats.far,1,key)
        assert.ok(stats.calls>0&&stats.triangles>0)
      }
      batch.dispose()
    }
  }
})
test('18 flying birds share each visible joint draw, hidden parts and unavailable perches submit nothing',()=>{
  const model=models.get('starling'),ground=charts[0]
  const batch=makeAnimalGroup(new Group(),model,18)
  batch.reset()
  for(let i=0;i<18;i++) batch.place(makeAnimalMotion({model,ground,phase:i,activity:'flight'})({seconds:2}))
  const stats=batch.finish()
  assert.equal(stats.visible,18)
  assert.equal(stats.calls,8)
  const mantle=batch.parts.find(p=>p.part==='mantle')
  assert.equal(mantle.mesh.count,0)
  assert.ok(batch.parts.some(p=>p.part==='feet'&&p.mesh.count===36))
  batch.reset()
  batch.place(makeAnimalMotion({model,activity:'perch',perch:()=>null})({seconds:5}))
  assert.equal(batch.finish().calls,0)
  batch.dispose()
})

test('the worm bends continuously and adjacent section endpoints coincide on the sampled surface',()=>{
  const model=models.get('earthworm')
  for(const ground of charts){
    const crawl=makeAnimalMotion({model,ground})
    const a=new Vector3(),b=new Vector3(),prev=new Vector3()
    for(let i=0;i<520;i++){
      const p=crawl({seconds:i/30}),v=p.transforms
      if(i) assert.ok(prev.dot(p.forward)>0.996)
      prev.copy(p.forward)
      const sections=[v.body,...v.rings.slice(0,15),...v.clitellum,...v.rings.slice(15),v.head]
      const dx=model.span/(2*sections.length)
      for(let j=1;j<sections.length;j++){
        a.set(dx,0,0).applyMatrix4(sections[j-1])
        b.set(-dx,0,0).applyMatrix4(sections[j])
        assert.ok(a.distanceTo(b)<1e-8)
      }
    }
  }
})

test('the hunt checks the actual prey at contact and transports it at the feet, including on an inverted site',()=>{
  const kestrel=models.get('kestrel'),vole=models.get('common-vole'),site={biome:'meadow'}
  const from=new Vector3(),to=new Vector3(),world=new Matrix4()
  for(const ground of charts){
    const opts={kestrel,vole,ground,site}
    const hunt=makeKestrelHunt(opts)
    const group=makeAnimalGroup(new Group(),kestrel,1)
    for(const [t,state] of [[0,'patrol'],[3.2,'hover'],[4.9,'dive'],[5.95,'reach'],[6,'carry'],[7,'carry'],[15,'carry']]){
      const q=hunt({seconds:t})
      assert.equal(q.state,state)
      assert.equal(q.caught,t>=6)
      checkPose(q.predator,kestrel)
      checkPose(q.prey,vole)
      if(!q.caught) continue
      assert.ok(q.missDistance<0.005)
      group.reset()
      group.place(q.predator)
      group.finish()
      const feet=group.parts.find(p=>p.part==='feet').mesh
      const y=kestrel.foot-kestrel.anchors.feet[1]
      feet.getMatrixAt(0,world)
      from.set(0,y,0).applyMatrix4(world)
      feet.getMatrixAt(1,world)
      to.set(0,y,0).applyMatrix4(world)
      assert.ok(from.lerp(to,0.5).distanceTo(q.grip)<0.00001)
      assert.ok(q.grip.distanceTo(q.prey.position)<0.026)
    }
    const a=hunt({seconds:6.25})
    const match=snapshot(a.predator)+snapshot(a.prey)
    for(const hz of [30,60,120]){
      for(let i=0;i<6.25*hz;i++) hunt({seconds:i/hz})
      const q=hunt({seconds:6.25})
      assert.equal(match,snapshot(q.predator)+snapshot(q.prey))
    }
    for(const variation of [
      {site:{...site,cover:0.91}}, {available:t=>t<5.96},
      {preyPath:(t,out)=>out.set(0,t<5.9?0:-0.17)},
      {preyPath:(t,out)=>out.set(t<3?0:3,0)},
    ]){
      const q=makeKestrelHunt({...opts,...variation})({seconds:6.03})
      assert.equal(q.caught,false)
      assert.equal(q.state,'miss')
    }
    assert.equal(makeKestrelHunt({...opts,preyPath:(_,out)=>out.set(5,0)})({seconds:7}).state,'patrol')
    const absent=makeKestrelHunt({...opts,site:{...site,hour:23}})({seconds:7})
    assert.equal(absent.predator.visible,false)
    assert.equal(absent.caught,false)
    group.dispose()
  }
})

test('only the three configured hunters take voles and time of day selects the approach',()=>{
  const vole=models.get('common-vole'),ground=charts[0]
  assert.deepEqual(voleHunters,['kestrel','buzzard','barn-owl'])
  for(const key of voleHunters){
    const predator=models.get(key)
    for(const hour of [14,23]){
      const hunt=makeVoleHunt({predator,vole,ground,site:{biome:'meadow',hour}})
      const active=key==='barn-owl'?hour===23:hour===14
      assert.equal(hunt({seconds:2.86}).state,!active?'inactive':key==='kestrel'?'hover':'glide')
      assert.equal(hunt({seconds:6.7}).caught,active)
    }
  }
  assert.throws(()=>makeVoleHunt({predator:models.get('robin'),vole,ground,site:{biome:'meadow'}}))
})

test('a folded swan shares a closed neck ring with the breast throughout its display',()=>{
  const model=models.get('mute-swan')
  for(const water of charts){
    const swim=makeAnimalMotion({model,water})
    for(const level of [model,model.distant]) {
      const attrib=part=>level.parts.find(p=>p.part===part).geo.attributes.position
      const breast=attrib('body'),collar=attrib('neck'),steps=level===model?33:11
      const a=new Vector3(),b=new Vector3()
      for(let i=0;i<300;i++) {
        const {transforms:r}=swim({seconds:i/18})
        assert.equal(r.neckAir,null)
        for(let j=0;j<steps;j++) {
          a.fromBufferAttribute(breast,breast.count-steps+j).applyMatrix4(r.body)
          b.fromBufferAttribute(collar,j).applyMatrix4(r.neck)
          assert.ok(a.distanceTo(b)<1e-7)
        }
      }
    }
  }
})

test('frog joints stay connected and the support coordinates stay fixed between hops',()=>{
  const upper=new Vector3(),lower=new Vector3(),a=new Vector3(),b=new Vector3()
  for(const ground of charts) for(const key of ['common-frog','tree-frog','marsh-frog']){
    const model=models.get(key),sample=makeAnimalMotion({model,ground})
    const part=key=>model.parts.find(p=>p.part===key).pivot
    for(const s of ['left','right']){
      const hip='hind-'+s,knee='shank-'+s,ankle='hindfoot-'+s
      upper.subVectors(part(knee),part(hip))
      lower.subVectors(part(ankle),part(knee))
      let rest=null,highest=0
      for(let i=0;i<720;i++){
        const p=sample({seconds:i/90}),j=p.transforms
        a.copy(upper).applyMatrix4(j[hip])
        b.setFromMatrixPosition(j[knee])
        assert.ok(a.distanceTo(b)<1e-7)
        a.copy(lower).applyMatrix4(j[knee])
        b.setFromMatrixPosition(j[ankle])
        assert.ok(a.distanceTo(b)<1e-7)
        highest=Math.max(highest,p.rise)
        if(p.rise>0) rest=null
        else if(rest) assert.ok(p.uv.distanceTo(rest)<1e-8)
        else rest=p.uv.clone()
      }
      assert.ok(highest>0.033)
    }
  }
})

test('distant rigid batches preserve poses, index counts and empty frames',()=>{
  const ground=charts[0], camera=new PerspectiveCamera(66,1,0.001,250)
  camera.position.set(0,0,9)
  const view=makeAnimalView({maxDistance:130,nearSpans:0}).update(camera)
  for(const key of ['tree-frog','common-frog','earthworm','fire-salamander','mallard','starling']) {
    const model=models.get(key),parent=new Group()
    parent.position.set(0.39,-0.52,0.12)
    parent.rotation.y=0.46
    const poses=Array.from({length:5},(_,i)=>makeAnimalMotion({model,ground,water:ground,perch:()=>ground.frame,
      activity:model.kind==='bird'&&i%2===0?'flight':undefined,phase:i*0.52}))
    const normal=makeAnimalGroup(parent,model,5),compact=makeAnimalGroup(parent,model,5,{batchFar:true})
    const mesh=compact.root.children.find(o=>o.isSkinnedMesh)
    assert.ok(mesh,key)
    let t=0
    for(const count of [1,5,0,5,2,2,3,1,0]){
      t+=0.121
      const frame=poses.slice(0,count).map(fn=>fn({seconds:t}))
      for(const batch of [normal,compact]){
        batch.reset(view)
        for(const pose of frame) batch.place(pose)
        batch.finish()
      }
      assert.equal(compact.stats.visible,normal.stats.visible)
      assert.equal(compact.stats.triangles,normal.stats.triangles)
      const separate=compact.parts.filter(p=>p.coarse&&p.mesh.visible)
      assert.equal(compact.stats.calls,count?1+separate.length:0)
      assert.equal(mesh.visible,count>0)
      if(!count) continue
      const excluded=separate.reduce((sum,p)=>sum+p.triangles*p.mesh.count,0)
      assert.equal(mesh.geometry.drawRange.count,(normal.stats.triangles-excluded)*3)
      const m=new Matrix4()
      let offset=0,index=0
      for(const {mesh:reference,coarse,triangles,part} of normal.parts) if(coarse) {
        if(key==='mallard'&&part==='feet') continue
        for(let i=0;i<reference.count;i++) {
          reference.getMatrixAt(i,m)
          const b=mesh.skeleton.bones[offset+i]
          assert.ok(b.matrixWorld.equals(m))
          const at=mesh.geometry.index.getX(index)
          assert.equal(mesh.geometry.attributes.skinIndex.getX(at),offset+i)
          index+=3*triangles
        }
        offset+=reference.instanceMatrix.count
      }
    }
    compact.dispose()
    normal.dispose()
    assert.equal(parent.children.length,0)
  }
})

test('planted and lifted bird toes clear the actual ground and bed at either detail level',()=>{
  const height=(x,z,t)=>0.16*z-0.072*x+0.013*Math.cos(8*x+7*z+0.4*t)
  const frame={origin:new Vector3(3,-2,6),up:new Vector3(1,-2,-1),forward:new Vector3(-2,1,3)}
  const water=makeSurface({...frame,height:(x,z,t)=>0.111+0.017*Math.sin(3*t+x)})
  const terrain=[makeSurface(),makeSurface({...frame,height}),makeSurface({...frame,height,radius:2.4})]
  const local=new Vector3(),world=new Vector3(),relative=new Vector3()
  let count=0
  for(const key of birdKeys) {
    const {habitat,profile,length}=animalSpecies[key]
    if(habitat!=='ground'&&habitat!=='wade') continue
    const cycle=profile==='wagtail'?5.72:Math.max(1.42,3.8-1.6*length),phase=0.123
    const pair=models.get(key)
    for(const model of [pair,pair.distant]) for(const ground of terrain) {
      const motion=makeAnimalMotion({model,phase,activity:habitat,water,ground,bed:ground})
      const vertices=model.parts.find(p=>p.part==='feet').geo.getAttribute('position')
      const {frame:f,center,radius}=ground
      for(let i=0;i<24;i++) {
        const seconds=i*0.277
        const pose=motion({seconds})
        for(const [j,leg] of pose.transforms.feet.entries()) {
          const lift=pose.footLift?.[j]??Math.max(0,Math.sin(seconds*cycle+phase+j*Math.PI))*0.204*(leg.elements[13]-model.foot)
          if(pose.footLift) {
            assert.equal(lift===0,pose.support[j])
            assert.ok(lift>=0&&lift<.4*(leg.elements[13]-model.foot))
          }
          // Measure every vertex independently against the known height
          // function. Undo only the intended step, along the body's up.
          let clearance=Infinity
          for(let k=0;k<vertices.count;k++) {
            local.fromBufferAttribute(vertices,k).applyMatrix4(leg)
            world.copy(pose.position).addScaledVector(pose.forward,local.x)
              .addScaledVector(pose.up,local.y-lift).addScaledVector(pose.across,local.z)
            relative.subVectors(world,center||f.position)
            const factor=center?radius/relative.dot(f.up):1
            const level=center?relative.length()-radius:relative.dot(f.up)
            const h=ground===terrain[0]?0:height(relative.dot(f.forward)*factor,relative.dot(f.across)*factor,seconds)
            clearance=Math.min(clearance,level-h)
          }
          assert.ok(Math.abs(clearance)<0.0001,key+' foot '+j+' missed by '+clearance)
          count++
        }
      }
    }
  }
  assert.equal(count,25*2*3*24*2)
})

test('waders opt into a bed without changing water-only wading or other activities',()=>{
  const model=models.get('grey-heron')
  const water=makeSurface({height:()=>0.2}),ground=makeSurface({height:()=>-0.1})
  const pose=makeAnimalMotion({model,water,ground})({seconds:0})
  assert.equal(pose.position.y,0.2-model.foot*0.797)
  const anchored=makeAnimalMotion({model,water,bed:ground})
  const snapshot=t=>anchored({seconds:t}).transforms.feet.map(m=>m.toArray())
  const first=snapshot(1.77)
  snapshot(0.52)
  assert.deepEqual(snapshot(1.77),first)
  const bed={sample(){assert.fail('unexpected bed query')}}
  makeAnimalMotion({model,activity:'flight',ground,bed})({seconds:0})
  makeAnimalMotion({model:models.get('mallard'),water,bed})({seconds:0})
  assert.throws(()=>makeAnimalMotion({model,water,bed:{}}),/bed/)
})

test('the three raptors brake above ground and depart in a continuous forward arc',()=>{
  const ground=makeSurface(),vole=models.get('common-vole')
  const basis=makeFrame(),frame=new Matrix4(),matrix=new Matrix4(),delta=new Vector3()
  for(const key of voleHunters) {
    const predator=models.get(key)
    const hunt=makeVoleHunt({predator,vole,ground,site:{biome:'meadow',hour:key==='barn-owl'?21:14}})
    const last=new Vector3()
    let travelled=0,vertical=0
    for(let i=450;i<=1860;i++) {
      const t=i/120,{predator:p,caught}=hunt({seconds:t})
      if(i>450) {
        delta.subVectors(p.position,last)
        assert.ok(delta.length()<.04,key+' discontinuity at '+t)
        if(t>7.5) {
          assert.ok(caught)
          assert.ok(delta.dot(p.forward)>.004,key+' lost forward motion at '+t)
          travelled+=Math.hypot(delta.x,delta.z)
        }
        if(t>6.36&&t<7.7)vertical+=delta.y
      }
      last.copy(p.position)
      if(t<4.4||t>7.4||i%2)continue
      orient(basis,p.up,p.forward,p.bank,p.pitch)
      frame.makeBasis(basis.forward,basis.up,basis.across).setPosition(p.position)
      for(const part of predator.parts) {
        const name=part.part
        if(!/^(arm|hand|tail)/.test(name))continue
        const e=matrix.multiplyMatrices(frame,p.transforms[name]).elements
        const a=part.geo.attributes.position.array
        let min=Infinity
        for(let j=0;j<a.length;j+=3)min=Math.min(min,e[1]*a[j]+e[5]*a[j+1]+e[9]*a[j+2]+e[13])
        assert.ok(min>.01,key+' '+name+' through the ground at '+t)
      }
    }
    assert.ok(travelled>8&&vertical>.25,key+' departure')
  }
})

test('the cat and fox plant individual paws, jump under gravity and land forepaws first',()=>{
  const inverted=makeSurface({up:new Vector3(0,-1,0),forward:new Vector3(0,0,1)})
  for(const key of ['domestic-cat','red-fox'])for(const activity of carnivoreActions) {
    for(const ground of [makeSurface(),inverted]) {
      const sample=makeCarnivore({model:models.get(key),ground,activity})
      const last=Array.from({length:4},()=>({planted:false,p:new Vector3()}))
      const landed=[],up=ground.frame.up,points=[]
      for(let i=0;i<760;i++) {
        const seconds=i/200,pose=sample({seconds})
        if(pose.rise>.045)points.push(pose.rise)
        for(const [j,paw] of pose.paws.entries()) {
          const height=paw.position.dot(up),prev=last[j]
          assert.ok(height> -1e-6,key+' '+activity+' paw sunk at '+seconds)
          if(paw.planted) {
            assert.ok(Math.abs(height)<1e-6)
            if(prev.planted)assert.ok(prev.p.distanceTo(paw.position)<1e-6,key+' sliding '+activity)
            if(activity==='jump'&&!prev.planted&&seconds>1&&seconds<1.96)landed.push([j,seconds])
          }
          prev.p.copy(paw.position)
          prev.planted=paw.planted
        }
      }
      if(activity==='jump') {
        assert.equal(landed.length,4)
        assert.ok(landed[0][0]<2&&landed[1][0]<2)
        assert.ok(landed[2][1]-landed[0][1]>.079)
        assert.ok(points.length>32)
        for(let i=2;i<points.length;i++){
          const acceleration=(points[i]-2*points[i-1]+points[i-2])*200**2
          assert.ok(Math.abs(acceleration+9.81)<1e-6)
        }
      }
    }
  }
})

test('close detail is opt-in, shared, selected by span and costs no extra calls per animal',()=>{
  const parent=new Group(),ground=makeSurface()
  for(const key of ['domestic-cat','red-fox','hedgehog','robin','kestrel','common-vole','pheasant','rooster','domestic-goose']) {
    const original=models.get(key),model={...original}
    const near=model.parts.reduce((n,p)=>n+p.triangles,0)
    addCloseDetail(model)
    assert.ok(model.close)
    const baked=model.close
    assert.equal(addCloseDetail(model).close,baked)
    assert.equal(original.close,undefined)
    assert.ok(model.close.parts.reduce((n,p)=>n+p.triangles,0)<=near+11600)
    for(const [j,part] of model.close.parts.entries()) {
      if(part===model.parts[j])continue
      const {color,skinWeight}=part.geo.attributes
      assert.ok(color.array.every(v=>Number.isFinite(v)&&v>=0&&v<=1.00001))
      if(skinWeight)for(let i=0;i<skinWeight.count;i++) {
        const a=skinWeight.array,k=4*i
        assert.ok(Math.abs(a[k]+a[k+1]+a[k+2]+a[k+3]-1)<.00001,key+' unnormalized detail')
      }
    }
    const pose=makeAnimalMotion({model,ground,activity:animalSpecies[key].kind==='bird'?'flight':'walk'})({seconds:1.75})
    const group=makeAnimalGroup(parent,model,1)
    const sample=(distance,visible=true)=>{
      const eye=pose.position.clone().addScaledVector(pose.up,distance*model.span)
      group.reset({eye,visible:()=>visible,closeSpans:3.65,nearSpans:19})
      group.place(pose)
      return {...group.finish()}
    }
    const close=sample(2),standard=sample(6),far=sample(26)
    assert.deepEqual([close.close,close.near,standard.close,standard.near,far.far],[1,1,0,1,1],key)
    assert.equal(standard.calls,close.calls)
    assert.ok(close.triangles>standard.triangles&&far.triangles<standard.triangles)
    assert.equal(sample(1,false).calls,0)
    assert.equal(sample(3).triangles,close.triangles)
    group.dispose()
    for(const [i,p] of model.close.parts.entries())if(model.parts[i]!==p){
      if(model.kind==='bird'&&p.part==='body'){
        assert.equal(p.geo.attributes.uv.count,p.geo.attributes.position.count)
        assert.ok(p.geo.attributes.uv.array.every(Number.isFinite),key+' plumage')
        assert.equal(p.mat.normalMap.image.width,256)
        assert.equal(p.mat.map,model.close.parts.find(x=>x.part==='mantle').mat.map)
      }
      p.geo.dispose()
      if(p.mat!==model.parts[i].mat)p.mat.dispose()
    }
  }
  assert.equal(parent.children.length,0)
})

test('distant skinned schools share draws and keep the exact world-space vertices',()=>{
  const parent=new Group(),ground=makeSurface(),a=new Vector3(),b=new Vector3()
  parent.position.set(1.63,.412,-.283)
  parent.rotation.set(.52,-.72,.21)
  const view={eye:new Vector3(30,20,30),visible:()=>true,nearSpans:1,closeSpans:.2}
  for(const key of ['roach','sand-lizard','domestic-cat','common-vole','common-shrew','common-pipistrelle']) {
    const model=models.get(key),capacity=17
    const single=makeAnimalGroup(parent,model,capacity)
    const packed=makeAnimalGroup(parent,model,capacity,{batchFar:true})
    const sample=makeAnimalMotion({model,ground,water:ground,activity:'walk'})
    for(const count of [17,3,11,0,1]) {
      single.reset(view);packed.reset(view)
      for(let i=0;i<count;i++) {
        const pose=sample({seconds:i*.227})
        pose.position.x+=i*.743
        pose.scale=i%3?.718:1
        single.place(pose);packed.place(pose)
      }
      const plain=single.finish(),batch=packed.finish()
      assert.equal(plain.triangles,batch.triangles)
      assert.equal(batch.far,count)
      if(count>1)assert.ok(batch.calls<plain.calls)
      parent.updateMatrixWorld(true)
      const separate=single.parts.filter(p=>p.coarse&&p.mesh.visible)
      const grouped=packed.parts.filter(p=>p.coarse&&p.mesh.visible)
      assert.equal(grouped.length,batch.calls)
      let person=0
      const {geo}=model.distant.parts[0]
      for(const {mesh,geo:merged} of grouped) {
        const visible=Math.min(merged.drawRange.count,merged.index.count)/geo.index.count
        assert.ok(Number.isInteger(visible))
        for(let i=0;i<visible;i++) {
          const source=separate[person++].mesh
          for(let j=0;j<geo.attributes.position.count;j+=41) {
            source.getVertexPosition(j,a).applyMatrix4(source.matrixWorld)
            mesh.getVertexPosition(j+i*geo.attributes.position.count,b).applyMatrix4(mesh.matrixWorld)
            assert.ok(a.distanceTo(b)<1e-6,key+' changed a distant vertex')
          }
        }
      }
      assert.equal(person,count)
    }
    const owned=packed.parts.filter(p=>p.coarse&&p.geo!==model.distant.parts[0].geo)
    let releases=0
    for(const p of owned)p.geo.addEventListener('dispose',()=>releases++)
    single.dispose();packed.dispose();packed.dispose()
    assert.equal(releases,owned.length)
  }
  assert.equal(parent.children.length,0)
})

test('the Roman snail carries one rigid globose shell seated on its mantle in both levels',()=>{
  const snail=models.get('roman-snail')
  const {shellApex,shellAperture,pneumostome,spine}=snail.anchors
  assert.ok(shellApex[0]<-.012&&shellApex[2]>.01&&shellApex[1]>.024)
  assert.ok(Math.abs(shellAperture[0])<.007&&Math.abs(shellAperture[2])<.004)
  assert.ok(shellAperture[1]>.009&&shellAperture[1]<.016)
  assert.ok(pneumostome[2]>.009&&pneumostome[1]<shellAperture[1])
  for(const model of [snail,snail.distant]) {
    assert.deepEqual(model.anchors.shellApex,shellApex)
    assert.deepEqual(model.anchors.shellAperture,shellAperture)
    const {position,skinIndex,skinWeight}=model.parts[0].geo.attributes
    const lo=new Vector3(Infinity,Infinity,Infinity),hi=new Vector3(-Infinity,-Infinity,-Infinity)
    const point=new Vector3()
    for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===spine.length) {
      assert.equal(skinWeight.getX(i),1)
      point.fromBufferAttribute(position,i)
      lo.min(point);hi.max(point)
    }
    const size=hi.sub(lo)
    assert.ok(size.x>.041&&size.x<.051&&size.y/size.x>.81&&size.z/size.x>.8)
    const seat=new Vector3().fromArray(shellAperture),center=new Vector3()
    const sample=makeAnimalMotion({model,ground:makeSurface({height:(x,z)=>.0023*Math.sin(74*x+48*z)})})
    for(let i=0;i<236;i++) {
      const t=i/60,pose=sample({seconds:t,alarm:(Math.sin(4*t)+1)*.5})
      const shell=pose.skin[spine.length]
      assert.ok(Math.abs(shell.determinant()-1)<1e-8)
      center.set(0,0,0)
      for(let j=5;j<=9;j++)center.add(point.copy(seat).applyMatrix4(pose.skin[j]))
      assert.ok(center.multiplyScalar(.2).distanceTo(point.copy(seat).applyMatrix4(shell))<1e-7)
    }
  }
})
