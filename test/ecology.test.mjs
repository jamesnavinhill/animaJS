import { test } from 'node:test'
import assert from 'node:assert/strict'
import { animalSpecies,regionalAnimalKeys } from '../src/animals.js'
import { animalActivity, habitatRules, selectAnimals, biomes } from '../src/ecology.js'

test('the 210 regional templates have valid, reachable presets and 53 other templates stay opt-in',()=>{
  assert.equal(regionalAnimalKeys.length,210)
  assert.deepEqual(Object.keys(habitatRules).sort(),[...regionalAnimalKeys].sort())
  const active=new Set()
  for(const biome of Object.keys(biomes)) for(const month of [1,4,5,7,9,11]) for(const hour of [9,19,23]) {
    for(const weather of ['sun','rain']){
      const site={biome,month,hour,weather}
      const keys=selectAnimals(site)
      for(const key of keys) {
        const rule=animalActivity(key,site)
        assert.ok(rule.active&&rule.reason===null&&rule.layer===habitatRules[key].layer)
        active.add(key)
      }
    }
  }
  assert.deepEqual([...active].sort(),[...regionalAnimalKeys].sort())
  for(const key of Object.keys(animalSpecies)) if(!active.has(key)) {
    assert.equal(animalActivity(key,{biome:'meadow'}).active,false)
  }
})
test('moisture after rain, water access, seasons, darkness and light pollution',()=>{
  const ready=(key,conditions)=>animalActivity(key,{biome:'meadow',...conditions}).active
  for(const key of ['common-frog','earthworm']) {
    assert.equal(ready(key,{weather:'rain'}),true)
    assert.equal(ready(key,{hour:19,moisture:0.73}),true)
    assert.equal(ready(key,{moisture:0.2}),false)
    assert.equal(ready(key,{season:'winter',weather:'rain'}),false)
  }
  assert.ok(ready('tree-frog',{biome:'pond'}))
  assert.ok(!ready('tree-frog',{biome:'pond',nearWater:false,weather:'rain'}))
  assert.ok(!ready('marsh-frog',{weather:'rain'}))
  assert.ok(ready('fire-salamander',{biome:'woodland',weather:'rain'}))
  assert.ok(!ready('alpine-salamander',{biome:'woodland',weather:'rain'}))
  assert.ok(ready('alpine-salamander',{biome:'alpine',weather:'rain'}))
  assert.ok(!ready('common-blue',{flowers:false}))
  assert.ok(ready('common-blue',{flowers:true}))
  assert.ok(!ready('common-blue',{weather:'rain'}))
  for(const species of ['glow-worm','lesser-glow-worm']) {
    assert.ok(!ready(species,{hour:19,sunset:21.5}))
    assert.ok(ready(species,{hour:21.7,sunset:21.5}))
    assert.ok(ready(species,{hour:1,month:6}))
    assert.ok(!ready(species,{hour:23,month:8}))
    assert.ok(!ready(species,{hour:23,artificialLight:true}))
    assert.ok(!ready(species,{hour:23,weather:'rain'}))
  }
  assert.ok(!ready('kestrel',{hour:23}))
  assert.ok(ready('barn-owl',{hour:23}))
  assert.ok(!ready('edible-dormouse',{hour:23,month:1,biome:'woodland'}))
})
test('tile inputs reject unknown keys and inconsistent environment values',()=>{
  assert.throws(()=>animalActivity('constructor',{biome:'meadow'}),RangeError)
  for(const invalid of [{biome:'unnamed'},{hour:24},{hour:NaN},{month:13},{month:0},{moisture:1.1},
    {sunrise:12,sunset:11},{weather:'unknown'},{cover:-1},{season:'none'}]) {
    assert.throws(()=>selectAnimals({biome:'garden',...invalid}),RangeError)
  }
})
