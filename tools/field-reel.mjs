import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { withBrowser, openStudy, output, pose } from './browser.mjs'
import { animalSpecies } from '../src/animals.js'
import { encounters } from '../example/encounters.js'

// Each cut samples the same lab poses as a live inspection. Slow shots
// advance the simulation clock by a smaller amount on every output frame.
const fps=60, preview=process.argv.includes('--preview')
const habitats=process.argv.includes('--habitats'),sculpts=process.argv.includes('--sculpts')
const title=sculpts?'Textured sculpts':habitats?'Living habitats':'Central Europe'
const prefix=sculpts?'sculpt':'field'
// @ cuts step the running simulation. Everything else samples a single
// animal or the seekable vole study, in the same scene as the live lab.
const cuts=sculpts?[
  ['horse',0.078,1,0.246,-0.178,0.047,1.016,{activity:'walk'},166],
  ['horse',0.141,0.75,-0.213,0.027,0.063,1.02,{activity:'trot'},126],
  ['horse',0.2,0.65,0.086,-0.14,0.033,1.054,{activity:'canter'},112],
  ['horse',0.157,0.65,0.096,-0.038,0.052,1.097,{activity:'gallop'},114],
  ['foal',0.31,0.85,-0.227,0.153,0.102,1.043,{activity:'trot'},100],
  ['@stable',0.37,1],
  ['cow',0.156,1,0.527,0.124,0.088,0.987,{activity:'walk'},148],
  ['cow',0.12,1,0.185,0.348,0.078,0.992,{activity:'graze'},127],
  ['european-bison',0.198,0.85,0.711,0.157,0.018,0.943,{activity:'walk'},111],
  ['brown-bear',0.16,0.85,0.014,0.523,0.015,1.003,{activity:'walk'},122],
  ['roe-fawn',0.18,0.75,0.492,-0.069,0.029,1.058,{activity:'walk'},108],
  ['brown-hare',0.09,0.6,0.279,-0.089,0.061,0.911,{activity:'bound'},112],
  ['domestic-cat',0.09,1,-0.245,0.114,0.057,0.879,{activity:'walk'},113],
  ['persian-cat',0.14,0.75,0.331,0.81,0.068,0.94,{activity:'groom'},110],
  ['norwegian-forest-cat',0.17,0.85,0.558,0.073,0.053,0.892,{activity:'walk'},110],
  ['siamese-cat',0.31,0.9,0.469,0.074,0.061,0.886,{activity:'trot'},109],
  ['kitten',0.184,0.85,0.093,0.488,0.077,0.927,{activity:'walk'},118],
  ['@kittens',0.38,0.75],
  ['domestic-cat',0.479,0.65,0.073,-0.1,0.078,0.937,{activity:'jump'},144],
  ['@night',0.211,0.8],
  ['lesser-glow-worm',0.024,0.625,-0.27,0.079,-0.04,1.114,{hour:23},127],
]:habitats?[
  ['domestic-cat',.12,.668,-.29,.226,-.025,.969,{activity:'walk'}],
  ['domestic-cat',.491,.541,-.19,.13,.028,.925,{activity:'jump'}],
  ['@cat',1.72,.623],
  ['red-fox',.12,.72,.69,-.074,.039,.89,{activity:'trot'}],
  ['@fox',2.526,.59],
  ['red-squirrel',.42,.621,-.068,.274,.021,.991],
  ['brown-hare',.29,.623,-.36,.008,.001,.922],
  ['sand-lizard',.193,.72,.108,.44,-.051,.514],
  ['grass-snake',.27,.68,.069,.364,.014,.714],
  ['roman-snail',.33,1.31,-.285,.382,.018,.88],
  ['@rain',1.39,.51],
  ['@frog',1.62,.289],
  ['@stream',.13,1.048],
  ['@swallow',.415,.565],
  ['kestrel',4.93,.949,.048,-.14,.005,1.024,{activity:'hunt',biome:'meadow',cover:'0.25'}],
  ['@kestrel',2.08,.746],
  ['@night',2.17,.732],
  ['@dusk',.12,.661],
  ['domestic-cat',.179,1.14,-.012,.509,.032,.818,{activity:'sleep',hour:19}],
]:[
  // species, start, speed, camera azimuth range, elevation, zoom and site
  ['robin',1.18,1,-0.56,0.11,-0.036,0.868],
  ['common-blue',2.55,0.755,-0.21,0.226,0.012,0.863],
  ['honeybee',1.18,0.86,-0.47,0.04,-0.25,0.81],
  ['common-vole',3.35,1,0.59,-0.216,-0.093,0.83],
  ['kestrel',4.49,1.311,-0.053,0.19,0.043,0.896,{activity:'hunt',biome:'meadow',cover:'0.25'}],
  ['mallard',2.94,1,-0.28,0.319,-0.009,0.922],
  ['mute-swan',2.59,1,-0.73,-0.185,-0.095,0.829],
  ['tree-frog',1.21,0.472,0.182,-0.49,0.162,1.031,{weather:'rain',biome:'pond'}],
  ['earthworm',0.15,1,-0.12,0.49,-0.134,0.839,{weather:'cloud',moisture:'0.8',biome:'garden'}],
  ['fire-salamander',0.32,1,0.194,-0.177,0.019,0.756,{weather:'rain',biome:'woodland'}],
  ['red-kite',2.55,0.55,-0.48,0.074,0.245,0.893,{activity:'flight'}],
  ['mute-swan',1.72,0.721,-0.16,0.71,0.34,1.083,{activity:'flight'}],
  ['starling',1.15,0.893,-0.58,0.2,0.043,1.04,{activity:'flock',hour:19}],
  ['edible-dormouse',6.9,1,0.255,-0.26,-0.053,0.859,{hour:19}],
  ['barn-owl',1.04,1,0.474,-0.133,0.012,0.953,{hour:19}],
  ['glow-worm',0,1,-0.401,0.09,0.099,0.813,{hour:23,biome:'meadow'}],
]
const file=join(output,sculpts?'animaJS-0.5-Motion.mp4':habitats?'animaJS-Living-Habitats.mp4':'animaJS-Central-Europe.mp4')
const lengths=sculpts?{'@stable':139,'@kittens':142,'@night':112}:habitats?{'@cat':180,'@fox':180,'@rain':192,kestrel:270,'@kestrel':213}:{}
const framesPerCut=cuts.map(cut=>cut[8]??lengths[cut[0]]??135)
const total=framesPerCut.reduce((a,b)=>a+b,0)
const provenance=sculpts?'Adapted meshes and base colours from Tripo Studio. Animation by animaJS.\n':''
const notice=provenance+await readFile('LICENSE','utf8')+'\n'+await readFile('assets/credits/InsectWorld.txt','utf8')
const width=preview?768:1920,height=width*9/16
await withBrowser(async(browser,url)=>{
  const flags=sculpts?'&sculpt=1&detail=close':''
  const {page,errors,warnings}=await openStudy(browser,url,'gpu','clean'+flags,width,height)
  const live=habitats||sculpts?await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}):null
  if(live) {
    live.on('pageerror',e=>errors.push(String(e)))
    live.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await live.goto(url+'?living=cat&clean&backend=gpu&pause'+flags)
    await live.waitForFunction(()=>window.living&&!window.living.scheduled)
  }
  for(const tab of [page,live].filter(Boolean)) await tab.evaluate(()=>{
    const canvas=document.createElement('canvas'), {renderer}=window.living??window.study.study
    if (!renderer.backend.isWebGPUBackend) throw Error('Expected native WebGPU')
    canvas.width=renderer.domElement.width
    canvas.height=renderer.domElement.height
    const ctx=canvas.getContext('2d',{alpha:false})
    const scale=canvas.width/1920
    ctx.scale(scale,scale)
    const shade=ctx.createLinearGradient(0,787,0,1080)
    shade.addColorStop(0,'rgba(9,20,16,0)')
    shade.addColorStop(1,'rgba(9,20,16,0.82)')
    window.take=({u,seconds,from,to,name,latin,step,caption})=>{
      if(window.living) {
        const app=window.living
        if(!u||step===0)app.frame(seconds)
        else app.advance(step)
        if(!app.layer.poses.has(1))throw Error('Missing actor '+app.habitat+' at '+seconds)
      } else {
        const {study:lab,settings}=window.study
        settings.yaw=from+(to-from)*u*u*(3-2*u)
        const frame=lab.render(seconds)
        if (settings.activity==='flock'?frame.visible<15:
          settings.activity==='hunt'?frame.visible!==2:frame.visible!==1||frame.near!==1)
          throw Error('Missing close subject '+JSON.stringify(frame))
      }
      ctx.drawImage(renderer.domElement,0,0,1920,1080)
      ctx.fillStyle=shade
      ctx.fillRect(0,787,1920,293)
      ctx.fillStyle='#ffdc87'
      ctx.fillRect(88,927,4,91)
      ctx.fillStyle='#fffef4'
      ctx.font='48px Georgia'
      ctx.fillText(name,113,964)
      ctx.font='italic 29px Georgia'
      ctx.fillStyle='#f0eaca'
      ctx.fillText(latin,114,1010)
      ctx.font='600 23px Segoe UI'
      ctx.fillStyle='#fff3c8'
      ctx.textAlign='right'
      ctx.fillText('animaJS    /    '+caption,1832,1004)
      ctx.textAlign='left'
      return canvas.toDataURL('image/jpeg',0.97).split(',')[1]
    }
  })
  const film=preview?null:spawn('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-f','image2pipe',
    '-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','4','-crf','16','-preset','fast',
    '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',
    '-metadata','title=animaJS · '+title,'-metadata','comment=WebGPU motion studies.\n'+notice,file],
  {windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=film && once(film,'close')
  const plates=[]
  try {
    for(const [index,[species,start,speed,from,to,elevation,zoom,site]] of cuts.entries()){
      const length=framesPerCut[index]
      const field=species.startsWith('@')?species.slice(1):null
      if(field) await live.evaluate(key=>window.living.select(key),field)
      else await pose(page,{species,elevation,zoom,wind:0.91,activity:'',biome:'',moisture:'auto',
        weather:'sun',hour:14,sculpt:sculpts,...site},start)
      if(sculpts&&!field&&species!=='lesser-glow-worm')assert.ok(await page.evaluate(()=>
        window.study.settings.sculpt&&window.study.study.ready(window.study.settings.species,true)),species)
      const {name,latin}=field?
        {name:encounters[field].title,latin:animalSpecies[encounters[field].focus].name}:site?.activity==='hunt'?
        {name:'Common kestrel & vole',latin:'Falco tinnunculus · Microtus arvalis'}:animalSpecies[species]
      for(let i=0;i<length;i++){
        if (preview && ![0,.25,.5,.75,1].some(v=>Math.round(v*(length-1))===i)) continue
        const action=site?.activity??(field?'Field study':'Twilight flight')
        const caption=sculpts?action[0].toUpperCase()+action.slice(1)+'   ·   '+speed+'×':field?'Living habitats':'Central Europe'
        const options={name,latin,caption,from,to,u:i/(length-1),seconds:start+speed*i/fps,step:preview?0:speed/fps}
        const bytes=Buffer.from(await (field?live:page).evaluate(data=>window.take(data),options),'base64')
        if (preview) plates.push(bytes)
        else if (!film.stdin.write(bytes)) await once(film.stdin,'drain')
      }
      console.log(species,length,'frames at',speed)
    }
  } finally {film?.stdin.end()}
  assert.deepEqual(errors,[])
  assert.deepEqual(warnings,[])
  if (preview) {
    execFileSync('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-i','pipe:0',
        '-vf','scale=336:188,tile=5x'+cuts.length+':padding=2:margin=2','-frames:v','1','-q:v','2',
      join(output,prefix+'-preview.jpg')],{input:Buffer.concat(plates)})
    return
  }
  assert.equal((await done)[0],0)
  const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
    'stream=codec_name,width,height,nb_frames,duration,avg_frame_rate:format_tags=comment','-of','json',file]))
  const [stream]=meta.streams
  assert.equal(stream.width,width)
  assert.equal(stream.height,height)
  assert.equal(stream.avg_frame_rate,fps+'/1')
  assert.equal(Number(stream.nb_frames),total)
  assert.ok(meta.format.tags.comment.includes(notice.trim()))
  const hashes=execFileSync('ffmpeg',['-loglevel','error','-i',file,'-vf','scale=128:72','-f','framemd5','-'],
    {encoding:'utf8'}).split('\n').filter(l=>/^0,/.test(l)).map(l=>l.split(',').pop().trim())
  const unique=new Set(hashes).size
  assert.equal(unique,total)
  execFileSync('ffmpeg',['-loglevel','error','-y','-i',file,'-vf',
    'fps=2,scale=384:216,tile=4x'+Math.ceil(total*2/(4*fps))+':padding=2:margin=2',
    '-frames:v','1','-q:v','2',join(output,prefix+'-filmstrip.jpg')])
  await writeFile(join(output,prefix+'-reel.json'),JSON.stringify({stream,unique,cuts,framesPerCut,errors,warnings},null,2))
  console.log(stream,unique,'unique decoded thumbnails')
})
