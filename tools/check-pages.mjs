// Check the production entry points under their project path without a
// checkout server. Pass --live after deployment to check the published site.
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { animalPacks, animalSpecies } from '../src/animals.js'
import { sculptKeys } from '../src/loader.js'
import { encounters } from '../example/encounters.js'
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
    const catalogue=page.locator('#catalogList button:visible')
    assert.equal(await catalogue.count(),263)
    for (const [collection,size] of [['farm',43],['all-mammals',89],['regional',210],['birds',70]]) {
      await page.locator('#packs').selectOption(collection)
      assert.equal(await catalogue.count(),size,collection)
    }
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
        const subject=await pose(page,{species:key,activity:'',biome:'',hour:key.endsWith('glow-worm')?23:14})
        assert.equal(subject.subject,key)
        const loaded=await page.evaluate(()=>[...window.study.study.models.keys()])
        const resident=new Set(loaded.map(k=>animalSpecies[k].pack))
        assert.ok(resident.size<=5&&resident.has(pack),pack)
        for(const entry of Object.values(animalSpecies)) if(entry.pack===pack)assert.ok(loaded.includes(entry.key),entry.key)
      }
      assert.equal(downloads.size,2*Object.keys(animalPacks).length)
      assert.equal(downloads.size,84)
      assert.equal(await page.evaluate(()=>window.study.study.models.has('mute-swan')),false)
      // Re-create disposed materials, rig and reflection after eviction.
      frame=await pose(page,{species:'mute-swan',activity:'',biome:'',hour:14},3.51)
      assert.equal(frame.subject,'mute-swan')
      assert.equal(frame.visible,1)
      frame=await pose(page,{species:'kestrel',activity:'hunt',biome:'meadow',cover:'0.25'},6.7)
      assert.equal(frame.visible,2)
      assert.equal(frame.caught,true)
    }
    // Selectively streamed assets should have zero cost in a base session.
    assert.deepEqual([...downloads].filter(f=>f.includes('/extras/')),[])
    await page.goto(home+'?pause&sculpt=1&species=domestic-cat&detail=close&activity=walk&backend='+backend)
    await idle(page)
    const sculptState = () => page.evaluate(() => {
      const {study,settings} = window.study, model = study.models.get(settings.species)
      return [study.info.subject, settings.sculpt, model.parts[0].mat.map?.image?.width ?? 0,
        !!model.distant.parts[0].mat.map, study.info.visible]
    })
    assert.deepEqual(await sculptState(), ['domestic-cat',true,2048,false,1])
    assert.equal([...downloads].filter(f=>f.includes('/extras/')).length,1)
    await page.keyboard.press('m')
    await idle(page)
    assert.deepEqual(await sculptState(), ['domestic-cat',false,0,false,1])
    await page.locator('#compare').click()
    await idle(page)
    assert.deepEqual(await sculptState(), ['domestic-cat',true,2048,false,1])
    await page.locator('#more').click()
    assert.equal(await catalogue.count(), sculptKeys.length)
    assert.deepEqual(await catalogue.evaluateAll(nodes=>nodes.map(el=>el.dataset.species)),sculptKeys)
    await shot(page,'pages-'+backend+'-sculpts')
    await page.locator('#search').fill('cat')
    assert.ok(await catalogue.count()>1)
    await page.locator('#search').fill('')
    await page.locator('[data-species=horse]').click()
    await idle(page)
    await pose(page,{activity:'walk',yaw:-.303,elevation:.12,zoom:1.04},.28)
    await page.keyboard.press('ArrowDown')
    await idle(page)
    assert.deepEqual(await page.evaluate(()=>[window.study.settings.activity,window.study.settings.yaw]),['trot',-.303])
    await page.keyboard.press('ArrowRight')
    await idle(page)
    assert.deepEqual(await sculptState(), ['foal',true,2048,false,1])
    await page.locator('#prevAnimal').click()
    await idle(page)
    assert.deepEqual(await sculptState(), ['horse',true,2048,false,1])
    await shot(page,'pages-'+backend+'-horse')
    if (!live) {
      // Interleave base and optional requests for the same key. Resolve a
      // complete cache eviction while leaving the very last choice intact.
      await page.evaluate(async () => {
        const changes=Array.from({length:18},(_,i)=>window.study.change({
          species:['cow','horse','domestic-cat'][i%3],sculpt:i%2===0,
        }))
        await Promise.all([...changes,window.study.change({species:'horse',sculpt:true,activity:'trot'})])
      })
      await idle(page)
      assert.deepEqual(await sculptState(), ['horse',true,2048,false,1])
      for(const key of sculptKeys) {
        const near=await pose(page,{species:key,activity:'',detail:'close',sculpt:true},.41)
        assert.deepEqual(await sculptState(), [key,true,2048,false,1])
        assert.equal(near.close,1)
        const far=await pose(page,{detail:'far'},.41)
        assert.equal(far.far,1)
        assert.ok(far.triangles<=2300)
      }
      assert.equal([...downloads].filter(f=>f.includes('/extras/')).length,sculptKeys.length)
    }
    await page.goto(home+'?living=cat&pause&t=2.93&backend='+backend)
    await page.waitForFunction(()=>window.living?.habitat==='cat'&&!window.living.scheduled)
    assert.equal(await page.locator('canvas').getAttribute('data-backend'),backend)
    assert.equal(await page.locator('#habitat option').count(),Object.keys(encounters).length)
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
    console.log(live?'Published':'Staged',backend,downloads.size,'model files, catalogue, sculpt switching, swim, hunt, snail, cat, school and minimal scene OK')
    await page.close()
  }
} finally {
  await browser.close()
}
