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

test('a plain raised refuge produces a grounded approach, oriented paws and a descent',()=>{
  const tree={id:'trunk',kind:'tree',x:1.55,y:1.22,z:0,cover:.55}
  const world=createWildlife({site:{biome:'woodland'},animals:[{key:'red-squirrel',id:'s',heading:0}],patches:[tree]})
  const layer=makeWildlifeLayer({parent:new Group(),world,models})
  const model=models.get('red-squirrel')
  const bind=new Vector3(),skinned=new Vector3(),joint=new Vector3(),nose=new Vector3()
  const {position,skinIndex,skinWeight}=model.parts[0].geo.attributes
  const a=world.get('s'),stages=new Set()
  const grips=[null,null,null,null]
  let regrips=0
  let contacts=0,descended=false
  for(let i=0;i<400;i++) {
    world.step(1/60,{players:i<88?[{x:-.25,z:0}]:[]})
    layer.update()
    const pose=layer.poses.get('s')
    if(a.climb)stages.add(a.climb.stage)
    if(a.climb?.stage==='approach') {
      assert.equal(a.y,0)
      assert.ok(pose.up.y>.99)
    }
    if(pose&&a.climb?.stage!=='approach'&&a.climb) {
      nose.fromArray(model.anchors.nose).applyMatrix4(pose.skin[9])
      const height=v=>pose.position.y+pose.forward.y*v.x+pose.up.y*v.y+pose.across.y*v.z
      assert.ok(height(nose)>.001,'the muzzle clears the ground through the pivot')
      let held=0
      for(const [index,paw] of pose.paws.entries()){
        for(const v of [paw.position,paw.toe]){
          assert.ok(v.y>=-1e-5&&v.x<=tree.x+1e-5,'swing clears both planes at the base')
        }
        if(paw.planted){
          held++
          if(grips[index])assert.ok(grips[index].distanceTo(paw.position)<1e-5,'claw slid while bearing weight')
          else if(a.climb.stage==='turn')regrips++
        }
        grips[index]=paw.planted?paw.position.clone():null
      }
      assert.ok(held>=2,'another pair must be gripping while the squirrel moves a paw')
      for(let j=0;j<position.count;j++){
        const primary=skinIndex.getX(j)
        if(primary<3||primary>=18)continue
        bind.fromBufferAttribute(position,j)
        skinned.setScalar(0)
        for(let k=0;k<4;k++){
          const weight=skinWeight.getComponent(j,k)
          if(weight)skinned.addScaledVector(joint.copy(bind).applyMatrix4(pose.skin[skinIndex.getComponent(j,k)]),weight)
        }
        assert.ok(height(skinned)>-.001,'skinned head and tail clear the ground')
        const x=pose.position.x+pose.forward.x*skinned.x+pose.up.x*skinned.y+pose.across.x*skinned.z
        assert.ok(x<tree.x+.001,'skinned head and tail clear the bark')
      }
    }
    if(a.y>.47&&a.y<.89&&pose) {
      assert.ok(pose.up.x<-.99)
      assert.ok(pose.forward.y*(a.climb.stage==='descent'?-1:1)>.99)
      for(const paw of pose.paws)if(paw.planted) {
        assert.ok(Math.abs(paw.position.x-tree.x)<.004)
        assert.ok(Math.abs(paw.toe.x-tree.x)<.007)
        assert.ok(paw.up.x<-.99)
        contacts++
      }
    }
    if(!a.climb&&stages.has('descent')) {
      assert.equal(a.y,0)
      descended||=pose?.up.y>.99
    }
  }
  assert.deepEqual([...stages],['approach','ascent','perch','turn','descent'])
  assert.ok(contacts>12&&descended)
  assert.ok(regrips>=4,'the squirrel must change its grip through the turn')
  layer.dispose()
})

test('a leaning host contact supplies the root, forward direction and soles on an inverted chart',()=>{
  const ground=makeSurface({up:new Vector3(0,-1,0)})
  const x=1.3,lean=.33
  const world=createWildlife({site:{biome:'woodland'},
    animals:[{key:'red-squirrel',id:'s',heading:0}],
    patches:[{id:'trunk',kind:'cavity',x,y:1,z:0,cover:.36}],
    climbAt(id,u,t,out) {
      assert.equal(id,'trunk')
      assert.ok(u>=0&&u<=1)
      Object.assign(out.position,{x:x+lean*u,y:u,z:.048*Math.sin(t*2)})
      Object.assign(out.normal,{x:-1,y:lean,z:0})
      Object.assign(out.tangent,{x:lean,y:1,z:0})
      return out
    },
  })
  const layer=makeWildlifeLayer({parent:new Group(),world,models,ground})
  const normal=new Vector3(-1,-lean,0).normalize(),tangent=new Vector3(lean,-1,0).normalize()
  const a=world.get('s')
  let contacts=0,climbed=false,descended=false
  for(let i=0;i<200;i++) {
    world.step(1/30,{players:i<29?[{x:-.3,z:0}]:[]})
    layer.update()
    if(a.y<.45||a.y>.78)continue
    const pose=layer.poses.get('s'),down=a.climb.stage==='descent'
    assert.ok(pose.up.dot(normal)>.999)
    assert.ok(pose.forward.dot(tangent)*(down?-1:1)>.999)
    assert.ok(Math.abs(a.x-x-lean*a.y)<1e-8)
    for(const paw of pose.paws)if(paw.planted) {
      assert.ok(Math.abs(paw.position.x-x+lean*paw.position.y)<.004)
      assert.ok(paw.up.dot(normal)>.999)
      contacts++
    }
    if(down)descended=true
    else climbed=true
  }
  assert.ok(climbed&&descended&&contacts>12)
  layer.dispose()
})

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

test('a change of gait transfers support without planting a lifted paw',()=>{
  const sole=new Vector3()
  for(const key of ['red-fox','domestic-cat']){
    const world=createWildlife({site:{biome:'hedgerow'},animals:[{key,id:'subject'}]})
    const layer=makeWildlifeLayer({parent:new Group(),world,models})
    let previous='',stopped=false,loaded=0
    try {
      for(let i=0;i<240;i++){
        world.step(1/60,{players:i>=30?[{x:.02,z:.05}]:[]})
        layer.update()
        const pose=layer.poses.get('subject')
        if(!pose)continue
        if(previous==='run'&&pose.gait==='idle')stopped=true
        previous=pose.gait
        let contact=false
        for(const [j,paw] of pose.paws.entries())if(paw.planted){
          sole.copy(paw.bindSole).applyMatrix4(pose.skin[21+4*j])
          const height=pose.position.y+sole.y*pose.scale
          assert.ok(Math.abs(height)<.002&&Math.abs(height-paw.position.y)<1e-6,
            key+' paw '+j+' at frame '+i+' supported '+height+' m above the floor')
          contact=true
        }
        if(contact)loaded++
      }
      assert.ok(stopped&&loaded>180,key+' must brake and regain stance')
    } finally { layer.dispose() }
  }
})

test('a suspended stride lands promptly when an animal brakes in flight',()=>{
  for(const [key,seed] of [['domestic-cat',7],['red-fox',48]]){
    const world=createWildlife({seed,site:{biome:'hedgerow'},animals:[{key,id:'subject',heading:0}]})
    const layer=makeWildlifeLayer({parent:new Group(),world,models})
    let previous,stopped=-1,landed=false
    try{
      for(let f=0;f<180;f++){
        world.step(1/60,{players:f>=30?[{x:.02,z:.05}]:[]})
        layer.update()
        const pose=layer.poses.get('subject')
        if(!pose)continue
        if(previous==='run'&&pose.gait==='idle')stopped=f
        if(stopped>=0&&pose.paws.some(p=>p.planted&&Math.abs(p.position.y)<.001)){
          assert.ok(f-stopped<=3,key+' did not catch its weight within 50 ms')
          landed=true
          break
        }
        previous=pose.gait
      }
      assert.ok(landed,key+' must brake and land')
    }finally{layer.dispose()}
  }
})

test('a reused pose carries all four paws with its root',()=>{
  const world=createWildlife({site:{biome:'hedgerow'},animals:[{key:'brown-hare',id:'hare'}]})
  const layer=makeWildlifeLayer({parent:new Group(),world,models})
  const view={eye:new Vector3(30,0,0),nearSpans:14,closeSpans:4,visible:()=>true}
  let local,reused=0
  try{
    for(let i=0;i<120;i++){
      world.step(1/60)
      const {sampled}=layer.update(view)
      const pose=layer.poses.get('hare')
      if(!pose)continue
      const offsets=pose.paws.flatMap(p=>[p.position,p.toe]).map(v=>v.clone().sub(pose.position))
      if(sampled)local=offsets
      else{
        reused++
        for(const [j,v] of offsets.entries())assert.ok(v.distanceTo(local[j])<1e-8)
      }
    }
    assert.ok(reused>0)
  }finally{layer.dispose()}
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
