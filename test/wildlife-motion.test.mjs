import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Group,Vector3} from 'three'
import {animalSpecies,animalLibrary,animalPackFiles,disposeAnimalLibrary,regionalAnimalKeys,makeSurface} from '../src/index.js'
import {animalActivity,habitatRules} from '../src/ecology.js'
import {makeWildlifePose,makeWildlifeLayer} from '../src/wildlife-motion.js'
import {createWildlife} from '../src/wildlife.js'
import {setupFor} from '../example/encounters.js'

const models=new Map()
for(const pack of new Set(regionalAnimalKeys.map(k=>animalSpecies[k].pack))) {
  const b=await readFile(new URL('../assets/'+animalPackFiles(pack).far,import.meta.url))
  const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  for(const [key,model] of animalLibrary(gltf))models.set(key,model)
}
after(()=>disposeAnimalLibrary(models))

test('the 210 regional motion samplers can be driven by the same world interface with far assets only',()=>{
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
  assert.equal(count,210)
})

test('a waterline separates planted bank poses from swimming, floating and feeding',()=>{
  for(const key of ['eurasian-beaver','coypu','muskrat','water-vole','otter']) {
    const world=createWildlife({site:{biome:'river',nearWater:true},animals:[{key,restFor:4}]})
    const actor=world.get(1),model=models.get(key)
    const ground=makeSurface(),water=makeSurface({origin:new Vector3(0,1.3,0)})
    const onLand=makeWildlifePose({world,actor,model,ground})
    const inWater=makeWildlifePose({world,actor,model,ground,water})
    for(const [state,mode] of [['rest','idle'],['feed','forage'],['freeze','alert']]) {
      actor.state=state
      const dry=onLand(1),wet=inWater(1)
      assert.equal(dry.gait,key==='otter'&&state==='rest'?'rest':mode,key)
      // A forager can rake with a forepaw while both hocks stay on land.
      const paws=state==='feed'?dry.paws.slice(2):dry.paws
      assert.ok(paws.every(p=>p.planted),key+' '+state)
      assert.equal(wet.gait,mode,key)
      assert.ok(wet.paws.every(p=>!p.planted),key)
      assert.ok(wet.position.y>1&&wet.position.y<1.38,key)
    }
    actor.state='wander'
    actor.vx=world.profiles[key].speed
    assert.equal(onLand(2).gait,'walk',key)
    assert.equal(inWater(2).gait,'swim',key)
  }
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

test('foals, deer and kittens keep their facing and support through family turns',()=>{
  const ground=makeSurface(),joint=new Vector3()
  for(const name of ['stable','pasture','kittens','wolf','deer','boar']){
    const world=createWildlife(setupFor(name)),layer=makeWildlifeLayer({parent:new Group(),world,ground,models})
    const first=name==='wolf'?world.actors[2]:world.actors[0]
    const x=first.x,z=first.z,c=Math.cos(first.heading),s=Math.sin(first.heading)
    const previous=new Map(),residual=[]
    for(let i=0;i<286;i++){
      const d=6-5.85*Math.min(1,i/192)
      world.step(1/60,{players:[{x:x+d*c,z:z+d*s}]})
      layer.update()
      for(const [id,pose] of layer.poses){
        const actor=world.get(id),model=models.get(actor.key)
        if(!pose.paws?.[0].bindToe||actor.captor!=null)continue
        const H=-model.foot*pose.scale
        const last=previous.get(id)
        if(last&&last.i===i-1){
          assert.ok(last.forward.dot(pose.forward)>.946,actor.key+' flips at '+i)
          for(const [index,paw] of pose.paws.entries()){
            const prev=last.feet[index]
            if(!prev.down||!(paw.planted||paw.toeDown))continue
            // Evaluate the terminal joint, including the actual blend.
            joint.copy(paw.bindToe).applyMatrix4(pose.skin[21+4*index])
            joint.x*=pose.aspect??1
            joint.multiplyScalar(pose.scale)
            const real=pose.position.clone().addScaledVector(pose.forward,joint.x)
              .addScaledVector(pose.up,joint.y).addScaledVector(pose.across,joint.z)
            assert.ok(real.distanceTo(paw.toe)<H*.0001,actor.key+' toe differs from skin')
            residual.push(real.distanceTo(prev.toe)/H)
          }
        }
        previous.set(id,{i,forward:pose.forward.clone(),feet:pose.paws.map(p=>({down:p.planted||p.toeDown,toe:p.toe.clone()}))})
        const parent=actor.leader!=null&&layer.poses.get(actor.leader)
        if(parent){
          const q=world.get(actor.leader),p=world.profiles[actor.key],adult=world.profiles[q.key]
          const room=(p.clearance*actor.rigLength+adult.clearance*q.rigLength)*.395
          assert.ok(Math.hypot(parent.position.x-pose.position.x,parent.position.z-pose.position.z)>room,actor.key+' crossed parent at '+i)
        }
      }
    }
    residual.sort((a,b)=>a-b)
    const p99=residual[Math.floor(.99*residual.length)]
    assert.ok(residual.length>60&&p99<.044,name+' 99th percentile toe displacement '+p99)
    layer.dispose()
  }
})

test('maturing changes the rig without teleporting the animal or losing the ground',()=>{
  for(const key of ['roe-fawn','red-deer-calf','foal','calf','lamb','goat-kid','piglet','boar-piglet',
    'kitten','persian-kitten','norwegian-forest-kitten','siamese-kitten']){
    const rule=habitatRules[key]
    const world=createWildlife({site:{biome:rule.biomes[0],hour:14,month:7},
      animals:[{key,x:0,z:0,heading:0,age:.9999,sex:'f',restFor:1}]})
    const a=world.actors[0],ground=makeSurface({height:(x,z)=>.054*x+.043*z})
    const layer=makeWildlifeLayer({parent:new Group(),world,ground,models})
    layer.update()
    const old=layer.poses.get(a.id),before=old.position.clone(),height=-models.get(key).foot*old.scale
    world.step(1/30)
    layer.update()
    const next=layer.poses.get(a.id)
    assert.equal(a.grewFrom,key)
    assert.notEqual(a.key,key)
    assert.ok(Math.abs(-models.get(a.key).foot*next.scale-height)<height*.025,key+' hip height')
    assert.ok(before.distanceTo(next.position)<height*.116,key+' moved at maturity')
    for(const pose of [old,next])for(const pad of pose.paws)if(pad.toeDown||pad.planted){
      assert.ok(Math.abs(pad.toe.y-.054*pad.toe.x-.043*pad.toe.z)<height*.008,key+' lost ground')
    }
    layer.dispose()
  }
})
