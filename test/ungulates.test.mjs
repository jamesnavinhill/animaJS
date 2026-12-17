import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {makeSurface,offset} from '../src/frame.js'
import {hoofGaits,makeUngulate} from '../src/ungulates.js'
import {animalSpecies} from '../src/animals.js'

const models=new Map()
for(const name of ['deer','highlands','boars','equines','cattle','flock','farmyard']){
  const data=readFileSync(new URL('../assets/animals-'+name+'.glb',import.meta.url))
  const doc=JSON.parse(data.toString('utf8',20,20+data.readUint32LE(12)))
  for(const s of doc.scenes)if(s.extras.motion==='hoof')models.set(s.name,s.extras)
}
const flat=makeSurface(),slope=makeSurface({up:new Vector3(0,-1,0),radius:42,
  origin:new Vector3(0,-42,0),height:(x,z)=>.074*x-.047*z+.026*Math.sin(x*3.1+z*.87)})

test('each hoof follows its skin palette and keeps a fixed support point in walk, trot and gallop',()=>{
  assert.equal(models.size,41)
  assert.deepEqual([...models.keys()].sort(),Object.keys(animalSpecies).filter(k=>animalSpecies[k].motion==='hoof').sort())
  const tip=new Vector3(),world=tip.clone(),diff=tip.clone()
  for(const model of models.values())for(const ground of [flat,slope]) {
    const {feet,skin,height:h}=model.anchors
    const chain=animalSpecies[model.key].pack==='equines'||animalSpecies[model.key].pack==='cattle'
    assert.equal(skin,chain?38:34)
    if(chain)assert.equal(model.anchors.tailChain.length,5)
    for(const gait of hoofGaits(model.key).filter(g=>['walk','trot','canter','gallop'].includes(g))){
      const fn=makeUngulate({model,ground,activity:gait,phase:.39})
      const prev=feet.map(()=>({stance:false,last:new Vector3(),count:0}))
      let noSupport=0
      for(let f=0;f<=240;f++){
        const p=fn({seconds:f/120})
        if(p.paws.every(c=>!c.planted)) noSupport++
        for(let i=0;i<4;i++){
          const {position,up,planted}=p.paws[i],save=prev[i]
          tip.fromArray(feet[i]).applyMatrix4(p.skin[21+i*4])
          offset(world,p,tip.x,tip.y,tip.z)
          assert.ok(world.distanceTo(position)<1e-7)
          assert.ok(Math.abs(up.length()-1)<1e-7)
          if(planted){
            if(save.stance)assert.ok(diff.subVectors(position,save.last).length()<h*1e-6,model.key+' '+gait+' slip')
            else save.count++
          }
          if(f>0)assert.ok(position.distanceTo(save.last)<.19*h,model.key+' '+gait+' teleport')
          save.stance=planted
          save.last.copy(position)
        }
      }
      assert.ok(prev.every(row=>row.count>=1))
      if(gait==='gallop'||gait==='canter')assert.ok(noSupport>0)
      if(gait==='walk')assert.equal(noSupport,0)
    }
  }
})

test('jump clears four feet, lands on the forefeet, transfers load and turns without snapping',()=>{
  const joint=new Vector3()
  for(const model of models.values()){
    const fn=makeUngulate({model,activity:'jump'}),h=model.anchors.height
    const prev=model.anchors.feet.map(()=>({last:new Vector3(),k:new Vector3(),planted:false}))
    let apex=0,air=false,fore=false,hind=false
    const first=fn({seconds:0}).position.clone()
    for(let n=0;n<=4*120+5;n++){
      const pose=fn({seconds:n/120})
      apex=Math.max(apex,pose.rise)
      if(pose.paws.every(c=>!c.planted))air=true
      if(air&&pose.paws[0].planted)fore=true
      if(air&&pose.paws[2].planted){assert.ok(fore);hind=true}
      for(let i=0;i<4;i++){
        const {planted,position}=pose.paws[i],saved=prev[i]
        joint.fromArray(model.anchors.legs[i][1]).applyMatrix4(pose.skin[18+i*4])
        assert.ok(position.y>=-1e-6)
        if(planted)assert.ok(Math.abs(position.y)<1e-6)
        if(saved.planted&&planted)assert.ok(position.distanceTo(saved.last)<1e-6,model.key+' planted foot '+n)
        if(n>0){
          assert.ok(position.distanceTo(saved.last)<.129*h,model.key+' paw '+n)
          assert.ok(joint.distanceTo(saved.k)<.139*h,model.key+' knee '+n)
        }
        saved.last.copy(position)
        saved.k.copy(joint)
        saved.planted=planted
      }
    }
    assert.ok(air&&fore&&hind)
    assert.ok(apex>.2*h&&apex<.65*h)
    assert.ok(fn({seconds:16}).position.distanceTo(first)<1e-7)
  }
})

test('species-specific feeding, display and stiff-legged bounds stay seekable',()=>{
  for(const model of models.values()){
    const fn=makeUngulate({model}),nose=new Vector3(),h=model.anchors.height
    const list=hoofGaits(model.key)
    let low=Infinity
    for(const gait of list){
      const pose=fn({seconds:1.04,gait})
      const previous=pose.skin.flatMap(m=>m.toArray())
      assert.ok(previous.every(Number.isFinite))
      if(gait==='graze'||gait==='root'){
        for(let i=0;i<120;i++){
          const p=fn({seconds:i/30,gait})
          nose.fromArray(model.anchors.nose).applyMatrix4(p.skin[13])
          low=Math.min(low,(p.position.y+nose.y)/h)
        }
      }
      fn({seconds:-.38,gait:'jump'})
      assert.deepEqual(fn({seconds:1.04,gait}).skin.flatMap(m=>m.toArray()),previous)
    }
    assert.ok(low>.015&&low<.093,model.key+' muzzle to soil '+low)
    assert.equal(list.includes('pronk'),model.key.startsWith('fallow-'))
    assert.equal(list.includes('roar'),model.key==='red-deer')
    assert.equal(list.includes('root'),['boars','farmyard'].includes(animalSpecies[model.key].pack))
  }
})

test('late support rolls over a stationary toe, including on a curved trail',()=>{
  const trail=(t,out)=>out.set(4.3*Math.sin(.356*t),-4.3*Math.cos(.356*t))
  const edge=new Vector3(),world=new Vector3(),last=new Vector3()
  for(const key of ['horse','cow','pony','red-deer','fallow-deer','pig','goat','alpine-ibex']){
    const model=models.get(key),{toe,height:H,feet}=model.anchors
    assert.ok(toe>.012*H&&toe<.104*H)
    for(const gait of hoofGaits(model.key).filter(g=>['walk','trot','canter','gallop'].includes(g))){
      const fn=makeUngulate({model,path:trail,activity:gait})
      let before=false,rolls=0
      for(let i=0;i<720;i++){
        const pose=fn({seconds:i/240}),foot=pose.paws[0]
        const down=foot.toeDown&&!foot.planted
        if(down) {
          edge.fromArray(feet[0]);edge.x+=toe
          edge.applyMatrix4(pose.skin[21])
          offset(world,pose,edge.x,edge.y,edge.z)
          assert.ok(world.distanceTo(foot.toe)<1e-6)
          assert.ok(foot.position.y>-.000001&&Math.abs(world.y)<1e-6)
          if(before)assert.ok(last.distanceTo(world)<1e-6,key+' '+gait+' toe drift')
          else rolls++
          last.copy(world)
        }
        before=down
      }
      assert.ok(rolls>=2,key+' '+gait+' missing roll')
    }
  }
})

test('the tail follows the croup with delayed flexion instead of a fixed downward pose',()=>{
  const tip=new Vector3(),control=new Vector3()
  for(const model of models.values()) {
    const {tailChain:chain,height}=model.anchors
    if(!chain)continue
    const pose=makeUngulate({model,activity:'gallop',phase:.31})({seconds:.14})
    for(let i=0;i<4;i++){
      tip.fromArray(chain[i+1]).applyMatrix4(pose.skin[i===0?10:33+i])
      control.fromArray(chain[i+1]).applyMatrix4(pose.skin[34+i])
      assert.ok(tip.distanceTo(control)<.000001,model.key+' open tail chain')
    }
    assert.ok(tip.x<chain[4][0]-height*.19,model.key+' tail trails')
    assert.ok(pose.skin[14].determinant()>.99)
    assert.notDeepEqual(pose.skin[14].elements,pose.skin[15].elements)
  }
})

test('equines canter in three beats with a diagonal pair, never a slowed four-beat gallop',()=>{
  let found=0
  for(const [key,model] of models){
    const riding=animalSpecies[key].pack==='equines'
    assert.equal(hoofGaits(key).includes('canter'),riding)
    if(!riding)continue
    found++
    const sample=makeUngulate({model,activity:'canter'})
    const events=[],held=[true,true,true,true]
    let air=0
    for(let i=-1;i<1000;i++){
      const pose=sample({seconds:(i+2)/1000,stridePhase:i/1000})
      assert.equal(pose.state,'cantering')
      const contacts=[]
      for(let j=0;j<4;j++){
        const touch=pose.paws[j].toeDown
        if(touch&&!held[j])contacts.push(j)
        held[j]=touch
      }
      if(contacts.length)events.push(contacts)
      if(!held.some(Boolean)&&i>=0)air++
    }
    assert.deepEqual(events,[[2],[0,3],[1]],key)
    assert.ok(air>155&&air<251,key+' suspension '+air)
  }
  assert.equal(found,6)
})

test('farm animals have distinct duty factors and cattle transfer weight between shoulders and pelvis',()=>{
  const joint=new Vector3()
  for(const [key,fore,hind] of [['cow',.68,.631],['sheep',.639,.622],['pig',.628,.608],['goat',.621,.598]]) {
    const model=models.get(key),sample=makeUngulate({model,activity:'walk'})
    const loaded=[0,0,0,0],h=[],r=[]
    for(let i=0;i<1000;i++){
      const pose=sample({seconds:i/1000,stridePhase:i/1000})
      for(let j=0;j<4;j++) if(pose.paws[j].toeDown)loaded[j]++
      h.push(joint.fromArray(model.anchors.hips).applyMatrix4(pose.skin[0]).y+pose.position.y)
      r.push(joint.fromArray(model.anchors.chest).applyMatrix4(pose.skin[2]).y+pose.position.y)
    }
    loaded.forEach((value,i)=>assert.ok(Math.abs(value/1000-(i<2?fore:hind))<.002,key+' '+i))
    if(key==='cow'){
      assert.ok(h[250]>h[0]+.02&&h[750]>h[500]+.02)
      assert.ok(r[0]>r[250]+.02&&r[500]>r[750]+.02)
    }
  }
})

test('Warmblood spine and cannon travel stay close to the fitted walk and trot',()=>{
  const model=models.get('horse'),m=model.anchors
  const H=m.height,point=new Vector3()
  const range=a=>Math.max(...a)-Math.min(...a)
  for(const activity of ['walk','trot']){
    const walk=activity==='walk'
    const duration=walk?m.period:.688,distance=walk?m.stride:2.638
    const sample=makeUngulate({model,activity,path:(t,out)=>out.set(distance*t/duration,0)})
    const tops=[],sacra=[],rolls=[],front=[],hind=[]
    for(let i=0;i<320;i++){
      const u=i/320
      const pose=sample({seconds:u*duration,stridePhase:u,strideSeconds:duration,heading:0})
      const {skin,position}=pose
      tops.push(point.set(m.chest[0]-.08*H,H+model.foot,0).applyMatrix4(skin[2]).y+position.y)
      sacra.push(point.set(m.hips[0]+.024*H,H+model.foot,0).applyMatrix4(skin[0]).y+position.y)
      rolls.push(-Math.asin(skin[0].elements[9])*180/Math.PI)
      for(const j of [0,2]){
        const mid=skin[20+4*j],row=m.legs[j]
        const up=new Vector3().fromArray(row[2]).applyMatrix4(mid)
        point.fromArray(row[3]).applyMatrix4(mid).sub(up)
        ;(j===0?front:hind).push(Math.atan2(point.x,-point.y)*180/Math.PI)
      }
    }
    const crest=range(tops)
    if(walk){
      assert.ok(crest>.036&&crest<.056,'walk wither excursion '+crest)
      assert.ok(range(sacra)>.047&&range(sacra)<.077)
      assert.ok(tops[20]>tops[100]&&sacra[20]<sacra[100])
      assert.ok(Math.min(...front)<-31&&Math.max(...front)>21)
      assert.ok(Math.min(...hind)<-21&&Math.max(...hind)>22)
    }else{
      assert.ok(crest>.096&&crest<.125,'trot wither excursion '+crest)
      assert.ok(range(rolls)>7.8&&range(rolls)<9,'trot roll '+range(rolls))
      assert.ok(rolls[96]>3.6&&rolls[256]<-3.6)
      assert.ok(rolls[32]<rolls[0]&&rolls[32]<rolls[80])
    }
  }
})
