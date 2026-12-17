import {strict as assert} from 'node:assert'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {withBrowser,openStudy,output} from './browser.mjs'

// A repeatable wildlife-only pass. No sky, lights casting shadows, terrain,
// post-processing or other host game costs are included in these numbers.
await withBrowser(async(browser,url)=>{
  const args=process.argv.slice(2)
  const sculpts=args.includes('--sculpts'),herd=sculpts||args.includes('--herd')
  const suffix=sculpts?'-sculpts':herd?'-herd':''
  const backends=args.filter(k=>!k.startsWith('--'))
  for(const backend of backends.length?backends:['gl','gpu']) {
    const {page,errors,warnings}=await openStudy(browser,url,backend,'clean&bench',1920,1080)
    const result=await page.evaluate(async({herd,sculpts})=>{
      const T=await import('three')
      const {makeAnimalView}=await import('./src/index.js')
      const {sculptKeys}=await import('./src/loader.js')
      const {addCloseDetail}=await import('./src/detail.js')
      const {createWildlife}=await import('./src/wildlife.js')
      const {makeWildlifeLayer}=await import('./src/wildlife-motion.js')
      const {renderer,models,ensure}=window.study.study
      const keys=['garden-ant','bumblebee','house-fly','honeybee','firebug','common-blue','hoverfly',
        'common-vole','common-vole','common-frog','common-mosquito','barn-swallow',
        'blackbird','blackbird','house-sparrow','starling','robin','sand-lizard','sand-lizard',
        'roach','roach','roach','roach','stickleback','stickleback','wood-mouse','wild-rabbit','domestic-cat','red-fox']
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.02,65)
      renderer.shadowMap.enabled=false
      const gpu=!!renderer.isWebGPURenderer
      if(gpu)camera.coordinateSystem=T.WebGPUCoordinateSystem
      camera.updateProjectionMatrix()
      scene.add(new T.HemisphereLight(0xfff8d1,0xacc5b3,2.4))
      const cameraView=makeAnimalView({maxDistance:23,nearSpans:12,closeSpans:2.9})
      // Render the animals directly into a linear target. The WebGPU
      // canvas path also submits a full-screen display transform.
      const buffer=new T.RenderTarget(1920,1080,{samples:4})
      renderer.setRenderTarget(buffer)
      renderer.info.reset()
      renderer.render(scene,camera)
      const empty={...renderer.info.render}
      const baseline=empty.drawCalls??empty.calls
      const gl=gpu?null:renderer.getContext()
      const timer=gl?.getExtension('EXT_disjoint_timer_query_webgl2')
      const stamps=gpu?!!renderer.backend.trackTimestamp:!!timer
      const adapter=gpu?renderer.backend.device.adapterInfo:null
      const gpuName=adapter?[adapter.vendor,adapter.architecture].join(' '):
        gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
      let seed=21775
      const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
      const animals=Array.from({length:256},(_,i)=>{
        const key=keys[i%keys.length],z=2-rand()*34
        return {key,x:(rand()-.5)*(i%4?Math.min(23,3+1.6*Math.abs(z)):32),z,energy:.93,hunger:.21+rand()*.36}
      })
      // Same actors, seed, camera and trajectory in both herd runs.
      // Two copies of each optional mammal replace 24 of the 256 slots.
      if(herd)for(const [i,key] of sculptKeys.entries()) {
        const col=i%4,row=Math.floor(i/4)
        const lead=key==='horse'
        Object.assign(animals[i],{key,x:lead?-.9:(col-1.5)*(1.56+row*.89),z:lead?-1.38:-3.24-2.95*row})
        Object.assign(animals[sculptKeys.length+i],{key,x:(col-1.5)*3.94,z:-13-3.52*row})
      }
      const patches=Array.from({length:64},(_,i)=>({x:rand()*24-12,z:2-rand()*32,
        y:i%4===0?.34:0,kind:['flower','burrow','seed','grass'][i%4]}))
      const world=createWildlife({seed:1982,site:{biome:'meadow',nearWater:true,moisture:.8,cover:.8},
        environmentAt:(x,z)=>z< -14?{biome:'river'}:null,limit:268,animals,patches,near:5,far:16,
        bounds:{minX:-18,maxX:18,minZ:-34,maxZ:4}})
      for(const key of new Set(animals.map(a=>a.key))) {
        await ensure(key,false,null,sculpts)
        if(herd&&sculptKeys.includes(key))addCloseDetail(models.get(key))
      }
      const layer=makeWildlifeLayer({parent:scene,world,models})
      const tick=()=>new Promise(r=>requestAnimationFrame(r))
      const observations=[]
      // Sample time is independent of the monitor refresh rate. Waiting for
      // optional GPU queries is outside both CPU timing windows.
      for(let i=-25;i<120;i++) {
        const angle=i*.024
        camera.position.set(1.05*Math.sin(angle),1.26,2)
        camera.lookAt(Math.sin(angle*.84)*3,.21,-9)
        cameraView.update(camera)
        await tick()
        const start=performance.now()
        const w=world.step(1/60,{eye:camera.position})
        const at=performance.now()
        const s=layer.update(cameraView)
        const rendered=performance.now()
        let query
        if(timer&&i>=0) {
          query=gl.createQuery()
          gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
        }
        renderer.info.reset()
        renderer.render(scene,camera)
        const end=performance.now()
        const draw=renderer.info.render
        let gpuMs=null
        if(gpu&&stamps) {
          const value=await renderer.resolveTimestampsAsync('render')
          if(value>0)gpuMs=value
        } else if(query) {
          gl.endQuery(timer.TIME_ELAPSED_EXT)
          for(let j=0;j<20&&!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE);j++)await tick()
          if(gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(timer.GPU_DISJOINT_EXT))
            gpuMs=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6
          gl.deleteQuery(query)
        }
        if(i>=0) observations.push({agents:world.actors.length,visible:s.visible,far:s.far,close:s.close,
          calls:s.calls,triangles:s.triangles,draws:(draw.drawCalls??draw.calls)-baseline,faces:draw.triangles-empty.triangles,missing:s.missing,
          sampled:s.sampled,moved:w.moves,decisions:w.decisions,simMs:at-start,layerMs:rendered-at,
          cpuMs:end-start,gpuMs})
      }
      renderer.setRenderTarget(null)
      buffer.dispose()
      layer.dispose()
      const range=Object.fromEntries(Object.keys(observations[0]).map(key=>{
        const values=observations.map(s=>s[key]).filter(Number.isFinite).sort((a,b)=>a-b)
        return [key,values.length?{samples:values.length,min:values[0],median:values[values.length>>1],
          p95:values[Math.ceil(.95*values.length)-1],max:values.at(-1)}:null]
      }))
      return {gpuName,stamps,herd,sculpts,width:renderer.domElement.width,height:renderer.domElement.height,
        range,mismatch:observations.some(x=>x.missing||x.calls!==x.draws||x.triangles!==x.faces)}
    },{herd,sculpts})
    await writeFile(join(output,'wildlife-bench-'+backend+suffix+'.json'),JSON.stringify({result,errors,warnings},null,2))
    console.log(backend+suffix,result.gpuName,result.width,result.height,JSON.stringify(result.range))
    assert.deepEqual(errors,[])
    assert.ok(!result.mismatch)
    assert.ok(result.range.visible.median>35&&result.range.far.median>20)
    await page.close()
  }
})
