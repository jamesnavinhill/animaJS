import { makeStudy, labels, core, crepuscular, availableSculpts, sculptSource } from './scene.js'
import { animalPacks as packs, animalSpecies as speciesIndex, regionalAnimalKeys } from '../src/animals.js'
import { clamp } from '../src/frame.js'
import { biomes, selectAnimals } from '../src/ecology.js'
import { hunting, fieldSite, preferredSite } from './sites.js'
import {actions,activities,activityLabel} from './activities.js'
import { voleHunters } from '../src/hunt.js'

const $ = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const choice = (key, values, fallback) => values.includes(params.get(key)) ? params.get(key) : fallback
const numeric = (key, fallback, min, max) => {
  const n = Number(params.get(key) ?? fallback)
  return Number.isFinite(n) ? clamp(n, min, max) : fallback
}
const states = {
  landed: 'Perched', approach: 'Approach', takeoff: 'Takeoff', escape: 'Flower removed',
  glide: 'Gliding', turn: 'Banking', patrol: 'Patrolling', walk: 'Tripod gait',
  hidden: 'Animals hidden', inactive: 'Inactive', back: 'Far side',
  roof: 'Tent-shaped wings', folded: 'Folded wings', excursion: 'Reed flight',
  hover: 'Hovering', feeding: 'Feeding', skimming: 'Skimming',
  dive: 'Swimming', search: 'Searching', jump: 'Jumping', glow: 'Pulsing', scurry: 'Running', dart: 'Darting',
}
const settings = {
  species: Object.hasOwn(labels, params.get('species')) ? params.get('species') :
    params.get('sculpt')==='1'&&availableSculpts.length?'domestic-cat':'bumblebee',
  sculpt:availableSculpts.length>0&&params.get('sculpt')==='1',
  world: params.get('world') === 'globe' ? 'globe' : 'plane',
  camera: ['two', 'wide', 'back', 'ride'].includes(params.get('camera')) ? params.get('camera') : 'macro',
  backend: params.get('backend') === 'gpu' ? 'gpu' : 'gl',
  seed: Math.trunc(numeric('seed', 1982, 0, 4294967295)), tilt: numeric('tilt', -38, -180, 180),
  hour: Number(choice('hour', ['9', '14', '19', '23'], params.get('species')?.endsWith('glow-worm')?'23':
    crepuscular(params.get('species')) ? '19' : '14')),
  wind: numeric('wind', 1, 0, 4), season: choice('season', ['spring', 'summer', 'autumn', 'winter'], 'summer'),
  weather: choice('weather', ['sun', 'cloud', 'rain'], 'sun'), flower: params.get('flower') !== '0',
  visible: params.get('visible') !== '0', contacts: params.get('contacts') === '1', studio: params.get('studio') === '1',
  clean: params.has('clean'), bench: params.has('bench'), yaw: numeric('yaw', 0, -10000, 10000),
  activity:choice('activity',activities(params.get('species')),''),
  detail:choice('detail',['auto','close','standard','far'],'auto'),
  biome:choice('biome',Object.keys(biomes),params.get('activity')==='hunt'?'meadow':''),
  moisture:choice('moisture',['0.2','0.8'],'auto'),cover:choice('cover',['0.25','0.88'],'auto'),
  artificialLight:params.get('artificialLight')==='1',
  nearWater:choice('nearWater',['0','1'],'auto'),
  elevation: numeric('elevation', 0, -1.6, 1.4), zoom: numeric('zoom', 1, 0.123, 2.45),
}
if (settings.world !== 'globe' && settings.camera === 'back') settings.camera = 'wide'
const canvas = $('canvas')
const fmt = n => String(n)
const padded = n => n.toFixed(1).padStart(4, '0')
const icon = (id, name, label) => {
  $(id).querySelector('use').setAttribute('href', '#' + name + '-shape')
  $(id).title = label
  $(id).setAttribute('aria-label', label)
}
function setTabs(name, attr, value) {
  for (const b of $(name).querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset[attr] === value)
}
function progress(id) {
  const el = $(id)
  el.style.setProperty('--progress', (el.value - el.min) * 100 / (el.max - el.min) + '%')
}

async function start() {
  if (settings.clean) document.body.classList.add('clean')
  const study = await makeStudy(canvas, settings)
  const viewer = $('viewer')
  let playing = !params.has('pause') && !settings.bench && !matchMedia('(prefers-reduced-motion: reduce)').matches
  let seconds = numeric('t', settings.camera === 'ride' ? 0 : 3.2, 0, 1e9)
  let speed = 1, raf = 0, dirty = true, last = 0, next = 0, lastUi = -1, pointer = null
  const fps = params.get('fps') === '30' ? 30 : 60
  const number = n => n.toLocaleString('en-US')
  const speciesKeys = Object.keys(labels)
  let localKeys=[],sequence=speciesKeys,cursor=null
  if(settings.sculpt&&availableSculpts.includes(settings.species))sequence=availableSculpts
  const browse=$('browse'),back=$('prevAnimal'),forward=$('nextAnimal')
  for(const [id,title] of Object.entries(biomes)) $('biome').add(new Option(title,id))
  const rows = Math.ceil(speciesKeys.length / 7)
  $('more').querySelector('span').textContent=speciesKeys.length
  const categories={sculpts:key=>availableSculpts.includes(key),regional:key=>regionalAnimalKeys.includes(key),birds:key=>speciesIndex[key].kind==='bird',
    farm:key=>['equines','cattle','flock','farmyard','companions','poultry','cats'].includes(speciesIndex[key].pack)||key==='domestic-cat',
    nearby:key=>localKeys.includes(key),'all-mammals':key=>speciesIndex[key].kind==='mammal',
    invertebrates:key=>['insect','annelid','mollusc'].includes(speciesIndex[key].kind)}
  let captionKey = null, loading = false, selection = 0
  if(availableSculpts.length)
    $('packs').add(new Option('Textured sculpts · '+availableSculpts.length,'sculpts'),2)
  for (const [k, label] of Object.entries(packs)) {
    if (speciesKeys.some(key => speciesIndex[key].pack === k)) $('packs').add(new Option(label, k))
  }
  for (const [i, key] of speciesKeys.entries()) {
    const b = document.createElement('button')
    b.dataset.species = key
    const [name, latin] = labels[key]
    b.innerHTML = '<i aria-hidden="true"></i><div>' + name + '<em>' + latin + '</em></div>'
    thumbnail(b, i, 7, rows)
    $('catalogList').append(b)
  }
  function thumbnail(button, index, columns, rows, url) {
    const icon = button.firstElementChild
    icon.style.backgroundImage = url ? 'url("' + url + '")' : ''
    icon.style.backgroundPosition = (index % columns / (columns-1) * 100) + '% ' +
      (Math.floor(index / columns) / Math.max(1,rows-1) * 100) + '%'
    icon.style.backgroundSize = columns * 100 + '% ' + rows * 100 + '%'
  }
  // One small optional atlas. A search never downloads a model.
  let sculptGallery = false
  function filter() {
    const q = $('search').value.trim().toLowerCase(), pack = $('packs').value
    if (sculptGallery !== (pack === 'sculpts')) {
      sculptGallery = pack === 'sculpts'
      const url = sculptGallery ? new URL('atlas.webp',sculptSource) : null
      // Match the reading, tab and arrow order, including filtered results.
      const list = $('catalogList')
      const byKey = new Map(Array.from(list.children, b => [b.dataset.species,b]))
      if (sculptGallery) {
        for (const [i,key] of availableSculpts.entries()) {
          const card = byKey.get(key)
          thumbnail(card,i,4,Math.ceil(availableSculpts.length/4),url)
          list.append(card)
        }
      } else {
        for (const [i,key] of speciesKeys.entries()) {
          const card = byKey.get(key)
          if (availableSculpts.includes(key)) thumbnail(card,i,7,rows)
          list.append(card)
        }
      }
    }
    let matches = 0
    for (const item of $('catalogList').children) {
      const { species } = item.dataset
      item.hidden = !!((categories[pack] ? !categories[pack](species) : pack && speciesIndex[species].pack !== pack) ||
        (q && !(species + ' ' + labels[species].join(' ') + (species.endsWith('glow-worm')?' firefly':'')).toLowerCase().includes(q)))
      if (!item.hidden) matches++
    }
    $('empty').hidden = matches > 0
    $('found').value = matches + ' / ' + speciesKeys.length
    $('catalogList').scrollTop = 0
  }
  $('search').oninput = $('packs').onchange = filter
  $('search').onkeydown = event => {
    if (event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      $('catalogList').querySelector('button:not([hidden])')?.click()
    }
  }
  if ([...$('packs').options].some(o => o.value === params.get('catalog'))) $('packs').value = params.get('catalog')
  filter()
  function caption(species) {
    if (species === captionKey) return
    captionKey = species
    const [name, latin] = labels[species]
    $('title').textContent = name
    $('title').classList.toggle('long-name', name.length > 17)
    $('latin').textContent = latin
    neighbours(species)
    const entry=speciesIndex[species]
    setTabs('species','filter',entry.kind==='bird'?'birds':entry.kind==='mammal'?'all-mammals':entry.kind==='reptile'?'reptiles':
      entry.kind==='amphibian'?'amphibians':entry.kind==='fish'?'freshwater':'invertebrates')
    setTabs('catalogList', 'species', species)
  }
  // Keep the order of the last gallery selection, including a search.
  // Cancelling a search leaves the previous sequence intact.
  function neighbours(key) {
    if(!sequence.includes(key))sequence=speciesKeys
    const n=sequence.length,i=sequence.indexOf(key)
    $('counter').textContent=String(i+1).padStart(2,'0')+' / '+n
    for(const [button,offset,verb] of [[back,-1,'Previous'],[forward,1,'Next']]){
      const other=sequence[(i+offset+n)%n],name=labels[other][0]
      button.querySelector('span').textContent=name
      button.setAttribute('aria-label',verb+' animal, '+name)
    }
  }
  function browseTo(direction) {
    if($('catalog').open)return
    const from=cursor??(settings.camera==='ride'?study.info.subject:settings.species)
    const i=sequence.indexOf(from)
    const key=sequence[(Math.max(0,i)+direction+sequence.length)%sequence.length]
    const entry=speciesIndex[key],motion=settings.activity
    const keep=(actions(key).length||entry.kind==='bird')&&activities(key).includes(motion)&&motion!=='hunt'
    const patch={species:key,visible:true,activity:keep?motion:'',camera:settings.camera==='ride'?'macro':settings.camera}
    if(settings.biome&&!localKeys.includes(key))patch.biome=''
    if(settings.camera==='macro')Object.assign(patch,{yaw:settings.yaw,elevation:settings.elevation,zoom:settings.zoom})
    change(patch)
  }
  back.onclick=()=>browseTo(-1)
  forward.onclick=()=>browseTo(1)
  function controls() {
    const { species, world, camera } = settings
    $('detail').value=settings.detail
    $('sculptRow').hidden=!availableSculpts.includes(species)
    $('sculpt').checked=settings.sculpt
    $('compare').hidden=$('sculptRow').hidden
    $('compare').setAttribute('aria-pressed',String(settings.sculpt))
    caption(species)
    setTabs('worlds', 'world', world)
    setTabs('cameras', 'camera', camera)
    icon('pause', playing ? 'pause' : 'play', playing ? 'Pause' : 'Play')
    icon('visible', settings.visible ? 'eye' : 'hide', settings.visible ? 'Hide animals' : 'Show animals')
    const entry=speciesIndex[species]
    const destination=({kestrel:'kestrel',buzzard:'kestrel','barn-owl':'kestrel','domestic-cat':'cat','red-fox':'fox',
      'common-vole':'nest','barn-swallow':'swallow','common-pipistrelle':'dusk',hedgehog:'night','glow-worm':'night','lesser-glow-worm':'night',
      'roe-deer':'wolf','roe-doe':'wolf','roe-fawn':'wolf',otter:'otter',chamois:'ridge','alpine-ibex':'ridge',
      'alpine-marmot':'ridge',pheasant:'flush','domestic-duck':'lodge','domestic-goose':'lodge'})[species]??
      ({deer:'deer',boars:'boar',highlands:'ridge',predators:'wolf',mustelids:'sett',gamebirds:'flush',riverbank:'lodge',
        equines:'stable',flock:'pasture',cattle:'pasture',poultry:'yard',companions:'kittens',cats:'kittens',farmyard:'yard'})[entry.pack]??
      ({amphibian:'frog',fish:'stream',reptile:'bask',mollusc:'night'})[entry.kind]??'rain'
    $('fieldLink').href='?living='+destination+'&backend='+settings.backend+(settings.sculpt?'&sculpt=1':'')
    const available=actions(species)
    const menu=$('gait')
    $('gaits').hidden=!available.length
    if(available.length) {
      if(menu.dataset.animal!==species){
        menu.replaceChildren(...available.map(key=>new Option(activityLabel(key),key)))
        menu.dataset.animal=species
      }
      menu.value=available.includes(settings.activity)?settings.activity:available[0]
    }
    $('activities').hidden=entry.kind!=='bird'||available.length>0
    $('hunt').hidden=!voleHunters.includes(species)
    viewer.classList.toggle('hunting',!$('hunt').hidden)
    if (entry.kind==='bird') {
      $('activities').firstElementChild.textContent=({swim:'Swim',ground:'Walk',perch:'Perch',wade:'Wade'})[entry.habitat]
      setTabs('activities','activity',settings.activity||(entry.activity==='flight'?'flight':'rest'))
    }
    $('harvest').hidden=!['flower','flutter','forage'].includes(entry.motion)&&!['hoverfly','hawk-moth'].includes(species)
    for (const id of ['wind', 'tilt', 'season', 'weather', 'hour','biome','moisture','cover','nearWater']) $(id).value = settings[id]
    const site=fieldSite(settings)
    localKeys=site?selectAnimals(site):[]
    $('fieldControls').hidden=$('siteOption').hidden=!site
    $('nearby').textContent='Browse active animals ('+localKeys.length+')'
    $('nearby').disabled=!localKeys.length
    $('siteOption').textContent=site?'Active in '+biomes[site.biome].toLowerCase():'Active here'
    $('windText').value = fmt(settings.wind.toFixed(1)) + ' m/s'
    $('tiltText').value = settings.tilt + '°'
    for (const id of ['contacts', 'studio','artificialLight']) $(id).checked = settings[id]
    $('tiltLabel').hidden = $('opposite').hidden = world !== 'globe'
    $('opposite').textContent = camera === 'back' ? 'View near side' : 'View far side'
    $('harvest').textContent = settings.flower ? 'Pick flower' : 'Restore flower'
    $('speed').textContent = fmt(speed) + '×'
    progress('wind')
    progress('tilt')
    lastUi = -1
  }
  function frame(t) {
    seconds = t
    const info = study.render(t)
    if (lastUi < 0 || !playing || dirty || Math.abs(lastUi - t) >= 0.075) {
      $('time').value = playing || seconds !== 16 ? ((seconds % 16) + 16) % 16 : 16
      $('timeText').value = padded(Number($('time').value)) + ' s'
      progress('time')
      caption(info.subject)
      $('status').textContent = info.reason || info.action || (info.state === 'walk' && info.subject !== 'ground-beetle' ? 'Walking' : states[info.state]||info.state)
      $('activate').hidden = info.state !== 'inactive'
      if (!$('panel').hidden) {
        $('numbers').innerHTML = [
          ['Visible', info.visible + ' / ' + info.population], ['Close · Near · Far', info.close + ' · ' + (info.near-info.close) + ' · ' + info.far],
          ['Animal triangles', number(info.triangles)], ['Animal draws', info.calls],
          ['Total draws', info.totalCalls], ['CPU per frame', fmt(info.cpuMs.toFixed(2)) + ' ms'],
          ['Camera', fmt(info.distance.toFixed(3)) + ' m'], ['Frame cap', fps + ' fps'],
          ...(study.plot.planet ? [['Local up', study.poses[info.subject].up.toArray().map(n => n.toFixed(2)).join('  ')]] : []),
        ].map(([label, value]) => '<dt>' + label + '</dt><dd>' + value + '</dd>').join('')
      }
      lastUi = seconds
    }
    dirty = false
    return info
  }
  function queue() {
    if (!raf && !document.hidden && !$('catalog').open && (dirty || playing)) raf = requestAnimationFrame(loop)
  }
  function loop(now) {
    raf = 0
    if (document.hidden || $('catalog').open) return
    if (!dirty && !playing) return
    if (now + 0.35 >= next) {
      if (playing && last) seconds += Math.min(0.1, Math.max(0, now - last) / 1000) * speed
      last = now
      const step = 1000 / fps
      next = now + step - (next && now >= next ? (now - next) % step : 0)
      frame(seconds)
    }
    queue()
  }
  function change(patch = {}) {
    const requested=patch.species??settings.species
    const needsHunt=voleHunters.includes(requested)&&patch.activity==='hunt'
    const sculpt=patch.sculpt??settings.sculpt
    if (patch.species||needsHunt||'sculpt' in patch) {
      const token = ++selection
      cursor=requested
      if (!study.ready(requested,sculpt)||needsHunt&&!study.groups['common-vole']) {
        loading = true
        $('loading').textContent = 'Loading ' + labels[requested][0].toLowerCase() + '…'
        $('loading').hidden = false
        return study.ensure(requested,needsHunt,()=>selection===token,sculpt).then(() => {
          if (selection === token) return change(patch)
        }).catch(error => {
          if (selection!==token)return
          if(error.sculptUnavailable){
            console.warn('Sculpt unavailable, using the base collection.',error)
            return change({...patch,sculpt:false})
          }
          if (selection === token) {
            loading = false
            cursor=null
            $('loading').textContent = 'Unable to load this collection. Select another animal to retry.'
          }
          console.error(error)
        })
      }
      loading = false
      cursor=null
      $('loading').hidden = true
    }
    if ('species' in patch && !('activity' in patch) && settings.species!==patch.species) settings.activity=''
    if ('world' in patch || 'camera' in patch || 'species' in patch || 'activity' in patch) {
      settings.yaw = settings.elevation = 0
      settings.zoom = 1
    }
    if ('species' in patch && !('hour' in patch)&&!settings.biome) {
      if (crepuscular(patch.species) && settings.hour < 18) settings.hour = patch.species.endsWith('glow-worm')?23:19
      if (crepuscular(settings.species) && !crepuscular(patch.species) && settings.hour >= 19) settings.hour = 14
    }
    Object.assign(settings, patch)
    if (hunting(settings)&&!settings.biome) {
      if('biome' in patch) settings.activity=speciesIndex[settings.species].kind==='bird'?'flight':'walk'
      else settings.biome='meadow'
    }
    if (settings.world !== 'globe' && settings.camera === 'back') settings.camera = 'wide'
    controls()
    if(('species' in patch||'activity' in patch||'sculpt' in patch)&&/^https?:$/.test(location.protocol)){
      const link=new URL(location.href)
      link.searchParams.delete('catalog')
      link.searchParams.set('species',settings.species)
      if(settings.activity)link.searchParams.set('activity',settings.activity)
      else link.searchParams.delete('activity')
      if(settings.sculpt)link.searchParams.set('sculpt','1')
      else link.searchParams.delete('sculpt')
      if(link.href!==location.href)history.replaceState(null,'',link)
    }
    dirty = true
    queue()
  }
  function pause(value = playing) {
    playing = !value
    last = next = 0
    change()
  }
  function resize() {
    study.resize(viewer.clientWidth, viewer.clientHeight, numeric('dpr', devicePixelRatio, 0.5, 2))
    dirty = true
    queue()
  }
  for (const [id, attr] of [['worlds', 'world'], ['cameras', 'camera'], ['catalogList', 'species'],['activities','activity']]) {
    $(id).onclick = e => {
      const v = e.target.closest('button')?.dataset[attr]
      if (!v) return
      if (attr==='activity'&&v==='hunt') {
        seconds=0
        last=next=0
        change({activity:v,biome:'meadow',weather:'sun',hour:settings.species==='barn-owl'?19:14,visible:true,camera:'macro'})
        return
      }
      if (attr === 'camera' && v === 'ride') seconds = 0
      if (attr === 'camera' && settings.camera === 'ride' && v !== 'ride') {
        change({ species: study.info.subject, camera: v })
        return
      }
      if (attr === 'species' && (id === 'catalogList' || settings.camera === 'ride')) {
        if (id === 'catalogList') {
          const keys=Array.from($('catalogList').querySelectorAll('button:not([hidden])'),el=>el.dataset.species)
          sequence=keys.length>1?keys:sculptGallery?availableSculpts:speciesKeys
          captionKey=null
          $('catalog').close()
        }
        const sculpt=id==='catalogList'?sculptGallery:settings.sculpt
        change({ species: v, camera: 'macro', visible: true, sculpt })
      } else change({ [attr]: v })
    }
  }
  for (const id of ['wind', 'tilt', 'hour', 'season', 'weather', 'contacts', 'studio','biome','moisture','cover','nearWater','artificialLight']) {
    $(id).oninput = e => change({ [id]: e.target.type === 'checkbox' ? e.target.checked
      : ['wind', 'tilt', 'hour'].includes(id) ? Number(e.target.value) : e.target.value })
  }
  $('visible').onclick = () => change({ visible: !settings.visible })
  function nextGait(direction) {
    const list=actions(settings.species)
    const n=list.length
    if(!n) {
      if(!direction||speciesIndex[settings.species].kind!=='bird')return
      const current=settings.activity||speciesIndex[settings.species].activity
      const group=['rest','flight','flock'],index=Math.max(0,group.indexOf(current))
      seconds=last=next=0
      change({activity:group[(index+direction+group.length)%group.length]})
      return
    }
    const to=($('gait').selectedIndex+direction+n)%n
    seconds=last=next=0
    change({activity:list[to],yaw:settings.yaw,elevation:settings.elevation,zoom:settings.zoom})
  }
  $('sculpt').onchange=()=>change({sculpt:$('sculpt').checked})
  $('compare').onclick=()=>change({sculpt:!settings.sculpt})
  $('detail').onchange=()=>change({detail:$('detail').value})
  $('prevGait').onclick=()=>nextGait(-1)
  $('nextGait').onclick=()=>nextGait(1)
  $('gait').onchange=()=>nextGait(0)
  $('species').onclick=event=>{
    const choice=event.target.closest('button[data-filter]')?.dataset.filter
    if(!choice) return
    openCatalog(choice)
  }
  function openCatalog(value='') {
    $('packs').value=value
    $('search').value=''
    filter()
    cancelAnimationFrame(raf)
    raf=last=next=0
    $('catalog').showModal()
    $('catalogList').querySelector('[aria-pressed=true]:not([hidden])')?.scrollIntoView({ block: 'nearest' })
    if (innerWidth > 640) $('search').focus({ preventScroll: true })
  }
  $('more').onclick=()=>openCatalog(settings.sculpt&&availableSculpts.includes(settings.species)?'sculpts':'')
  $('nearby').onclick=()=>openCatalog('nearby')
  $('studies').onclick=e=>{
    const species=e.target.closest('button')?.dataset.demo
    if(!species) return
    const patch=preferredSite(species,true)
    if(species==='common-frog'||species==='kestrel') patch.biome='meadow'
    if(species==='earthworm') Object.assign(patch,{hour:19,weather:'cloud',moisture:'0.8'})
    if(species==='kestrel') patch.activity='hunt'
    seconds=0
    last=next=0
    $('settings').click()
    change({...patch,species,visible:true,camera:'macro',studio:false})
  }
  $('catalog').onclose = () => { last=next=0; queue() }
  $('dismiss').onclick = () => $('catalog').close()
  $('catalog').onclick = e => { if (e.target === $('catalog')) $('catalog').close() }
  $('activate').onclick = () => {
    const patch=preferredSite(settings.species,!!settings.biome)
    if(!patch.biome&&crepuscular(settings.species)&&patch.hour<18) patch.hour=19
    if(hunting(settings)) patch.biome='meadow'
    change(patch)
  }
  $('harvest').onclick = () => change({ flower: !settings.flower })
  $('opposite').onclick = () => change({ camera: settings.camera === 'back' ? 'wide' : 'back' })
  $('settings').onclick = () => {
    $('panel').hidden = !$('panel').hidden
    $('settings').setAttribute('aria-expanded', !$('panel').hidden)
    change()
  }
  $('close').onclick = () => $('settings').click()
  $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  $('backend').textContent = settings.backend === 'gpu' ? 'WebGPU' : 'WebGL2'
  $('backend').title = 'Switch renderer'
  $('backend').onclick = e => {
    e.preventDefault()
    const link = new URL(location.href)
    link.searchParams.set('backend', settings.backend === 'gpu' ? 'gl' : 'gpu')
    for (const key of ['world', 'camera', 'species', 'activity', 'detail', 'wind', 'tilt', 'season', 'weather', 'hour', 'yaw', 'elevation', 'zoom','biome','moisture','cover','nearWater']) {
      link.searchParams.set(key, settings[key])
    }
    for (const key of ['flower', 'visible', 'contacts', 'studio','sculpt','artificialLight']) link.searchParams.set(key, Number(settings[key]))
    link.searchParams.set('t', seconds)
    if (playing) link.searchParams.delete('pause')
    else link.searchParams.set('pause', '1')
    location.href = link.href
  }
  $('pause').onclick = () => pause()
  $('replay').onclick = () => { seconds = 0; last = next = 0; change({ camera: settings.camera }) }
  $('time').oninput = e => { seconds = Number(e.target.value); last = 0; dirty = true; queue() }
  $('speed').onclick = () => { speed = speed === 1 ? 0.5 : speed === 0.5 ? 0.25 : 1; change() }
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId)
    pointer = [e.clientX, e.clientY, settings.yaw, settings.elevation, e.timeStamp]
  }
  canvas.onpointermove = e => {
    if (!pointer) return
    settings.yaw = pointer[2] - 0.007 * (e.clientX - pointer[0])
    settings.elevation = clamp(pointer[3] + 0.006 * (e.clientY - pointer[1]), -1.6, 1.4)
    dirty = true
    queue()
  }
  // A short touch flick changes animal. A deliberate drag still orbits.
  canvas.onpointerup=e=>{
    if(!pointer||e.pointerType!=='touch')return
    const dx=e.clientX-pointer[0],dy=e.clientY-pointer[1],dt=e.timeStamp-pointer[4]
    if(dt<286&&Math.abs(dx)>Math.max(55,Math.abs(dy)*2.34,dt*.47)){
      settings.yaw=pointer[2]
      settings.elevation=pointer[3]
      browseTo(dx<0?1:-1)
    }
  }
  canvas.onlostpointercapture = () => { pointer = null }
  canvas.ondblclick = () => change({ camera: settings.camera })
  canvas.onwheel = e => {
    e.preventDefault()
    if (settings.camera === 'two') return
    const minZoom=({scuttle:.186,slither:.123,stride:.31,school:.306,hoof:.265,prowl:.26,bound:.32,amble:.325,paddle:.34})[speciesIndex[settings.species].motion]??.46
    settings.zoom = clamp(settings.zoom * Math.exp(e.deltaY * 0.001), minZoom, 2.45)
    dirty = true
    queue()
  }
  document.onkeydown = e => {
    if (e.key === 'Escape' && !$('panel').hidden) $('settings').click()
    if (e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,select,textarea,[contenteditable=true]'))return
    if(!$('catalog').open){
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault()
        browseTo(e.key==='ArrowRight'?1:-1)
        return
      }
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        nextGait(e.key==='ArrowDown'?1:-1)
        return
      }
      if(e.key==='/'){e.preventDefault();openCatalog();return}
      if(e.code==='KeyM'&&!e.repeat&&availableSculpts.includes(settings.species)){
        e.preventDefault()
        change({sculpt:!settings.sculpt})
        return
      }
    }
    if(e.target.tagName==='BUTTON')return
    if (e.code === 'Space') { e.preventDefault(); pause() }
    if (/^[1-8]$/.test(e.key)) {
      if ($('catalog').open) $('catalog').close()
      change({ species: speciesKeys[Number(e.key) - 1], camera: 'macro' })
    }
  }
  document.onvisibilitychange = () => {
    last = next = 0
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0 }
    else queue()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(viewer)
  resize()
  controls()
  frame(seconds)
  $('loading').hidden = true
  browse.hidden=false
  canvas.dataset.backend = settings.backend
  if (params.has('catalog')) openCatalog($('packs').value)
  if(params.has('panel')) $('settings').click()
  // The host can render deterministic capture frames without running a timer.
  window.study = {
    study, settings, pause, change, frame, get playing() { return playing },
    get seconds() { return seconds }, get scheduled() { return !!raf || loading },
  }
  window.addEventListener('pagehide', e => {
    if (e.persisted) return
    cancelAnimationFrame(raf)
    observer.disconnect()
    study.dispose()
  })
}

const launch=params.has('living')?import('./living.js').then(app=>app.living(canvas,settings,params)):start()
launch.catch(error => {
  $('loading').textContent = error.message
  if (settings.backend === 'gpu') {
    const fallback = document.createElement('a')
    fallback.textContent = 'Open in WebGL2'
    const link = new URL(location.href)
    link.searchParams.set('backend', 'gl')
    fallback.href = link.href
    $('loading').append(document.createElement('br'), fallback)
  }
  console.error(error)
})
