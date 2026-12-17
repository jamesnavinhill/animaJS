import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createHash } from 'node:crypto'
import { readFile,writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import {animalPacks,animalSpecies,animalPackFiles} from '../src/animals.js'
import {insectPacks} from '../src/species.js'
import {insectLibrary as animalLibrary,disposeInsectLibrary as disposeAnimalLibrary} from '../src/catalog.js'

if (!globalThis.FileReader) globalThis.FileReader=class {
  async readAsArrayBuffer(blob) { this.result=await blob.arrayBuffer(); this.onloadend() }
}

const license=await readFile('LICENSE','utf8')
// All new models are authored in metres. Flatten nested shapes under each
// joint, retaining the local pivot and per-vertex linear colours.
const skin=new T.MeshStandardMaterial({name:'plumage',vertexColors:true,side:T.DoubleSide,roughness:0.79})
const gloss=new T.MeshStandardMaterial({name:'wet cuticle',vertexColors:true,side:T.DoubleSide,roughness:0.39})
const eye=new T.MeshStandardMaterial({name:'cornea',vertexColors:true,side:T.DoubleSide,roughness:0.19})
const silk=new T.MeshStandardMaterial({name:'gauze',vertexColors:true,transparent:true,opacity:0.62,
  side:T.DoubleSide,roughness:0.389,depthWrite:false,forceSinglePass:true})
const light=new T.MeshStandardMaterial({name:'lantern',vertexColors:true,side:T.DoubleSide,
  roughness:0.67,emissive:0x9bfa23,emissiveIntensity:1.04})
function merge(joint) {
  const pos=[],rgb=[],normals=[],indices=[]
  const matrix=new T.Matrix4(), normal=new T.Matrix3(), p=new T.Vector3(), n=new T.Vector3(), c=new T.Color()
  joint.updateWorldMatrix(true,true)
  const inv=joint.matrixWorld.clone().invert()
  joint.traverse(o=>{
    if(!o.isMesh) return
    const g=o.geometry, a=g.attributes, mat=o.material
    assert.ok(a.position && mat.color && !mat.map && !o.isInstancedMesh)
    if(!a.normal) g.computeVertexNormals()
    const offset=pos.length/3
    matrix.multiplyMatrices(inv,o.matrixWorld)
    normal.getNormalMatrix(matrix)
    const flip=matrix.determinant()<0
    for(let i=0;i<a.position.count;i++) {
      p.fromBufferAttribute(a.position,i).applyMatrix4(matrix)
      n.fromBufferAttribute(a.normal,i).applyMatrix3(normal).normalize()
      if (n.lengthSq()<0.5) n.set(0,1,0)
      c.copy(mat.color)
      if (a.color) {
        c.r*=a.color.getX(i)
        c.g*=a.color.getY(i)
        c.b*=a.color.getZ(i)
      }
      pos.push(p.x,p.y,p.z)
      normals.push(n.x,n.y,n.z)
      for (const v of c) rgb.push(Math.round(65535*T.MathUtils.clamp(v,0,1)))
    }
    const at=i=>offset+(g.index?g.index.getX(i):i)
    for(let i=0; i<(g.index?.count??a.position.count); i+=3) {
      indices.push(at(i),at(flip?i+2:i+1),at(flip?i+1:i+2))
    }
  })
  assert.ok(pos.length&&indices.length&&pos.every(Number.isFinite)&&normals.every(Number.isFinite)&&rgb.every(Number.isFinite),joint.name)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Uint16BufferAttribute(rgb,3,true))
  g.setIndex(indices)
  return g
}

async function makeScene(entry,far) {
  const {key,kind,motion,pack}=entry
  const build=pack==='poultry'?(await import('./poultry.mjs')).buildPoultry:
    kind==='bird'?(await import('./birds.mjs')).buildBird:
    motion==='hoof'?(await import('./ungulates.mjs')).buildUngulate:
    pack==='mustelids'?(await import('./mustelids.mjs')).buildMustelid:
    motion==='stride'?(await import('./carnivores.mjs')).buildCarnivore:
    pack==='farmyard'?(await import('./woodland.mjs')).buildWoodland:
    pack==='riverbank'||pack==='burrows'&&motion==='amble'?(await import('./riverbank.mjs')).buildBankMammal:
    pack==='burrows'?(await import('./woodland.mjs')).buildWoodland:
    pack==='gastropods'?(await import('./gastropods.mjs')).buildGastropod:
    pack==='twilight'?(await import('./twilight.mjs')).buildTwilight:
    pack==='freshwater'?(await import('./freshwater.mjs')).buildFreshwater:
    pack==='woodlandEdge'?(await import('./woodland.mjs')).buildWoodland:
    pack==='reptiles'?(await import('./reptiles.mjs')).buildReptile:
    pack==='litter'?(await import('./litter.mjs')).buildLitter:
    motion==='hop'?(await import('./frogs.mjs')).buildFrog:
    motion==='crawl'?(await import('./salamanders.mjs')).buildSalamander:
    (await import('./mammals.mjs')).buildMammal
  const {root,geometry,span,fit,foot,focus,anchors={}}=build(key,far)
  const scene=new T.Scene()
  scene.name=key
  assert.ok(span>0 && fit>0 && Number.isFinite(foot) && focus.length===3 && focus.every(Number.isFinite),key)
  scene.userData={key,kind,motion,span,fit,foot,focus,anchors,lod:Number(far)}
  if(geometry) {
    const mesh=new T.Mesh(geometry,kind==='fish'||kind==='mollusc'?gloss:skin)
    mesh.name=key+'-body'
    mesh.userData={part:'body',copies:1}
    scene.add(mesh)
    return scene
  }
  for(const joint of root.children) {
    const {name:part,position:p,userData:{copies=1}}=joint
    assert.ok(part && joint.quaternion.w===1 && joint.scale.equals(new T.Vector3(1,1,1)),key+'/'+part)
    const mesh=new T.Mesh(merge(joint),part.startsWith('eye')?eye:part.startsWith('silkwing')?silk:part==='lantern'?light:
      key==='earthworm'||kind==='amphibian'||kind==='fish'||kind==='mollusc'&&part!=='shell'?gloss:skin)
    mesh.position.copy(p)
    mesh.name=key+'-'+part
    mesh.userData={part,copies}
    scene.add(mesh)
  }
  return scene
}

async function exportPack(keys,filename,far) {
  const scenes=[]
  for(const entry of keys) scenes.push(await makeScene(entry,far))
  const writer=new GLTFExporter()
  writer.register(w=>({beforeParse() {
    w.json.asset.extras={source:'animaJS original procedural geometry',license}
  }}))
  const buffer=await writer.parseAsync(scenes,{binary:true})
  const gltf=await new GLTFLoader().parseAsync(buffer,'')
  const bytes=new Uint8Array(buffer)
  const report={file:filename,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
  return {bytes,report,gltf}
}
const requested=process.argv.slice(2)
const packs=Object.keys(animalPacks).filter(k=>!Object.hasOwn(insectPacks,k))
const report=requested.length?JSON.parse(await readFile('assets/animals.json','utf8').catch(()=>'{"packs":{}}')):{packs:{}}
for(const pack of requested.length?requested:packs) {
  assert.ok(packs.includes(pack))
  const keys=Object.values(animalSpecies).filter(s=>s.pack===pack)
  const names=animalPackFiles(pack)
  const a=await exportPack(keys,names.near,false), b=await exportPack(keys,names.far,true)
  const models=animalLibrary(a.gltf,b.gltf)
  assert.equal(keys.length,models.size)
  const count=o=>o.parts.reduce((n,p)=>n+p.triangles*p.copies,0)
  const entries=[...models.values()].map(m=>({key:m.key,span:m.span,near:count(m),far:count(m.distant),parts:m.parts.length}))
  disposeAnimalLibrary(models)
  for(const pair of [a,b]) await writeFile('assets/'+pair.report.file,pair.bytes)
  report.packs[pack]={source:'animaJS',near:a.report,far:b.report,entries}
  console.log(pack,a.report.bytes,b.report.bytes,entries.map(e=>e.key+' '+e.near+'/'+e.far).join(', '))
}
await writeFile('assets/animals.json',JSON.stringify({packs:Object.fromEntries(packs.filter(k=>report.packs[k]).map(k=>[k,report.packs[k]]))},null,2)+'\n')
