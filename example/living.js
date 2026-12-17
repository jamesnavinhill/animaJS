import * as T from 'three'
import {makeAnimalView,animalSpecies,disposeAnimalLibrary} from '../src/index.js'
import {clamp,smooth,makeFrame,orient,offset} from '../src/frame.js'
import {addCloseDetail} from '../src/detail.js'
import {createWildlife} from '../src/wildlife.js'
import {makeWildlifeLayer} from '../src/wildlife-motion.js'
import {createRenderer,lanternTexture,loadPack,availableSculpts,sculptSource} from './scene.js'
import {loadAnimalSculpt} from '../src/loader.js'
import {makeFieldStage} from './field-stage.js'
import {encounters,setupFor} from './encounters.js'

const $=id=>document.getElementById(id)
const {min,max,sin,cos,hypot}=Math
const tag=(action,id)=>'<button data-field="'+action+'">'+id+'</button>'
const icon=key=>'<svg aria-hidden="true"><use href="#'+key+'-shape"/></svg>'
const twilightSites=new Set(['swallow','dusk','stream','flush','ridge','yard','deer','stable','boar','pasture','lodge','otter','kittens'])
const coverSites=new Set(['cat','fox','kestrel','wolf'])
const title=s=>s[0].toUpperCase()+s.slice(1).replaceAll('-',' ')
const actions={stalk:'Stalking',wander:'Exploring',pursue:'Tracking',watch:'On alert',flush:'Taking flight',
  pounce:'Pouncing',sleep:'Sleeping',rest:'Resting',shelter:'Sheltering',retire:'Seeking shelter',idle:'Listening',
  forage:'Foraging',feed:'Feeding',peck:'Pecking',carry:'Carrying prey',eat:'Eating',return:'Returning',
  flee:'Fleeing',recover:'Recovering',dive:'Diving',nest:'At the nest',court:'Pairing',hidden:'In cover',
  settle:'Settling',snatch:'Catching prey',tongue:'Striking',group:'Moving together',bask:'Basking',carried:'Carried',
  withdraw:'Withdrawing',burrow:'Burrowing',leave:'Leaving the area',snap:'Striking'}
function describe(e) {
  const who=animalSpecies[e.key]?.name??'Visitor',other=animalSpecies[e.other]?.name.toLowerCase()
  const verb={spot:'spotted a',catch:'caught a',eat:'ate a',pair:'paired with a',strike:'went for a'}
  if(verb[e.type]) return who+' '+verb[e.type]+' '+other
  if(e.type==='miss') return who+' missed'+(e.reason==='cover'?' in cover':'')
  if(e.type==='feed') return who+' found '+(e.food==='flower'?'nectar':e.food)
  if(e.type==='alarm') return who+' sensed '+(e.source==='observer'?'you':'a '+other)
  return who+' '+({nest:'chose a nursery',birth:'raised a young animal',return:'returned to the area',
    arrive:'arrived',depart:'left the area',emerge:'became active',starve:'ran out of food'})[e.type]
}
function selectBox(id,caption,entries) {
  return '<label class="line">'+caption+'<select id="'+id+'">'+entries.map(([value,name])=>
    '<option value="'+value+'">'+name+'</option>').join('')+'</select></label>'
}

// Share each model across its actors. In a mixed herd a base pack can
// include the same key as a sculpt. Preserve both owners for disposal.
async function encounterModels(config, sculpts) {
  const keys = [...new Set(config.actors.map(a=>a.key))]
  const packs = new Map(), overrides = new Map()
  function base(key) {
    const pack = animalSpecies[key].pack
    if (!packs.has(pack)) packs.set(pack, loadPack(pack))
    return packs.get(pack)
  }
  const results = await Promise.allSettled(keys.map(async key => {
    if (sculpts && availableSculpts.includes(key)) {
      try {
        overrides.set(key,await loadAnimalSculpt(sculptSource,key))
        return
      } catch (error) {
        console.warn('Using base model for '+key,error)
      }
    }
    await base(key)
  }))
  const owners = (await Promise.allSettled(packs.values())).filter(r=>r.status==='fulfilled').map(r=>r.value)
  owners.push(...overrides.values())
  const failure = results.find(r=>r.status==='rejected')
  if (failure) {
    for (const lib of owners) disposeAnimalLibrary(lib)
    throw failure.reason
  }
  return owners
}

function prepareUI(settings) {
  document.body.classList.add('living')
  if(settings.clean) document.body.classList.add('clean')
  document.title='Living habitats · animaJS'
  $('fieldLink').hidden=true
  $('visible').hidden=true
  $('worlds').className='tabs encounterPicker'
  $('worlds').setAttribute('aria-label','Living habitat')
  $('worlds').innerHTML='<button id="habPrev" aria-label="Previous habitat">‹</button>'+
    '<select aria-label="Living habitat" id="habitat">'+Object.entries(encounters).map(([k,d])=>
      '<option value="'+k+'">'+d.title+'</option>').join('')+'</select>'+
    '<button id="habNext" aria-label="Next habitat">›</button>'
  $('cameras').innerHTML=icon('camera')+tag('follow','Follow')+tag('overview','Overview')
  $('cameras').setAttribute('aria-label','Living camera')
  $('panel').innerHTML='<div class="section"><strong>Field notes</strong><button class="icon" id="notesClose" aria-label="Close">×</button></div>'+
    '<p id="fieldNote"></p>'+
    selectBox('actor','Follow',[])+
    selectBox('sky','Weather',[['sun','Sun'],['cloud','Cloud'],['rain','Rain']])+
    selectBox('clock','Local time',[[6.5,'06:30'],[10,'10:00'],[14,'14:00'],[18.3,'18:18'],[20.8,'20:48'],[21.46,'21:28'],[23,'23:00']])+
    selectBox('partYear','Season',[['spring','Spring'],['summer','Summer'],['autumn','Autumn'],['winter','Winter']])+
    '<label class="line"><span>Artificial light</span><input type="checkbox" id="lamps"></label>'+
    '<div class="vitals"><div>Hunger <meter id="hunger" min="0" max="1"></meter></div>'+
    '<div>Energy <meter id="energy" min="0" max="1"></meter></div></div>'+
    '<p id="telemetry"></p><ol id="observations"></ol><a id="fieldRenderer"></a>'
  $('settings').title='Field notes and environment'
  $('settings').setAttribute('aria-label','Field notes and environment')
  const tools=document.querySelector('.tools')
  tools.insertAdjacentHTML('afterbegin','<a class="toSpecimens" id="specimenLink" title="Study this animal in the lab">Specimens</a>')
  const footer=document.querySelector('footer')
  footer.innerHTML='<div class="fieldControls">'+
    '<button id="approach" aria-pressed="false" title="Place an observer near this animal"><svg viewBox="0 0 24 24"><circle cx="13" cy="4" r="2"/><path d="m6 11 5-4 4 1 4 4m-7-4-2 6 5 3 2 5m-6-9-4 7-3 1"/></svg><span>Approach</span></button>'+
    '<button id="shift" aria-pressed="false"></button>'+
    '<button id="notes" aria-controls="panel"><span id="alive"></span> animals</button></div>'+
    '<div class="transport"><button class="icon" id="replay" aria-label="Restart habitat" title="Restart habitat">'+icon('replay')+'</button>'+
    '<button class="icon" id="pause" aria-label="Pause">'+icon('pause')+'</button>'+
    '<output id="timeText">0.0 s</output><button id="speed" title="Simulation speed">1×</button></div>'
  $('canvas').setAttribute('aria-label','Living habitat. Drag to orbit, scroll to zoom, click the ground to approach. Space pauses.')
}

// All visible fireflies share a billboard pass, even when the beetles
// themselves have dropped to the far model. Occluders still hide the lights.
function fieldLanterns(scene,world,actors) {
  const capacity=actors.filter(a=>a.key.endsWith('glow-worm')).length
  if(!capacity)return
  const map=lanternTexture()
  const halos=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}),capacity)
  const frame=makeFrame(),centre=new T.Vector3(),size=centre.clone(),facing=size.clone()
  const matrix=new T.Matrix4(),color=new T.Color()
  halos.frustumCulled=false
  halos.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(halos)
  return {
    update(camera,poses) {
      let n=0
      for(const [id,p] of poses) {
        if(!(p.glow>.02)||!p.transforms?.lantern)continue
        const a=world.get(id)
        if(!a?.active||n>=capacity)continue
        const male=a.key==='lesser-glow-worm'
        orient(frame,p.up,p.forward,p.bank,p.pitch)
        frame.position.copy(p.position)
        centre.set(0,male?-.00024:-.00128,0).applyMatrix4(p.transforms.lantern).multiplyScalar(p.scale??1)
        offset(centre,frame,centre.x,centre.y,centre.z)
        const distance=facing.subVectors(camera.position,centre).length()
        centre.addScaledVector(facing.normalize(),male?.0011:.0019)
        const width=clamp(.035*distance,male?.009:.013,.054)
        matrix.compose(centre,camera.quaternion,size.setScalar(width))
        halos.setMatrixAt(n,matrix)
        halos.setColorAt(n++,color.setScalar(p.glow*(male?1.52:1.04)))
      }
      halos.count=n
      halos.visible=n>0
      if(n)halos.instanceMatrix.needsUpdate=halos.instanceColor.needsUpdate=true
    },
    dispose(){
      scene.remove(halos)
      halos.dispose();halos.geometry.dispose();halos.material.dispose();map.dispose()
    }
  }
}

export async function living(canvas,settings,params) {
  prepareUI(settings)
  const ids=Object.keys(encounters)
  const initial=Object.hasOwn(encounters,params.get('living'))?params.get('living'):'rain'
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36.8,1,0.001,55)
  const renderer=await createRenderer(canvas,settings.backend,false)
  if(settings.backend==='gpu') camera.coordinateSystem=T.WebGPUCoordinateSystem
  const view=makeAnimalView({nearSpans:14,maxDistance:27})
  const raycaster=new T.Raycaster(),ndc=new T.Vector2(),viewer=$('viewer')
  const aim=new T.Vector3(),desired=new T.Vector3(),surfacePoint=new T.Vector3()
  let models=new Map(),owners=[],d,id,world,stage,layer,lanterns,chosen=1,token=0,lightObserver=null,raf=0,next=0,last=0,
    loading=false,now=0,pointer,zoom=1,yaw=0,elevation=0,wide=false,speed=1,camDistance=0,uiTime=0,
    disposed=false,actorSignature='',noteSignature=''
  let playing=!params.has('pause')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const userSpeed=Number(params.get('speed'))
  function focused() {return world.get(chosen)??world.actors[0]}
  function urlFor(extra) {
    const link=new URL(location.href)
    link.search=''
    if (settings.sculpt && (extra.living || availableSculpts.includes(extra.species))) link.searchParams.set('sculpt','1')
    for(const [k,v] of Object.entries(extra)) if(v!==undefined&&v!=='')link.searchParams.set(k,v)
    return link
  }
  function changeSite(changes) {
    world.setSite(changes)
    refresh()
    paint(true)
  }
  function reset() {
    layer?.dispose()
    stage?.dispose()
    lanterns?.dispose()
    world=createWildlife(setupFor(id))
    lanterns=fieldLanterns(scene,world,d.actors)
    stage=makeFieldStage(scene,d,world)
    for(const a of d.actors) addCloseDetail(models.get(a.key))
    layer=makeWildlifeLayer({parent:scene,world,models,ground:stage.ground,water:stage.water,castShadow:true})
    lightObserver=null
    chosen=1
    yaw=elevation=camDistance=0
    zoom=1
    actorSignature=noteSignature=''
    now=next=last=0
    world.step(0)
    refresh()
  }
  async function select(key,first=false) {
    if(!Object.hasOwn(encounters,key)) return
    const n=++token
    loading=true
    $('habitat').value=key
    $('loading').textContent='Loading '+encounters[key].title.toLowerCase()+'…'
    $('loading').hidden=false
    const config=encounters[key]
    const libs=await encounterModels(config,settings.sculpt)
    if(disposed||n!==token) {for(const lib of libs) disposeAnimalLibrary(lib);return}
    const previous=owners
    owners=libs
    models=new Map(libs.flatMap(lib=>[...lib]))
    id=key;d=config
    speed=first&&userSpeed>=0.1&&userSpeed<=5?userSpeed:d.rate
    wide=first&&params.get('view')==='overview'
    reset()
    for (const lib of previous) disposeAnimalLibrary(lib)
    if(first) {
      zoom=clamp(Number(params.get('zoom'))||1,0.32,4)
      yaw=Number(params.get('yaw'))||0
      elevation=Number(params.get('elevation'))||0
      const t=clamp(Number(params.get('t'))||0,0,120)
      if(t) world.step(t)
      now=t
      if(params.has('notes')) showNotes(true)
    } else {
      const current=new URL(location.href)
      current.searchParams.set('living',id)
      current.searchParams.delete('t')
      history.replaceState(null,'',current)
    }
    loading=false
    paint(true)
    // On the first WebGPU frame the driver can still be building the
    // shadow and skin pipelines. Keep the loading notice until it presents.
    if(first&&renderer.isWebGPURenderer) {
      await renderer.backend.device.queue.onSubmittedWorkDone()
      if(disposed||n!==token)return
    }
    $('loading').hidden=true
    if(playing) queue()
    canvas.dataset.backend=settings.backend
  }
  function panel(open) {
    $('panel').hidden=!open
    $('settings').setAttribute('aria-expanded',String(open))
    if(open) refresh()
  }
  function showNotes(open){panel(open)}
  function refresh() {
    const a=focused(),s=world.site
    $('fieldNote').textContent=d.note
    $('sky').value=s.weather
    $('clock').value=s.hour
    $('partYear').value=s.season
    $('lamps').checked=!!s.artificialLight
    $('pause').innerHTML=icon(playing?'pause':'play')
    $('pause').title=playing?'Pause':'Play'
    $('pause').setAttribute('aria-label',$('pause').title)
    $('speed').textContent=speed+'×'
    $('fieldRenderer').textContent=settings.backend==='gpu'?'Switch to WebGL 2':'Switch to WebGPU'
    $('fieldRenderer').href=urlFor({living:id,backend:settings.backend==='gpu'?'gl':'gpu'})
    $('specimenLink').href=urlFor({species:a?.key??d.focus,backend:settings.backend})
    $('approach').querySelector('span').textContent=lightObserver?'Step back':'Approach'
    $('approach').setAttribute('aria-pressed',String(!!lightObserver))
    const shift=$('shift')
    const raised=!!world.getPatch('tall-grass')
    const lit=!!s.artificialLight
    const cycle=twilightSites.has(id)
    shift.textContent=id==='bloom'?(world.patches.some(p=>p.kind==='flower')?'Cut a stem':'Restore blooms'):
      id==='night'?(lit?'Lights off':'Lights on'):coverSites.has(id)?(raised?'Low grass':'Tall grass'):
      cycle?(s.hour>=19?'Daylight':'Nightfall'):s.weather==='rain'?'Clear skies':'Bring rain'
    shift.setAttribute('aria-pressed',String(coverSites.has(id)?raised:id==='night'?lit:cycle?s.hour>=19:s.weather==='rain'))
    for(const b of $('cameras').querySelectorAll('button')) b.setAttribute('aria-pressed',String((b.dataset.field==='overview')===wide))
    updateText(true)
  }
  function updateText(force=false) {
    const a=focused(),s=world.site
    const active=world.actors.filter(a=>!a.hidden&&a.captor==null)
    $('timeText').textContent=world.time.toFixed(1)+' s'
    $('alive').textContent=world.actors.filter(a=>a.captor==null).length
    $('counter').textContent=(ids.indexOf(id)+1).toString().padStart(2,'0')+' / '+ids.length
    $('title').textContent=a?animalSpecies[a.key].name:d.title
    $('status').textContent=a?(a.hidden?'In cover':a.y>0.1&&a.state==='rest'&&world.profiles[a.key].aloft?'Watching':actions[a.state]??title(a.state)):'Quiet habitat'
    const event=world.events.findLast(e=>e.actor===a?.id||e.type==='birth')
    const day=min(23,Math.floor(s.hour)).toString().padStart(2,'0')+':'+Math.round(60*(s.hour%1)).toString().padStart(2,'0')
    $('latin').textContent=a?.reason||(!event||world.time-event.time>4.2?
      title(s.biome)+'  ·  '+day+'  ·  '+({sun:'Clear',rain:'Rain',cloud:'Cloudy'})[s.weather]:describe(event))
    const signature=world.actors.map(a=>a.id+'.'+a.key).join('|')
    if(force||actorSignature!==signature) {
      actorSignature=signature
      $('actor').replaceChildren(...world.actors.map(b=>new Option(animalSpecies[b.key].name+' · '+b.id,b.id)))
      $('actor').value=a?.id??''
    }
    if($('panel').hidden) return
    $('energy').value=a?.energy??0
    $('hunger').value=a?.hunger??0
    const {calls,triangles}=layer.stats
    $('telemetry').textContent=active.length+' active · '+calls+' animal draws · '+triangles.toLocaleString('en-US')+' triangles'
    const list=world.events.slice(-5).reverse(),log=list.map(e=>e.type+e.time).join('/')
    if(force||log!==noteSignature) {
      noteSignature=log
      $('observations').replaceChildren(...list.map(e=>{
        const item=document.createElement('li')
        const time=document.createElement('time')
        time.textContent=e.time.toFixed(1)+'s'
        item.append(time,document.createTextNode(describe(e)))
        return item
      }))
    }
  }

  const following={},subject={}
  function cameraRig(a,instant,dt) {
    const r=d.spread,lens=d.lens,scale=(a&&models.get(a.key)?.span*a.rigLength)||0.1
    let dist=lens
    const elevationBias=smooth(0.13,0.84,scale)
    if(a&&!wide) {
      const pet=world.profiles[a.key]
      const sweeping=pet.aloft&&pet.attack==='snatch'
      const sw=a.index===0?1:0
      dist=sw?lens:clamp(scale*2.83,0.097,lens*1.72)
      if(a.key==='common-pipistrelle') dist*=.972
      const location=world.interpolate(a.id,following,now)
      const base=pet.water?stage.water:stage.ground
      const h=base.point(location.x,location.z,now,surfacePoint).y+
        location.y+(pet.submerged?0:pet.water?scale*.04:-(models.get(a.key).foot??0)*a.rigScale)
      desired.set(location.x,h,location.z)
      const target=world.get(a.target)??(a.state==='rest'&&a.hunger>0.67?world.actors.find(b=>pet.prey.includes(b.key)&&!b.hidden):null)
      if(target) {
        const to=world.interpolate(target.id,subject,now)
        const d=hypot(location.x-to.x,location.z-to.z,location.y-to.y)
        const see=(sweeping?.083:id==='wolf'?.495:.36)*smooth(0.07,0.76,d/dist)
        desired.x+=(to.x-location.x)*see
        desired.z+=(to.z-location.z)*see
        desired.y+=(to.y+0.013-h)*see*0.88
        dist=max(dist,d*(sweeping?.756:id==='wolf'?1.39:1.17))
        if(a.state==='rest'&&['kestrel','cat','fox'].includes(id)) {
          desired.x+=(target.x-a.x)*0.062
          desired.y+=id==='kestrel'?0.131:0.038
        }
      }
      if(sw&&id==='night')desired.y+=.043
      if(sw&&['deer','stable','pasture','boar'].includes(id)){
        // Keep a following youngster in the frame without forcing its
        // direction or changing the size of the herd.
        const child=world.actors.find(b=>b.leader===a.id&&b.age<1&&!b.hidden)
        if(child){
          const to=world.interpolate(child.id,subject,now)
          const gap=hypot(to.x-location.x,to.z-location.z)
          const blend=.31*(1-smooth(.6,1.32,gap/lens))
          desired.x+=(to.x-location.x)*blend
          desired.z+=(to.z-location.z)*blend
          dist=max(dist,min(lens*1.35,gap*1.86))
        }
      }
      if(pet.escape==='flush'&&pet.kind==='bird'&&['flush','yard'].includes(id)){
        dist*=1+.664*smooth(.018,.73,a.y)
      }
      if(a.key==='kestrel') {
        const strike=a.attack??a.recentStrike
        const contact=strike?now-strike.start:-1
        const close=smooth(-.04,.52,contact)*(1-smooth(1.71,3.54,contact))
        dist*=1-.485*close
        desired.y+=.078*close
      }
      if(a.key==='blackbird'&&id==='rain') {
        const high=smooth(.064,.375,location.y)
        desired.y+=.039*high
        desired.x+=.057*(1-high)
        dist*=.726+.554*high
      }
      if(['domestic-cat','red-fox'].includes(a.key)&&id!=='kittens') {
        const strike=a.attack??a.recentStrike
        const pounce=strike?now-strike.start:-1
        dist*=1-.223*smooth(.28,.92,pounce)*(1-smooth(2.06,2.88,pounce))
        desired.x+=.062*smooth(.11,.54,pounce)*(1-smooth(2.06,2.88,pounce))
      }
      if(a.y<0.031&&!d.underwater&&a.key==='domestic-cat') desired.y+=0.031
      if(a.key==='common-vole') desired.y+=0.019
      const lead=sweeping?(instant?.024:.048):.062
      desired.x+=a.vx*lead
      desired.z+=a.vz*lead
      desired.y+=a.vy*(sweeping?lead:.047)
      if(!settings.clean&&camera.aspect>1.3) desired.x-=0.073*dist
    } else {
      desired.set(0,d.underwater?-0.14:r*0.112,d.water&&d.bounds?(d.bounds.maxZ+d.bounds.minZ)*.5:0)
      dist=r*2.69
    }
    const portrait=camera.aspect<1
    if(portrait) {
      dist*=max(1,0.928/camera.aspect)
      if(!settings.clean&&viewer.clientHeight<560)desired.y-=dist*.039
    }
    const rate=id==='swallow'||id==='dusk'?24:10.7+6.6*elevationBias
    const k=instant||!camDistance?1:1-Math.exp(-max(0,dt)*rate)
    aim.lerp(desired,k)
    camDistance+=(dist-camDistance)*k
    const angle=(wide?0.734:d.tilt)+elevation,el=clamp(angle,-0.076,1.52)
    const az=d.az+yaw
    const length=camDistance*zoom
    camera.position.set(cos(el)*sin(az),sin(el),cos(el)*cos(az)).multiplyScalar(length).add(aim)
    if(!d.underwater) camera.position.y=max(camera.position.y,0.041)
    else if(!wide) camera.position.y=min(camera.position.y,-.014)
    camera.lookAt(aim)
    camera.near=max(0.0002,length*0.0031)
    camera.far=max(55,length+4*r)
    view.maxDistance=max(27,length+r*2)
    camera.updateProjectionMatrix()
    if(scene.fog) {
      scene.fog.near=length+0.04*r
      scene.fog.far=length+max(0.54,1.96*r)
    }
    view.update(camera)
  }
  function paint(instant=false,dt=0) {
    if(disposed||loading||!stage) return
    const a=focused()
    stage.update(now,a,lightObserver)
    cameraRig(a,instant,dt)
    renderer.info.reset()
    layer.update(view,now)
    lanterns?.update(camera,layer.poses)
    if(d.water)stage.surfaceActivity(now,a,models.get(a?.key),layer.poses.get(a?.id),camera.position,wide)
    renderer.render(scene,camera)
    if(instant||now-uiTime>0.096||now<uiTime||!playing) {updateText();uiTime=now}
  }
  function resize() {
    const width=max(1,viewer.clientWidth),height=max(1,viewer.clientHeight)
    camera.aspect=width/height
    renderer.setPixelRatio(min(devicePixelRatio,1.7,Math.sqrt(2950000/(width*height))))
    renderer.setSize(width,height,false)
    paint(true)
  }
  function advance(dt) {
    const input=lightObserver?{players:[lightObserver],eye:camera.position}:{eye:camera.position}
    world.step(dt,input);now+=dt
    paint(false,dt)
  }
  function frame(t) {
    if(!Number.isFinite(t)||t<0||t>600) throw new RangeError('Expected seconds in the study range')
    if(t<now) reset()
    world.step(t-now,lightObserver?{players:[lightObserver],eye:camera.position}:{eye:camera.position})
    now=t
    paint(true)
  }
  const fps=params.get('fps')==='60'?60:30
  function loop(ms) {
    raf=0
    if(!playing||document.hidden||disposed||loading) return
    if(ms>=next-0.7) {
      const dt=last?min(0.096,(ms-last)/1000):0
      last=ms
      next=next>0&&next>ms-1000/fps?next+1000/fps:ms+1000/fps
      if(dt>0) advance(dt*speed)
    }
    queue()
  }
  function queue() {
    if(!raf&&playing&&!loading&&!disposed&&!document.hidden) raf=requestAnimationFrame(loop)
  }
  function pause(stop=true) {
    playing=!stop
    last=next=0
    if(playing)queue()
    else {cancelAnimationFrame(raf);raf=0}
    refresh()
  }
  function observer(point) {
    lightObserver=point
    refresh();paint(true)
  }
  function approach() {
    const a=focused()
    if(!a)return
    observer(lightObserver?null:{x:a.x+0.046,z:a.z+min(0.179,d.spread*0.119),radius:0.036})
  }
  function shift() {
    if(coverSites.has(id)) {
      if(!world.removePatch('tall-grass')) world.addPatch({id:'tall-grass',kind:'grass',x:0,z:0,radius:0.52,cover:0.96})
    } else if(id==='night') changeSite({artificialLight:!world.site.artificialLight})
    else if(twilightSites.has(id)) changeSite({hour:world.site.hour>=19?18.3:20.8})
    else if(id==='bloom') {
      const p=world.patches.find(s=>s.id===focused()?.patch&&s.kind==='flower')??world.patches.find(s=>s.kind==='flower')
      if(p) world.removePatch(p.id)
      else for(const [i,s] of d.patches.entries()) if(s.kind==='flower')world.addPatch({...s,id:'site-'+(i+1)})
    } else changeSite({weather:world.site.weather==='rain'?'sun':'rain'})
    refresh();paint(true)
  }
  function error(e) {
    $('loading').textContent=e.message
    $('loading').hidden=false
    console.error(e)
  }
  const watch=new ResizeObserver(resize)
  watch.observe(viewer)
  resize()
  await select(initial,true)
  const cycle=by=>select(ids[(ids.indexOf(id)+by+ids.length)%ids.length]).catch(error)
  $('habitat').onchange=e=>select(e.target.value).catch(error)
  $('habPrev').onclick=()=>cycle(-1)
  $('habNext').onclick=()=>cycle(1)
  $('pause').onclick=()=>pause(playing)
  $('replay').onclick=()=>{reset();paint(true)}
  $('approach').onclick=approach
  $('shift').onclick=shift
  $('notes').onclick=$('settings').onclick=()=>panel($('panel').hidden)
  $('notesClose').onclick=()=>panel(false)
  $('actor').onchange=e=>{chosen=Number(e.target.value);zoom=1;wide=false;refresh();paint(true)}
  $('sky').onchange=e=>changeSite({weather:e.target.value})
  $('partYear').onchange=e=>changeSite({season:e.target.value})
  $('clock').onchange=e=>changeSite({hour:Number(e.target.value)})
  $('lamps').onchange=e=>changeSite({artificialLight:e.target.checked})
  $('speed').onclick=()=>{
    const speeds=[0.25,0.5,1,2,4]
    speed=speeds.find(n=>n>speed)??speeds[0]
    refresh()
  }
  $('full').onclick=async()=>{if(document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  $('cameras').onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    wide=button.dataset.field==='overview'
    zoom=1;yaw=elevation=0
    refresh();paint(true)
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    pointer={x:e.clientX,y:e.clientY,yaw,elevation,moved:false}
  }
  canvas.onpointermove=e=>{
    if(!pointer)return
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
    if(hypot(dx,dy)>4)pointer.moved=true
    if(!pointer.moved)return
    yaw=pointer.yaw-dx*0.0071
    elevation=clamp(pointer.elevation+dy*0.0061,-0.38,1.35)
    paint(true)
  }
  canvas.onpointercancel=()=>{pointer=null}
  canvas.onpointerup=e=>{
    if(pointer&&!pointer.moved){
      const rect=canvas.getBoundingClientRect()
      ndc.set(2*(e.clientX-rect.x)/rect.width-1,1-2*(e.clientY-rect.y)/rect.height)
      raycaster.setFromCamera(ndc,camera)
      const pos=raycaster.intersectObject(stage.land,false)[0]?.point
      if(pos)observer({x:pos.x,z:pos.z,radius:0.02})
      else approach()
    }
    pointer=null
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*0.001),0.32,4);paint(true)
  },{passive:false})
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape') panel(false)
    if(e.target.closest('input,button,select,a')||e.ctrlKey||e.altKey||e.metaKey) return
    if(e.code==='Space'){e.preventDefault();pause(playing)}
    if(e.code==='KeyR'){reset();paint(true)}
    if(e.code==='KeyA')approach()
    if(e.code==='ArrowRight')cycle(1)
    if(e.code==='ArrowLeft')cycle(-1)
  })
  document.addEventListener('visibilitychange',()=>{
    last=next=0;cancelAnimationFrame(raf);raf=0;queue()
  })
  window.addEventListener('pagehide',e=>{
    if(e.persisted)return
    disposed=true;cancelAnimationFrame(raf);watch.disconnect()
    layer?.dispose();stage?.dispose();lanterns?.dispose()
    for (const lib of owners) disposeAnimalLibrary(lib)
    models.clear()
    renderer.dispose()
  })
  window.living={select,frame,advance,pause,changeSite,approach,shift,observer,reset,
    get world(){return world},get stage(){return stage},get models(){return models},
    get layer(){return layer},get playing(){return playing},get scheduled(){return !!raf||loading},
    get habitat(){return id},get settings(){return {speed,wide,yaw,elevation,zoom}},renderer,camera}
}
