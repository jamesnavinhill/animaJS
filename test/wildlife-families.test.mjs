import test from 'node:test'
import assert from 'node:assert/strict'
import {createWildlife,wildlifeProfiles} from '../src/wildlife.js'
import {regionalAnimalKeys} from '../src/animals.js'

const animal=(key,x=0,z=0,args={})=>({key,x,z,hunger:0.14,energy:0.81,...args})
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

test('family links and sex-specific adult models cover every regional rule',()=>{
  assert.equal(Object.keys(wildlifeProfiles).length,regionalAnimalKeys.length)
  for(const [key,p] of Object.entries(wildlifeProfiles)) {
    if(p.young) {
      const young=wildlifeProfiles[p.young]
      assert.ok(young?.juvenile,`${key} → ${p.young} must be a juvenile`)
      assert.ok(young.mother&&young.adultMale&&young.adultFemale,key)
    }
    if(p.juvenile) {
      for(const parent of [p.mother,p.adultMale,p.adultFemale]) assert.ok(wildlifeProfiles[parent],`${key} → ${parent}`)
    }
  }
  const split=createWildlife({animals:[animal('red-deer'),animal('red-hind')]})
  assert.equal(split.get(1).sex,'m')
  assert.equal(split.get(2).sex,'f')
})

test('an explicitly spawned juvenile starts young and only matures when due',()=>{
  for(const [key,p] of Object.entries(wildlifeProfiles)){
    if(!p.juvenile)continue
    const world=createWildlife({site:{biome:'farmland'},animals:[{key}]})
    assert.equal(world.get(1).age,0,key)
    world.step(1/30)
    assert.equal(world.get(1).key,key)
    assert.ok(world.get(1).age<.01,key)
    assert.ok(!world.events.some(e=>e.type==='mature'),key)
  }
  const born=createWildlife({animals:[{key:'red-deer-calf',age:1,sex:'m'}]})
  born.step(1/30)
  assert.equal(born.get(1).key,'red-deer')
})

test('an unlinked young animal finds the right parent across farm breeds',()=>{
  for(const [key,younger] of [['grey-horse','foal'],['draft-horse','foal'],['pony','foal'],
    ['simmental-cow','calf'],['highland-cow','calf'],['saddleback-pig','piglet']]) {
    const world=createWildlife({site:{biome:'farmland'},animals:[
      animal('goat',.35,0,{sex:'f'}),animal(key,1,0,{sex:'f'}),animal(younger,0,0,{age:.46})
    ]})
    world.step(.5)
    assert.equal(world.get(3).leader,2,key)
    assert.equal(world.get(3).state,'group',key)
  }
})

test('December and January breeding windows wrap cleanly; February stays closed',()=>{
  function boar(month) {
    return createWildlife({limit:4,needRate:6,site:{biome:'meadow',month},
      patches:[{kind:'thicket',x:0,z:0,cover:0.95,radius:0.8}],animals:[
        animal('wild-sow',-0.06,0,{sex:'f'}),animal('wild-boar',0.06,0,{sex:'m',heading:Math.PI})
      ]})
  }
  for(const month of [12,1]) {
    const world=boar(month)
    world.step(10)
    assert.ok(world.events.some(e=>e.type==='pair'),`month ${month}`)
    assert.ok(world.events.some(e=>e.type==='birth'&&e.other==='boar-piglet'),`month ${month}`)
    const birth=world.events.find(e=>e.type==='birth')
    assert.equal(world.get(birth.target).key,'boar-piglet')
    assert.equal(world.get(birth.target).leader,birth.actor)
  }
  const closed=boar(2)
  closed.step(10)
  assert.ok(!closed.events.some(e=>e.type==='pair'||e.type==='birth'))
})

test('births use the catalogued juvenile across wild and domestic families',()=>{
  const cases=[
    ['red-hind','red-deer','meadow',10,'red-deer-calf'],
    ['roe-doe','roe-deer','meadow',8,'roe-fawn'],
    ['wild-sow','wild-boar','meadow',12,'boar-piglet'],
    ['brown-hare','brown-hare','meadow',5,'leveret'],
    ['wild-rabbit','wild-rabbit','garden',5,'rabbit-kit'],
    ['cow','bull','farmland',10,'calf'],
    ['sheep','ram','farmland',10,'lamb'],
    ['horse','horse','farmland',5,'foal'],
    ['pig','pig','farmland',5,'piglet'],
    ['domestic-cat','domestic-cat','garden',5,'kitten'],
    ['goat','billy-goat','farmland',9,'goat-kid'],
    ['hen','rooster','farmland',5,'chick']
  ]
  for(const [female,male,biome,month,young] of cases) {
    const nest=wildlifeProfiles[female].nursery[0]
    const world=createWildlife({limit:4,needRate:6,site:{biome,month},
      patches:[{kind:nest,x:0,z:0,cover:0.95,radius:0.8}],animals:[
        animal(female,-0.06,0,{sex:'f'}),animal(male,0.06,0,{sex:'m',heading:Math.PI})
      ]})
    world.step(10)
    const birth=world.events.find(e=>e.type==='birth')
    assert.ok(birth,`${female} should produce a litter or young`)
    assert.equal(birth.other,young,`${female} offspring key`)
    const child=world.get(birth.target)
    assert.equal(child.key,young)
    assert.equal(child.leader,birth.actor)
  }

  const noYoung=createWildlife({limit:4,needRate:6,site:{biome:'meadow',month:11},
    patches:[{kind:'thicket',x:0,z:0,cover:0.95,radius:0.8}],animals:[
      animal('fallow-doe',-0.06,0,{sex:'f'}),animal('fallow-deer',0.06,0,{sex:'m',heading:Math.PI})
    ]})
  noYoung.step(10)
  assert.ok(!noYoung.events.some(e=>e.type==='pair'||e.type==='birth'))
  assert.equal(noYoung.count('fallow-doe'),1)
})

test('juveniles mature in place, keep their leader and update model counts',()=>{
  const world=createWildlife({site:{biome:'meadow',month:10},animals:[
    animal('red-hind',0,0,{id:101,sex:'f'}),
    animal('red-deer',2,0,{id:102,sex:'m'}),
    animal('red-deer-calf',0.3,0,{id:103,sex:'m',age:0.9999}),
    animal('red-deer-calf',0.6,0,{id:104,sex:'f',age:0.9999})
  ]})
  const before=world.get(103).scale
  world.step(0.1)
  assert.equal(world.get(103).key,'red-deer')
  assert.equal(world.get(104).key,'red-hind')
  assert.equal(world.get(103).id,103)
  assert.equal(world.get(104).id,104)
  assert.equal(world.get(103).leader,101)
  assert.equal(world.get(104).leader,101)
  assert.ok(world.get(103).scale>before)
  assert.equal(world.count('red-deer-calf'),0)
  assert.equal(world.count('red-deer'),2)
  assert.equal(world.count('red-hind'),2)
  assert.deepEqual(world.events.filter(e=>e.type==='mature').map(e=>[e.actor,e.key,e.other]),[
    [103,'red-deer','red-deer-calf'],[104,'red-hind','red-deer-calf']
  ])
})

test('calves follow a parent and grazing herds keep personal space',()=>{
  const family=createWildlife({site:{biome:'meadow',month:10},animals:[
    animal('red-hind',0,0,{id:1,sex:'f'}),
    animal('red-deer',4,0,{id:2,sex:'m'}),
    animal('red-deer-calf',1,0,{id:3,sex:'f',age:0.2})
  ]})
  family.step(1)
  assert.equal(family.get(3).leader,1)
  assert.ok(near(family.get(1),family.get(3))<0.8)

  const grazing=createWildlife({site:{biome:'meadow',month:10},patches:[{
    id:'shared-grass',kind:'grass',x:0,z:0,capacity:4,amount:4,regrowth:0,radius:0.3,cover:0.7
  }],animals:[
    animal('red-hind',-0.5,0,{id:11,sex:'f',hunger:0.64}),
    animal('red-hind',0.5,0,{id:12,sex:'f',hunger:0.64,heading:Math.PI})
  ]})
  grazing.step(1.2)
  assert.equal(grazing.events.filter(e=>e.type==='feed').length,2)
  const gap=near(grazing.get(11),grazing.get(12))
  assert.ok(gap>wildlifeProfiles['red-hind'].clearance*0.68,`grazing gap ${gap}`)
})

test('herd alarms spread, pheasants flush together, and wolves chase deer young',()=>{
  const alarm=createWildlife({site:{biome:'meadow',month:10},canSee:a=>a.id===1,animals:[
    animal('red-hind',0,0,{id:1,sex:'f'}),animal('red-deer-calf',3.3,0,{id:2,sex:'f',age:0.3})
  ]})
  alarm.step(0.1,{players:[{x:0,z:0}]})
  assert.ok(alarm.events.some(e=>e.type==='alarm'&&e.actor===1))
  assert.ok(alarm.events.some(e=>e.type==='alarm'&&e.actor===2))
  assert.equal(alarm.get(2).alarm,'observer')

  const pheasants=createWildlife({site:{biome:'farmland',month:7,hour:14},canSee:a=>a.id===21,animals:[
    animal('pheasant-hen',0,0,{id:21,sex:'f'}),animal('pheasant',1.35,0,{id:22,sex:'m'})
  ]})
  pheasants.step(0.1,{players:[{x:0,z:0}]})
  assert.ok(pheasants.events.some(e=>e.type==='alarm'&&e.actor===22))
  assert.equal(pheasants.get(22).state,'flush')

  const hunt=createWildlife({site:{biome:'meadow',month:10},animals:[
    animal('wolf',-1.4,0,{id:31,sex:'m',hunger:0.91}),
    animal('red-deer-calf',0,0,{id:32,sex:'f',age:0.35}),
    animal('red-hind',0.65,0.25,{id:33,sex:'f'})
  ]})
  hunt.step(1)
  assert.ok(hunt.events.some(e=>e.type==='spot'&&e.actor===31&&e.target===32))
  assert.ok(hunt.events.some(e=>e.type==='strike'&&e.actor===31))
  assert.ok(hunt.events.some(e=>e.type==='alarm'&&e.actor===33&&e.target===31))
})

test('stride phase is seeded, integrated in cycles and interpolated between ticks',()=>{
  const world=createWildlife({seed:1,site:{biome:'meadow',month:10},animals:[animal('red-hind')]})
  const actor=world.get(1),initial=actor.stridePhase
  assert.equal(initial,actor.phase/(2*Math.PI))
  world.step(1)
  assert.ok(actor.distance>0)
  assert.ok(actor.stridePhase>initial)
  const pose=world.interpolate(1,{},world.time-1/60)
  assert.ok(pose.distance<actor.distance)
  assert.ok(pose.stridePhase>initial&&pose.stridePhase<actor.stridePhase)

  const resting=createWildlife({animals:[animal('red-hind',0,0,{restFor:2})]})
  const phase=resting.get(1).stridePhase
  resting.step(0.5)
  assert.equal(resting.get(1).stridePhase,phase)
  assert.equal(resting.get(1).distance,0)
})
