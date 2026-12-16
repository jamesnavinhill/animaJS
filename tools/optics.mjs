import { createRequire } from 'node:module'
import { strict as assert } from 'node:assert'
import { openStudy, pose, shot, output } from './browser.mjs'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'

const { PNG } = createRequire(import.meta.url)('playwright-core/lib/utilsBundle')
export const pixels = png => PNG.sync.read(png)

// Black and white references reveal the actual transmittance in the final
// framebuffer, even when the two renderers use different blending spaces.
export async function checkWing(browser, url, backend) {
  const { page, errors } = await openStudy(browser, url, backend, 'clean', 760, 320)
  await page.evaluate(async () => {
    const T = await import('three')
    const { groups, renderer } = window.study.study
    const wing = groups.dragonfly.parts.find(p => p.side === 1 && p.role === 'fore' && !p.coarse)
    const scene = new T.Scene(), mesh = new T.Mesh(wing.geo, wing.mesh.material)
    scene.add(mesh, new T.AmbientLight(0xffffff, 1.65))
    const box = new T.Box3().setFromObject(mesh)
    const mid = box.getCenter(new T.Vector3())
    const span = box.getSize(new T.Vector3())
    const half = Math.max(span.z, span.x * 760 / 320) * 0.55
    const h = half * 320 / 760
    const camera = new T.OrthographicCamera(-half, half, h, -h, 0.001, 0.2)
    camera.position.copy(mid)
    camera.position.y += 0.1
    camera.up.set(1, 0, 0)
    camera.lookAt(mid)
    renderer.toneMapping = T.NoToneMapping
    renderer.outputColorSpace = T.LinearSRGBColorSpace
    window.wing = color => {
      scene.background = new T.Color(color)
      renderer.render(scene, camera)
    }
    window.wing(0)
  })
  const black = pixels(await shot(page, backend + '-wing-black')).data
  await page.evaluate(() => window.wing(0xffffff))
  const white = pixels(await shot(page, backend + '-wing-white')).data
  let clear = 0, opaque = 0, partial = 0, sum = 0
  for (let i = 1; i < white.length; i += 4) {
    const diff = white[i] - black[i]
    if (diff >= 251) clear++
    else if (diff <= 4) opaque++
    else { partial++; sum += diff }
  }
  await page.close()
  assert.deepEqual(errors, [])
  const result = { clear, opaque, partial, meanContrast: +(sum / partial / 255).toFixed(3) }
  console.log(backend, 'wing', result)
  assert.ok(partial > 20000, 'Missing transparent wing area')
  return result
}

// Keep the full field of view. Crop and enlarge only the QA contact sheet.
export async function inspectDistance(browser, url, backend) {
  const { page, errors } = await openStudy(browser, url, backend, 'clean', 1920, 1080)
  const keys = await page.evaluate(() => Object.keys(window.study.study.groups))
  const size = 108, scale = 3, cell = size * scale
  const sheet = new PNG({ width: 4 * cell, height: 2 * cell })
  const sightings = {}
  for (const [k, key] of keys.entries()) {
    const info = await pose(page, { camera: 'two', species: key, visible: true }, 3.2)
    const on = pixels(await page.screenshot())
    const p = await page.evaluate(() => {
      const { study: lab } = window.study
      const { subject } = lab.info
      const projected = lab.poses[subject].position.clone().project(lab.camera)
      const g = lab.groups[subject]
      return { x: projected.x, y: projected.y, stats: g.stats, camera: lab.camera.matrixWorld.elements }
    })
    assert.equal(p.stats.far, 1, key)
    assert.equal(info.distance, 2)
    const offInfo = await pose(page, { visible: false }, 3.2)
    const off = pixels(await page.screenshot())
    assert.deepEqual(await page.evaluate(() => window.study.study.camera.matrixWorld.elements), p.camera)
    assert.equal(offInfo.visible, 0)
    const x0 = Math.round((1 + p.x) * on.width / 2) - size / 2
    const y0 = Math.round((1 - p.y) * on.height / 2) - size / 2
    let changed = 0, strong = 0, peak = 0, contrast = 0
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const a = 4 * ((y0 + j) * on.width + x0 + i)
      const delta = Math.max(...[0, 1, 2].map(c => Math.abs(on.data[a + c] - off.data[a + c])))
      if (delta > 8) { changed++; contrast += delta }
      if (delta > 32) strong++
      peak = Math.max(delta, peak)
      const x = (k % 4) * cell + i * scale, y = Math.floor(k / 4) * cell + j * scale
      for (let v = 0; v < scale; v++) for (let u = 0; u < scale; u++) {
        on.data.copy(sheet.data, 4 * ((y + v) * sheet.width + x + u), a, a + 4)
      }
    }
    const sample = { changed, strong, peak, meanContrast: Math.round(contrast / changed), ...p.stats,
      wake: [info.wakeCalls, info.wakeTriangles],
      sceneOn: [info.totalCalls, info.totalTriangles], sceneOff: [offInfo.totalCalls, offInfo.totalTriangles] }
    console.log(backend, key, '2 m changed', changed, 'strong', strong, 'peak', peak)
    sightings[key] = sample
    assert.ok(changed >= 10 && strong >= 5, 'Cannot distinguish ' + key + ' from background')
  }
  await writeFile(join(output, backend + '-2m.png'), PNG.sync.write(sheet))
  for (const tilt of [-90, 0, 127, 180]) {
    const a = await pose(page, { visible: true, world: 'globe', camera: 'back', species: 'bumblebee', tilt })
    const camera=()=>page.evaluate(()=>window.study.study.camera.matrixWorld.elements)
    const view=await camera()
    const on = await page.screenshot()
    const b = await pose(page, { visible: false })
    assert.deepEqual(await camera(),view)
    const off = await page.screenshot()
    assert.equal(a.visible + a.calls + a.triangles, 0)
    assert.equal(a.totalCalls, b.totalCalls)
    assert.equal(a.totalTriangles, b.totalTriangles)
    if (!on.equals(off)) {
      // Some MSAA resolves alternate by one code value on a single edge.
      // Reverse submission order for the next pair to break any correlation
      // with the active back buffer. Require an exact on/off match AND
      // enforce the rounding bound on every capture, including repeats.
      const pixelsA=pixels(on).data,pixelsB=pixels(off).data
      function compare(data) {
        let differences=0,peak=0
        for(let i=0;i<pixelsA.length;i++) {
          const change=Math.abs(pixelsA[i]-data[i])
          if(change)differences++
          peak=Math.max(peak,change)
        }
        assert.ok(peak<=1&&differences<=12,'Backside changed at '+tilt+' ('+differences+' channels, max '+peak+')')
        return differences
      }
      const differences=compare(pixelsB)
      let exact=differences===0
      for(const visible of [false,true,true,false]) {
        if(exact) break
        const info=await pose(page,{visible})
        assert.deepEqual(await camera(),view)
        assert.equal(info.visible+info.calls+info.triangles,0)
        assert.equal(info.totalCalls,a.totalCalls)
        assert.equal(info.totalTriangles,a.totalTriangles)
        const data=pixels(await page.screenshot()).data
        compare(data)
        exact=data.equals(visible?pixelsB:pixelsA)
      }
      assert.ok(exact,'Backside mismatch at '+tilt)
      console.log(backend,'far side',tilt,'initial channels differing by one',differences,'repeat matched exactly')
    }
  }
  await page.close()
  assert.deepEqual(errors, [])
  return sightings
}

// Check the geometry the renderer receives, including morph targets and
// float instance matrices. Analytic surface agreement alone misses gaps
// caused by sparse tessellation, interpolation or a misplaced parent.
export async function inspectContacts(browser, url) {
  const { page, errors } = await openStudy(browser, url, 'gl', 'clean', 640, 400)
  const report = {}
  for (const world of ['plane', 'globe']) {
    await pose(page, { world, tilt: -90, wind: 3.7, species: 'ground-beetle' })
    const result = await page.evaluate(async () => {
      const T = await import('three')
      const { study: lab, settings } = window.study
      const { plot, groups, poses } = lab
      const soil = plot.root.getObjectByName('Riverbank')
      const ray = new T.Raycaster(), m = new T.Matrix4(), p = new T.Vector3(), local = new T.Vector3()
      ray.far = 0.016
      function gap(mesh, v, up) {
        ray.ray.origin.copy(v).addScaledVector(up, 0.008)
        ray.ray.direction.copy(up).negate()
        const hit = ray.intersectObject(mesh, false)[0]
        if (!hit) throw Error('Missing contact with ' + mesh.name)
        return hit.distance - 0.008
      }
      const feet = [], bee = [], upper = [], lower = []
      for (const key of ['ground-beetle', 'bumblebee', 'whirligig-beetle']) {
        settings.species = key
        const g = groups[key]
        for (let i = 0; i < 21; i++) {
          lab.render(key === 'bumblebee' ? 3 + i / 10 : i * 0.161)
          const pose = poses[key]
          if (key === 'ground-beetle') {
            const mesh = g.parts.find(p => p.dynamicLegs && !p.coarse).mesh
            for (const [j, foot] of pose.feet.entries()) {
              if (!foot.planted) continue
              mesh.getMatrixAt(j * 3 + 2, m)
              p.set(0, 1, 0).applyMatrix4(m).applyMatrix4(mesh.matrixWorld)
              feet.push(gap(soil, p, foot.up))
            }
          } else {
            const body = g.parts.find(p => p.part === 'body' && !p.coarse).mesh
            body.getMatrixAt(0, m)
            m.premultiply(body.matrixWorld)
            if (key === 'bumblebee') {
              local.copy(plot.flower.socket.position)
              for (let j = 0; j < 6; j++) {
                p.fromArray(g.model.anchors['foot' + j]).applyMatrix4(m)
                bee.push(p.sub(local).dot(plot.flower.socket.up))
              }
            } else {
              for (const side of [-1, 1]) for (const name of ['upperEye', 'lowerEye']) {
                p.fromArray(g.model.anchors[name])
                p.z *= side
                p.applyMatrix4(m)
                const delta = gap(plot.lake, p, pose.up)
                if (name === 'upperEye') upper.push(delta)
                else lower.push(delta)
              }
            }
          }
        }
      }
      const bounds = a => ({ n: a.length, minMm: Math.min(...a) * 1000, maxMm: Math.max(...a) * 1000 })
      return { ground: bounds(feet), bee: bounds(bee), upper: bounds(upper), lower: bounds(lower) }
    })
    console.log(world, 'rendered contacts', result)
    report[world] = result
    assert.ok(result.ground.minMm > -0.06 && result.ground.maxMm < 0.06)
    assert.ok(result.bee.minMm > -0.001 && result.bee.maxMm < 0.001)
    assert.ok(result.upper.minMm > 0 && result.lower.maxMm < 0)
  }
  await page.close()
  assert.deepEqual(errors, [])
  return report
}
