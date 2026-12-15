import { animalSpecies } from './animals.js'
import { makeFieldInsect } from './field.js'
import { makeBird } from './birds.js'
import { makeMammal } from './mammals.js'
import { makeLitter } from './litter.js'
import { makeFrog } from './frogs.js'
import { makeSalamander } from './salamanders.js'
import { makeBumblebee, makeDragonfly, makeGroundBeetle } from './motion.js'
import { makeCaddisfly, makeDamselfly, makeHawkMoth, makeHoverfly, makeWhirligig } from './visitors.js'

const factories={dragonfly:makeDragonfly,bumblebee:makeBumblebee,'ground-beetle':makeGroundBeetle,
  damselfly:makeDamselfly,hoverfly:makeHoverfly,'hawk-moth':makeHawkMoth,'whirligig-beetle':makeWhirligig,
  caddisfly:makeCaddisfly}

export function makeAnimalMotion(options={}) {
  const {model,phase=0}=options, key=model?.key
  if(!model?.parts || !Object.hasOwn(animalSpecies,key) || !Number.isFinite(phase)) throw new TypeError('Expected an animal model and a finite phase')
  const {pack,kind}=animalSpecies[key]
  if (kind==='bird') return makeBird(options)
  if (pack==='mammals') return makeMammal(options)
  if (pack==='litter') return makeLitter(options)
  if (animalSpecies[key].motion==='hop') return makeFrog(options)
  if (animalSpecies[key].motion==='crawl') return makeSalamander(options)
  if (pack==='core') return factories[key](options)
  return makeFieldInsect(options)
}
