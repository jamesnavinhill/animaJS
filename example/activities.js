import {animalSpecies} from '../src/animals.js'
import {carnivoreGaits} from '../src/carnivores.js'
import {hoofGaits} from '../src/ungulates.js'
import {mustelidActions} from '../src/mustelids.js'
import {gamebirdKeys,yardSwimmers} from '../src/gamebirds.js'
import {voleHunters} from '../src/hunt.js'

const runners=mustelidActions.filter(a=>a!=='swim')
const game=['walk','forage','alert','flush','flight','flock']
const hoppers=['bound','forage','alert','run','idle']
const curl=['walk','forage','idle','curl']
const burrow=['walk','forage','alert','run','idle']
const swimmer=['swim','walk','forage','idle','alert']

export function actions(key) {
  const entry=animalSpecies[key]
  if(!entry)return []
  if(key==='chick')return ['walk','forage','alert']
  if(gamebirdKeys.has(key))return game
  if(yardSwimmers.has(key))return ['swim','walk','forage','alert','flight','flock']
  switch(entry.motion) {
    case 'stride':return carnivoreGaits(key)
    case 'hoof':return hoofGaits(key)
    case 'prowl':return key==='otter'?mustelidActions:runners
    case 'paddle':return swimmer
    case 'bound':return hoppers
    case 'dig':return ['dig',...burrow]
    case 'creep':return burrow
    case 'amble':return key==='hedgehog'?curl:burrow
    default:return []
  }
}

export function activities(key) {
  const list=actions(key)
  if(list.length)return gamebirdKeys.has(key)||yardSwimmers.has(key)?[...list,'rest','ground']:list
  return voleHunters.includes(key)?['rest','flight','flock','hunt']:['rest','flight','flock']
}
export function activityLabel(key) {
  return ({rear:'Stand up',pant:'Pant',pronk:'Stiff-legged bound',root:'Root for food',curl:'Curl up',flush:'Flush & land',roar:'Roar'})[key]??
    key[0].toUpperCase()+key.slice(1)
}
