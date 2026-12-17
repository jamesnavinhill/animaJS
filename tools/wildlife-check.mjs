import {strict as assert} from 'node:assert'
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {withBrowser,shot,output} from './browser.mjs'
import {encounters} from '../example/encounters.js'

const tests={
  rain:[2.47,'catch'],cat:[3.49,'catch'],kestrel:[3.23,'catch'],frog:[2.11,'catch'],
  swallow:[2.23,'catch'],dusk:[2.47,'catch'],fox:[3.89,'catch'],nest:[6.03,'birth'],
  bloom:[1.36,'feed'],bask:[2.56,'catch'],night:[3.23,'catch'],stream:[1.92,'group'],
  deer:[3.92,'feed'],boar:[4.11,'feed'],wolf:[1.27,'spot'],ridge:[4.12,'feed'],sett:[1.55,'catch'],
  flush:[2.13,'feed'],lodge:[4.8,'feed'],otter:[2.21,'catch'],
  stable:[4.35,'feed'],pasture:[4.79,'feed'],yard:[1.56,'feed'],kittens:[3.45,'feed']
}
const records=[]
await withBrowser(async(browser,url)=>{
  const backends=process.argv.slice(2)
  for(const mode of backends.length?backends:['gl','gpu','offline']) {
    const offline=mode==='offline',backend=offline?'gl':mode
    const context=await browser.newContext({offline,reducedMotion:'reduce',viewport:{width:1088,height:708}})
    const page=await context.newPage()
    const errors=[],warnings=[],external=[]
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==='warning')warnings.push(m.text())})
    await context.route('**/*',route=>{
      const target=route.request().url()
      if(/^https?:/.test(target)&&(offline||!target.startsWith(url))) {
        external.push(target)
        return route.abort()
      }
      return route.continue()
    })
    const home=offline?pathToFileURL(resolve('dist/index.html')).href:url
    await page.goto(home+'?living=rain&backend='+backend)
    const ready=async id=>page.waitForFunction(id=>window.living?.habitat===id&&!window.living.scheduled,id,{timeout:20000})
    const choose=async id=>{await page.selectOption('#habitat',id);await ready(id)}
    await ready('rain')
    assert.equal(await page.locator('canvas').getAttribute('data-backend'),backend)
    assert.equal(await page.evaluate(()=>window.living.playing),false)
    const seek=t=>page.evaluate(t=>{window.living.frame(t)},t)
    const event=type=>page.evaluate(type=>window.living.world.events.some(e=>e.actor===1&&e.type===type),type)
    const info=()=>page.evaluate(()=>{
      const app=window.living,w=app.world
      return {id:app.habitat,state:w.get(1)?.state,focus:w.get(1)?.key,clock:w.time,
        log:w.events.filter(e=>e.actor===1).map(e=>e.type),...app.layer.stats}
    })
    const numbers=[]
    assert.equal(await page.locator('#habitat option').count(),Object.keys(tests).length)
    for(const [id,[time,expected]] of Object.entries(tests)) {
      if(offline&&!['rain','cat','kestrel','stream','deer','stable','flush','lodge','yard'].includes(id))continue
      if(id!=='rain')await choose(id)
      await seek(time)
      const study=await info()
      numbers.push(study)
      assert.equal(study.focus,encounters[id].focus)
      assert.equal(study.missing,0,id)
      assert.ok(study.visible>0&&study.calls>0&&study.triangles>0,JSON.stringify(study))
      assert.ok(expected==='group'?study.state===expected:await event(expected),JSON.stringify(study))
      await page.click('[data-field=overview]')
      assert.equal(await page.evaluate(()=>window.living.settings.wide),true)
      await page.click('[data-field=follow]')
      assert.equal(await page.evaluate(()=>window.living.settings.wide),false)
      if(['stable','deer','pasture','boar','yard','kittens'].includes(id)) {
        assert.equal(await page.evaluate(()=>window.living.world.get(2).leader),1)
      }
      if(id==='flush'||id==='stable'){
        await page.click('#approach')
        await seek(time+.42)
        assert.ok(await event('alarm'),id+' approach')
        if(id==='flush')assert.ok(await page.evaluate(()=>window.living.world.get(1).y>.04))
        await page.click('#approach')
      }
      if(id==='rain') {
        await page.click('#approach')
        await seek(4.5)
        assert.ok(await event('alarm'))
        await page.click('#approach')
        await seek(10)
        assert.ok(await event('return'))
        await page.click('#shift')
        assert.equal(await page.evaluate(()=>window.living.world.site.weather),'sun')
        await seek(11)
        assert.equal(await page.evaluate(()=>window.living.world.site.afterRain),true)
      }
      if(id==='cat'||id==='kestrel') {
        await page.click('#replay')
        assert.equal((await info()).clock,0)
        await page.click('#shift')
        await seek(time)
        assert.ok(await event('miss'),id+' cover must affect the result')
        assert.equal(await event('catch'),false)
        await page.click('#replay')
        await page.click('#approach')
        await seek(.36)
        assert.ok(await event('alarm'))
        await page.click('#approach')
      }
      if(id==='night') {
        const active=()=>page.evaluate(()=>window.living.world.actors.filter(a=>a.active&&a.key.endsWith('glow-worm')).map(a=>a.key))
        assert.deepEqual([...new Set(await active())].sort(),['glow-worm','lesser-glow-worm'])
        await page.click('#shift')
        await seek(6)
        assert.deepEqual(await active(),[])
      }
      if(id==='bloom') {
        for(let i=0;i<4;i++)await page.click('#shift')
        assert.equal(await page.locator('#shift').innerText(),'Restore blooms')
        await page.click('#shift')
        assert.equal(await page.evaluate(()=>window.living.world.patches.filter(p=>p.kind==='flower').length),4)
      }
      if(id==='nest')assert.equal(await page.evaluate(()=>window.living.world.stats.births),1)
      if(id==='bask'||id==='swallow'||id==='dusk') {
        await page.click('#shift')
        await seek(5.43)
        assert.equal(await page.evaluate(()=>window.living.world.get(1)?.active),false)
      }
      if(id==='stream') {
        await page.click('#approach')
        await seek(2.42)
        assert.ok(await event('alarm'))
      }
    }
    await choose('cat')
    await seek(2.84)
    await page.click('#notes')
    await page.selectOption('#actor','2')
    assert.match(await page.locator('#title').innerText(),/vole/i)
    assert.match(await page.locator('#specimenLink').getAttribute('href'),/species=common-vole/)
    await page.selectOption('#clock','23')
    await page.selectOption('#partYear','spring')
    await page.selectOption('#sky','rain')
    const site=await page.evaluate(()=>window.living.world.site)
    assert.deepEqual([site.hour,site.season,site.weather],[23,'spring','rain'])
    await page.click('#notesClose')
    await page.click('#replay')
    if(!offline) {
      for(const [width,height] of [[320,568],[390,844],[768,1024],[568,320],[1088,708]]) {
        await page.setViewportSize({width,height})
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
        const issues=await page.evaluate(()=>{
          const selectors=['header','footer','#worlds','.tools','.caption','.lens','.fieldControls','.transport']
          return selectors.filter(selector=>{
            const item=document.querySelector(selector),r=item.getBoundingClientRect()
            return r.width<=0||r.left<-.51||r.bottom>innerHeight+.51||r.right>innerWidth+.51||item.scrollWidth-item.clientWidth>2
          })
        })
        assert.deepEqual(issues,[],width+'px layout')
        if(width===390)await shot(page,'wildlife-'+mode+'-mobile')
      }
      const result=await page.evaluate(async()=>{
        const a=window.living,renderer=a.renderer
        let frames=0
        const render=renderer.render.bind(renderer)
        // A WebGPU shadow pass can call render recursively for its own
        // camera. Count only the displayed camera, after the first submit.
        renderer.render=(scene,camera,...args)=>{
          if(camera===a.camera)frames++
          return render(scene,camera,...args)
        }
        const tick=()=>new Promise(r=>requestAnimationFrame(r))
        a.pause(false)
        const timeout=performance.now()+12000
        while(frames<3&&performance.now()<timeout)await tick()
        const start=await tick(),first=frames
        let t=start
        do {t=await tick()}while(t-start<1070)
        a.pause()
        const end=frames
        await new Promise(r=>setTimeout(r,186))
        return {running:(end-first)*1000/(t-start),after:frames-end,scheduled:a.scheduled}
      })
      console.log(mode,'30 fps cap, observed',result.running.toFixed(2),'frames after pause',result.after)
      assert.ok(result.running>0&&result.running<31.1,JSON.stringify(result))
      assert.equal(result.after,0)
      assert.equal(result.scheduled,false)
    }
    await page.click('#settings')
    await seek(3.38)
    assert.doesNotMatch(await page.locator('#observations').innerText(),/undefined|NaN/)
    await shot(page,'wildlife-'+mode+'-notes')
    assert.deepEqual(errors,[])
    assert.deepEqual(external,[])
    records.push({mode,numbers,errors,warnings,external})
    console.log(mode,numbers.length,'habitats, no external requests, no errors',warnings.slice(0,2))
    await context.close()
  }
})
await writeFile(resolve(output,'wildlife.json'),JSON.stringify(records,null,2))
