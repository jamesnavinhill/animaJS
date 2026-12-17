// Starting conditions only. No encounter sets a target, a hit, a route,
// a departure time or a winner. Hosts can place the same patches in tiles.
const animal=(key,x,z,extra={})=>({key,x,z,hunger:0.18,heading:0,energy:0.9,...extra})
const hungry=(key,x,z,y=0,extra={})=>animal(key,x,z,{hunger:0.91,y,restFor:1.75,...extra})
const patch=(kind,x,z,y=0,cover=0.56,extra={})=>({kind,x,z,y,cover,...extra})
const source=(key,x,z,y=0)=>patch('source',x,z,y,0.52,{species:key})
const worms=[animal('earthworm',0.065,0.017),animal('earthworm',0.285,-0.013,{heading:-2.16}),
  animal('earthworm',0.467,0.084,{heading:1.77}),animal('earthworm',-0.957,-0.164)]
const cover=(key='common-vole')=>[
  patch('burrow',0.73,-0.069,0,0.91,{radius:0.093}),
  patch('grass',0.39,-0.145,0,0.49,{radius:0.142}),patch('grass',-0.33,0.13,0,0.33),
  patch('hedge',1.27,-0.32,0,0.87,{radius:0.48}),source(key,0.817,0)
]
const swarm=(key='common-mosquito')=>Array.from({length:11},(_,i)=>
  animal(key,0.014+0.341*Math.sin(i*2.83),0.337*Math.sin(3.13+i*0.68),{
    y:0.34+0.15*Math.sin(i*4.211),heading:0.72*i
  }))
const seeds=Array.from({length:7},(_,i)=>patch('seed',0.19*Math.sin(i*2.782),0.137*Math.cos(i*1.72)))
const grazer=(key,x,z,heading=0,extra)=>hungry(key,x,z,0,{restFor:.19,heading,...extra})
const young=(key,x,z,age=.67,leader=1,heading=0)=>animal(key,x,z,{age,leader,heading})
const sward=r=>[[.38,.05],[-.37,-.31],[.68,-.46],[-1.02,.35],[.94,.27],[.78,.66]]
  .map(([x,z])=>patch('grass',r*x,r*z,0,.17,{radius:.27}))
const now={hour:14,season:'summer',weather:'sun'}
export const encounters={
  rain:{
    title:'After the rain',focus:'blackbird',biome:'garden',weather:'rain',wet:true,rate:0.5,
    note:'Switch to rain to bring worms to the surface. Approach the lawn to flush the blackbird.',
    spread:1.08,lens:0.92,tilt:0.216,az:0.314,clock:1.52,
    actors:[hungry('blackbird',-0.35,-0.049,0.378,{home:'elm',heading:0.148}),...worms],
    patches:[patch('branch',-0.35,-0.049,0.378,0.91,{id:'elm'}),
      patch('branch',0.916,-0.527,0.48),patch('soil',0.168,0.011),
      patch('litter',0.27,-0.129),patch('fruit',0.447,-0.25),source('earthworm',0.118,0.083)],
    population:{earthworm:4},immigration:6
  },
  cat:{
    title:'Through the grass',focus:'domestic-cat',biome:'meadow',rate:0.5,spread:1.84,lens:1.836,
    tilt:0.183,az:0.234,clock:1.52,seed:1,
    note:'The cat stalks a moving vole. Raise the grass to give the vole a place to hide.',
    actors:[hungry('domestic-cat',-1.127,-0.02),animal('common-vole',0,0,{heading:1.75,restFor:1.806}),
      animal('common-vole',0.756,-0.174,{heading:2.41,restFor:3.72})],
    patches:cover(),population:{'common-vole':2},immigration:8
  },
  kestrel:{
    title:'Above the meadow',focus:'kestrel',biome:'meadow',rate:0.35,spread:3.16,lens:2.554,
    tilt:0.282,az:0.363,clock:1.39,seed:3,
    note:'A kestrel selects its own prey. Try dense cover before the dive to compare the outcome.',
    actors:[hungry('kestrel',-1.87,-0.19,1.29,{heading:0.17}),
      animal('common-vole',0,0,{heading:1.13,restFor:1.62}),animal('common-vole',0.841,0.087,{restFor:2.24})],
    patches:cover(),population:{'common-vole':2},immigration:9
  },
  frog:{
    title:'At the pond',focus:'common-frog',biome:'garden',nearWater:true,rate:0.5,spread:0.614,lens:0.279,
    tilt:0.274,az:0.359,seed:1,clock:1.46,water:true,
    note:'A frog waits for a fly. Step closer to send it into the reeds.',
    actors:[hungry('common-frog',-0.15,0),animal('house-fly',0,0,{restFor:1.63,y:0.043,heading:1.75}),
      animal('house-fly',0.194,-0.011,{y:0.058,heading:2.96,restFor:2.94})],
    patches:[patch('reed',0.128,-0.162),patch('water',0.071,-0.255),patch('grass',-0.405,-0.128),
      patch('leaf',0.413,-0.013),source('house-fly',0.085,0.044,0.041)],
    population:{'house-fly':3},immigration:6
  },
  swallow:{
    title:'Aerial pursuit',focus:'barn-swallow',biome:'pond',rate:0.34,spread:2.8,lens:.782,
    tilt:0.254,az:0.36,hour:18.3,nearWater:true,water:true,clock:.56,
    note:'The swallow intercepts flying insects above the bank. Nightfall brings the hunt to an end.',
    actors:[animal('barn-swallow',-2.37,-.216,{y:.68,hunger:.91,readyIn:.662}),...swarm()],
    patches:[patch('reed',0.03,-0.69,0.21),patch('branch',-1.15,-0.873,1.553),
      source('common-mosquito',0.09,0,0.37)],population:{'common-mosquito':11},immigration:3
  },
  dusk:{
    title:'Twilight flight',focus:'common-pipistrelle',biome:'pond',hour:20.8,nearWater:true,water:true,
    rate:0.35,spread:2.47,lens:0.578,tilt:0.226,az:0.599,clock:.59,
    note:'Midges form loose groups above the pond. A pipistrelle hunts after sunset.',
    actors:[animal('common-pipistrelle',-2.31,.077,{y:.75,hunger:.91,readyIn:.662}),...swarm('common-midge')],
    patches:[patch('cavity',-1.618,-0.753,1.603),patch('reed',-0.35,-0.713,0.24),source('common-midge',0.07,0.07,0.36)],
    population:{'common-midge':11},immigration:3
  },
  fox:{
    title:'Woodland edge',focus:'red-fox',biome:'hedgerow',rate:0.5,spread:2.62,lens:2.469,
    tilt:0.161,az:0.323,clock:1.58,seed:13,
    note:'A fox listens, stalks and springs. A quick change of course can save the vole.',
    actors:[hungry('red-fox',-1.454,0.03),animal('common-vole',0.068,0,{restFor:1.92,heading:1.84}),
      animal('common-vole',0.674,0.091,{heading:1.64,restFor:2.45})],
    patches:cover(),population:{'common-vole':2},immigration:8
  },
  nest:{
    title:'A burrow in spring',focus:'common-vole',biome:'meadow',season:'spring',needRate:4.5,
    rate:1,spread:0.67,lens:0.398,tilt:0.27,az:0.31,clock:0.69,
    note:'Two well-fed adults can pair at a burrow. Watch the population and the size of the young.',
    actors:[animal('common-vole',-0.114,0.029,{sex:'f'}),animal('common-vole',0.123,-0.013,{sex:'m',heading:Math.PI})],
    patches:[patch('burrow',0,0,0,0.92),patch('grass',-0.244,-0.039),...seeds],limit:7,
    bounds:{minX:-0.38,maxX:0.38,minZ:-0.25,maxZ:0.26}
  },
  bloom:{
    title:'The flower strip',focus:'bumblebee',biome:'meadow',rate:0.76,spread:0.63,lens:0.195,tilt:0.31,az:0.385,
    note:'Pollinators look for open flowers. Cut a stem and the visitors will search again.',
    actors:[hungry('bumblebee',-0.106,0.007,0.152,{restFor:0.13}),
      hungry('common-blue',0.207,-0.005,0.16,{restFor:0.31}),hungry('hoverfly',0.1,0.019,0.21,{restFor:0.28})],
    patches:[patch('flower',-0.034,-0.001,0.142),patch('flower',0.166,-0.016,0.188),
      patch('flower',-0.172,0.031,0.176),patch('flower',0.041,-0.084,0.116),patch('leaf',-0.23,-0.145,0.05)]
  },
  bask:{
    title:'In the sun',focus:'sand-lizard',biome:'hedgerow',rate:0.59,spread:0.73,lens:0.307,az:0.325,tilt:0.224,clock:1.462,
    note:'A sand lizard hunts between the stems. Rain sends it back under cover.',
    actors:[hungry('sand-lizard',-0.219,0.01),animal('garden-ant',0.093,0.024,{heading:-1.64}),
      animal('garden-ant',0.041,-0.014),animal('garden-ant',0.169,-0.031)],
    patches:[patch('grass',0.237,-0.106,0,0.81),patch('wood',-0.35,0.114),...seeds]
  },
  night:{
    title:'Under the hedge',focus:'hedgehog',biome:'garden',hour:21.46,weather:'cloud',moisture:0.85,
    rate:0.793,spread:1.11,lens:0.776,tilt:0.197,az:0.39,clock:1.431,
    note:'Flying males of the lesser glow-worm pass above the steady lights of wingless common glow-worms. Switch on a lamp to see their displays fade.',
    actors:[hungry('hedgehog',-0.461,0.036),animal('red-slug',0.085,0),animal('roman-snail',0.527,0.068),
      ...Array.from({length:7},(_,i)=>animal('glow-worm',sinus(i)*0.63,-0.18+0.09*Math.cos(3.73*i))),
      ...Array.from({length:6},(_,i)=>animal('lesser-glow-worm',sinus(i+3)*.65,-.18+.19*Math.cos(i*2.7),
        {y:.097+.083*(i%3),heading:1.75*i}))],
    patches:[patch('hedge',1,-0.25),patch('litter',0.2,-0.06),patch('wood',-0.23,-0.321)]
  },
  stream:{
    title:'Below the surface',focus:'roach',biome:'river',nearWater:true,underwater:true,
    rate:0.71,spread:0.87,lens:0.564,tilt:0.146,az:0.35,clock:1.6,
    note:'The school turns together, then scatters when you approach.',
    actors:Array.from({length:9},(_,i)=>animal(i<5?'roach':'stickleback',0.286*sinus(i),0.23*Math.sin(i*4.9),
      {y:-0.154-0.033*Math.cos(i*1.82),heading:0.116*i,sex:'m'})),
    patches:[patch('reed',0.598,-0.418,-0.15),patch('water',-0.403,0.224,-0.14)],
    bounds:{minX:-0.75,maxX:0.75,minZ:-0.47,maxZ:0.47}
  },
  deer:{
    title:'Hind and calf',focus:'red-hind',biome:'woodland',hour:18.3,rate:.73,
    spread:7.8,lens:4.59,tilt:.123,az:.367,clock:1.55,
    note:'A calf keeps pace with its mother across the clearing. Approach the hind and watch the alarm pass through the group.',
    actors:[grazer('red-hind',-1.09,.12),young('red-deer-calf',-2.22,.7),
      grazer('red-deer',1.64,-2.14,2.78),grazer('red-hind',-3.71,-1.69,.2)],
    patches:[patch('leaf',1.11,.369),...sward(3.9).slice(2),patch('thicket',5.49,-2.33,0,.92),patch('woodland',-5.69,-1.83,0,.9)]
  },
  boar:{
    title:'Under the oaks',focus:'wild-sow',biome:'woodland',season:'autumn',hour:18.3,weather:'cloud',
    rate:.78,spread:5.74,lens:3.71,tilt:.182,az:.429,clock:1.41,
    note:'The sow searches the leaf litter for acorns. Follow a striped piglet as the family turns towards cover.',
    actors:[grazer('wild-sow',-.85,.06,.17),young('boar-piglet',-1.56,.54),
      young('boar-piglet',-2.13,.061,.581),young('boar-piglet',-1.6,-.52,.47)],
    patches:[patch('acorn',.84,.23),patch('acorn',-2.3,-1.42),patch('root',3.24,-1.35),
      patch('nut',-3,.9),patch('thicket',4.53,-2.1,0,.92),patch('thicket',-4.81,-1.69,0,.85)]
  },
  wolf:{
    title:'A break in the trees',focus:'wolf',biome:'woodland',hour:6.5,
    rate:.39,spread:8.36,lens:3.433,tilt:.165,az:.159,clock:.61,seed:17,
    note:'The wolf can single out a fawn. Watch the doe react, then try the same approach with more cover.',
    actors:[hungry('wolf',-4.65,.18,0,{restFor:.561}),animal('roe-fawn',0,0,{age:.69,leader:3,restFor:1.9}),
      animal('roe-doe',.948,-.56,{restFor:2.33})],
    patches:[patch('hedge',5.49,-.83,0,.88),patch('thicket',6.9,-1.59,0,.96)]
  },
  ridge:{
    title:'Above the treeline',focus:'alpine-ibex',biome:'alpine',hour:10,
    rate:.81,spread:5.86,lens:3.671,tilt:.154,az:.222,clock:1.57,
    note:'Ibex and chamois graze by the rocks. Choose a marmot in the field notes to watch it retreat to its burrow.',
    actors:[grazer('alpine-ibex',-.83,.14,.12),grazer('chamois',1.32,-1.28,2.93),
      animal('alpine-marmot',.663,.79,{heading:2.764,restFor:1.32})],
    patches:[patch('shoot',.72,.38),...sward(2.87).slice(2),patch('stone',-3.87,-1.48),patch('ridge',4.8,-1.97),
      patch('burrow',1.91,.982,0,.94),patch('stone',2.24,-1.87)]
  },
  sett:{
    title:'Beside the sett',focus:'badger',biome:'woodland',hour:21.46,weather:'rain',wet:true,
    rate:.66,spread:2.27,lens:1.847,tilt:.137,az:.098,clock:.56,
    note:'Watch the badger search for worms in the rain. Clear the sky to dry out the soil.',
    actors:[hungry('badger',-.834,.063,0,{restFor:.481}),...worms],
    patches:[patch('burrow',-1.31,-.36,0,.94),patch('litter',.28,-.132),patch('soil',.11,.03),
      patch('root',1.11,-.22),source('earthworm',.17,-.062)],population:{earthworm:4},immigration:6
  },
  flush:{
    title:'The stubble field',focus:'pheasant',biome:'farmland',hour:10,season:'autumn',
    rate:.51,spread:4.14,lens:1.814,tilt:.181,az:.253,clock:1.721,
    note:'A pair of pheasants searches for grain. Approach them and follow the first wingbeats above the stubble.',
    actors:[grazer('pheasant',-.478,.16,.13),grazer('pheasant-hen',.326,-.384,2.7)],
    patches:[...seeds,patch('grain',-1.1,-.078),patch('grass',1.59,-.34),patch('hedge',-3.1,-1.16,0,.93)]
  },
  lodge:{
    title:'The willow bank',focus:'eurasian-beaver',biome:'river',nearWater:true,water:true,hour:18.3,
    rate:.746,spread:3.47,lens:2.29,tilt:.163,az:.327,clock:1.38,
    note:'Follow a beaver to the willow shoots. Approach the bank and watch it seek cover in the reeds.',
    actors:[grazer('eurasian-beaver',-1.036,-1.59,.205),animal('muskrat',1.59,-1.94,{heading:2.78})],
    patches:[patch('shoot',.496,-.992),patch('wood',-2.94,-.87),patch('bark',2.58,-.864),
      patch('reed',2.16,-.95,0,.84),patch('reed',-2.32,-.921,0,.94),patch('lodge',-2.87,-1.2,0,.97)],
    bounds:{minX:-3.12,maxX:3.12,minZ:-2.42,maxZ:-.834}
  },
  otter:{
    title:'On the river',focus:'otter',biome:'river',nearWater:true,water:true,hour:10,seed:7,
    rate:.51,spread:3.96,lens:2.331,tilt:.251,az:.292,clock:1.28,
    note:'An otter pursues a shoal of roach. Switch to the overview to see the fish change direction.',
    actors:[hungry('otter',-1.38,-1.49,0,{restFor:.52}),...Array.from({length:6},(_,i)=>
      animal('roach',.122+.402*sinus(i),-1.53+.326*Math.sin(i*3.59),{sex:'m',y:-.088-.026*sinus(i),heading:.221*i}))],
    patches:[patch('reed',2.47,-1.04),patch('reed',-2.72,-1.02),patch('water',2.54,-2.23,-.098),
      source('roach',1.32,-1.57,-.09)],population:{roach:6},immigration:6,
    bounds:{minX:-3.49,maxX:3.49,minZ:-2.89,maxZ:-.97}
  },
  stable:{
    title:'Mare and foal',focus:'horse',biome:'farmland',hour:10,
    rate:.74,spread:9.6,lens:5.819,tilt:.117,az:.358,clock:1.47,
    note:'A young foal shadows the bay mare. Approach them to see the change of gait as they move away together.',
    actors:[grazer('horse',-1.019,.15,.082,{sex:'f'}),young('foal',-2.79,1.012),
      grazer('grey-horse',1.61,-2.148,2.83,{sex:'f'})],
    patches:[patch('hay',1.994,.495),...sward(5.27).slice(2),patch('shade',6.7,-2.36),patch('barn',-6.49,-2.21)]
  },
  pasture:{
    title:'In the pasture',focus:'cow',biome:'farmland',hour:14,rate:.81,
    spread:8.7,lens:5.394,tilt:.128,az:.236,clock:1.497,
    note:'A calf follows a Holstein cow. Select the ewe to see how her lamb keeps a shorter distance.',
    actors:[grazer('cow',-.68,.18),young('calf',-2.4,.986),
      grazer('sheep',1.421,-1.47,2.87),young('lamb',2.413,-1.61,.64,3,2.88),
      grazer('highland-cow',-3.721,-2.415,.238)],
    patches:[patch('hay',1.721,.511),...sward(4.512).slice(2),patch('shade',6.812,-2.728),patch('tree',-6.14,-1.348)]
  },
  yard:{
    title:'Scratching for grain',focus:'hen',biome:'farmland',hour:10,rate:.63,
    spread:2.53,lens:1.807,tilt:.204,az:.229,clock:1.306,
    note:'The hen pecks at scattered grain. Her chicks can follow her on foot while the rooster watches.',
    actors:[grazer('hen',-.306,.074),young('chick',-.554,.266),young('chick',-.71,.126,.59),
      young('chick',-.593,-.046,.76),animal('rooster',.307,-.491,{heading:2.875,restFor:3.68})],
    patches:[...seeds,patch('grain',-.765,-.216),patch('grain',.731,.145),patch('hedge',1.86,-.697,0,.88)]
  },
  kittens:{
    title:'The barn cats',focus:'domestic-cat',biome:'farmland',hour:14,rate:.68,
    spread:2.727,lens:1.619,tilt:.163,az:.37,clock:1.228,
    note:'A kitten follows its mother to the food bowl. Approach the pair and see where they take shelter.',
    actors:[grazer('domestic-cat',-.364,.026,.188,{sex:'f'}),young('kitten',-.773,.284,.649),
      young('kitten',-.923,-.043,.514)],
    patches:[patch('bowl',.61,.21),patch('bowl',-1.79,-.56),patch('hedge',2.138,-.78,0,.92),patch('barn',-1.96,-.24)]
  }
}
function sinus(i){return Math.sin(2.399*i)}
export function setupFor(id,overrides={}) {
  const d=encounters[id]
  const r=d.spread
  return {seed:d.seed??1982,needRate:d.needRate??1.93,limit:d.limit??38,
    animals:d.actors,patches:d.patches,bounds:d.bounds??{minX:-r,maxX:r,minZ:-r*0.46,maxZ:r*0.43},
    site:{...now,biome:d.biome,nearWater:d.nearWater??false,moisture:d.moisture,
      hour:d.hour??now.hour,weather:d.weather??now.weather,season:d.season??now.season,...overrides},
    population:d.population??{},immigration:d.immigration??9}
}
