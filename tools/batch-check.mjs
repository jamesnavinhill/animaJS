import { strict as assert } from 'node:assert'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { withBrowser,openStudy,output } from './browser.mjs'

// The distant levels are deliberately magnified here. This catches a bad
// skin index even when its limb would be smaller than one pixel in a game.
await withBrowser(async(browser,url)=>{
  for (const backend of ['gl','gpu']) {
    const {page,errors,warnings}=await openStudy(browser,url,backend,'clean',480,300)
    const result=await page.evaluate(async()=>{
      const T=await import('three')
      const {makeSurface,makeAnimalGroup,makeAnimalView,makeAnimalMotion}=await import('./src/index.js')
      const {renderer,ensure,models}=window.study.study
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1.6,0.00001,120)
      const frame={seconds:0,wind:new T.Vector3()}
      scene.background=new T.Color(0x415b60)
      const light=new T.DirectionalLight(0xffedcc,2.96)
      light.position.set(1,2.4,1.2)
      scene.add(light,new T.HemisphereLight(0xf1fffa,0xb18461,2.1))
      renderer.shadowMap.enabled=false
      if(renderer.isWebGPURenderer) camera.coordinateSystem=T.WebGPUCoordinateSystem
      camera.updateProjectionMatrix()
      const view=makeAnimalView({nearSpans:0,maxDistance:120}),ground=makeSurface(),home=ground.frame
      const sheet=document.createElement('canvas'),plate=document.createElement('canvas')
      const keys=['common-vole','common-shrew','earthworm','common-frog','fire-salamander','starling',
        'mute-swan','mallard','kestrel','great-green','garden-ant','honeybee','common-blue',
        'domestic-cat','red-fox','red-squirrel','roman-snail','common-pipistrelle',
        'sand-lizard','adder','roach','stickleback']
      plate.width=480
      plate.height=300
      sheet.width=960
      sheet.height=keys.length*150
      const ctx=plate.getContext('2d',{willReadFrequently:true}),book=sheet.getContext('2d')
      renderer.info.reset()
      renderer.render(scene,camera)
      const empty={...renderer.info.render}
      book.fillStyle='#182320'
      book.fillRect(0,0,sheet.width,sheet.height)
      const report=[]
      for(const [j,key] of keys.entries()){
        await ensure(key)
        const model=models.get(key)
        // Keep the depth range proportional to the specimen. Otherwise a
        // centimetre-scale eye and bill can quantize to the same depth.
        camera.near=model.span*0.15
        camera.far=model.span*12
        camera.updateProjectionMatrix()
        const act=key==='kestrel'||key==='starling'?'flight':undefined
        const options={model,ground,water:ground,home,perch:()=>home,perchSurface:ground,flower:()=>home,activity:act}
        const sample=makeAnimalMotion(options)
        const count=key==='starling'?18:key==='roach'?12:key==='sand-lizard'?7:4
        // The second pass has only the distant GLB available. Exercise
        // both coarse-only streaming and batching against the paired pack.
        const groups=[makeAnimalGroup(scene,model,count),
          makeAnimalGroup(scene,model.distant,count,{batchFar:true})]
        const poses=Array.from({length:count},(_,i)=>makeAnimalMotion({...options,phase:i*0.49}))
        const focus=new T.Vector3(), right=new T.Vector3(),point=new T.Vector3()
        for(const [idx,n] of [1,count,0,1,1].entries()) {
          frame.seconds=idx*0.731+2.35
          const subject=sample(frame)
          focus.copy(subject.position)
          if (key==='mute-swan') focus.y+=0.18
          point.copy(focus).addScaledVector(subject.up,model.span*0.937).addScaledVector(subject.across,model.span*1.585)
          if(n>1)point.lerp(focus,-0.27*Math.sqrt(n))
          camera.position.copy(point)
          camera.lookAt(focus)
          view.update(camera)
          right.copy(subject.forward)
          const actors=poses.slice(0,n).map((evaluate,i)=>{
            const pose=evaluate(frame)
            const shift=model.span*((i%5)-(Math.min(n,5)-1)*0.5)*0.674
            const delta=subject.position.clone().addScaledVector(right,shift)
              .addScaledVector(subject.up,model.span*(Math.floor(i/5)-Math.floor((n-1)/5)*0.5)*0.621)
              .sub(pose.position)
            // These contacts are world-space targets. Translate them
            // with the body in this deliberately rearranged test scene.
            pose.position.add(delta)
            if(pose.feet) for (const f of pose.feet) f.position.add(delta)
            return pose
          })
          const readings=[]
          for(const [side,g] of groups.entries()){
            g.reset(view)
            for(const pose of actors) g.place(pose)
            const stats=g.finish()
            renderer.info.reset()
            renderer.render(scene,camera)
            ctx.drawImage(renderer.domElement,0,0)
            const data=ctx.getImageData(0,0,480,300).data
            readings.push({calls:stats.calls,triangles:stats.triangles,data})
            const {drawCalls,calls,triangles}=renderer.info.render
            if (triangles-empty.triangles!==stats.triangles||
              (drawCalls??calls)-(empty.drawCalls??empty.calls)!==stats.calls)
              throw Error('Counter mismatch '+JSON.stringify({key,n,side,stats,calls,drawCalls,triangles}))
            if (idx<2) book.drawImage(plate,(2*idx+side)*240,j*150,240,150)
            g.root.visible=false
          }
          const [a,b]=readings
          if(a.triangles!==b.triangles||a.calls<b.calls) throw Error('Changed submission '+key)
          let changed=0,ink=0,contrast=0
          for(let i=0;i<a.data.length;i+=4){
            const d=Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),Math.abs(a.data[i+2]-b.data[i+2]))
            if (d>12) changed++
            contrast+=d
            if (Math.abs(a.data[i]-a.data[0])+Math.abs(a.data[i+1]-a.data[1])+Math.abs(a.data[i+2]-a.data[2])>30) ink++
          }
          report.push({key,n,plain:a.calls,batched:b.calls,triangles:b.triangles,ink,changed,mean:contrast/Math.max(1,ink)})
        }
        groups.forEach(g=>g.dispose())
      }
      return {report,sheet:sheet.toDataURL('image/jpeg',0.93)}
    })
    await writeFile(join(output,'batch-'+backend+'.jpg'),Buffer.from(result.sheet.split(',')[1],'base64'))
    await writeFile(join(output,'batch-'+backend+'.json'),JSON.stringify({report:result.report,warnings,errors},null,2))
    const outliers=result.report.filter(r=>r.n? r.ink<50||r.changed>r.ink*0.1||r.mean>5:r.batched||r.plain||r.changed)
    const savings=result.report.filter(r=>r.batched<r.plain)
    console.log(backend,result.report.length,'paired frames,',savings.length,'with fewer draws',
      'largest mean RGB difference',Math.max(...result.report.map(r=>r.mean)),warnings)
    await page.close()
    assert.deepEqual(errors,[])
    assert.ok(savings.length>=28)
    assert.equal(outliers.length,0,JSON.stringify(outliers.slice(0,3)))
  }
})
