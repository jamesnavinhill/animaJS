// Check the production entry points under their project path without a
// checkout server. Pass --live after deployment to check the published site.
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { animalPacks, animalSpecies } from '../src/animals.js'
import { idle, pose, shot, output } from './browser.mjs'

const live = process.argv.includes('--live')
const home = (JSON.parse(await readFile('package.json', 'utf8'))).homepage
const browser = await chromium.launch({channel:'chrome',headless:true})
await mkdir(output,{recursive:true})
try {
  for (const backend of ['gl','gpu']) {
    const page = await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
    const errors = [], downloads = new Set()
    if (!live) await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      const file = url.pathname.slice(new URL(home).pathname.length) || 'index.html'
      if (!url.href.startsWith(home) || !/^[\w.-]+(?:\/[\w.-]+)*$/.test(file) || file.includes('..')) {
        return route.abort()
      }
      await route.fulfill({path:'dist/pages/'+file})
    })
    page.on('pageerror', e => errors.push(String(e)))
    page.on('console', m => { if (m.type()==='error') errors.push(m.text()) })
    page.on('response', r => {
      if (!r.ok() && r.status()!==304) errors.push(r.status()+' '+r.url())
      if (r.url().endsWith('.glb')) downloads.add(r.url())
    })
    await page.goto(home+'?pause&backend='+backend)
    await idle(page)
    assert.equal(await page.locator('canvas').getAttribute('data-backend'),backend)
    assert.equal(downloads.size,2,'Only the core pack should load initially')
    await page.locator('#more').click()
    await page.locator('#packs').selectOption('birds')
    assert.equal(await page.locator('#catalogList button:visible').count(),56)
    await shot(page,'pages-'+backend+'-birds')
    await page.locator('[data-species=mute-swan]').click()
    await idle(page)
    let frame=await pose(page,{yaw:-0.588,elevation:-0.057,zoom:0.836},3.51)
    assert.equal(frame.subject,'mute-swan')
    assert.equal(frame.visible,1)
    assert.equal(downloads.size,4)
    await shot(page,'pages-'+backend+'-swan')
    frame=await pose(page,{species:'kestrel',activity:'hunt',biome:'meadow',cover:'0.25',yaw:0,zoom:1},6.7)
    assert.equal(frame.caught,true)
    assert.equal(frame.visible,2)
    frame=await pose(page,{species:'roman-snail',biome:'',activity:'',hour:14,zoom:.88,yaw:-.262,elevation:.093},1.27)
    assert.equal(frame.subject,'roman-snail')
    assert.equal(frame.visible,1)
    assert.equal(frame.triangles,35226)
    await shot(page,'pages-'+backend+'-snail')
    if (!live) {
      for (const pack of Object.keys(animalPacks)) {
        const {key} = Object.values(animalSpecies).find(entry => entry.pack===pack)
        await pose(page,{species:key,activity:'',biome:'',hour:key==='glow-worm'?23:14})
      }
      assert.equal(downloads.size,54)
      assert.equal(await page.evaluate(()=>window.study.study.models.size),171)
    }
    await page.goto(home+'?living=cat&pause&t=2.93&backend='+backend)
    await page.waitForFunction(()=>window.living?.habitat==='cat'&&!window.living.scheduled)
    assert.equal(await page.locator('canvas').getAttribute('data-backend'),backend)
    assert.equal(await page.locator('#habitat option').count(),12)
    assert.equal(await page.evaluate(()=>window.living.world.get(1).state),'pounce')
    await shot(page,'pages-'+backend+'-cat')
    assert.ok(await page.evaluate(()=>{
      window.living.frame(3.49)
      return window.living.world.events.some(e=>e.actor===1&&e.type==='catch')
    }))
    await page.selectOption('#habitat','stream')
    await page.waitForFunction(()=>window.living?.habitat==='stream'&&!window.living.scheduled)
    await page.click('#approach')
    assert.equal(await page.locator('#approach').getAttribute('aria-pressed'),'true')
    await page.goto(home+'example.html')
    await page.waitForFunction(()=>document.querySelector('output')?.value.includes('3 visible'))
    await shot(page,'pages-'+backend+'-example')
    assert.deepEqual(errors,[])
    console.log(live?'Published':'Staged',backend,downloads.size,'model files, catalogue, swim, hunt, snail, cat, school and minimal scene OK')
    await page.close()
  }
} finally {
  await browser.close()
}
