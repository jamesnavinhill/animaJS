import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Group,Vector3} from 'three'
import {animalSpecies,animalLibrary,animalPackFiles,disposeAnimalLibrary,regionalAnimalKeys,makeSurface} from '../src/index.js'
import {animalActivity,habitatRules} from '../src/ecology.js'
import {makeWildlifeLayer} from '../src/wildlife-motion.js'
import {createWildlife} from '../src/wildlife.js'
import {setupFor} from '../example/encounters.js'

const models=new Map()
for(const pack of new Set(regionalAnimalKeys.map(k=>animalSpecies[k].pack))) {
  const b=await readFile(new URL('../assets/'+animalPackFiles(pack).far,import.meta.url))
  const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  for(const [key,model] of animalLibrary(gltf))models.set(key,model)
}
after(()=>disposeAnimalLibrary(models))

test('the 118 regional motion samplers can be driven by the same world interface with far assets only',()=>{
  let count=0
  for(const key of regionalAnimalKeys) {
    const rule=habitatRules[key]
    const site={biome:rule.biomes[0],month:Math.max(rule.start,Math.min(rule.end,6)),moisture:.9,
      cover:.82,nearWater:true,hour:['night','dusk','glow','crepuscular'].includes(rule.cycle)?19:14}
    assert.ok(animalActivity(key,site).active,key)
    const world=createWildlife({site,animals:[{key,id:'subject'}]})
    const parent=new Group(),layer=makeWildlifeLayer({parent,world,models})
    for(let i=0;i<42;i++) {
      world.step(1/30,{players:i>30?[{x:0,z:0}]:[]})
      const {visible,calls,triangles,far}=layer.update()
      if(!world.get('subject').hidden) {
        assert.equal(visible,1,key)
        assert.ok(calls>0&&triangles>0&&far===1,key)
        const pose=layer.poses.get('subject')
        assert.ok(Number.isFinite(pose.position.lengthSq()+pose.up.lengthSq()),key)
        if(!i)count++
      } else assert.equal(visible,0)
    }
    layer.dispose()
    assert.equal(parent.children.length,0)
    assert.throws(()=>layer.update(),/Disposed/)
  }
  assert.equal(count,118)
})

test('interactions retain ground contact and attach a carried animal to the actual grip',()=>{
  for(const [id,predator] of [['kestrel','kestrel'],['rain','blackbird'],['cat','domestic-cat']]) {
    const parent=new Group()
    const ground=makeSurface({up:new Vector3(0,-1,0),forward:new Vector3(1,0,0)})
    const world=createWildlife(setupFor(id)),layer=makeWildlifeLayer({world,parent,models,ground})
    let contact=0,held=0
    for(let i=1;i<=287;i++) {
      world.step(1/60)
      layer.update()
      const a=world.get(1),p=layer.poses.get(1)
      assert.equal(a.key,predator)
      if(!p||a.carry==null)continue
      const victim=world.get(a.carry),q=layer.poses.get(a.carry),age=world.time-a.since
      assert.ok(q)
      if(age<.06) {
        const height=q.position.dot(ground.frame.up)+models.get(victim.key).foot*q.scale
        assert.ok(height>-.001,keyFor(id,i,height))
        contact++
      }
      if(age>.42) {
        assert.ok(p.grip.distanceTo(q.position)<.02)
        held++
      }
    }
    assert.ok(contact>=2&&held>10,id)
    layer.dispose()
  }
  function keyFor(id,i,height) {return id+' grip at frame '+i+' was below ground by '+(-height)}
})

test('streamed packs, early culling, render cadence, reused IDs and release leave no ghost group',()=>{
  const parent=new Group(),library=new Map()
  const key='domestic-cat',world=createWildlife({animals:[{key,id:'pair'}]})
  let samples=0
  const ground=makeSurface({height:()=>{samples++;return 0}})
  const layer=makeWildlifeLayer({parent,world,models:library,ground})
  assert.equal(layer.update().missing,1)
  assert.ok(layer.missing.has(key))
  library.set(key,models.get(key))
  const view={eye:new Vector3(65,0,0),visible:()=>false,nearSpans:19,closeSpans:3}
  assert.equal(layer.update(view).sampled,0)
  assert.equal(samples,1,'culled ground animal must not compute the slope or sample its feet')
  view.visible=()=>true
  assert.equal(layer.update(view).sampled,1)
  world.step(1/60)
  assert.equal(layer.update(view).sampled,0)
  assert.equal(layer.stats.far,1)
  const old=layer.poses.get('pair')
  world.despawn('pair')
  assert.equal(layer.update().calls,0)
  world.spawn({key,id:'pair',x:1.04})
  assert.equal(layer.update().calls,1)
  assert.notEqual(layer.poses.get('pair'),old)
  const streamed=layer.poses.get('pair')
  library.clear()
  assert.equal(layer.update().calls,0)
  assert.equal(layer.root.children.length,0)
  library.set(key,models.get(key))
  assert.equal(layer.update().calls,1)
  assert.notEqual(layer.poses.get('pair'),streamed)
  layer.dispose()
  assert.equal(parent.children.length,0)
})

test('aerial hunters keep forward speed through interception and use the local vertical over a steep bank',()=>{
  for(const id of ['swallow','dusk']) {
    const world=createWildlife(setupFor(id)),parent=new Group()
    const ground=makeSurface({up:new Vector3(0,-1,0),height:(x,z)=>1.18*z+.036*Math.sin(x*11)})
    const layer=makeWildlifeLayer({parent,world,models,ground})
    const point=new Vector3()
    let strikes=0
    for(let i=0;i<130;i++) {
      world.step(1/30)
      layer.update()
      const a=world.get(1),display=world.interpolate(1),pose=layer.poses.get(1)
      if(i>8) assert.ok(Math.hypot(a.vx,a.vz)>1.21,id+' lost speed at '+world.time)
      if(a.state==='snatch')strikes++
      ground.point(display.x,display.z,world.time,point)
      assert.ok(Math.hypot(point.x-pose.position.x,point.z-pose.position.z)<1e-6,id)
      assert.ok(pose.up.dot(ground.frame.up)>.999,id)
      assert.ok(Math.abs(a.bank)<=.473&&Math.abs(a.pitch)<=.647)
    }
    assert.ok(strikes>0&&world.events.some(e=>e.type==='catch'&&e.actor===1))
    layer.dispose()
  }
})

test('pond fish split at an observer, stay in the water and rejoin the school',()=>{
  const world=createWildlife(setupFor('stream'))
  world.step(1.92)
  const fish=world.get(1),players=[{x:fish.x+.046,z:fish.z+.104,radius:.036}]
  world.step(.5,{players})
  const school=world.actors
  assert.ok(school.every(a=>a.state==='flee'&&a.y<-.141&&a.patch==null))
  world.step(1,{players})
  assert.ok(school.every(a=>!a.hidden&&a.y>=-.254&&a.y<-.14))
  assert.ok(new Set(school.map(a=>a.x.toFixed(2)+','+a.z.toFixed(2))).size>=8)
  world.step(8)
  assert.ok(school.every(a=>a.state==='group'&&!a.hidden))
  assert.ok(world.events.some(e=>e.type==='return'))
})

test('a frog completes its hop before extending the tongue, then retracts it after the catch',()=>{
  const world=createWildlife(setupFor('frog')),layer=makeWildlifeLayer({world,parent:new Group(),models})
  let lifted=false,extended=false
  for(let i=0;i<162;i++) {
    world.step(1/60)
    layer.update()
    const a=world.get(1)
    if(a.hop&&a.y>.009)lifted=true
    const tongue=layer.root.getObjectByName('Frog tongues')
    if(tongue?.visible&&tongue.count) {
      assert.ok(lifted&&a.y===0&&!a.hop)
      extended=true
    }
  }
  assert.ok(lifted&&extended)
  assert.equal(layer.root.getObjectByName('Frog tongues').visible,false)
  layer.dispose()
})
