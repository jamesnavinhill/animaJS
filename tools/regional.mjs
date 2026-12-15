import { strict as assert } from 'node:assert'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { centralEuropeanKeys, insectSpecies } from '../src/species.js'
import { withBrowser, openStudy, output, pose } from './browser.mjs'

const keys=centralEuropeanKeys.filter(k=>insectSpecies[k].pack!=='core')

// Test what is actually submitted. Feet are the end vertices of the final
// segments. The two kinds of support have different reference surfaces.
async function inspect(keys) {
  const T=await import('three')
  const {study:lab,settings}=window.study
  const {plot,groups,poses}=lab
  const soil=plot.root.getObjectByName('Riverbank')
  const ray=new T.Raycaster(), m=new T.Matrix4(), p=new T.Vector3()
  ray.far=0.016
  function gap(mesh,up) {
    ray.ray.origin.copy(p).addScaledVector(up,0.008)
    ray.ray.direction.copy(up).negate()
    const hit=ray.intersectObject(mesh,false)[0]
    if (!hit) throw Error(settings.species+' missed '+mesh.name+' at '+lab.info.seconds)
    return hit.distance-0.008
  }
  function transform(mesh,i=0) {
    mesh.getMatrixAt(i,m)
    m.premultiply(mesh.matrixWorld)
    if (!(m.determinant()>0)) throw Error('Invalid handedness')
  }
  const byType={}, entries=[]
  function record(type,key,d) {
    if (!Number.isFinite(d)) throw Error('Invalid gap '+key)
    const v=byType[type]??={n:0,maxMm:0,subject:key}
    v.n++
    if (v.maxMm<Math.abs(d*1000)) {
      v.maxMm=Math.abs(d*1000)
      v.subject=key
    }
  }
  for (const key of keys) {
    await lab.ensure(key)
    settings.species=key
    const g=groups[key], types=new Set(), actions=new Set()
    const near=part=>g.parts.find(r=>!r.coarse && r.part===part).mesh
    const body=near('body'), {motion,anchors}=g.model
    const perched=key==='house-fly'
    const samples=g.model.joints?[0,0.26,0.54,0.91,1.04,1.156,1.36,1.79,2.4,3.2,3.97,4.31,5.25,7.36,9.3]:
      [0.26,1.16,2.61,3.2,3.46,4.63,5.67,6.8]
    let contacts=0
    for (const seconds of samples) {
      const info=lab.render(seconds)
      if (info.near!==1 || !body.count || !info.action) throw Error('Missing near pose '+key)
      const state=poses[key]
      actions.add(info.action)
      if (g.model.joints) {
        const legs=near('articulated')
        if (legs.count!==18 || info.calls!==2) throw Error('Expected two batches for '+key)
        const kind=motion==='leaf'?'blade':motion==='skate'?'water':'ground'
        const mesh=kind==='blade'?plot.reed.root:kind==='water'?plot.lake:soil
        types.add(kind)
        for (const [j,foot] of state.feet.entries()) {
          transform(legs,j*3+2)
          const points=legs.geometry.attributes.position
          p.fromBufferAttribute(points,points.count-1).applyMatrix4(m)
          record('legTarget',key,p.distanceTo(foot.position))
          if (!foot.planted) continue
          record(kind,key,gap(mesh,foot.up))
          contacts++
        }
      } else if (state.landed) {
        transform(body)
        const socket=perched?plot.reed.socket:plot.flower.socket
        const kind=perched?'flyPerch':'flower'
        types.add(kind)
        for (const k in anchors) if (/^foot\d+$/.test(k)) {
          p.fromArray(anchors[k]).applyMatrix4(m)
          if (perched) record('flyBlade',key,gap(plot.reed.root,socket.up))
          record(kind,key,p.sub(socket.position).dot(socket.up))
          contacts++
        }
        if (!perched && state.probe===1) {
          const proboscis=near('probe'), points=proboscis.geometry.attributes.position
          transform(proboscis)
          p.fromBufferAttribute(points,points.count-1).applyMatrix4(m).sub(socket.position)
          record('probeDepth',key,p.dot(socket.up))
          record('probeRadius',key,p.length())
          types.add('probeDepth')
        }
      }
    }
    const close=lab.render(3.2)
    if (close.visible!==1) throw Error('Missing subject '+key)
    settings.camera='two'
    const far=lab.render(3.2)
    if (far.far!==1 || far.wakeCalls || g.parts.some(r=>r.part==='probe'&&r.mesh.visible)) throw Error('Far detail '+key)
    settings.camera='macro'
    entries.push({key,contacts,types:[...types],actions:[...actions],
      near:[close.calls,close.triangles],far:[far.calls,far.triangles]})
  }
  return {byType,entries}
}

const limits={legTarget:0.00025,ground:0.06,water:0.12,blade:0.001,flyBlade:0.18,
  flyPerch:0.001,flower:0.001,probeDepth:0.001,probeRadius:8}
const report={}
await withBrowser(async(browser,url)=>{
  for (const backend of process.argv.slice(2).length?process.argv.slice(2):['gl','gpu']) {
    const {page,errors,warnings}=await openStudy(browser,url,backend,'clean',580,360)
    for (const world of ['plane','globe']) {
      const name=backend+'-'+world
      await pose(page,{world,tilt:127,wind:3.7,seed:world==='plane'?73:122,species:keys[0]})
      const sample=await page.evaluate(inspect,keys)
      report[name]={...sample,errors,warnings}
      console.log(name,sample.byType)
      await writeFile(join(output,'regional.json'),JSON.stringify(report,null,2))
      assert.equal(sample.entries.length,26)
      assert.equal(sample.entries.filter(o=>o.contacts>0).length,25)
      assert.equal(sample.entries.filter(o=>o.types.includes('probeDepth')).length,14)
      for (const [type,max] of Object.entries(limits)) {
        const record=sample.byType[type]
        assert.ok(record.n>0 && record.maxMm<max, name+' '+type+' '+JSON.stringify(record))
      }
    }
    await page.close()
    assert.deepEqual(errors,[])
  }
})
