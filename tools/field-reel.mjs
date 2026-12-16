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
const habitats=process.argv.includes('--habitats')
// @ cuts step the running simulation. Everything else samples a single
// animal or the seekable vole study, in the same scene as the live lab.
const cuts=habitats?[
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
const file=join(output,habitats?'animaJS-Living-Habitats.mp4':'animaJS-Central-Europe.mp4')
const lengths=habitats?{'@cat':180,'@fox':180,'@rain':192,kestrel:270,'@kestrel':213}:{}
const framesPerCut=cuts.map(([key])=>lengths[key]??135)
const total=framesPerCut.reduce((a,b)=>a+b,0)
const notice=await readFile('LICENSE','utf8')+'\n'+await readFile('assets/credits/InsectWorld.txt','utf8')
const width=preview?768:1920,height=width*9/16
await withBrowser(async(browser,url)=>{
  const {page,errors,warnings}=await openStudy(browser,url,'gpu','clean',width,height)
  const live=habitats?await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}):null
  if(live) {
    live.on('pageerror',e=>errors.push(String(e)))
    live.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await live.goto(url+'?living=cat&clean&backend=gpu&pause')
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
    window.take=({u,seconds,from,to,name,latin,step})=>{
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
      ctx.fillText('animaJS    /    '+(window.living?'Living habitats':'Central Europe'),1832,1004)
      ctx.textAlign='left'
      return canvas.toDataURL('image/jpeg',0.97).split(',')[1]
    }
  })
  const film=preview?null:spawn('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-f','image2pipe',
    '-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','4','-crf','16','-preset','fast',
    '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',
    '-metadata','title=animaJS · '+(habitats?'Living habitats':'Central Europe'),'-metadata','comment=WebGPU motion studies.\n'+notice,file],
  {windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=film && once(film,'close')
  const plates=[]
  try {
    for(const [species,start,speed,from,to,elevation,zoom,site] of cuts){
      const length=lengths[species]??135
      const field=species.startsWith('@')?species.slice(1):null
      if(field) await live.evaluate(key=>window.living.select(key),field)
      else await pose(page,{species,elevation,zoom,wind:0.91,activity:'',biome:'',moisture:'auto',
        weather:'sun',hour:14,...site},start)
      const {name,latin}=field?
        {name:encounters[field].title,latin:animalSpecies[encounters[field].focus].name}:site?.activity==='hunt'?
        {name:'Common kestrel & vole',latin:'Falco tinnunculus · Microtus arvalis'}:animalSpecies[species]
      for(let i=0;i<length;i++){
        if (preview && ![0,.25,.5,.75,1].some(v=>Math.round(v*(length-1))===i)) continue
        const options={name,latin,from,to,u:i/(length-1),seconds:start+speed*i/fps,step:preview?0:speed/fps}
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
      join(output,'field-preview.jpg')],{input:Buffer.concat(plates)})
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
    '-frames:v','1','-q:v','2',join(output,'field-filmstrip.jpg')])
  await writeFile(join(output,'field-reel.json'),JSON.stringify({stream,unique,cuts,framesPerCut,errors,warnings},null,2))
  console.log(stream,unique,'unique decoded thumbnails')
})
