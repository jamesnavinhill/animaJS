import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { animalSpecies, regionalAnimalKeys } from '../src/animals.js'
import { withBrowser, openStudy, output, pose, shot, idle } from './browser.mjs'

await withBrowser(async (browser, url) => {
  for (const backend of process.argv.slice(2).length ? process.argv.slice(2) : ['gl', 'gpu']) {
    const { page, errors, warnings } = await openStudy(browser, url, backend, 'clean', 640, 416)
    const entries = [], keys = Object.keys(animalSpecies)
    for (const world of ['plane','globe']) {
      const images = []
      for (const key of keys) {
        const t = world === 'plane' ? 3.2 : 1.16
        const options = { species: key, world, camera: 'macro', elevation: world === 'plane' ? 0 : 0.3 }
        const preview = await pose(page, { ...options, visible: true }, t)
        assert.equal(preview.subject, key)
        images.push(await page.screenshot())
        // First use of a pack can trigger pipeline creation. After presenting
        // the preview, measure both passes together at the same instant.
        const [data, off] = await page.evaluate(() => {
          const app = window.study, lab = app.study
          const snapshot = () => JSON.stringify([...lab.camera.matrixWorld.elements,
            ...lab.camera.projectionMatrix.elements, ...lab.frame.wind.toArray(), lab.frame.hour,
            lab.frame.weather, lab.frame.season, lab.frame.seconds])
          const on = lab.render(app.seconds)
          const before = snapshot()
          app.settings.visible = false
          const off = lab.render(app.seconds,true)
          if (before !== snapshot()) throw Error('Camera or environment mismatch')
          return [on, off]
        })
        assert.equal(data.visible, 1, key)
        assert.equal(data.subject, key)
        assert.ok(data.triangles > 0 && data.calls > 0)
        assert.equal(off.visible, 0)
        if (data.totalCalls - off.totalCalls < data.calls + data.wakeCalls + data.reflectionCalls ||
          data.totalTriangles - off.totalTriangles < data.triangles + data.wakeTriangles + data.reflectionTriangles) {
          throw Error('Render difference ' + JSON.stringify({ backend, world, key, preview, data, off, errors, warnings }))
        }
        assert.equal(off.wakeCalls, 0)
        assert.equal(off.reflectionCalls, 0)
        const swim = animalSpecies[key].activity === 'swim' || animalSpecies[key].motion === 'paddle'
        assert.equal(data.reflectionCalls, Number(swim), key + ' water reflection')
        if (swim || animalSpecies[key].motion === 'skate') assert.equal(data.wakeCalls, 1, key + ' wake')
        entries.push({ world, key, time: t, state: data.state, visible: data.visible,
          calls: data.calls, triangles: data.triangles, wakeCalls: data.wakeCalls, wakeTriangles:data.wakeTriangles,
          reflectionCalls:data.reflectionCalls,reflectionTriangles:data.reflectionTriangles,
          scene: [data.totalCalls, data.totalTriangles],
          control: [off.totalCalls, off.totalTriangles], cpuMs: data.cpuMs, offCpuMs: off.cpuMs })
      }
      for (let i = 0; i < Math.ceil(keys.length / 24); i++) {
        execFileSync('ffmpeg', ['-loglevel','error','-y','-f','image2pipe','-c:v','png','-i','pipe:0',
          '-vf','scale=320:208,tile=4x'+Math.min(6,Math.ceil((images.length-i*24)/4))+':padding=2:margin=2','-frames:v','1','-q:v','2',
          join(output,backend+'-range-'+world+'-'+i+'.jpg')], { input:Buffer.concat(images.slice(i*24,i*24+24)) })
      }
      console.log(backend, world, keys.length, 'matched views')
    }
    const back = await pose(page, { visible: true, world: 'globe', camera: 'back' })
    assert.equal(back.calls, 0)
    await page.close()
    const ui = await openStudy(browser,url,backend,'',1440,900)
    await ui.page.locator('#more').click()
    await shot(ui.page,backend+'-catalog')
    const frozen=await ui.page.evaluate(()=>window.study.study.info.frame)
    await ui.page.evaluate(()=>window.study.pause(false))
    await idle(ui.page)
    assert.equal(await ui.page.evaluate(()=>window.study.study.info.frame),frozen)
    await ui.page.locator('#packs').selectOption('regional')
    assert.equal(await ui.page.locator('#catalogList button:visible').count(),regionalAnimalKeys.length)
    await shot(ui.page,backend+'-regional')
    await ui.page.locator('#search').fill('Aglais io')
    assert.equal(await ui.page.locator('#catalogList button:visible').count(),1)
    await ui.page.locator('#search').fill('')
    await ui.page.locator('#packs').selectOption('pond')
    assert.equal(await ui.page.locator('#catalogList button:visible').count(),8)
    await ui.page.locator('#search').fill('water strider')
    await ui.page.locator('#search').press('Enter')
    await ui.page.waitForFunction(()=>window.study.study.info.subject==='water-strider' && window.study.playing)
    await ui.page.evaluate(()=>window.study.pause(true))
    await idle(ui.page)
    assert.equal(await ui.page.locator('#title').innerText(),'Water strider')
    assert.ok(!await ui.page.locator('#catalog').isVisible())
    await shot(ui.page,backend+'-strider')
    await ui.page.setViewportSize({width:390,height:844})
    await ui.page.locator('#more').click()
    await ui.page.locator('#packs').selectOption('')
    await ui.page.locator('#search').fill('')
    await shot(ui.page,backend+'-mobile-list')
    await ui.page.locator('[data-species="dead-leaf-butterfly"]').click()
    await idle(ui.page)
    await shot(ui.page,backend+'-mobile-leaf')
    await ui.page.close()
    await writeFile(join(output,backend+'-collection.json'),JSON.stringify({entries,errors,warnings,uiErrors:ui.errors,uiWarnings:ui.warnings},null,2))
    assert.deepEqual(errors.concat(ui.errors),[])
    console.log(backend,'collection checks passed')
  }
})
