import { animalSpecies, regionalAnimalKeys } from './animals.js'
import { habitatRules } from './ecology.js'

// Game-scale defaults, in metres and seconds. The groups below set locomotion,
// perception range, closest approach to an observer, rest and food choices.
// A host can override an individual profile when making its local population.
const profiles={}
const split=words=>Object.freeze([...new Set(words.split(' ').filter(Boolean))])
const flies='house-fly common-midge common-mosquito'
const small=flies+' garden-ant common-earwig earwig'
const insects=small+' ladybird firebug great-green rose-chafer'
const wings=flies+' hoverfly small-white meadow-brown common-blue'
const burrowers='common-vole wood-mouse common-shrew'
const frogs='common-frog tree-frog marsh-frog'
const lizards='sand-lizard wall-lizard'
const snails='roman-snail red-slug'
const fish='roach stickleback'
const songbirds='house-sparrow tree-sparrow chaffinch robin goldfinch blackbird linnet starling blue-tit great-tit'
const worms='earthworm '+insects
const fliers='barn-swallow house-martin swift'
function assign(keys,defaults,changes={}) {
  for(const key of split(keys)) {
    const p={...defaults,...changes},entry=animalSpecies[key],habitat=habitatRules[key]
    if(!entry||!habitat||profiles[key]) throw new RangeError('Bad regional profile '+key)
    for(const field of ['food','prey','refuge','nursery']) p[field]=split(p[field]??'')
    p.key=key
    p.layer=habitat.layer
    p.kind=entry.kind
    p.reach??=Math.min(0.25,(entry.length??0.1)*0.43)
    p.hit??=Math.max(0.019,p.reach*0.49)
    p.breedFrom??=Math.max(3,habitat.start)
    p.breedTo??=Math.min(8,habitat.end)
    profiles[key]=Object.freeze(p)
  }
}
const bug={speed:0.067,dash:0.172,vision:0.35,alarm:0.15,refuge:'leaf grass litter',nursery:'leaf litter',
  food:'leaf',reach:0.007,hit:0.008,escape:'hide',attack:'bite'}
const flutter={...bug,speed:0.39,dash:0.86,vision:1.72,alarm:0.53,air:0.23,escape:'flush',
  food:'flower',refuge:'flower leaf grass',nursery:'leaf'}
assign('bumblebee hoverfly honeybee red-mason-bee hawk-moth',flutter,{nursery:'cavity nest leaf',speed:0.518})
assign('small-white brimstone orange-tip peacock small-tortoiseshell red-admiral common-blue meadow-brown old-world-swallowtail marbled-white comma speckled-wood',flutter)
assign('rose-chafer',flutter,{food:'flower fruit',nursery:'wood litter',speed:0.28})
assign('dragonfly damselfly',flutter,{attack:'snatch',prey:flies,speed:0.818,dash:1.46,food:'gnats',air:0.35,
  vision:2.4,reach:0.023,hit:0.028,nursery:'water',refuge:'reed leaf'})
assign('european-hornet',flutter,{prey:wings+' honeybee',attack:'snatch',food:'fruit flower',
  nursery:'cavity nest',reach:0.018,hit:0.032,speed:0.64,dash:1.45,air:0.49})
assign('house-fly',flutter,{food:'fruit litter flower',speed:0.239,dash:0.72,alarm:0.186,air:0.079,nursery:'litter'})
assign('common-mosquito common-midge',flutter,{speed:0.173,dash:0.374,air:0.306,social:0.38,alarm:0.14,
  nursery:'water',refuge:'reed leaf grass',food:'flower sap',vision:0.718})
assign('ladybird',bug,{prey:'',food:'aphids',speed:0.031,air:0.081,escape:'flush'})
assign('great-green',bug,{food:'grass leaf',prey:small,dash:0.48,air:0.087,escape:'jump'})
assign('earwig common-earwig cockroach',bug,{prey:'garden-ant',food:'litter fruit leaf',refuge:'wood litter stone'})
assign('garden-ant',bug,{food:'seed fruit sap',refuge:'nest soil',nursery:'nest',social:0.18,speed:0.028})
assign('firebug',bug,{food:'seed leaf',social:0.17,speed:0.029})
assign('european-stag',bug,{food:'sap fruit',refuge:'wood cavity',nursery:'wood',speed:0.06,air:0.215,escape:'flush'})
assign('pond-skater',bug,{food:'gnats',prey:flies,water:true,speed:0.137,dash:0.59,refuge:'reed water',nursery:'water'})
assign('glow-worm',bug,{speed:0.004,dash:0.013,alarm:0.044,refuge:'grass litter',food:'dew',nursery:'soil'})
assign('earthworm',bug,{speed:0.011,dash:0.033,alarm:0.136,escape:'burrow',refuge:'soil burrow',nursery:'soil',food:'litter soil'})
assign(snails,bug,{speed:0.0044,dash:0.007,vision:0.271,alarm:0.13,food:'leaf litter fruit',nursery:'soil',
  escape:'withdraw',refuge:'litter leaf stone',reach:0.026})
const mouse={speed:0.152,dash:0.744,vision:1.29,alarm:0.82,refuge:'burrow hedge grass wood',
  nursery:'burrow',food:'seed grass fruit',attack:'bite',reach:0.044,hit:0.026,escape:'hide'}
assign('common-vole',mouse)
assign('wood-mouse',mouse,{food:'seed nut fruit',speed:0.206,dash:0.897,prey:small})
assign('common-shrew',mouse,{speed:0.189,prey:worms+' red-slug',food:'larvae',refuge:'litter wood hedge burrow',nursery:'burrow litter'})
assign('european-mole',mouse,{speed:0.073,dash:0.218,vision:0.51,alarm:0.32,prey:'earthworm red-slug common-earwig',
  food:'larvae',refuge:'burrow soil',escape:'burrow',reach:0.075})
assign('edible-dormouse',mouse,{speed:0.134,dash:0.69,food:'nut fruit seed',refuge:'cavity tree wood',nursery:'cavity nest',climb:true})
assign('red-squirrel',mouse,{speed:0.44,dash:1.982,alarm:1.67,vision:3.8,food:'nut seed fruit',
  refuge:'tree cavity branch',nursery:'nest cavity tree',climb:true,reach:0.115})
assign('hedgehog',mouse,{speed:0.162,dash:0.429,alarm:0.91,vision:1.57,food:'larvae litter',
  prey:worms+' '+snails,escape:'freeze',refuge:'hedge litter wood',nursery:'litter hedge',reach:0.116})
assign('brown-hare wild-rabbit',mouse,{speed:0.397,dash:2.38,alarm:2.72,vision:5.25,
  refuge:'grass hedge burrow',nursery:'grass hedge burrow',food:'grass leaf',reach:0.162,social:0.74})
assign('domestic-cat',mouse,{speed:0.53,dash:2.1,vision:5.47,alarm:0.638,food:'bowl',
  prey:burrowers+' '+lizards+' '+songbirds,refuge:'porch hedge wood',nursery:'porch shelter',
  attack:'pounce',reach:0.172,hit:0.118,stealth:0.32})
assign('red-fox',mouse,{speed:0.767,dash:3,vision:7.39,alarm:2.62,food:'fruit',
  prey:burrowers+' '+frogs+' wild-rabbit pheasant earthworm',refuge:'burrow hedge woodland',nursery:'burrow',
  attack:'pounce',reach:0.273,hit:0.173,stealth:0.448,breedTo:5})
assign('common-pipistrelle',flutter,{speed:2.14,dash:3.51,vision:3.87,air:1.32,alarm:0.76,aloft:true,
  attack:'snatch',prey:wings,food:'gnats',reach:0.032,hit:0.06,refuge:'cavity roof',nursery:'cavity roof'})
const herp={speed:0.092,dash:0.534,vision:0.97,alarm:0.47,refuge:'stone grass wood',nursery:'soil stone',
  food:'larvae',prey:small,reach:0.044,hit:0.035,attack:'snap',escape:'hide'}
assign(frogs,herp,{speed:0.113,dash:0.481,attack:'tongue',reach:0.082,hit:0.047,
  prey:insects,refuge:'water reed grass',nursery:'water',escape:'jump'})
assign('fire-salamander alpine-salamander',herp,{speed:0.054,dash:0.168,prey:worms+' red-slug',
  refuge:'wood stone litter',nursery:'water stone',reach:0.063})
assign(lizards,herp,{speed:0.167,dash:0.81,vision:1.63,alarm:0.91,bask:true,reach:.094})
assign('slow-worm',herp,{speed:0.055,dash:0.177,prey:'red-slug earthworm',reach:0.119,refuge:'grass wood litter'})
assign('grass-snake',herp,{speed:0.205,dash:0.76,vision:2.79,alarm:1.32,prey:frogs+' '+fish,
  reach:0.321,hit:0.096,refuge:'water reed wood',bask:true,food:''})
assign('adder smooth-snake',herp,{speed:0.144,dash:0.537,vision:1.84,alarm:0.942,prey:lizards+' '+burrowers+' slow-worm',
  reach:0.239,hit:0.091,stealth:0.29,bask:true,food:''})
assign(fish,herp,{speed:0.251,dash:0.712,vision:1.51,alarm:0.537,water:true,submerged:true,social:0.68,
  food:'plankton larvae',prey:flies,refuge:'reed water',nursery:'water reed',reach:0.056,hit:0.031})

const bird={speed:0.285,dash:2.41,air:1.04,vision:3.26,alarm:1.81,escape:'flush',
  prey:worms,food:'fruit seed',refuge:'branch tree hedge',nursery:'nest hedge',attack:'peck'}
assign('blackbird song-thrush starling',bird,{prey:worms+' '+snails,vision:3.74})
assign('robin blue-tit great-tit wren nuthatch black-redstart white-wagtail cuckoo',bird,{nursery:'nest cavity hedge',food:'larvae seed fruit'})
assign('great-spotted-woodpecker green-woodpecker',bird,{prey:insects,refuge:'tree branch',nursery:'cavity',food:'larvae nut'})
assign('house-sparrow tree-sparrow chaffinch goldfinch yellowhammer linnet bullfinch skylark',bird,
  {food:'seed grass',prey:small,social:0.92,nursery:'nest hedge cavity grass'})
assign('wood-pigeon feral-pigeon collared-dove',bird,{food:'grain seed fruit leaf',prey:'',social:1.42,nursery:'nest roof tree'})
assign('jay magpie carrion-crow jackdaw',bird,{vision:4.811,alarm:2.51,dash:3.55,
  prey:worms+' '+snails+' common-vole wood-mouse',food:'nut fruit seed',refuge:'tree branch roof'})
assign('pheasant',bird,{speed:0.483,dash:2.84,refuge:'grass hedge',nursery:'grass',food:'seed grain fruit'})
assign(fliers,bird,{speed:2.07,dash:3.86,air:1.18,aloft:true,attack:'snatch',prey:wings,food:'gnats',
  refuge:'roof branch',nursery:'nest roof',hit:0.086,social:1.18,vision:5.72})
const raptor={...bird,speed:1.72,dash:3.8,vision:8.39,alarm:3.02,air:1.84,reach:0.031,hit:0.091,
  prey:burrowers+' '+lizards,food:'',refuge:'tree branch roof',nursery:'nest tree',attack:'dive',stealth:0.35}
assign('kestrel buzzard red-kite',raptor,{aloft:true,prey:burrowers+' '+lizards+' '+frogs+' '+insects})
assign('tawny-owl barn-owl eagle-owl',raptor,{prey:burrowers+' '+frogs+' '+songbirds,
  nursery:'cavity nest roof',stealth:0.218})
assign('peregrine sparrowhawk',raptor,{prey:songbirds+' feral-pigeon wood-pigeon collared-dove',attack:'snatch',dash:5.15,aloft:true})
assign('grey-heron great-egret white-stork crane',bird,{prey:fish+' '+frogs+' '+burrowers+' earthworm grass-snake',
  vision:4.318,dash:2.742,reach:0.261,hit:0.104,food:'larvae',refuge:'reed water tree',nursery:'nest reed tree'})
assign('kingfisher common-tern cormorant black-headed-gull',raptor,{prey:fish+' '+flies,food:'larvae',reach:0.062,
  aloft:true,refuge:'branch water stone',nursery:'nest burrow reed',vision:5.808,air:1.24})
const duck={...bird,water:true,speed:0.521,dash:1.75,food:'algae reed grass',prey:'',attack:'dabble',
  refuge:'water reed',nursery:'nest reed',social:1.183,reach:0.22,vision:3.723}
assign('mute-swan greylag-goose canada-goose',duck,{alarm:1.525})
assign('mallard coot moorhen tufted-duck',duck,{prey:small+' '+snails,food:'algae reed larvae',reach:0.164})
assign('great-crested-grebe',duck,{prey:fish+' '+insects,food:'larvae',reach:0.189})

for(const key of regionalAnimalKeys) {
  if(!profiles[key]) throw new RangeError('Missing regional behaviour '+key)
  for(const prey of profiles[key].prey) if(!profiles[prey]||key===prey) throw new RangeError('Invalid prey '+prey)
}
export const wildlifeProfiles=Object.freeze(profiles)
