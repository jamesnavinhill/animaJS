import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3} from 'three'
import {insectLibrary,disposeInsectLibrary} from '../src/catalog.js'
import {makeSurface,offset} from '../src/frame.js'
import {makeMammal,suspendSmall} from '../src/mammals.js'
import {smallMeasures,strideLength} from '../src/wildlife-gaits.js'

async function read(level) {
  const b=await readFile(new URL('../assets/animals-mammals'+level+'.glb',import.meta.url))
  return new GLTFLoader().parseAsync(new Uint8Array(b).buffer,'')
}
const models=insectLibrary(await read(''),await read('-far'))
test.after(()=>disposeInsectLibrary(models))
const flat=makeSurface(),slope=makeSurface({up:new Vector3(0,-1,0),radius:3,
  origin:new Vector3(0,-3,0),height:(x,z)=>.054*x-.039*z+.0008*Math.sin(24*x+z*13)})
const v=new Vector3(),p=new Vector3(),q=new Vector3()

test('a calibrated wood mouse cycle preserves three-axis ankle excursion and stride length',()=>{
  const model=models.get('wood-mouse'),speed=1/3
  const sample=makeMammal({model,ground:flat,path:(t,out)=>out.set(speed*t,0)})
  const min=new Vector3(Infinity,Infinity,Infinity),max=min.clone().negate()
  const touch=[[],[],[],[]],down=[false,false,false,false]
  let lift=0
  for(let f=0;f<=480;f++){
    const pose=sample({seconds:f/600})
    const hip=p.fromArray(model.anchors.hips).applyMatrix4(pose.skin[0])
    v.fromArray(model.anchors.legs[2][2]).applyMatrix4(pose.skin[28]).sub(hip)
    min.min(v);max.max(v)
    lift=Math.max(lift,pose.paws[2].toe.y)
    pose.paws.forEach((paw,i)=>{
      if(paw.toeDown&&!down[i]&&f>0)touch[i].push([pose.seconds,paw.toe.x])
      down[i]=paw.toeDown
    })
  }
  const motion=max.sub(min).multiplyScalar(1000)
  assert.ok(motion.x>13&&motion.x<16.75,motion.x)
  assert.ok(motion.y>4.5&&motion.y<6.45,motion.y)
  assert.ok(motion.z>4.75&&motion.z<7.7,motion.z)
  assert.ok(lift>.0034&&lift<.0048)
  for(const steps of touch){
    assert.ok(steps.length>=3)
    const period=steps[1][0]-steps[0][0]
    assert.ok(period>.192&&period<.2,period)
    assert.ok(Math.abs(steps[1][1]-steps[0][1]-.065)<.001)
  }
  const lag=(touch[0][0][0]-touch[2][0][0])/.196
  assert.ok(lag>.54&&lag<.64)
})

test('all five small mammals plant and roll on curved terrain with one mesh per level',()=>{
  assert.equal(models.size,5)
  for(const model of models.values()){
    const {key,anchors}=model
    assert.deepEqual(model.distant.anchors,anchors)
    assert.equal(anchors.skin,34)
    for(const level of [model,model.distant])assert.equal(level.parts.length,1)
    assert.ok(model.distant.parts[0].triangles<1600)
    const profile={speed:.22}
    assert.equal(strideLength(key,profile,'walk',.21),smallMeasures[key][0])
    assert.equal(strideLength(key,profile,'flee',.53),smallMeasures[key][5])
    for(const ground of [flat,slope])for(const activity of ['walk','run']){
      const sample=makeMammal({model,ground,activity,phase:.197})
      const prev=[null,null,null,null],support=[0,0,0,0],roll=[0,0,0,0]
      for(let f=0;f<360;f++){
        const pose=sample({seconds:f/300})
        for(let i=0;i<4;i++){
          const paw=pose.paws[i],joint=18+4*i,leg=anchors.legs[i],tag=key+' '+activity+' '+i
          for(let j=1;j<4;j++){
            v.fromArray(leg[j]).applyMatrix4(pose.skin[joint+j-1])
            q.fromArray(leg[j]).applyMatrix4(pose.skin[joint+j])
            assert.ok(v.distanceTo(q)<1e-8,tag+' broken joint')
          }
          v.fromArray(leg[4]).applyMatrix4(pose.skin[joint+3])
          offset(q,pose,v.x,v.y,v.z)
          assert.ok(q.distanceTo(paw.toe)<1e-8,tag+' projected toe')
          if(paw.toeDown){
            if(prev[i]){
              assert.ok(prev[i].distanceTo(q)<1e-8,tag+' slipped')
              support[i]++
            }
            if(!paw.planted)roll[i]++
            prev[i]=q.clone()
          }else prev[i]=null
        }
      }
      assert.ok(support.every(n=>n>67))
      assert.ok(roll.every(n=>n>15))
    }
  }
})

test('the carried pose lifts feet as a connected chain and releases cleanly on seek',()=>{
  for(const key of ['wood-mouse','common-vole','common-shrew']){
    const model=models.get(key),sample=makeMammal({model,ground:flat})
    const pose=sample({seconds:.13})
    const original=JSON.stringify(pose.skin)
    suspendSmall(pose,model,.96,-.05)
    assert.ok(pose.paws.every(f=>!f.planted&&!f.toeDown))
    model.anchors.legs.forEach((leg,i)=>{
      v.fromArray(leg[4]).applyMatrix4(pose.skin[21+i*4])
      offset(q,pose,v.x,v.y,v.z)
      assert.ok(q.distanceTo(pose.paws[i].toe)<1e-8)
    })
    assert.equal(JSON.stringify(sample({seconds:.13}).skin),original)
  }
})
