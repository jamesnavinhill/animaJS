import { withBrowser, openStudy, output } from './browser.mjs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'

// Bake the atlas from the near geometry. No 3D viewers run in the picker.
await withBrowser(async (browser, url) => {
  const { page, errors } = await openStudy(browser, url, 'gl', 'clean', 560, 400)
  const sculpts = process.argv.includes('--sculpts')
  const data = await page.evaluate(async sculpts => {
    const T = await import('three')
    const { animalPacks, animalSpecies, makeAnimalGroup, disposeAnimalLibrary, makeAnimalMotion, makeSurface } = await import('./src/index.js')
    const { loadAnimalPack, loadAnimalSculpt, sculptKeys } = await import('./src/loader.js')
    const { addCloseDetail } = await import('./src/detail.js')
    const { makeBranch } = await import('./example/aviary.js')
    const { renderer } = window.study.study
    const labels = sculpts ? sculptKeys.map(k => animalSpecies[k]) : Object.values(animalSpecies)
    const columns = sculpts ? 4 : 7, count = labels.length, rows = Math.ceil(count / columns)
    const sheet = document.createElement('canvas'), atlas = document.createElement('canvas')
    const iw=224, ih=168
    sheet.width = columns * 328
    sheet.height = rows * 284 + 104
    atlas.width = columns * iw
    atlas.height = rows * ih
    const ctx = sheet.getContext('2d'), icons = atlas.getContext('2d')
    for (const c of [ctx, icons]) {
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = 'high'
    }
    ctx.fillStyle = '#101b16'
    ctx.fillRect(0, 0, sheet.width, sheet.height)
    ctx.fillStyle = '#fff8db'
    ctx.font = '44px Georgia'
    ctx.fillText('animaJS', 28, 62)
    ctx.fillStyle = '#ffdb7c'
    ctx.font = '500 18px Segoe UI'
    ctx.fillText(sculpts ? count + ' TEXTURED SCULPTS' : 'FIELD COLLECTION     /     ' + count + ' TEMPLATES', 224, 59)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#c9d6ca'
    ctx.fillText(sculpts ? 'animaJS   ·   Base geometry and colour from Tripo Studio' : 'animaJS   ·   Includes Insect World geometry © 2026 xr843   ·   MIT', sheet.width - 29, 59)
    ctx.textAlign = 'left'
    const scene = new T.Scene(), camera = new T.OrthographicCamera(-1.4, 1.4, 1, -1, 0.001, 24)
    const ground=makeSurface(),perch=()=>ground.frame
    const branch=makeBranch()
    scene.add(branch)
    // Soft, low-contrast local colour keeps both light and dark outlines
    // readable. The animal, joints and branch are all rendered by Three.js.
    const backdrop=(low,mid,high,seed)=>{
      const plate=document.createElement('canvas')
      plate.width=560
      plate.height=400
      const c=plate.getContext('2d')
      const sky=c.createLinearGradient(25,0,410,460)
      sky.addColorStop(0,low)
      sky.addColorStop(0.59,mid)
      sky.addColorStop(1,high)
      c.fillStyle=sky
      c.fillRect(0,0,560,400)
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      for(let j=0;j<94;j++){
        const x=rand()*560,y=rand()*400,r=9+70*rand()**2
        const g=c.createRadialGradient(x,y,0,x,y,r)
        const col=j%3?'#ffffdd':'#324530'
        g.addColorStop(0,col+'20')
        g.addColorStop(0.59,col+'15')
        g.addColorStop(1,col+'00')
        c.fillStyle=g
        c.fillRect(x-r,y-r,2*r,2*r)
      }
      const texture=new T.CanvasTexture(plate)
      texture.colorSpace=T.SRGBColorSpace
      return texture
    }
    const woods=backdrop('#95a76b','#647d48','#314c36',35)
    const meadow=backdrop('#557750','#a0ab72','#d2ca91',124)
    const river=backdrop('#79a4ab','#477d78','#94b992',54)
    const night=backdrop('#27414f','#142e3a','#3e5847',89)
    const paper=backdrop('#d2d6c6','#b7c8b7','#96b2a1',61)
    const humus=backdrop('#c8b378','#807957','#ab915b',29)
    renderer.shadowMap.enabled = false
    const sun = new T.DirectionalLight(0xffefd7, 3.2), rim = new T.DirectionalLight(0xfff8ea, 2.45)
    sun.position.set(1, 2, 1.4)
    rim.position.set(-1.4, 1.2, -1.9)
    scene.add(sun, rim, new T.HemisphereLight(0xe4f6ff, 0xffcd86, 2.3))
    const top = new Set(['monarch-butterfly','swallowtail','ground-beetle','ladybird','tortoise-beetle',
      'goliath-beetle','stag-beetle','flower-chafer','silk-moth','water-strider','dragonfly','water-scavenger',
      'diving-beetle','earwig','leaf-beetle','whirligig-beetle','cockroach','crane-fly','hoverfly',
      'firebug','pond-skater','european-stag','common-earwig','european-hornet','rose-chafer'])
    // One small textured plane supplies a contact shadow and a waterline.
    // These meshes exist only while baking the static picker, never in-game.
    function surfaceCard(water,leaf=false,soft=false) {
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=768
      const c=canvas.getContext('2d')
      let seed=570
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      const wash=c.createLinearGradient(0,0,220,768)
      for(const [u,color] of (water?[[0,'#83aca3'],[0.4,'#598780'],[1,'#224f4b']]:
        leaf?[[0,'#8eac5c'],[0.4,'#83a448'],[1,'#36561e']]:
        [[0,'#ad9c68'],[0.4,'#847243'],[1,'#605434']])) wash.addColorStop(u,color)
      c.fillStyle=wash
      c.fillRect(0,0,768,768)
      if(leaf) {
        c.strokeStyle='#d5de883a'
        for(let i=-9;i<10;i++) {
          const x=385+i*68
          c.lineWidth=2+2*rand()
          c.beginPath()
          c.moveTo(x,391)
          c.bezierCurveTo(x+37,356,x+185,318,x+235,0)
          c.moveTo(x,392)
          c.bezierCurveTo(x+44,425,x+153,477,x+235,768)
          c.stroke()
        }
        c.fillStyle='#e2e79848'
        c.fillRect(0,387,768,6)
      }
      for(let j=0;j<(water?1023:7630);j++) {
        const x=768*rand(),y=768*rand(),r=0.56+rand()**3*(water?29:leaf?1.5:3.85)
        c.fillStyle=j%3===0?(water?'#d1e6cf38':'#e5c68847'):(water?'#21505348':'#392f1c30')
        c.beginPath()
        c.ellipse(x,y,r,water?rand()*1.7+0.46:r*(0.39+0.26*rand()),water?0.014:2.4*rand(),0,Math.PI*2)
        c.fill()
      }
      if(water) {
        for(let j=0;j<5;j++) {
          c.strokeStyle=j%2?'#d4ebd241':'#ddefe47d'
          c.lineWidth=j%2?0.81:1.55
          c.beginPath()
          c.ellipse(384-8*j,384,97+19*j,46+14*j,0,0.1+rand()*1.2,6.19-rand()*0.43)
          c.stroke()
        }
      }
      for(const [rx,ry,alpha] of soft?[]:[[157,79,'56'],[91,38,'91']]){
        c.save()
        c.translate(384,384)
        c.scale(rx,ry)
        const shadow=c.createRadialGradient(0,0,0,0,0,1)
        shadow.addColorStop(0,'#131909'+alpha)
        shadow.addColorStop(1,'#13190900')
        c.fillStyle=shadow
        c.fillRect(-1,-1,2,2)
        c.restore()
      }
      c.globalCompositeOperation='destination-in'
      const fade=c.createLinearGradient(0,0,0,768)
      fade.addColorStop(0,'#ffffff00')
      fade.addColorStop(0.11,'#ffffff00')
      fade.addColorStop(0.39,'#ffffff')
      fade.addColorStop(1,'#ffffff')
      c.fillStyle=fade
      c.fillRect(0,0,768,768)
      const map=new T.CanvasTexture(canvas)
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=4
      const plane=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
        new T.MeshBasicMaterial({map,transparent:true,alphaTest:0.01}))
      plane.renderOrder=-2
      scene.add(plane)
      return plane
    }
    const soil=surfaceCard(false),wet=surfaceCard(true),leaf=surfaceCard(false,true)
    const mud=surfaceCard(false,false,true)
    const lantern=new T.PointLight(0xdbff70,0,0.03,1.64)
    const emitter=document.createElement('canvas')
    emitter.width=emitter.height=96
    const glow=emitter.getContext('2d')
    const disk=glow.createRadialGradient(48,48,1,48,48,48)
    disk.addColorStop(0,'#fbffe2')
    disk.addColorStop(0.13,'#dbff86d9')
    disk.addColorStop(0.38,'#b4ff4767')
    disk.addColorStop(1,'#b4ff4700')
    glow.fillStyle=disk
    glow.fillRect(0,0,96,96)
    const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(emitter),
      depthWrite:false,depthTest:false,transparent:true,blending:T.AdditiveBlending}))
    halo.renderOrder=3
    scene.add(lantern,halo)
    const plates=[soil,wet,leaf,mud]
    const posedBounds=new T.Box3(),local=new T.Matrix4(),center=new T.Vector3(),extent=new T.Vector3()
    const shots={
      'common-blue':3.62,'brimstone':3.38,comma:3.2,
      'great-green':0.59,'ground-beetle':2.91,bumblebee:1.27,honeybee:1.41,
      hoverfly:1.33,'hawk-moth':2.71,dragonfly:1.7,damselfly:1.01,'earthworm':0.81,
      'common-frog':3.23,'tree-frog':3.2,'marsh-frog':3.16,'glow-worm':1.51,'lesser-glow-worm':.16,
      robin:1.19,'blue-tit':3.31,goldfinch:3.01,'barn-owl':1.37,'tawny-owl':1.41,
      'eagle-owl':1.49,'great-tit':3.15,wren:3.2,blackbird:3.29,jay:3.23,'mute-swan':3.3,
      'sand-lizard':.318,'wall-lizard':.346,'grass-snake':.273,'smooth-snake':1.21,adder:1.946,
      'domestic-cat':.45,'red-fox':.481,'common-pipistrelle':.269,'common-mosquito':.179,
      'red-squirrel':.528,'brown-hare':.872,'wild-rabbit':1.833,hedgehog:1.43,
      horse:.28,'red-deer':.27,'roe-fawn':.45,rooster:.446,capercaillie:.21,'black-grouse':.23,turkey:.24,
      'persian-cat':.24,'norwegian-forest-cat':.67,'siamese-cat':.39,
      'persian-kitten':.587,'norwegian-forest-kitten':.41,'siamese-kitten':.517,
      'shepherd-dog':.419,kitten:.65,'grey-horse':.23,'wild-boar':.254,otter:.41,badger:.31,
      roach:.74,stickleback:.344,'red-slug':.87,'roman-snail':.229,
    }
    const poses={
      'red-squirrel':'alert','brown-hare':'bound','wild-rabbit':'idle',hedgehog:'walk',
      leveret:'idle','rabbit-kit':'alert','mountain-hare':'idle','domestic-rabbit':'idle','lop-rabbit':'idle',
      badger:'walk','pine-marten':'alert','stone-marten':'walk','least-weasel':'walk',stoat:'alert',
      'eurasian-beaver':'walk',muskrat:'walk',coypu:'walk','water-vole':'alert',otter:'walk',
      'alpine-marmot':'alert','european-ground-squirrel':'alert','european-hamster':'walk',
      'persian-kitten':'sit','norwegian-forest-kitten':'groom','siamese-kitten':'sit',
      kitten:'sit','shepherd-dog':'walk','border-collie':'sit',dachshund:'walk',lynx:'walk',
      'brown-bear':'walk','red-deer':'walk','wild-boar':'root', 'fallow-deer':'walk',
      capercaillie:'alert',turkey:'alert',rooster:'walk','black-grouse':'alert',
      'domestic-duck':'walk','domestic-goose':'walk',cow:'walk',calf:'walk','grey-horse':'trot',
    }
    const onLeaf=['leaf','roost','stalk','sway','leap','jump','sally','reed','roof']
    const onEarth=['walk','spring','tucked','trail','scurry']
    const fine=new Set(['katydid','cricket','stick-insect','ichneumon-wasp','longhorn-beetle','crane-fly','mosquito','great-green','mantis','caddisfly','lacewing'])
    const project = new T.Matrix4(), matrix = new T.Matrix4(), v = new T.Vector3(), bounds = new T.Box3()
    for (const pack of sculpts ? sculptKeys : Object.keys(animalPacks)) {
      const models = sculpts ? await loadAnimalSculpt('./extras/sculpts', pack) : await loadAnimalPack('./assets', pack)
      for (const model of models.values()) {
        const { key } = model
        // Draw only one pose per card, with exactly the optional material
        // and fibres that the lab uses at portrait distance.
        if(model.kind==='bird'||model.kind==='mammal')addCloseDetail(model)
        const batch = makeAnimalGroup(scene, model.close??model, 1)
        batch.reset()
        const entry=animalSpecies[key]
        const side=model.kind==='bird'
        const flying=side&&['swallow','swift','martin','gull','kite','soar','tern'].includes(entry.profile)
        const perched=side&&!flying&&entry.habitat==='perch'
        const swimmer=side&&!poses[key]&&['swim','wade'].includes(entry.habitat)
        const pale=['domestic-goose','domestic-duck','grey-horse','mountain-hare','rock-ptarmigan','sheep','lamb','barn-owl','great-egret','white-stork','mute-swan','small-white','orange-tip','brimstone'].includes(key)
        const dark=['black-grouse','capercaillie','badger','wild-boar','brown-bear','water-buffalo','blackbird','swift','jackdaw','carrion-crow','european-mole','alpine-salamander','starling','coot','moorhen'].includes(key)
        const {motion}=entry
        const folded=['common-blue','brimstone','comma'].includes(key)
        const airborne=pack==='twilight'||model.kind==='fish'
        const surface=airborne?null:key==='earthworm'?mud:swimmer||['skate','skim'].includes(motion)?wet:
          (side&&!flying&&(entry.habitat==='ground'||poses[key])||model.kind&&!side||onEarth.includes(motion))?soil:
          onLeaf.includes(motion)?leaf:null
        const band=pack==='butterflies'||['forage','flower','hover','feeding','flutter'].includes(motion)
        scene.background=key.endsWith('glow-worm')?night:dark?meadow:pale?river:swimmer||flying||airborne?river:
          side||band?woods:model.kind||surface===soil?humus:surface===leaf||fine.has(key)?woods:paper
        sun.intensity=key.endsWith('glow-worm')?1.84:pale?2.54:dark?4.6:3.29
        branch.visible=perched
        if(perched) {
          branch.scale.setScalar(entry.length)
          branch.position.set(model.anchors.feet[0],model.foot,0)
        }
        // Use the live sampler even for insects. Contact targets are needed
        // to build all six legs, and folded wings reveal the reverse pattern.
        const sample=makeAnimalMotion({model,ground,water:ground,perch,perchSurface:ground,
          home:ground.frame,flower:perch,activity:poses[key]??(side?(flying?'flight':entry.habitat):undefined)})
        const t=shots[key]??(flying?0:swimmer?0.27:side?2.37:2.61)
        const pose=sample({seconds:t,wind:new T.Vector3(),hour:key.endsWith('glow-worm')?23:14,season:'summer',weather:'sun'})
        if (!pose) throw new Error('Empty pose for '+key)
        if(flying||motion==='patrol') pose.bank=pose.pitch=0
        batch.place(pose)
        batch.finish()
        if (batch.stats.near!==1 || batch.parts.some(p=>p.dynamicLegs&&!p.coarse&&p.mesh.count!==18))
          throw new Error('Missing near mesh or joints for '+key)
        batch.root.matrixAutoUpdate=false
        batch.root.matrix.makeBasis(pose.forward,pose.up,new T.Vector3().crossVectors(pose.forward,pose.up))
          .setPosition(pose.position).invert()
        batch.root.matrixWorldNeedsUpdate=true
        if (side) camera.position.set(entry.profile==='owl'?3.76:flying?1.54:key==='mute-swan'?0.183:
          0.26+0.59*Math.abs(Math.sin(t*7.923+entry.length*29.31)),
          flying?2.44:swimmer?0.298:0.192,flying?0.91:1.0).multiplyScalar(4)
        else if (motion==='hawking') camera.position.set(1.38,1.29,.49)
        else if (motion==='slither') camera.position.set(.691,2.4,.91)
        else if (motion==='scuttle') camera.position.set(.72,.673,1)
        else if (motion==='school') camera.position.set(.339,.066,1)
        else if (motion==='glide') camera.position.set(.114,.205,1)
        else if (motion==='hoof') camera.position.set(.391,.128,1)
        else if (motion==='prowl'||motion==='paddle') camera.position.set(.527,.214,1)
        else if (motion==='bound'||motion==='amble') camera.position.set(.352,.218,1)
        else if (key.endsWith('kitten')) camera.position.set(.928,.157,1)
        else if (motion==='stride') camera.position.set(.598,.153,1)
        else if (model.kind==='mammal'||model.kind==='amphibian') camera.position.set(motion==='hop'?0.79:0.45,motion==='crawl'?1.26:0.365,1)
        else if (key==='earthworm') camera.position.set(0.26,1.89,1)
        else if (key==='lesser-glow-worm') camera.position.set(.56,-.169,1)
        else if (key==='glow-worm') camera.position.set(-0.664,0.426,1)
        else if (folded) camera.position.set(0.269,0.418,1)
        else if (pack==='butterflies') camera.position.set(-0.235,2.1,0.036)
        else camera.position.set(top.has(key)?0.35:fine.has(key)?0.84:0.48,
          top.has(key)?1.82:fine.has(key)?0.417:0.6,1)
        if(model.kind==='mammal'||model.kind==='bird')camera.position.setLength(Math.max(2.42*model.span,2))
        camera.lookAt(0,0,0)
        camera.updateMatrixWorld(true)
        bounds.makeEmpty()
        posedBounds.makeEmpty()
        for (const p of batch.parts) for (let id=0; id<(p.mesh.isSkinnedMesh?Number(p.mesh.visible):p.mesh.count); id++) {
          if(p.mesh.isSkinnedMesh) matrix.copy(p.mesh.matrix)
          else p.mesh.getMatrixAt(id, matrix)
          local.multiplyMatrices(batch.root.matrix,matrix)
          project.multiplyMatrices(camera.matrixWorldInverse,local)
          const attribute = p.geo.attributes.position
          for (let k=0;k<attribute.count;k++) {
            v.fromBufferAttribute(attribute,k)
            if(p.mesh.isSkinnedMesh) p.mesh.applyBoneTransform(k,v)
            posedBounds.expandByPoint(v.applyMatrix4(local))
            bounds.expandByPoint(v.applyMatrix4(camera.matrixWorldInverse))
          }
        }
        posedBounds.getCenter(center)
        posedBounds.getSize(extent)
        for(const plane of plates) plane.visible=surface===plane
        if(surface) {
          surface.scale.setScalar(Math.max(extent.x,extent.z,extent.y*0.696)*3.16)
          surface.position.set(center.x,swimmer||motion==='skim'?-pose.position.y:posedBounds.min.y-0.000015,center.z)
          surface.material.color.setHex(key==='glow-worm'?0x566879:0xffffff)
          if(surface===mud) {
            const map=mud.material.map,c=map.image.getContext('2d')
            const {body,head,rings,clitellum}=pose.transforms
            c.globalCompositeOperation='source-over'
            c.beginPath()
            const factor=768/mud.scale.x
            for(const m of [body,...rings.slice(0,15),...clitellum,...rings.slice(15),head]) {
              const p=v.setFromMatrixPosition(m)
              c.lineTo(384+factor*(p.x-center.x),384+factor*(p.z-center.z))
            }
            c.strokeStyle='#251906aa'
            c.lineWidth=12
            c.filter='blur(4px)'
            c.stroke()
            map.needsUpdate=true
          }
        }
        halo.visible=lantern.visible=key.endsWith('glow-worm')
        if(lantern.visible) {
          const male=motion==='signal'
          batch.parts.find(p=>p.part==='lantern'&&!p.coarse).mesh.getMatrixAt(0,matrix)
          lantern.position.set(0,male?-.00024:-.00128,0).applyMatrix4(matrix).applyMatrix4(batch.root.matrix)
          lantern.intensity=male?.000022:.000072
          halo.position.copy(lantern.position)
          halo.material.opacity=.6
          halo.scale.setScalar(male?.0075:.011)
        }
        const mid = bounds.getCenter(new T.Vector3()), size = bounds.getSize(new T.Vector3())
        const scale = (perched?0.584:0.559) * Math.max(size.x/1.35, size.y)
        camera.left = mid.x - scale * 1.4
        camera.right = mid.x + scale * 1.4
        camera.bottom = mid.y - scale
        camera.top = mid.y + scale
        camera.updateProjectionMatrix()
        renderer.info.reset()
        renderer.render(scene, camera)
        const i = labels.findIndex(m => m.key === key)
        const x = (i % columns) * 328, y = Math.floor(i / columns) * 284 + 88
        ctx.drawImage(renderer.domElement, x + 7, y, 314, 224)
        icons.drawImage(renderer.domElement, 13,0,534,400, (i % columns) * iw, Math.floor(i / columns) * ih, iw, ih)
        ctx.fillStyle = '#ffdb7c'
        ctx.font = '14px Segoe UI'
        ctx.fillText(String(i + 1).padStart(2, '0'), x + 12, y + 248)
        ctx.fillStyle = '#f9f8ef'
        ctx.font = '19px Segoe UI'
        ctx.fillText(labels[i].name, x + 45, y + 248, 271)
        ctx.fillStyle = '#b7c8bb'
        ctx.font = 'italic 16px Georgia'
        ctx.fillText(labels[i].latin, x + 45, y + 270, 271)
        batch.dispose()
      }
      disposeAnimalLibrary(models)
    }
    return [sheet.toDataURL('image/jpeg', 0.94),atlas.toDataURL('image/webp',0.94)]
  }, sculpts)
  assert.deepEqual(errors, [])
  const decode = s => Buffer.from(s.split(',')[1], 'base64')
  await writeFile(join(output,sculpts?'sculpts.jpg':'collection.jpg'),decode(data[0]))
  await writeFile(sculpts?'extras/sculpts/atlas.webp':'example/atlas.webp',decode(data[1]))
  await page.close()
})
