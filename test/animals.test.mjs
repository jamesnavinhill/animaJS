import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Group, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { animalPacks,animalSpecies,insectPacks,animalPackFiles,animalLibrary,disposeAnimalLibrary,birdKeys,
  makeAnimalGroup,makeAnimalMotion,makeAnimalView,makeSurface } from '../src/index.js'
import { makeKestrelHunt, makeVoleHunt, voleHunters } from '../src/hunt.js'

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

test('all 151 distant models work from a single GLB with no detailed slots or camera dependency',async()=>{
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
  assert.equal(count,151)
})

test('151 animal models in 21 lazy packs, with a matching high and low mesh for each new animal',()=>{
  const keys=Object.keys(animalSpecies)
  assert.equal(keys.length,151)
  assert.equal(Object.keys(animalPacks).length,21)
  assert.equal(Object.keys(packs).length,10)
  assert.equal(birdKeys.length,56)
  assert.equal(models.size,67)
  const count=kind=>keys.filter(key=>animalSpecies[key].kind===kind).length
  assert.deepEqual(['insect','annelid','amphibian','mammal','bird'].map(count),[85,1,5,4,56])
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
const snapshot=p=>JSON.stringify([p.position,p.up,p.forward,p.bank,p.pitch,p.state,p.transforms])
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
  for(const key of ['common-vole','common-frog','earthworm','fire-salamander','mallard','starling']) {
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
          const lift=Math.max(0,Math.sin(seconds*cycle+phase+j*Math.PI))*0.204*(leg.elements[13]-model.foot)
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
  assert.equal(count,13*2*3*24*2)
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
