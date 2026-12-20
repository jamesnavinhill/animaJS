import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { animalSpecies, makeAnimalMotion, makeSurface } from '../src/index.js'
import { insectLibrary, disposeInsectLibrary } from '../src/catalog.js'
import { loadAnimalSculpt, sculptKeys } from '../src/loader.js'
import { actions } from '../example/activities.js'

const folder = new URL('../extras/sculpts/', import.meta.url)
test('optional assets are a closed subset of the existing animal catalogue', async () => {
  const files = (await readdir(folder)).filter(f => f.endsWith('.glb')).sort()
  assert.deepEqual(files, sculptKeys.map(k => k + '.glb').sort())
  assert.equal(sculptKeys.length, 12)
  await assert.rejects(loadAnimalSculpt(folder, '../horse'), RangeError)
  await assert.rejects(loadAnimalSculpt(folder, 'bumblebee'), RangeError)
})

// Exercise the same GLB geometry in Node. Browser tests also check the
// decoded texture dimensions, the close material and GPU uploads.
async function readPair(key) {
  const bytes = await readFile(new URL(key + '.glb',folder))
  assert.equal(bytes.toString('ascii',0,4),'glTF')
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  assert.ok(bytes.length < 3 * 1024 * 1024, key + ' transfer budget')
  const end = 20 + bytes.readUInt32LE(12)
  const json = JSON.parse(bytes.toString('utf8',20,end))
  assert.match(json.asset.extras.source,/Tripo Studio/)
  assert.match(json.asset.extras.license,/MIT/)
  assert.deepEqual(json.scenes.map(s => [s.extras.key,s.extras.lod]), [[key,0],[key,1]])
  assert.equal(json.images.length, 1)
  assert.equal(json.images[0].mimeType, 'image/jpeg')
  assert.ok(Number.isInteger(json.images[0].bufferView))
  assert.ok(json.buffers.every(b => b.uri === undefined))
  assert.ok(json.images.every(i => i.uri === undefined))
  const [near, far] = json.meshes.map(m => json.materials[m.primitives[0].material].pbrMetallicRoughness)
  assert.equal(near.baseColorTexture.index,0)
  assert.equal(far.baseColorTexture,undefined)
  // Remove just the image reference from this in-memory copy, keeping
  // the binary chunk at its original offset. Node has no image decoder.
  delete near.baseColorTexture
  const head = Buffer.from(JSON.stringify(json))
  assert.ok(head.length <= end - 20)
  bytes.fill(32,20,end)
  head.copy(bytes,20)
  const { scenes } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'')
  return insectLibrary({ scenes:[scenes[0]] }, { scenes:[scenes[1]] })
}

const ground = makeSurface()

// Measure added length, in fractions of the standing height. Ratios
// alone overstate the importance of very short edges next to UV seams.
function edgeStretch(model,include=()=>true) {
  const {geo}=model.parts[0],H=-model.foot
  const {position,skinWeight,skinIndex}=geo.attributes
  const indices=geo.index.array,rest=new Map(),edges=[]
  for(let i=0;i<indices.length;i+=3) {
    for(let k=0;k<3;k++){
      const a=indices[i+k],b=indices[i+(k+1)%3]
      if(!include(position.getX(a)/H,position.getY(a)/H))continue
      for(const j of [a,b])if(!rest.has(j))rest.set(j,new Vector3().fromBufferAttribute(position,j))
      edges.push([a,b,rest.get(a).distanceTo(rest.get(b))])
    }
  }
  assert.ok(edges.length>0)
  const points=[],v=new Vector3()
  for(const i of rest.keys())points[i]=new Vector3()
  return pose=>{
    let excess=0
    for(const [i,p] of rest){
      const q=points[i].setScalar(0)
      for(let k=0;k<4;k++){
        const w=skinWeight.getComponent(i,k)
        if(w)q.addScaledVector(v.copy(p).applyMatrix4(pose.skin[skinIndex.getComponent(i,k)]),w)
      }
    }
    for(const [a,b,d] of edges)excess=Math.max(excess,points[a].distanceTo(points[b])-d)
    return excess/H
  }
}

test('feline whiskers are thin, outward-facing and rigidly attached to the skull',async()=>{
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),face=new Vector3(),n=new Vector3()
  for(const key of sculptKeys.filter(k=>k.endsWith('cat')||k==='kitten')){
    const library=await readPair(key)
    try {
      const model=library.get(key),{geo}=model.parts[0]
      const {uv,position,normal,skinIndex,skinWeight}=geo.attributes
      // These hairs use the reserved neutral texel in the sculpt atlas.
      const hair=i=>uv.getX(i)<.036&&uv.getY(i)>.984
      const sides=[0,0]
      for(let j=0;j<geo.index.count;j+=3){
        const i=geo.index.getX(j)
        if(!hair(i))continue
        const k=geo.index.getX(j+1),l=geo.index.getX(j+2)
        assert.ok(hair(k)&&hair(l))
        assert.equal(skinIndex.getX(i),4)
        assert.equal(skinWeight.getX(i),1)
        a.fromBufferAttribute(position,i)
        b.fromBufferAttribute(position,k)
        c.fromBufferAttribute(position,l)
        sides[Number(a.z>0)]++
        const width=Math.min(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))
        assert.ok(width<.0035*-model.foot,key+' thick whisker')
        face.crossVectors(b.sub(a),c.sub(a)).normalize()
        n.fromBufferAttribute(normal,i)
        n.add(b.fromBufferAttribute(normal,k)).add(c.fromBufferAttribute(normal,l))
        assert.ok(n.dot(face)>0,key+' inverted strand')
      }
      assert.ok(sides.every(count=>count>100),key+' missing whiskers')
    } finally {disposeInsectLibrary(library)}
  }
})

test('the Persian forepaws follow their own limb below the wrist at both resolutions',async () => {
  const library=await readPair('persian-cat')
  const cat=library.get('persian-cat')
  try {
    for(const model of [cat,cat.distant]) {
      const {position,skinWeight,skinIndex}=model.parts[0].geo.attributes
      const wrist=model.anchors.legs[1][2][1],H=-model.foot
      const seen=[0,0]
      for(let i=0;i<position.count;i++){
        if(position.getY(i)>wrist-.032*H||position.getX(i)<.24*H)continue
        const side=Number(position.getZ(i)>0)
        seen[side]++
        const start=18+4*side
        for(let j=0;j<4;j++) {
          if(!skinWeight.getComponent(i,j))continue
          const bone=skinIndex.getComponent(i,j)
          assert.ok(bone>=start&&bone<start+4,'forepaw pulled by joint '+bone)
        }
      }
      assert.ok(seen.every(n=>n>10))
    }
  } finally { disposeInsectLibrary(library) }
})

test('the Norwegian Forest Cat’s jaw cannot lift its chest fur',async () => {
  const cat='norwegian-forest-cat',library=await readPair(cat)
  try {
    for(const model of [library.get(cat),library.get(cat).distant]) {
      const {position,skinWeight,skinIndex}=model.parts[0].geo.attributes
      let chest=0,chin=0
      for(let i=0;i<position.count;i++){
        const bib=position.getY(i)<0&&position.getX(i)>model.anchors.neck[0]
        if(bib)chest++
        for(let j=0;j<4;j++) {
          if(skinIndex.getComponent(i,j)!==9||!skinWeight.getComponent(i,j))continue
          assert.ok(!bib,'jaw weight below the throat')
          chin++
        }
      }
      assert.ok(chest>10&&chin>0,'check the chest and preserve jaw articulation')
    }
  } finally { disposeInsectLibrary(library) }
})

test('a moving poll cannot pull a flap of chest skin between the front legs',async () => {
  const library=await readPair('horse')
  const horse=library.get('horse')
  try {
    for (const model of [horse,horse.distant]) {
      const {geo}=model.parts[0]
      const {position,skinWeight,skinIndex}=geo.attributes
      const H=-model.foot
      let chest=0
      for(let i=0;i<position.count;i++){
        if(position.getY(i)>0||position.getX(i)<.185*H||position.getX(i)>.796*H)continue
        chest++
        for(let j=0;j<4;j++) {
          const id=skinIndex.getComponent(i,j)
          if([4,5,6,7,8,9,11,12,13].includes(id))assert.equal(skinWeight.getComponent(i,j),0,'skull weight below brisket')
        }
      }
      assert.ok(chest>30)
    }
    const stretch=edgeStretch(horse,(x,y)=>x>=0&&x<=.85&&y<=.29)
    for(const [activity,duration] of [['walk',1.147],['trot',.688],['canter',.683],['gallop',.8],['jump',2.4],['graze',4]]) {
      const sample=makeAnimalMotion({model:horse,ground,activity})
      let excess=0
      for(let f=0;f<24;f++)excess=Math.max(excess,stretch(sample({seconds:f*duration/24})))
      assert.ok(excess<.06,activity+' chest stretched by '+excess*-horse.foot+' m')
    }
  } finally { disposeInsectLibrary(library) }
})
for (const key of sculptKeys) {
  test(key + ' sculpt uses one articulated body per level and the existing motion API',async () => {
    assert.equal(animalSpecies[key].kind,'mammal')
    const library = await readPair(key)
    const model = library.get(key)
    try {
      assert.deepEqual(model.anchors,model.distant.anchors)
      assert.ok(model.parts[0].geo.hasAttribute('uv'))
      assert.ok(!model.distant.parts[0].geo.hasAttribute('uv'))
      for (const item of [model,model.distant]) {
        assert.equal(item.parts.length,1)
        const {triangles,geo} = item.parts[0]
        assert.ok(triangles > 0 && triangles <= (item.lod ? 2300 : 42000))
        for (const attr of Object.values(geo.attributes))
          assert.ok(attr.array.every(Number.isFinite),key + ' invalid vertices')
        const modes = actions(key)
        assert.ok(modes.length >= 5)
        const stretch=edgeStretch(item)
        for (const activity of modes) {
          const sample = makeAnimalMotion({model:item,ground,activity})
          for (const t of [0,.17,.42,.89,1.21,2.77]) {
            const pose = sample({seconds:t})
            assert.equal(pose.skin.length,item.anchors.skin)
            assert.ok(pose.skin.every(m => m.elements.every(Number.isFinite)),key + ' invalid ' + activity)
          }
          // Catch transient folds at full reach, on both resolutions.
          const times=activity==='groom'?[.176,.53,.73,.98,1.25,1.797]:
            activity==='jump'?[1.21,1.27,1.33,1.39,1.64]:
            activity==='graze'?[.77,2.88]:['trot','walk','run','gallop','bound'].includes(activity)?[.13,.37]:[]
          for(const seconds of times){
            const excess=stretch(sample({seconds}))
            assert.ok(excess<(item.lod ? .295 : .119),key+' '+activity+' at '+seconds+' stretched by '+excess)
          }
        }
      }
    } finally { disposeInsectLibrary(library) }
  })
}
