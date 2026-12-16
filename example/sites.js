import { animalActivity, habitatRules } from '../src/ecology.js'

import {voleHunters} from '../src/hunt.js'
export const hunting=settings=>voleHunters.includes(settings.species)&&settings.activity==='hunt'

export function fieldSite(settings){
  const {biome,season,hour,weather,moisture,cover,artificialLight}=settings
  if(!biome&&!hunting(settings)) return null
  return {biome:biome||'meadow',season,hour,weather,
    moisture:moisture==='auto'?undefined:Number(moisture),
    nearWater:settings.nearWater==='auto'?undefined:settings.nearWater==='1',
    cover:cover==='auto'?undefined:Number(cover),artificialLight}
}

// Activate a suitable tile without changing the current camera or clock.
export function preferredSite(key,field=false) {
  const rule=habitatRules[key]
  let hour=14, weather='sun', season='summer'
  if(rule?.cycle==='night'||rule?.cycle==='glow') hour=23
  if(rule?.cycle==='dusk'||rule?.cycle==='crepuscular') hour=19
  if(rule?.cycle==='damp'||rule?.cycle==='frog') weather='rain'
  if(rule?.end<7) season='spring'
  return {biome:field&&rule?rule.biomes[0]:'',hour,weather,season,
    moisture:'auto',cover:'auto',nearWater:'auto',artificialLight:false}
}

export function suitability(settings){
  const site=fieldSite(settings)
  return site?animalActivity(settings.species,site):null
}
