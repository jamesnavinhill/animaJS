import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Group, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { insectLibrary, makeInsectView, makeInsectGroup, makeSurface, makeFieldInsect,
  disposeInsectLibrary, insectPacks, insectSpecies, packFiles } from '../src/index.js'

const file = name => readFile(new URL('../assets/' + name, import.meta.url))
const manifest = JSON.parse(await file('extended.json'))
const notice = String(await file(manifest.notice))
const ownLicense = await readFile(new URL('../LICENSE',import.meta.url), 'utf8')
const models = new Map(), all = Object.values(insectSpecies)
const hash = data => createHash('sha256').update(data).digest('hex')

async function read(entry, original) {
  const b = await file(entry.file)
  assert.equal(hash(b), entry.sha256)
  assert.equal(b.length, entry.bytes)
  const gltf = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength), '')
  if (original) {
    assert.match(gltf.asset.extras.source, /^animaJS original/)
    assert.equal(gltf.asset.extras.license, ownLicense)
  } else {
    assert.equal(gltf.asset.extras.license, notice)
    assert.equal(gltf.asset.extras.revision, manifest.revision)
  }
  return gltf
}

test('84 entries and 11 packs, tracked assets, unique meshes and matching LODs', async () => {
  assert.equal(all.length, 84)
  assert.equal(new Set(all.map(s => s.latin)).size, all.length)
  assert.equal(Object.keys(insectPacks).length, 11)
  assert.deepEqual(Object.keys(insectPacks).slice(1), Object.keys(manifest.packs))
  assert.throws(() => packFiles('constructor'), RangeError)
  assert.throws(() => packFiles('../other'), RangeError)
  const shapes = new Set()
  for (const [pack, item] of Object.entries(manifest.packs)) {
    assert.deepEqual(packFiles(pack), { near:item.near.file, far:item.far.file })
    const original = pack === 'butterflies' || pack === 'lowlands'
    const library = insectLibrary(await read(item.near, original), await read(item.far, original))
    const keys = all.filter(s => s.pack === pack).map(s => s.key)
    assert.deepEqual([...library.keys()],keys)
    for (const model of library.values()) {
      const row = item.entries.find(o => o.key === model.key)
      assert.equal(model.motion, insectSpecies[model.key].motion)
      assert.ok(model.span > 0.001 && model.span < 0.5 && model.fit >= model.span, model.key)
      assert.equal(row.near, model.parts.reduce((n,p) => n+p.triangles,0))
      assert.equal(row.far, model.distant.parts.reduce((n,p) => n+p.triangles,0))
      assert.ok(row.near > row.far, model.key)
      assert.equal(model.feet.length,model.parts.filter(p => p.limb != null).length)
      const signature = createHash('sha256')
      for (const part of model.parts) signature.update(part.geo.attributes.position.array)
      shapes.add(signature.digest('hex'))
      models.set(model.key, model)
    }
  }
  assert.equal(shapes.size,76)
  assert.equal(models.size,76)
})

const origin = new Vector3(1.34, -0.472, 0.361)
const up = new Vector3(-0.2, -0.912, 0.4).normalize(), wind = new Vector3(0.35,0.12,0.4)
const makeSite = radius => makeSurface({ origin, up, radius,
  height: (x,z,t) => 0.0007*Math.sin(32*x + 5*t) - 0.0002*Math.cos(23*z - 2*t) })

test('every field motion supports non-vertical charts, both LODs and complete planet occlusion', () => {
  const parent = new Group(), matrix = new Matrix4(), toe = new Vector3()
  parent.position.set(1,-0.5,0.61)
  parent.rotation.set(0.97,-0.71,0.52)
  const camera = new PerspectiveCamera(38,1.3,0.0001,30)
  camera.up.set(1,0,0)
  let sampled = 0, contacts = 0
  for (const radius of [Infinity,2.4]) {
    const site = makeSite(radius), home = site.sample(0,0,0)
    const socket = ({ seconds }) => site.sample(0.012,0.021,seconds)
    camera.position.copy(origin).addScaledVector(up,2)
    camera.lookAt(origin)
    const view = makeInsectView({nearSpans:0}).update(camera)
    const planet = {center:site.center, radius}
    const back = makeInsectView({planet})
    if (site.center) {
      camera.position.copy(site.center).addScaledVector(up,-radius-1)
      camera.lookAt(origin)
      back.update(camera)
    }
    for (const model of models.values()) {
      const motion = makeFieldInsect({ model, ground:site, water:site, home, flower:socket, perch:socket, phase:0.14 })
      const group = makeInsectGroup(parent,model,1)
      for (const seconds of [0,0.021,0.19,1.16,2.98,3.2,5.83,6.09,12.41]) {
        const pose = motion({seconds,wind})
        assert.ok(pose?.state && pose.seconds === seconds,model.key)
        assert.ok(Math.abs(pose.up.dot(pose.forward)) < 1e-8)
        for (const far of [false,true]) {
          group.reset(far ? view : null)
          assert.ok(group.place(pose),model.key)
          const stats = group.finish()
          assert.equal(stats.visible,1)
          assert.equal(stats.far,Number(far))
          const source = far ? model.distant : model
          const rigid=source.parts.filter(p=>!(source.joints && p.limb!=null))
          const legs=group.parts.find(p=>p.dynamicLegs && p.coarse===far)
          const probe=group.parts.find(p=>p.part==='probe' && p.coarse===far)
          assert.equal(stats.calls,rigid.length+Number(!!source.joints)+Number(!!probe))
          assert.equal(stats.triangles,rigid.reduce((n,p)=>n+p.triangles,0)+(legs?18*legs.triangles:0)+(probe?.triangles??0))
          for (const part of group.parts) if (part.mesh.visible) {
            part.mesh.getMatrixAt(0,matrix)
            assert.ok(matrix.elements.every(Number.isFinite) && matrix.determinant()>0,model.key)
            if (part.dynamicLegs) {
              assert.equal(part.mesh.count,18)
              for (let i=0;i<18;i++) {
                part.mesh.getMatrixAt(i,matrix)
                assert.ok(matrix.elements.every(Number.isFinite) && matrix.determinant()>0,model.key)
                if (i%3!==2) continue
                const foot=pose.feet[Math.floor(i/3)]
                toe.set(0,1,0).applyMatrix4(matrix).applyMatrix4(group.root.matrixWorld)
                assert.ok(toe.distanceTo(foot.position)<2e-7,model.key+' articulated toe')
                if (model.motion==='skate') {
                  assert.ok(foot.planted)
                  assert.ok(site.point(foot.uv.x,foot.uv.y,seconds,toe).distanceTo(foot.position)<1e-10)
                }
                contacts++
              }
            }
            if (part.limb == null) continue
            const foot = pose.feet[part.limb]
            toe.fromArray(model.feet[part.limb]).sub(part.pivot).applyMatrix4(matrix).applyMatrix4(group.root.matrixWorld)
            assert.ok(toe.distanceTo(foot.position) < 0.0000002, model.key + ' toe')
            if (model.motion === 'skate') {
              assert.ok(foot.planted)
              assert.ok(site.point(foot.uv.x,foot.uv.y,seconds,toe).distanceTo(foot.position) < 1e-10)
            }
            contacts++
          }
          sampled++
        }
        if (site.center) {
          group.reset(back)
          assert.equal(group.place(pose),null,model.key)
          const stats = group.finish()
          assert.equal(stats.culled,1)
          assert.equal(stats.calls+stats.triangles,0)
          assert.equal(group.root.visible,false)
        }
      }
      group.dispose()
      assert.equal(parent.children.length,0)
    }
  }
  assert.equal(sampled,2736)
  assert.ok(contacts>8500)
})

test('28 winged field templates keep hinge positions and transforms on 30, 60 and 120 Hz clocks', () => {
  const ground = makeSite(2.4), parent = new Group()
  const home = ground.sample(0,0,0), socket = f => ground.sample(0.01,0.02,f.seconds)
  const pivot = new Vector3(), hinge = new Vector3(), body = new Matrix4(), wing = new Matrix4()
  let tested = 0
  for (const model of models.values()) {
    if (!model.parts.some(p => p.side)) continue
    const records = []
    for (const rate of [30,60,120]) {
      const sample = makeFieldInsect({model,home,flower:socket,perch:socket})
      const group = makeInsectGroup(parent,model,1)
      const wings = group.parts.filter(p => p.side && !p.coarse)
      const center = group.parts.find(p => p.part === 'body')
      assert.equal(wings.filter(p => p.side > 0).length,wings.length/2,model.key)
      for (let i=0; i<=rate; i++) {
        group.reset()
        group.place(sample({seconds:i/rate,wind}))
        group.finish()
        center.mesh.getMatrixAt(0,body)
        const values = []
        for (const p of wings) {
          p.mesh.getMatrixAt(0,wing)
          pivot.copy(p.pivot).applyMatrix4(body)
          hinge.setFromMatrixPosition(wing)
          assert.ok(pivot.distanceTo(hinge)<2e-7 && wing.determinant()>0,model.key)
          values.push(...wing.elements)
        }
        if (rate === 30) records.push(values)
        else if (i % (rate/30) === 0) assert.deepEqual(values, records[i/(rate/30)],model.key)
      }
      group.dispose()
    }
    tested++
  }
  assert.equal(tested,28)
})

test('removed flowers release visitors, lost perches hide crawlers and provider errors are explicit', () => {
  const home = makeSite(2.4).sample(0,0,0)
  let target = home
  const visit = makeFieldInsect({model: models.get('peacock'),home,flower:()=>target})
  const crawl = makeFieldInsect({model: models.get('rose-chafer'),perch:()=>target})
  const settled = visit({seconds:3.2})
  assert.equal(settled.landed,true)
  const contact = settled.position.clone()
  assert.ok(crawl({seconds:3.2}))
  target = null
  assert.equal(crawl({seconds:3.3}),null)
  const departure = visit({seconds:3.3})
  assert.equal(departure.state,'escape')
  assert.ok(departure.position.distanceTo(contact)<1e-10)
  assert.ok(visit({seconds:4.3}).position.distanceTo(contact)>0.02)
  target = home
  visit.reset()
  assert.equal(visit({seconds:3.2}).landed,true)
  assert.throws(()=>makeFieldInsect({model: models.get('peacock'),home}),/flower/)
  assert.throws(()=>makeFieldInsect({model: models.get('rose-chafer')}),/perch/)
  assert.throws(()=>makeFieldInsect({model: models.get('pond-skater')}),/water/)
  assert.throws(()=>makeFieldInsect({model: models.get('garden-ant')}),/ground/)
  assert.throws(()=>makeFieldInsect({model: {key:'dragonfly'}}),/extended/)
})

after(() => disposeInsectLibrary(models))
